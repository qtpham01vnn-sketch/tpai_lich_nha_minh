import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';
import { solarToLunar } from '@/lib/amlich.mjs';
import { toIsoDate } from '@/lib/lich-logic.mjs';

export async function GET(req: NextRequest) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

  const now = new Date(Date.now() + 7 * 3600 * 1000);
  const year = Number(req.nextUrl.searchParams.get('year')) || now.getUTCFullYear();
  const month = Number(req.nextUrl.searchParams.get('month')) || now.getUTCMonth() + 1;

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const fromDate = `${year}-${String(month).padStart(2, '0')}-01`;
  const toDate = `${year}-${String(month).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;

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

  const occsByDay = new Map<string, any[]>();
  for (const row of occRes.rows) {
    const arr = occsByDay.get(row.solar_date) || [];
    arr.push(row);
    occsByDay.set(row.solar_date, arr);
  }

  const days = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = toIsoDate({ day: d, month, year });
    const l = solarToLunar(d, month, year);
    const weekday = new Date(Date.UTC(year, month - 1, d)).getUTCDay(); // 0=CN, 1=T2
    days.push({
      day: d,
      iso,
      weekday,
      lunar_day: l.day,
      lunar_month: l.month,
      lunar_leap: l.leap,
      lunar_short: l.day === 1 ? `${l.day}/${l.month}` : `${l.day}`,
      occurrences: occsByDay.get(iso) || [],
    });
  }

  return NextResponse.json({
    year,
    month,
    member_id: session.member.id,
    member_color: session.member.color,
    days,
  });
}
