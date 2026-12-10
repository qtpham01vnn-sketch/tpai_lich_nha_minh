import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';
import { todayVnIso } from '@/lib/occurrences.mjs';

async function checkEditableLetter(id: string, memberId: string, familyId: string) {
  const today = todayVnIso();
  const res = await query(
    `SELECT id, from_member_id, show_on::text, event_id,
            (
              (show_on IS NOT NULL AND show_on <= $4::date)
              OR EXISTS (
                SELECT 1 FROM lich_nha.occurrences o
                WHERE o.event_id = letters.event_id AND o.solar_date <= $4::date AND o.is_tien_thuong = false
              )
            ) AS is_delivered
     FROM lich_nha.letters
     WHERE id = $1 AND family_id = $2`,
    [id, familyId, memberId, today]
  );
  if (res.rows.length === 0) return { error: 'Không tìm thấy thư.', status: 404 };
  const l = res.rows[0];
  if (l.from_member_id !== memberId) {
    return { error: 'Chỉ người viết mới sửa hoặc xóa được thư này.', status: 403 };
  }
  if (l.is_delivered) {
    return { error: 'Thư đã tới ngày gửi, không thể sửa hoặc xóa nữa.', status: 400 };
  }
  return { letter: l };
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
  const { id } = await context.params;

  const perm = await checkEditableLetter(id, session.member.id, session.family.id);
  if ('error' in perm) {
    return NextResponse.json({ error: perm.error }, { status: perm.status });
  }

  const body = await req.json().catch(() => ({}));
  await query(
    `UPDATE lich_nha.letters
     SET title = $1,
         content = COALESCE($2, content),
         show_on = $3,
         event_id = $4
     WHERE id = $5 AND from_member_id = $6`,
    [
      body.title !== undefined ? body.title?.trim() || null : null,
      body.content?.trim() || null,
      body.show_on || null,
      body.event_id || null,
      id,
      session.member.id,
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

  const perm = await checkEditableLetter(id, session.member.id, session.family.id);
  if ('error' in perm) {
    return NextResponse.json({ error: perm.error }, { status: perm.status });
  }

  await query('DELETE FROM lich_nha.letters WHERE id = $1 AND from_member_id = $2', [
    id,
    session.member.id,
  ]);
  return NextResponse.json({ ok: true });
}
