import { NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';

export async function GET() {
  const session = await getSessionMember();
  if (!session) {
    return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
  }

  const res = await query(
    `SELECT
       m.id,
       m.display_name,
       EXTRACT(YEAR FROM p.birth_solar)::int AS birth_solar_year,
       p.birth_lunar_year
     FROM lich_nha.members m
     LEFT JOIN lich_nha.persons p ON p.id = m.person_id
     WHERE m.family_id = $1
     ORDER BY m.created_at ASC`,
    [session.family.id]
  );

  const members = res.rows.map((r: any) => ({
    id: r.id,
    display_name: r.display_name,
    birth_year: r.birth_solar_year || r.birth_lunar_year || null,
  }));

  return NextResponse.json({
    current_member_id: session.member.id,
    members,
  });
}
