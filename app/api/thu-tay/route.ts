import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';

export async function GET() {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
  if (session.member.role !== 'admin') {
    return NextResponse.json({ error: 'Chỉ quản trị mới xem được danh sách thư tay' }, { status: 403 });
  }

  const lettersRes = await query(
    `SELECT l.id, l.title, l.content, l.show_on::text, l.event_id, l.opened_at, l.created_at,
            m.display_name AS to_name, l.to_member_id, e.title AS event_title
     FROM lich_nha.letters l
     JOIN lich_nha.members m ON m.id = l.to_member_id
     LEFT JOIN lich_nha.events e ON e.id = l.event_id
     WHERE l.family_id = $1
     ORDER BY l.created_at DESC`,
    [session.family.id]
  );

  const membersRes = await query(
    'SELECT id, display_name FROM lich_nha.members WHERE family_id = $1 ORDER BY created_at ASC',
    [session.family.id]
  );

  const eventsRes = await query(
    `SELECT id, title, kind FROM lich_nha.events
     WHERE family_id = $1 AND active = true AND visibility IN ('ca_nha', 'rieng')
     ORDER BY title ASC`,
    [session.family.id]
  );

  return NextResponse.json({
    letters: lettersRes.rows,
    members: membersRes.rows,
    events: eventsRes.rows,
  });
}

export async function POST(req: NextRequest) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
  if (session.member.role !== 'admin') {
    return NextResponse.json({ error: 'Chỉ quản trị mới viết được thư tay' }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const { to_member_id, show_on, event_id, title, content } = body;

  if (!to_member_id || !content?.trim()) {
    return NextResponse.json({ error: 'Cần chọn người nhận và nhập nội dung thư.' }, { status: 400 });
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
