import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db.mjs';
import { SESSION_COOKIE, sha256 } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const raw = req.cookies.get(SESSION_COOKIE)?.value;
  if (raw) {
    await query('DELETE FROM lich_nha.devices WHERE token_hash = $1', [sha256(raw)]).catch(() => {});
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
