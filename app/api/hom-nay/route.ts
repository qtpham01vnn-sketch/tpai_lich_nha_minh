import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';
import { solarToLunar, lunarToSolar, canChiYear, jdFromDate } from '@/lib/amlich.mjs';
import {
  parseIsoDate,
  toIsoDate,
  pickDailyGreeting,
  calcCoupleDuration,
  tenDipHienThi,
  filterMonthlyOverlappingLe,
} from '@/lib/lich-logic.mjs';
import { todayVnIso } from '@/lib/occurrences.mjs';
import { getWeatherSummary } from '@/lib/weather';

const WEEKDAYS_VI = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

function addDaysStr(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

export async function GET(req: NextRequest) {
  const session = await getSessionMember();
  if (!session) {
    return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
  }

  const { member, family } = session;
  const settings = family.settings || {};
  const paramDate = req.nextUrl.searchParams.get('date');
  const todayStr = paramDate && /^\d{4}-\d{2}-\d{2}$/.test(paramDate) ? paramDate : todayVnIso();
  const todayParsed = parseIsoDate(todayStr)!;
  const lunar = solarToLunar(todayParsed.day, todayParsed.month, todayParsed.year);

  const dtUtc = new Date(Date.UTC(todayParsed.year, todayParsed.month - 1, todayParsed.day));
  const dow = dtUtc.getUTCDay();
  const weekday = WEEKDAYS_VI[dow];
  const isWeekend = dow === 0 || dow === 6;

  // 1. Thư tay hẹn hôm nay cho người dùng này
  const letterRes = await query(
    `SELECT l.id, l.title, l.content, l.opened_at, m.display_name AS from_name
     FROM lich_nha.letters l
     JOIN lich_nha.members m ON m.id = l.from_member_id
     LEFT JOIN lich_nha.occurrences o ON o.event_id = l.event_id AND o.solar_date = $3::date AND o.is_tien_thuong = false
     WHERE l.family_id = $1
       AND l.to_member_id = $2
       AND (l.show_on = $3::date OR o.id IS NOT NULL)
     ORDER BY l.created_at DESC
     LIMIT 1`,
    [family.id, member.id, todayStr]
  );
  const letter = letterRes.rows[0] || null;

  // Đếm thư tay đã tới ngày mà chưa mở
  const unreadRes = await query(
    `SELECT count(*)::int AS cnt
     FROM lich_nha.letters l
     WHERE l.family_id = $1
       AND l.to_member_id = $2
       AND l.opened_at IS NULL
       AND (
         (l.show_on IS NOT NULL AND l.show_on <= $3::date)
         OR EXISTS (
           SELECT 1 FROM lich_nha.occurrences o
           WHERE o.event_id = l.event_id AND o.solar_date <= $3::date AND o.is_tien_thuong = false
         )
       )`,
    [family.id, member.id, todayStr]
  );
  const unread_letters_count = unreadRes.rows[0]?.cnt ?? 0;

  // Đếm lời nhắn mới trên Bảng nhắn gia đình chưa tim
  const unreadPostsRes = await query(
    `SELECT count(*)::int AS cnt
     FROM lich_nha.family_posts
     WHERE family_id = $1
       AND is_birthday_box_for IS NULL
       AND member_id <> $2
       AND NOT ($2::uuid = ANY(hearts))
       AND created_at >= now() - interval '7 days'`,
    [family.id, member.id]
  );
  const unread_posts_count = unreadPostsRes.rows[0]?.cnt ?? 0;

  // 2. Các dịp trong 3 ngày tới (lọc quyền xem ở máy chủ!)
  const endStr = addDaysStr(todayStr, 3);
  const occRes = await query(
    `SELECT
       o.id, o.solar_date::text, o.lunar_label, o.is_tien_thuong, o.status,
       e.id AS event_id, e.kind, e.title, e.location, e.visibility, e.owner_member_id, e.color,
       (SELECT count(*)::int FROM lich_nha.checklist_items ci WHERE ci.occurrence_id = o.id AND ci.done = false) AS pending_tasks,
       (SELECT count(*)::int FROM lich_nha.checklist_items ci WHERE ci.occurrence_id = o.id) AS total_tasks
     FROM lich_nha.occurrences o
     JOIN lich_nha.events e ON e.id = o.event_id
     WHERE o.family_id = $1
       AND o.solar_date >= $2::date
       AND o.solar_date <= $3::date
       AND (e.visibility = 'ca_nha' OR e.owner_member_id = $4)
     ORDER BY o.solar_date ASC, o.is_tien_thuong DESC, e.title ASC`,
    [family.id, todayStr, endStr, member.id]
  );

  const todayJd = jdFromDate(todayParsed.day, todayParsed.month, todayParsed.year);
  const filteredOccRows = filterMonthlyOverlappingLe(occRes.rows);
  const upcoming: any[] = filteredOccRows.map((r: any) => {
    const p = parseIsoDate(r.solar_date)!;
    const daysLeft = jdFromDate(p.day, p.month, p.year) - todayJd;
    return {
      ...r,
      title: tenDipHienThi(r, r, settings),
      days_left: daysLeft,
    };
  });

  // 3. Lời chúc hôm nay (nếu không có thư tay)
  const isReceiver = settings.greeting_receiver_member_id === member.id;
  let greeting: { id: string; kind: string; content: string; source: string | null } | null = null;

  if (!letter) {
    const occasionKinds: string[] = [];
    const todayOccs = upcoming.filter((u) => u.days_left === 0 && !u.is_tien_thuong);
    const coupleDur = settings.wedding_date
      ? calcCoupleDuration(settings.wedding_date, todayStr)
      : null;

    if (todayOccs.some((u) => u.event_id === settings.wedding_event_id)) {
      occasionKinds.push('ky_niem_cuoi');
    }
    if (todayOccs.some((u) => u.kind === 'sinh_nhat')) {
      occasionKinds.push('sinh_nhat');
    }
    if (lunar.month === 1 && lunar.day <= 3) {
      occasionKinds.push('tet');
    }
    if (todayOccs.some((u) => u.kind === 'gio')) {
      occasionKinds.push('gio');
    }
    if (lunar.day === 1) {
      occasionKinds.push('mung1');
    }
    if (lunar.day === (settings.ram_day ?? 15)) {
      occasionKinds.push('ram');
    }

    const greetingsRes = await query(
      `SELECT id, kind, content, source, approved, private_to_member_id
       FROM lich_nha.greetings
       WHERE family_id = $1 AND approved = true`,
      [family.id]
    );
    const shownRes = await query(
      `SELECT greeting_id, shown_on::text
       FROM lich_nha.greeting_shown
       WHERE member_id = $1 AND shown_on >= ($2::date - interval '60 days')`,
      [member.id, todayStr]
    );

    const firstBirthday = todayOccs.find((u) => u.kind === 'sinh_nhat');
    const firstGio = todayOccs.find((u) => u.kind === 'gio');
    const targetName = firstBirthday
      ? firstBirthday.title.replace(/^Sinh nhật\s+/i, '')
      : firstGio
        ? firstGio.title.replace(/^Giỗ\s+/i, '')
        : 'cả nhà';

    const picked = pickDailyGreeting({
      greetings: greetingsRes.rows,
      shownHistory: shownRes.rows,
      memberId: member.id,
      isReceiver,
      todayStr,
      occasionKinds,
      isWeekend,
      vars: {
        ten: targetName,
        so_nam: coupleDur?.years ?? '',
        nam_can_chi: canChiYear(lunar.year),
      },
    });

    if (picked) {
      greeting = {
        id: picked.id,
        kind: picked.kind,
        content: picked.content,
        source: picked.source,
      };
      await query(
        `INSERT INTO lich_nha.greeting_shown (member_id, greeting_id, shown_on)
         VALUES ($1, $2, $3::date) ON CONFLICT (member_id, shown_on) DO NOTHING`,
        [member.id, picked.id, todayStr]
      ).catch(() => {});
    }
  }

  // 4. Đếm ngày yêu thương + đếm ngược Tết
  const coupleDuration =
    (isReceiver || member.role === 'admin') && settings.wedding_date
      ? calcCoupleDuration(settings.wedding_date, todayStr)
      : null;

  let nextTetLunarYear = lunar.year + 1;
  if (lunar.month === 1 && lunar.day === 1) {
    nextTetLunarYear = lunar.year;
  }
  const tetSolar = lunarToSolar(1, 1, nextTetLunarYear, false);
  const daysToTet = tetSolar
    ? jdFromDate(tetSolar.day, tetSolar.month, tetSolar.year) - todayJd
    : null;

  // 5. Ghi chú việc vặt (chỉ hiện ghi chú ca_nha hoặc của chính mình; hạn hôm nay hoặc quá hạn chưa xong)
  const notesRes = await query(
    `SELECT id, text, due_date::text, done, visibility, member_id
     FROM lich_nha.quick_notes
     WHERE family_id = $1
       AND (visibility = 'ca_nha' OR member_id = $3)
       AND (
         (done = false AND (due_date IS NULL OR due_date <= $2::date))
         OR (done = true AND due_date = $2::date)
       )
     ORDER BY done ASC, due_date ASC NULLS LAST, created_at DESC
     LIMIT 10`,
    [family.id, todayStr, member.id]
  );

  // 6. Kỷ niệm ngày này các năm trước
  const memRes = await query(
    `SELECT id, taken_on::text, caption, url
     FROM lich_nha.photos
     WHERE family_id = $1
       AND taken_on IS NOT NULL
       AND taken_on < $2::date
       AND EXTRACT(MONTH FROM taken_on) = EXTRACT(MONTH FROM $2::date)
       AND EXTRACT(DAY FROM taken_on) = EXTRACT(DAY FROM $2::date)
     ORDER BY taken_on DESC
     LIMIT 6`,
    [family.id, todayStr]
  );

  // 7. Thời tiết
  const w = settings.weather || {};
  const weatherText = await getWeatherSummary(
    w.place || 'Tân An, Đồng Nai',
    w.lat ?? 10.9574,
    w.lon ?? 106.8427
  );

  return NextResponse.json({
    today: {
      solar_date: todayStr,
      weekday,
      solar_display: `${todayParsed.day}/${todayParsed.month}/${todayParsed.year}`,
      lunar_day: lunar.day,
      lunar_month: lunar.month,
      lunar_year: lunar.year,
      lunar_leap: lunar.leap,
      can_chi_year: canChiYear(lunar.year),
    },
    weather: weatherText,
    letter,
    unread_letters_count,
    unread_posts_count,
    greeting,
    counters: {
      couple: coupleDuration,
      days_to_tet: daysToTet,
      next_tet_can_chi: canChiYear(nextTetLunarYear),
    },
    upcoming,
    quick_notes: notesRes.rows,
    memories_last_year: memRes.rows,
  });
}
