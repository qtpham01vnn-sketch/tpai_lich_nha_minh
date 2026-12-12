import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';
import { todayVnIso } from '@/lib/occurrences.mjs';

export async function GET(req: NextRequest) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

  const sp = req.nextUrl.searchParams;
  const takenOn = (sp.get('taken_on') || '').trim();

  if (takenOn && /^\d{4}-\d{2}-\d{2}$/.test(takenOn)) {
    const res = await query(
      `SELECT p.id, p.taken_on::text, p.caption, p.url, p.uploaded_by, p.created_at,
              m.display_name AS uploaded_by_name
       FROM lich_nha.photos p
       LEFT JOIN lich_nha.members m ON m.id = p.uploaded_by
       WHERE p.family_id = $1 AND p.taken_on = $2::date
       ORDER BY p.created_at DESC
       LIMIT 40`,
      [session.family.id, takenOn]
    );
    return NextResponse.json({ photos: res.rows });
  }

  const res = await query(
    `SELECT p.id, p.taken_on::text, p.caption, p.url, p.uploaded_by, p.created_at,
            m.display_name AS uploaded_by_name
     FROM lich_nha.photos p
     LEFT JOIN lich_nha.members m ON m.id = p.uploaded_by
     WHERE p.family_id = $1
     ORDER BY p.taken_on DESC NULLS LAST, p.created_at DESC
     LIMIT 60`,
    [session.family.id]
  );
  return NextResponse.json({ photos: res.rows });
}

export async function POST(req: NextRequest) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const url = String(body.url || '').trim();
  const caption = String(body.caption || '').trim().slice(0, 240);
  const rawDate = String(body.taken_on || '').trim();
  const takenOn = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : todayVnIso();

  if (!/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(url)) {
    return NextResponse.json({ error: 'Ảnh không đúng định dạng hợp lệ.' }, { status: 400 });
  }
  if (url.length > 480000) {
    return NextResponse.json({ error: 'Ảnh nén xong vẫn quá 350KB, vui lòng chọn ảnh nhẹ hơn.' }, { status: 400 });
  }

  const ins = await query(
    `INSERT INTO lich_nha.photos (family_id, uploaded_by, taken_on, caption, url)
     VALUES ($1, $2, $3::date, $4, $5)
     RETURNING id, taken_on::text, caption, url, uploaded_by, created_at`,
    [session.family.id, session.member.id, takenOn, caption || null, url]
  );

  return NextResponse.json({
    ok: true,
    photo: { ...ins.rows[0], uploaded_by_name: session.member.display_name },
  });
}
