import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';

export async function GET() {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
  if (session.member.role !== 'admin') {
    return NextResponse.json({ error: 'Chỉ quản trị mới vào được Cài đặt.' }, { status: 403 });
  }

  const membersRes = await query(
    `SELECT id, display_name, role, big_text, zalo_chat_id, color, (pin_hash IS NOT NULL) AS has_pin
     FROM lich_nha.members WHERE family_id = $1 ORDER BY created_at ASC`,
    [session.family.id]
  );

  const logsRes = await query(
    `SELECT rl.id, rl.offset_days, rl.channel, rl.sent_at, rl.ok, rl.error,
            e.title, o.solar_date::text
     FROM lich_nha.reminder_log rl
     JOIN lich_nha.occurrences o ON o.id = rl.occurrence_id
     JOIN lich_nha.events e ON e.id = o.event_id
     WHERE e.family_id = $1
     ORDER BY rl.sent_at DESC
     LIMIT 30`,
    [session.family.id]
  );

  const monthCountRes = await query(
    `SELECT count(*)::int AS cnt
     FROM lich_nha.reminder_log rl
     JOIN lich_nha.occurrences o ON o.id = rl.occurrence_id
     WHERE o.family_id = $1
       AND rl.channel = 'zalo'
       AND rl.sent_at >= date_trunc('month', now())`,
    [session.family.id]
  );

  const secRes = await query(
    `SELECT fail_count, locked_until::text, updated_at::text
     FROM lich_nha.login_attempts
     WHERE key = 'tat_ca' AND locked_until IS NOT NULL AND updated_at >= now() - interval '24 hours'
     LIMIT 1`
  );

  return NextResponse.json({
    family: session.family,
    members: membersRes.rows,
    reminder_logs: logsRes.rows,
    monthly_sent_count: monthCountRes.rows[0]?.cnt ?? 0,
    security_alert: secRes.rows[0] || null,
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
  if (session.member.role !== 'admin') {
    return NextResponse.json({ error: 'Chỉ quản trị mới sửa được Cài đặt.' }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));

  if (body.clear_pin_member_id) {
    await query(
      'UPDATE lich_nha.members SET pin_hash = NULL WHERE id = $1 AND family_id = $2',
      [body.clear_pin_member_id, session.family.id]
    );
    await query('DELETE FROM lich_nha.login_attempts WHERE key = $1', [
      `pin:${body.clear_pin_member_id}`,
    ]);
  }

  if (body.new_family_code) {
    const code = String(body.new_family_code).trim();
    if (!/^\d{6}$/.test(code)) {
      return NextResponse.json({ error: 'Mã gia đình phải gồm đúng 6 chữ số.' }, { status: 400 });
    }
    const hash = await bcrypt.hash(code, 10);
    await query('UPDATE lich_nha.families SET family_code_hash = $1 WHERE id = $2', [
      hash,
      session.family.id,
    ]);
  }

  if (body.settings && typeof body.settings === 'object') {
    await query(
      `UPDATE lich_nha.families
       SET settings = settings || $1::jsonb
       WHERE id = $2`,
      [JSON.stringify(body.settings), session.family.id]
    );
  }

  if (Array.isArray(body.members)) {
    for (const m of body.members) {
      if (!m.id) continue;
      await query(
        `UPDATE lich_nha.members
         SET zalo_chat_id = $1, big_text = COALESCE($2, big_text)
         WHERE id = $3 AND family_id = $4`,
        [m.zalo_chat_id?.trim() || null, m.big_text, m.id, session.family.id]
      );
    }
  }

  return NextResponse.json({ ok: true });
}
