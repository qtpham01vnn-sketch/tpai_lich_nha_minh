import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const text = String(body.text || '').trim();
  const note = body.note ? String(body.note).trim() : null;

  if (!text) {
    return NextResponse.json({ error: 'Mình chưa nhập nội dung việc.' }, { status: 400 });
  }

  const check = await query(
    `SELECT o.id FROM lich_nha.occurrences o
     JOIN lich_nha.events e ON e.id = o.event_id
     WHERE o.id = $1 AND o.family_id = $2 AND (e.visibility = 'ca_nha' OR e.owner_member_id = $3)`,
    [id, session.family.id, session.member.id]
  );
  if (check.rows.length === 0) {
    return NextResponse.json({ error: 'Không tìm thấy dịp này.' }, { status: 404 });
  }

  const maxSortRes = await query(
    'SELECT COALESCE(MAX(sort), -1) + 1 AS next_sort FROM lich_nha.checklist_items WHERE occurrence_id = $1',
    [id]
  );

  const ins = await query(
    `INSERT INTO lich_nha.checklist_items (occurrence_id, text, note, done, sort)
     VALUES ($1, $2, $3, false, $4)
     RETURNING id, text, note, done, sort`,
    [id, text, note, maxSortRes.rows[0].next_sort]
  );

  return NextResponse.json({ ok: true, item: ins.rows[0] });
}
