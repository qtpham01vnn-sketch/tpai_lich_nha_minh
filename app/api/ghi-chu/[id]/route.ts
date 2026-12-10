import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));

  const existing = await query(
    'SELECT id, member_id, visibility FROM lich_nha.quick_notes WHERE id = $1 AND family_id = $2',
    [id, session.family.id]
  );
  if (existing.rows.length === 0) {
    return NextResponse.json({ error: 'Không tìm thấy ghi chú.' }, { status: 404 });
  }
  const note = existing.rows[0];

  // Ghi chú riêng: chỉ chủ nhân mới được sửa hoặc tick
  if (note.visibility === 'rieng' && note.member_id !== session.member.id) {
    return NextResponse.json({ error: 'Không có quyền sửa ghi chú riêng của người khác.' }, { status: 403 });
  }

  // Ghi chú chung: ai cũng tick done được; sửa nội dung thì chỉ chủ nhân hoặc admin
  const editingContent = body.text !== undefined || body.due_date !== undefined || body.visibility !== undefined;
  if (editingContent && note.member_id !== session.member.id && session.member.role !== 'admin') {
    return NextResponse.json({ error: 'Chỉ người tạo mới sửa được nội dung ghi chú này.' }, { status: 403 });
  }

  const nextVis = body.visibility === 'ca_nha' ? 'ca_nha' : body.visibility === 'rieng' ? 'rieng' : null;
  await query(
    `UPDATE lich_nha.quick_notes
     SET done = COALESCE($1, done),
         text = COALESCE($2, text),
         due_date = COALESCE($3, due_date),
         visibility = COALESCE($4, visibility)
     WHERE id = $5 AND family_id = $6`,
    [
      body.done !== undefined ? Boolean(body.done) : null,
      body.text ? String(body.text).trim() : null,
      body.due_date !== undefined ? body.due_date : null,
      nextVis,
      id,
      session.family.id,
    ]
  );

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
  const { id } = await context.params;

  const existing = await query(
    'SELECT id, member_id, visibility FROM lich_nha.quick_notes WHERE id = $1 AND family_id = $2',
    [id, session.family.id]
  );
  if (existing.rows.length === 0) {
    return NextResponse.json({ error: 'Không tìm thấy ghi chú.' }, { status: 404 });
  }
  const note = existing.rows[0];
  if (note.member_id !== session.member.id) {
    return NextResponse.json({ error: 'Chỉ người tạo mới xóa được ghi chú này.' }, { status: 403 });
  }

  await query('DELETE FROM lich_nha.quick_notes WHERE id = $1 AND family_id = $2', [
    id,
    session.family.id,
  ]);
  return NextResponse.json({ ok: true });
}
