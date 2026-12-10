import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';
import { generateOccurrences, todayVnIso, addMonthsIso } from '@/lib/occurrences.mjs';
import { computeEventOccurrences } from '@/lib/lich-logic.mjs';

export async function GET(req: NextRequest) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

  const scope = req.nextUrl.searchParams.get('scope');
  let sql = `
    SELECT e.*, p.full_name AS person_name
    FROM lich_nha.events e
    LEFT JOIN lich_nha.persons p ON p.id = e.source_person_id
    WHERE e.family_id = $1
      AND (e.visibility = 'ca_nha' OR e.owner_member_id = $2)
  `;
  const params: any[] = [session.family.id, session.member.id];

  if (scope === 'mine') {
    sql += ' AND e.owner_member_id = $2 AND e.source_contact_id IS NULL';
  } else if (scope === 'family') {
    sql += " AND e.visibility = 'ca_nha' AND e.owner_member_id IS NULL";
  }

  sql += ' ORDER BY e.active DESC, e.kind ASC, e.title ASC';
  const res = await query(sql, params);

  const today = todayVnIso();
  const in10Years = addMonthsIso(today, 120);
  const eventsWithPreview = res.rows.map((ev: any) => {
    const preview = computeEventOccurrences(ev, session.family.settings || {}, today, in10Years)
      .filter((o) => !o.is_tien_thuong)
      .slice(0, 4);
    let past_date: string | null = null;
    if (preview.length === 0) {
      if (ev.repeat === 'mot_lan' && ev.one_time_date && ev.one_time_date < today) {
        past_date = ev.one_time_date;
      } else if (ev.calendar === 'so_ngay' && ev.base_solar) {
        const past = computeEventOccurrences(ev, session.family.settings || {}, '1900-01-01', today);
        if (past.length > 0) past_date = past[0].solar_date;
      }
    }
    return {
      ...ev,
      preview_3y: preview,
      past_date,
    };
  });

  return NextResponse.json({ events: eventsWithPreview });
}

export async function POST(req: NextRequest) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const title = String(body.title || '').trim();
  if (!title) return NextResponse.json({ error: 'Chưa nhập tên sự kiện.' }, { status: 400 });

  const isFamilyManage = body.scope === 'family' && session.member.role === 'admin';
  const kind = body.kind || 'ky_niem';
  const calendar = body.calendar || 'am';
  const repeat = body.repeat || 'nam';
  const visibility = isFamilyManage
    ? body.visibility === 'rieng'
      ? 'rieng'
      : 'ca_nha'
    : body.visibility === 'ca_nha'
      ? 'ca_nha'
      : 'rieng';
  const ownerMemberId = isFamilyManage && visibility === 'ca_nha' ? null : session.member.id;

  const colorMap: Record<string, string> = {
    gio: '#9B1C1C',
    sinh_nhat: '#C2410C',
    le: '#A16207',
    cung_thang: '#A16207',
    moc_tang: '#6B5340',
    ky_niem: '#A16207',
    viec_rieng: '#4B5563',
  };

  const ins = await query(
    `INSERT INTO lich_nha.events (
      family_id, kind, title, visibility, owner_member_id, calendar,
      lunar_day, lunar_month, solar_day, solar_month, term_index,
      repeat, one_time_date, with_tien_thuong, location, color, created_by
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
    RETURNING id`,
    [
      session.family.id,
      kind,
      title,
      visibility,
      ownerMemberId,
      calendar,
      calendar === 'am' && repeat === 'nam' ? Number(body.lunar_day) || null : null,
      calendar === 'am' && repeat === 'nam' ? Number(body.lunar_month) || null : null,
      calendar === 'duong' && repeat === 'nam' ? Number(body.solar_day) || null : null,
      calendar === 'duong' && repeat === 'nam' ? Number(body.solar_month) || null : null,
      calendar === 'tiet_khi' ? Number(body.term_index ?? 1) : null,
      repeat,
      repeat === 'mot_lan' ? body.one_time_date || null : null,
      Boolean(body.with_tien_thuong),
      body.location?.trim() || null,
      colorMap[kind] || '#9B1C1C',
      session.member.id,
    ]
  );

  const eventId = ins.rows[0].id;
  const today = todayVnIso();
  const defaultTo = addMonthsIso(today, 24);
  const toDate =
    repeat === 'mot_lan' && body.one_time_date && body.one_time_date > defaultTo
      ? body.one_time_date
      : defaultTo;
  await generateOccurrences(session.family.id, today, toDate, {
    eventId,
  });

  return NextResponse.json({ ok: true, id: eventId });
}
