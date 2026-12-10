import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';

export async function PATCH(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
  const { id } = await context.params;

  const check = await query(
    'SELECT id, hearts FROM lich_nha.family_posts WHERE id = $1 AND family_id = $2',
    [id, session.family.id]
  );
  if (check.rows.length === 0) {
    return NextResponse.json({ error: 'Không tìm thấy lời nhắn.' }, { status: 404 });
  }

  const hearts: string[] = Array.isArray(check.rows[0].hearts) ? check.rows[0].hearts : [];
  const alreadyLiked = hearts.includes(session.member.id);

  if (alreadyLiked) {
    await query(
      'UPDATE lich_nha.family_posts SET hearts = array_remove(hearts, $1::uuid) WHERE id = $2',
      [session.member.id, id]
    );
  } else {
    await query(
      'UPDATE lich_nha.family_posts SET hearts = array_append(hearts, $1::uuid) WHERE id = $2',
      [session.member.id, id]
    );
  }

  return NextResponse.json({ ok: true, liked: !alreadyLiked });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
  const { id } = await context.params;

  const del = await query(
    `DELETE FROM lich_nha.family_posts
     WHERE id = $1 AND family_id = $2 AND member_id = $3
     RETURNING id`,
    [id, session.family.id, session.member.id]
  );
  if (del.rows.length === 0) {
    return NextResponse.json({ error: 'Chỉ người viết mới xóa được lời nhắn này.' }, { status: 403 });
  }

  return NextResponse.json({ ok: true });
}
