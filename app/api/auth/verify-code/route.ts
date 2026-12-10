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
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      'unknown';
    const rl = await checkRateLimit(ip);
    if (!rl.allowed) {
      const msg =
        rl.scope === 'global'
          ? `Tạm khóa đăng nhập do có nhiều lần thử sai, mình đợi ${rl.waitMinutes} phút nữa thử lại nhé.`
          : `Nhập sai 5 lần rồi, mình đợi ${rl.waitMinutes} phút nữa thử lại nhé.`;
      return NextResponse.json({ error: msg }, { status: 429 });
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
      // Làm chậm máy dò mã: chờ 1 giây trước khi trả lời
      await new Promise((r) => setTimeout(r, 1000));
      const fail = await recordFailedAttempt(ip);
      const msg = fail.globalLocked
        ? 'Tạm khóa đăng nhập do có nhiều lần thử sai, mình đợi 60 phút nữa thử lại nhé.'
        : fail.ipLocked
          ? 'Nhập sai 5 lần rồi, mình đợi 15 phút nữa thử lại nhé.'
          : `Mã chưa đúng. Còn ${fail.remaining} lần thử.`;
      return NextResponse.json({ error: msg }, { status: fail.ipLocked || fail.globalLocked ? 429 : 401 });
    }

    await clearAttempts(ip);

    const memRes = await query(
      `SELECT id, display_name, role, big_text, color, (pin_hash IS NOT NULL) AS has_pin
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
