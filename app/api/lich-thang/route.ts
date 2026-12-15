import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';
import { solarToLunar } from '@/lib/amlich.mjs';
import { toIsoDate, tenDipHienThi, filterMonthlyOverlappingLe } from '@/lib/lich-logic.mjs';

export async function GET(req: NextRequest) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

  const now = new Date(Date.now() + 7 * 3600 * 1000);
  const year = Number(req.nextUrl.searchParams.get('year')) || now.getUTCFullYear();
  const month = Number(req.nextUrl.searchParams.get('month')) || now.getUTCMonth() + 1;

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const fromDate = `${year}-${String(month).padStart(2, '0')}-01`;
  const toDate = `${year}-${String(month).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;

  const settings = session.family.settings || {};

  const occRes = await query(
    `SELECT
       o.id, o.solar_date::text, o.lunar_label, o.is_tien_thuong, o.status,
       e.id AS event_id, e.kind, e.title, e.color, e.visibility, e.owner_member_id
     FROM lich_nha.occurrences o
     JOIN lich_nha.events e ON e.id = o.event_id
     WHERE o.family_id = $1
       AND o.solar_date >= $2::date
       AND o.solar_date <= $3::date
       AND (e.visibility = 'ca_nha' OR e.owner_member_id = $4)
     ORDER BY o.solar_date ASC, o.is_tien_thuong DESC`,
    [session.family.id, fromDate, toDate, session.member.id]
  );

  const notesRes = await query(
    `SELECT q.id, q.text, q.due_date::text, q.done, q.visibility, q.member_id,
            COALESCE(m.color, '#6B5340') AS author_color, m.display_name AS author_name
     FROM lich_nha.quick_notes q
     LEFT JOIN lich_nha.members m ON m.id = q.member_id
     WHERE q.family_id = $1
       AND q.due_date >= $2::date
       AND q.due_date <= $3::date
       AND (q.visibility = 'ca_nha' OR q.member_id = $4)
     ORDER BY q.done ASC, q.created_at DESC`,
    [session.family.id, fromDate, toDate, session.member.id]
  );

  const occsByDay = new Map<string, any[]>();
  for (const row of filterMonthlyOverlappingLe(occRes.rows)) {
    const arr = occsByDay.get(row.solar_date) || [];
    arr.push({
      ...row,
      title: tenDipHienThi(row, row, settings),
    });
    occsByDay.set(row.solar_date, arr);
  }

  const notesByDay = new Map<string, any[]>();
  for (const row of notesRes.rows) {
    const arr = notesByDay.get(row.due_date) || [];
    arr.push(row);
    notesByDay.set(row.due_date, arr);
  }

  const days = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = toIsoDate({ day: d, month, year });
    const l = solarToLunar(d, month, year);
    const weekday = new Date(Date.UTC(year, month - 1, d)).getUTCDay();
    days.push({
      day: d,
      iso,
      weekday,
      lunar_day: l.day,
      lunar_month: l.month,
      lunar_leap: l.leap,
      lunar_short: l.day === 1 ? `${l.day}/${l.month}` : `${l.day}`,
      occurrences: occsByDay.get(iso) || [],
      notes: notesByDay.get(iso) || [],
    });
  }

  const todayIso = toIsoDate({
    day: now.getUTCDate(),
    month: now.getUTCMonth() + 1,
    year: now.getUTCFullYear(),
  });

  const upcomingRes = await query(
    `SELECT
       o.id, o.solar_date::text, o.lunar_label, o.is_tien_thuong, o.status,
       e.kind, e.title, e.color, e.visibility, e.owner_member_id,
       (o.solar_date - $2::date) AS days_left
     FROM lich_nha.occurrences o
     JOIN lich_nha.events e ON e.id = o.event_id
     WHERE o.family_id = $1
       AND o.solar_date >= $2::date
       AND o.solar_date <= ($2::date + interval '365 days')
       AND o.status = 'sap_toi'
       AND (e.visibility = 'ca_nha' OR e.owner_member_id = $3)
     ORDER BY o.solar_date ASC, o.is_tien_thuong DESC
     LIMIT 50`,
    [session.family.id, todayIso, session.member.id]
  );

  const upcoming = filterMonthlyOverlappingLe(upcomingRes.rows).map((row: any) => ({
    ...row,
    days_left: Number(row.days_left),
    title: tenDipHienThi(row, row, settings),
  }));

  return NextResponse.json({
    year,
    month,
    today_iso: todayIso,
    member_id: session.member.id,
    member_color: session.member.color,
    days,
    upcoming,
  });
}
