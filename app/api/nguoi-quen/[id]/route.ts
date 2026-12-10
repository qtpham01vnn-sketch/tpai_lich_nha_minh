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

  const check = await query(
    `SELECT id FROM lich_nha.contacts
     WHERE id = $1 AND family_id = $2 AND (owner_member_id = $3 OR $4 = 'admin')`,
    [id, session.family.id, session.member.id, session.member.role]
  );
  if (check.rows.length === 0) {
    return NextResponse.json({ error: 'Không có quyền sửa người quen này.' }, { status: 403 });
  }

  const visibility = body.visibility === 'ca_nha' ? 'ca_nha' : 'rieng';
  await query(
    `UPDATE lich_nha.contacts
     SET display_name = COALESCE($1, display_name),
         visibility = $2,
         notes = $3
     WHERE id = $4`,
    [body.display_name?.trim() || null, visibility, body.notes ?? null, id]
  );

  // Đồng bộ visibility sang events của contact này
  await query('UPDATE lich_nha.events SET visibility = $1 WHERE source_contact_id = $2', [
    visibility,
    id,
  ]);

  if (Array.isArray(body.tag_ids)) {
    await query('DELETE FROM lich_nha.contact_tags WHERE contact_id = $1', [id]);
    for (const tId of body.tag_ids) {
      await query(
        'INSERT INTO lich_nha.contact_tags (contact_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [id, tId]
      );
    }
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
  const { id } = await context.params;

  const del = await query(
    `DELETE FROM lich_nha.contacts
     WHERE id = $1 AND family_id = $2 AND (owner_member_id = $3 OR $4 = 'admin')
     RETURNING id`,
    [id, session.family.id, session.member.id, session.member.role]
  );
  if (del.rows.length === 0) {
    return NextResponse.json({ error: 'Không có quyền xóa.' }, { status: 403 });
  }
  return NextResponse.json({ ok: true });
}
