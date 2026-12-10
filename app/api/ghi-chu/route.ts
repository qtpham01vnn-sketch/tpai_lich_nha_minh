import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';

export async function GET() {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

  const res = await query(
    `SELECT id, text, due_date::text, done, visibility, member_id, created_at
     FROM lich_nha.quick_notes
     WHERE family_id = $1 AND (visibility = 'ca_nha' OR member_id = $2)
     ORDER BY done ASC, due_date ASC NULLS LAST, created_at DESC`,
    [session.family.id, session.member.id]
  );
  return NextResponse.json({ notes: res.rows });
}

export async function POST(req: NextRequest) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const text = String(body.text || '').trim();
  const dueDate = body.due_date || null;
  const visibility = body.visibility === 'ca_nha' ? 'ca_nha' : 'rieng';

  if (!text) {
    return NextResponse.json({ error: 'Mình chưa nhập nội dung ghi chú.' }, { status: 400 });
  }

  const ins = await query(
    `INSERT INTO lich_nha.quick_notes (family_id, member_id, text, due_date, visibility)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, text, due_date::text, done, visibility, member_id`,
    [session.family.id, session.member.id, text, dueDate, visibility]
  );

  return NextResponse.json({ ok: true, note: ins.rows[0] });
}
