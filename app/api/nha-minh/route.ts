import { NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';
import { todayVnIso } from '@/lib/occurrences.mjs';
import { parseIsoDate, tenDipHienThi, filterMonthlyOverlappingLe } from '@/lib/lich-logic.mjs';
import { jdFromDate } from '@/lib/amlich.mjs';

function addDaysIso(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

export async function GET() {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

  const todayStr = todayVnIso();
  const in30Days = addDaysIso(todayStr, 30);
  const todayParsed = parseIsoDate(todayStr)!;
  const todayJd = jdFromDate(todayParsed.day, todayParsed.month, todayParsed.year);

  const settingsRes = await query(
    'SELECT * FROM lich_nha.family_settings WHERE family_id = $1 LIMIT 1',
    [session.family.id]
  );
  const settings = settingsRes.rows[0] || {};

  // 1. Dịp chung 30 ngày tới
  const occRes = await query(
    `SELECT o.id, o.solar_date::text, o.lunar_label, o.is_tien_thuong, o.status,
            e.kind, e.title, e.location, e.color
     FROM lich_nha.occurrences o
     JOIN lich_nha.events e ON e.id = o.event_id
     WHERE o.family_id = $1
       AND e.visibility = 'ca_nha'
       AND o.solar_date >= $2::date
       AND o.solar_date <= $3::date
     ORDER BY o.solar_date ASC, o.is_tien_thuong DESC, e.title ASC`,
    [session.family.id, todayStr, in30Days]
  );

  const upcoming = filterMonthlyOverlappingLe(occRes.rows).map((r: any) => {
    const p = parseIsoDate(r.solar_date)!;
    return {
      ...r,
      title: tenDipHienThi(r, r, settings),
      days_left: jdFromDate(p.day, p.month, p.year) - todayJd,
    };
  });

  // 2. Việc chung cả nhà: chưa xong + đã xong 7 ngày gần đây
  const notesRes = await query(
    `SELECT q.id, q.text, q.due_date::text, q.done, q.member_id, m.display_name AS author_name
     FROM lich_nha.quick_notes q
     LEFT JOIN lich_nha.members m ON m.id = q.member_id
     WHERE q.family_id = $1
       AND q.visibility = 'ca_nha'
       AND (
         q.done = false
         OR q.created_at >= now() - interval '7 days'
         OR (q.due_date IS NOT NULL AND q.due_date >= ($2::date - interval '7 days'))
       )
     ORDER BY q.done ASC, q.due_date ASC NULLS LAST, q.created_at DESC`,
    [session.family.id, todayStr]
  );

  // 3. Thành viên + sinh nhật sắp tới (chỉ ngày tháng, KHÔNG hiện năm sinh)
  const memRes = await query(
    `SELECT id, display_name, color
     FROM lich_nha.members
     WHERE family_id = $1
     ORDER BY created_at ASC`,
    [session.family.id]
  );

  const bdayRes = await query(
    `SELECT o.solar_date::text, o.lunar_label, e.title
     FROM lich_nha.occurrences o
     JOIN lich_nha.events e ON e.id = o.event_id
     WHERE o.family_id = $1
       AND e.visibility = 'ca_nha'
       AND e.kind = 'sinh_nhat'
       AND e.source_contact_id IS NULL
       AND o.solar_date >= $2::date
     ORDER BY o.solar_date ASC
     LIMIT 20`,
    [session.family.id, todayStr]
  );

  return NextResponse.json({
    today: todayStr,
    upcoming,
    shared_notes: notesRes.rows,
    members: memRes.rows,
    birthdays: bdayRes.rows,
  });
}
