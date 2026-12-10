import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
  const { id } = await context.params;

  await query(
    `UPDATE lich_nha.letters
     SET opened_at = COALESCE(opened_at, now())
     WHERE id = $1 AND to_member_id = $2`,
    [id, session.member.id]
  );

  return NextResponse.json({ ok: true });
}
