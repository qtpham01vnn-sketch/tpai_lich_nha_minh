import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';
import { todayVnIso } from '@/lib/occurrences.mjs';

export async function GET(req: NextRequest) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

  const paramDate = req.nextUrl.searchParams.get('date');
  const today = paramDate && /^\d{4}-\d{2}-\d{2}$/.test(paramDate) ? paramDate : todayVnIso();

  // 1. Thư đã nhận (CHỈ hiện thư đã tới ngày)
  const receivedRes = await query(
    `SELECT l.id, l.title, l.content, l.show_on::text, l.event_id, l.opened_at, l.created_at,
            m.display_name AS from_name, e.title AS event_title,
            COALESCE(l.show_on, (
              SELECT MIN(o.solar_date) FROM lich_nha.occurrences o
              WHERE o.event_id = l.event_id AND o.solar_date <= $3::date AND o.is_tien_thuong = false
            ))::text AS delivered_on
     FROM lich_nha.letters l
     JOIN lich_nha.members m ON m.id = l.from_member_id
     LEFT JOIN lich_nha.events e ON e.id = l.event_id
     WHERE l.family_id = $1
       AND l.to_member_id = $2
       AND (
         (l.show_on IS NOT NULL AND l.show_on <= $3::date)
         OR EXISTS (
           SELECT 1 FROM lich_nha.occurrences o
           WHERE o.event_id = l.event_id AND o.solar_date <= $3::date AND o.is_tien_thuong = false
         )
       )
     ORDER BY delivered_on DESC, l.created_at DESC`,
    [session.family.id, session.member.id, today]
  );

  // 2. Thư đã gửi của chính mình
  const sentRes = await query(
    `SELECT l.id, l.title, l.content, l.show_on::text, l.event_id, l.opened_at, l.created_at,
            m.display_name AS to_name, l.to_member_id, e.title AS event_title,
            (
              (l.show_on IS NOT NULL AND l.show_on <= $3::date)
              OR EXISTS (
                SELECT 1 FROM lich_nha.occurrences o
                WHERE o.event_id = l.event_id AND o.solar_date <= $3::date AND o.is_tien_thuong = false
              )
            ) AS is_delivered
     FROM lich_nha.letters l
     JOIN lich_nha.members m ON m.id = l.to_member_id
     LEFT JOIN lich_nha.events e ON e.id = l.event_id
     WHERE l.family_id = $1 AND l.from_member_id = $2
     ORDER BY l.created_at DESC`,
    [session.family.id, session.member.id, today]
  );

  // Danh sách người nhận (loại trừ chính mình)
  const membersRes = await query(
    'SELECT id, display_name FROM lich_nha.members WHERE family_id = $1 AND id <> $2 ORDER BY created_at ASC',
    [session.family.id, session.member.id]
  );

  const eventsRes = await query(
    `SELECT id, title, kind FROM lich_nha.events
     WHERE family_id = $1 AND active = true AND (visibility = 'ca_nha' OR owner_member_id = $2)
     ORDER BY title ASC`,
    [session.family.id, session.member.id]
  );

  return NextResponse.json({
    received: receivedRes.rows,
    sent: sentRes.rows,
    members: membersRes.rows,
    events: eventsRes.rows,
  });
}

export async function POST(req: NextRequest) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const { to_member_id, show_on, event_id, title, content } = body;

  if (!to_member_id || !content?.trim()) {
    return NextResponse.json({ error: 'Cần chọn người nhận và nhập nội dung thư.' }, { status: 400 });
  }
  if (to_member_id === session.member.id) {
    return NextResponse.json({ error: 'Không thể tự gửi thư cho chính mình.' }, { status: 400 });
  }
  if (!show_on && !event_id) {
    return NextResponse.json({ error: 'Cần chọn ngày hiện hoặc gắn với một dịp.' }, { status: 400 });
  }

  const ins = await query(
    `INSERT INTO lich_nha.letters (family_id, from_member_id, to_member_id, show_on, event_id, title, content)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    [
      session.family.id,
      session.member.id,
      to_member_id,
      show_on || null,
      event_id || null,
      title?.trim() || null,
      content.trim(),
    ]
  );

  return NextResponse.json({ ok: true, id: ins.rows[0].id });
}
