import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db.mjs';
import { SESSION_COOKIE, sha256, verifyStepToken } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { stepToken, memberId } = body;

    const familyId = verifyStepToken(stepToken);
    if (!familyId) {
      return NextResponse.json(
        { error: 'Phiên chọn tên đã hết hạn, mình nhập lại mã gia đình nhé.' },
        { status: 401 }
      );
    }

    const memRes = await query(
      'SELECT id, display_name, role, big_text FROM lich_nha.members WHERE id = $1 AND family_id = $2',
      [memberId, familyId]
    );
    if (memRes.rows.length === 0) {
      return NextResponse.json({ error: 'Không tìm thấy thành viên này.' }, { status: 404 });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = sha256(rawToken);

    await query(
      `INSERT INTO lich_nha.devices (member_id, token_hash)
       VALUES ($1, $2)`,
      [memberId, tokenHash]
    );

    const res = NextResponse.json({ ok: true, member: memRes.rows[0] });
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
