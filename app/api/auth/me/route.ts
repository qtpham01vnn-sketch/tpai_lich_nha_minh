import { NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';

export async function GET() {
  const session = await getSessionMember();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json({
    authenticated: true,
    member: session.member,
    family: {
      id: session.family.id,
      name: session.family.name,
      ics_token: session.family.ics_token,
      settings: session.family.settings,
    },
  });
}
