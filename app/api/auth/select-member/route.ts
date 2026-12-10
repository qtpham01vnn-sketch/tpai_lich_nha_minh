import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { query } from '@/lib/db.mjs';
import {
  SESSION_COOKIE,
  sha256,
  verifyStepToken,
  checkPinRateLimit,
  recordPinFailure,
  clearPinFailures,
} from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { stepToken, memberId, pin } = body;

    const familyId = verifyStepToken(stepToken);
    if (!familyId) {
      return NextResponse.json(
        { error: 'Phiên chọn tên đã hết hạn, mình nhập lại mã gia đình nhé.' },
        { status: 401 }
      );
    }

    const memRes = await query(
      'SELECT id, display_name, role, big_text, color, pin_hash FROM lich_nha.members WHERE id = $1 AND family_id = $2',
      [memberId, familyId]
    );
    if (memRes.rows.length === 0) {
      return NextResponse.json({ error: 'Không tìm thấy thành viên này.' }, { status: 404 });
    }

    const member = memRes.rows[0];

    // Nếu thành viên có mã riêng 4 số (pin_hash)
    if (member.pin_hash) {
      const rl = await checkPinRateLimit(member.id);
      if (!rl.allowed) {
        return NextResponse.json(
          { error: `Nhập sai mã riêng 5 lần rồi, mình đợi ${rl.waitMinutes} phút nữa thử lại nhé.` },
          { status: 429 }
        );
      }

      const rawPin = String(pin || '').trim();
      if (!/^\d{4}$/.test(rawPin)) {
        return NextResponse.json(
          { needPin: true, error: 'Vui lòng nhập mã riêng 4 chữ số.' },
          { status: 401 }
        );
      }

      const ok = await bcrypt.compare(rawPin, member.pin_hash);
      if (!ok) {
        await new Promise((r) => setTimeout(r, 1000));
        const fail = await recordPinFailure(member.id);
        const msg = fail.locked
          ? 'Nhập sai mã riêng 5 lần rồi, mình đợi 15 phút nữa thử lại nhé.'
          : `Mã riêng chưa đúng. Còn ${fail.remaining} lần thử.`;
        return NextResponse.json({ needPin: true, error: msg }, { status: fail.locked ? 429 : 401 });
      }

      await clearPinFailures(member.id);
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = sha256(rawToken);

    await query(
      `INSERT INTO lich_nha.devices (member_id, token_hash)
       VALUES ($1, $2)`,
      [memberId, tokenHash]
    );

    const res = NextResponse.json({
      ok: true,
      member: {
        id: member.id,
        display_name: member.display_name,
        role: member.role,
        big_text: Boolean(member.big_text),
        color: member.color || '#92400E',
        has_pin: Boolean(member.pin_hash),
      },
    });
    res.cookies.set(SESSION_COOKIE, rawToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 365 * 24 * 60 * 60,
      secure: process.env.NODE_ENV === 'production',
    });

    return res;
  } catch (err) {
    console.error('select-member error:', err);
    return NextResponse.json({ error: 'Không đăng nhập được, mình thử lại nhé.' }, { status: 500 });
  }
}
