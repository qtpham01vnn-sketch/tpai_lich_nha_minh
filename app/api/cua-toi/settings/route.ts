import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';

const ALLOWED_COLORS = [
  '#1D4ED8',
  '#BE185D',
  '#047857',
  '#7C3AED',
  '#92400E',
  '#9B1C1C',
  '#C2410C',
  '#0F766E',
];

export async function PATCH(req: NextRequest) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

  const body = await req.json().catch(() => ({}));

  if (body.big_text !== undefined) {
    await query('UPDATE lich_nha.members SET big_text = $1 WHERE id = $2', [
      Boolean(body.big_text),
      session.member.id,
    ]);
  }

  if (body.color && ALLOWED_COLORS.includes(body.color)) {
    await query('UPDATE lich_nha.members SET color = $1 WHERE id = $2', [
      body.color,
      session.member.id,
    ]);
  }

  if (body.pin !== undefined) {
    const mRes = await query('SELECT pin_hash FROM lich_nha.members WHERE id = $1', [
      session.member.id,
    ]);
    const existingHash = mRes.rows[0]?.pin_hash;

    // Nếu đã có mã riêng thì bắt buộc nhập đúng mã cũ mới được đổi hoặc bỏ
    if (existingHash) {
      const oldPin = String(body.current_pin || '').trim();
      if (!/^\d{4}$/.test(oldPin)) {
        return NextResponse.json({ error: 'Vui lòng nhập mã riêng cũ (4 số).' }, { status: 400 });
      }
      const ok = await bcrypt.compare(oldPin, existingHash);
      if (!ok) {
        await new Promise((r) => setTimeout(r, 1000));
        return NextResponse.json({ error: 'Mã riêng cũ chưa đúng.' }, { status: 401 });
      }
    }

    if (body.pin === null || body.pin === '') {
      await query('UPDATE lich_nha.members SET pin_hash = NULL WHERE id = $1', [session.member.id]);
    } else {
      const pinStr = String(body.pin).trim();
      if (!/^\d{4}$/.test(pinStr)) {
        return NextResponse.json({ error: 'Mã riêng mới phải gồm đúng 4 chữ số.' }, { status: 400 });
      }
      const hash = await bcrypt.hash(pinStr, 10);
      await query('UPDATE lich_nha.members SET pin_hash = $1 WHERE id = $2', [
        hash,
        session.member.id,
      ]);
    }
  }

  return NextResponse.json({ ok: true });
}
