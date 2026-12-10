import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { query } from '@/lib/db.mjs';
import {
  checkRateLimit,
  clearAttempts,
  recordFailedAttempt,
  signStepToken,
} from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const rl = checkRateLimit(ip);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Nhập sai 5 lần rồi, mình đợi ${rl.waitMinutes} phút nữa thử lại nhé.` },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const code = String(body.code || '').trim();
    if (!/^\d{6}$/.test(code)) {
      return NextResponse.json({ error: 'Mã gia đình gồm 6 chữ số.' }, { status: 400 });
    }

    const famRes = await query('SELECT id, name, family_code_hash FROM lich_nha.families');
    let matchedFamily: { id: string; name: string } | null = null;
    for (const row of famRes.rows) {
      const ok = await bcrypt.compare(code, row.family_code_hash);
      if (ok) {
        matchedFamily = { id: row.id, name: row.name };
        break;
      }
    }

    if (!matchedFamily) {
      const fail = recordFailedAttempt(ip);
      const msg = fail.locked
        ? 'Nhập sai 5 lần rồi, mình đợi 15 phút nữa thử lại nhé.'
        : `Mã chưa đúng. Còn ${fail.remaining} lần thử.`;
      return NextResponse.json({ error: msg }, { status: 401 });
    }

    clearAttempts(ip);

    const memRes = await query(
      `SELECT id, display_name, role, big_text
       FROM lich_nha.members
       WHERE family_id = $1
       ORDER BY CASE WHEN role = 'admin' THEN 0 ELSE 1 END, created_at ASC`,
      [matchedFamily.id]
    );

    const stepToken = signStepToken(matchedFamily.id);
    return NextResponse.json({
      ok: true,
      familyName: matchedFamily.name,
      members: memRes.rows,
      stepToken,
    });
  } catch (err) {
    console.error('verify-code error:', err);
    return NextResponse.json({ error: 'Có trục trặc nhỏ, mình thử lại nhé.' }, { status: 500 });
  }
}
