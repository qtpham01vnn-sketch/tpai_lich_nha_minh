import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';

export async function GET() {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

  const res = await query(
    'SELECT id, name, color FROM lich_nha.tags WHERE family_id = $1 ORDER BY name ASC',
    [session.family.id]
  );
  return NextResponse.json({ tags: res.rows });
}

export async function POST(req: NextRequest) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const name = String(body.name || '').trim();
  const color = body.color || '#9B1C1C';
  if (!name) return NextResponse.json({ error: 'Chưa nhập tên nhãn.' }, { status: 400 });

  const res = await query(
    `INSERT INTO lich_nha.tags (family_id, name, color, created_by)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (family_id, name) DO UPDATE SET color = EXCLUDED.color
     RETURNING id, name, color`,
    [session.family.id, name, color, session.member.id]
  );

  return NextResponse.json({ ok: true, tag: res.rows[0] });
}
