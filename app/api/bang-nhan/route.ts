import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';

export async function GET(req: NextRequest) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

  const before = req.nextUrl.searchParams.get('before');
  const limit = 30;

  let sql = `
    SELECT p.id, p.member_id, p.text, p.hearts, p.created_at::text,
           m.display_name AS author_name, COALESCE(m.color, '#92400E') AS author_color
    FROM lich_nha.family_posts p
    JOIN lich_nha.members m ON m.id = p.member_id
    WHERE p.family_id = $1
      AND p.is_birthday_box_for IS NULL
  `;
  const params: any[] = [session.family.id];

  if (before) {
    params.push(before);
    sql += ` AND p.created_at < $${params.length}::timestamptz`;
  }

  sql += ` ORDER BY p.created_at DESC LIMIT ${limit + 1}`;

  const res = await query(sql, params);
  const hasMore = res.rows.length > limit;
  const rows = res.rows.slice(0, limit);

  const memRes = await query(
    'SELECT id, display_name FROM lich_nha.members WHERE family_id = $1',
    [session.family.id]
  );
  const nameMap = new Map(memRes.rows.map((m: any) => [m.id, m.display_name]));

  const posts = rows.map((r: any) => {
    const heartIds: string[] = Array.isArray(r.hearts) ? r.hearts : [];
    return {
      ...r,
      heart_names: heartIds.map((id) => nameMap.get(id)).filter(Boolean),
      liked_by_me: heartIds.includes(session.member.id),
    };
  });

  return NextResponse.json({ posts, hasMore });
}

export async function POST(req: NextRequest) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const text = String(body.text || '').trim();
  if (!text) {
    return NextResponse.json({ error: 'Mình chưa viết lời nhắn.' }, { status: 400 });
  }
  if (text.length > 500) {
    return NextResponse.json({ error: 'Lời nhắn tối đa 500 ký tự.' }, { status: 400 });
  }

  const ins = await query(
    `INSERT INTO lich_nha.family_posts (family_id, member_id, text)
     VALUES ($1, $2, $3)
     RETURNING id, created_at::text`,
    [session.family.id, session.member.id, text]
  );

  return NextResponse.json({ ok: true, id: ins.rows[0].id });
}
