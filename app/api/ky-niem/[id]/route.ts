import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
  const { id } = await context.params;

  const check = await query(
    `SELECT id, uploaded_by FROM lich_nha.photos WHERE id = $1 AND family_id = $2`,
    [id, session.family.id]
  );
  const row = check.rows[0];
  if (!row) {
    return NextResponse.json({ error: 'Không tìm thấy ảnh này.' }, { status: 404 });
  }
  if (session.member.role !== 'admin' && row.uploaded_by !== session.member.id) {
    return NextResponse.json({ error: 'Bạn chỉ xóa được ảnh do mình đăng.' }, { status: 403 });
  }

  await query('DELETE FROM lich_nha.photos WHERE id = $1 AND family_id = $2', [id, session.family.id]);
  return NextResponse.json({ ok: true });
}
