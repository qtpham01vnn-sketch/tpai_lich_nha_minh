import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db.mjs';
import { todayVnIso, addMonthsIso } from '@/lib/occurrences.mjs';
import { tenDipHienThi, filterMonthlyOverlappingLe } from '@/lib/lich-logic.mjs';

function formatIcsDate(iso: string): string {
  return iso.replace(/-/g, '');
}

function addOneDayIcs(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + 1));
  return dt.toISOString().slice(0, 10).replace(/-/g, '');
}

function escapeIcs(text: string): string {
  return (text || '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ ics_token: string }> }
) {
  const { ics_token } = await context.params;

  const famRes = await query(
    'SELECT id, name FROM lich_nha.families WHERE ics_token = $1 LIMIT 1',
    [ics_token]
  );
  if (famRes.rows.length === 0) {
    return new NextResponse('Not Found', { status: 404 });
  }
  const family = famRes.rows[0];

  const fromDate = todayVnIso();
  const toDate = addMonthsIso(fromDate, 24);

  const settingsRes = await query(
    'SELECT * FROM lich_nha.family_settings WHERE family_id = $1 LIMIT 1',
    [family.id]
  );
  const settings = settingsRes.rows[0] || {};

  // CHỈ xuất sự kiện 'ca_nha', KHÔNG đưa sự kiện riêng vào đường dẫn chung
  const occRes = await query(
    `SELECT o.id, o.solar_date::text, o.lunar_label, e.kind, e.title, e.location
     FROM lich_nha.occurrences o
     JOIN lich_nha.events e ON e.id = o.event_id
     WHERE o.family_id = $1
       AND e.visibility = 'ca_nha'
       AND o.solar_date >= $2::date
       AND o.solar_date <= $3::date
     ORDER BY o.solar_date ASC`,
    [family.id, fromDate, toDate]
  );

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TPAI//Lich Nha Minh//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcs(family.name)} - Lịch nhà mình`,
    'X-WR-TIMEZONE:Asia/Ho_Chi_Minh',
  ];

  for (const occ of filterMonthlyOverlappingLe(occRes.rows)) {
    const title = tenDipHienThi(occ, occ, settings);
    const dtStart = formatIcsDate(occ.solar_date);
    const dtEnd = addOneDayIcs(occ.solar_date);
    lines.push(
      'BEGIN:VEVENT',
      `UID:${occ.id}@lichnhaminh.tpai`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:${escapeIcs(title)}`,
      `DESCRIPTION:${escapeIcs(`Âm lịch: ${occ.lunar_label}`)}`,
      ...(occ.location ? [`LOCATION:${escapeIcs(occ.location)}`] : []),
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:Nhắc trước 1 ngày: ${escapeIcs(title)}`,
      'TRIGGER:-P1D',
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');

  return new NextResponse(lines.join('\r\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="lich-nha-minh.ics"',
      'Cache-Control': 'no-cache, max-age=3600',
    },
  });
}
