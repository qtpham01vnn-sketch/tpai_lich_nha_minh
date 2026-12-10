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

  await query(
    `UPDATE lich_nha.quick_notes
     SET done = COALESCE($1, done),
         text = COALESCE($2, text),
         due_date = COALESCE($3, due_date)
     WHERE id = $4 AND family_id = $5`,
    [
      body.done !== undefined ? Boolean(body.done) : null,
      body.text ? String(body.text).trim() : null,
      body.due_date !== undefined ? body.due_date : null,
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
  if (session.member.big_text) {
    return NextResponse.json({ error: 'Chế độ chữ to không hỗ trợ xóa.' }, { status: 403 });
  }
  const { id } = await context.params;

  await query('DELETE FROM lich_nha.quick_notes WHERE id = $1 AND family_id = $2', [
    id,
    session.family.id,
  ]);
  return NextResponse.json({ ok: true });
}
