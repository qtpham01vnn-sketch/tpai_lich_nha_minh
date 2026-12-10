import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { query } from './db.mjs';
import { createRateLimiter } from './rate-limit.mjs';

export const SESSION_COOKIE = 'lich_nha_session';

function getSecret() {
  return process.env.SESSION_SECRET || 'dev-secret-change-me';
}

export function sha256(val: string): string {
  return crypto.createHash('sha256').update(val).digest('hex');
}

export function signStepToken(familyId: string): string {
  const exp = Date.now() + 10 * 60 * 1000;
  const payload = `${familyId}.${exp}`;
  const sig = crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

export function verifyStepToken(token: string): string | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [familyId, expStr, sig] = parts;
  const exp = Number(expStr);
  if (!familyId || !exp || Date.now() > exp) return null;
  const expected = crypto
    .createHmac('sha256', getSecret())
    .update(`${familyId}.${expStr}`)
    .digest('hex');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  return familyId;
}

// Chống đoán mã lưu trong Postgres (lich_nha.login_attempts)
const pgAttemptStore = {
  async getRow(key: string) {
    const res = await query(
      `SELECT key, fail_count, window_start::text, locked_until::text, updated_at::text
       FROM lich_nha.login_attempts WHERE key = $1 LIMIT 1`,
      [key]
    );
    return res.rows[0] || null;
  },
  async upsertRow(row: {
    key: string;
    fail_count: number;
    window_start: string;
    locked_until: string | null;
    updated_at: string;
  }) {
    await query(
      `INSERT INTO lich_nha.login_attempts (key, fail_count, window_start, locked_until, updated_at)
       VALUES ($1, $2, $3::timestamptz, $4::timestamptz, $5::timestamptz)
       ON CONFLICT (key) DO UPDATE SET
         fail_count = EXCLUDED.fail_count,
         window_start = EXCLUDED.window_start,
         locked_until = EXCLUDED.locked_until,
         updated_at = EXCLUDED.updated_at`,
      [row.key, row.fail_count, row.window_start, row.locked_until, row.updated_at]
    );
  },
  async deleteRow(key: string) {
    await query('DELETE FROM lich_nha.login_attempts WHERE key = $1', [key]);
  },
};

const limiter = createRateLimiter(pgAttemptStore);

export async function checkRateLimit(ip: string) {
  return limiter.checkAllowed(ip);
}

export async function recordFailedAttempt(ip: string) {
  return limiter.recordFailure(ip);
}

export async function clearAttempts(ip: string) {
  return limiter.clearIp(ip);
}

export async function checkPinRateLimit(memberId: string) {
  return limiter.checkAllowed(`pin:${memberId}`);
}

export async function recordPinFailure(memberId: string) {
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const key = `pin:${memberId}`;
  const prev = await pgAttemptStore.getRow(key);
  let count = 1;
  let windowStart = nowIso;
  let lockedUntil: string | null = null;
  if (prev && now - new Date(prev.window_start).getTime() <= 15 * 60 * 1000) {
    count = Number(prev.fail_count || 0) + 1;
    windowStart = prev.window_start;
  }
  if (count >= 5) {
    lockedUntil = new Date(now + 15 * 60 * 1000).toISOString();
  }
  await pgAttemptStore.upsertRow({
    key,
    fail_count: count,
    window_start: windowStart,
    locked_until: lockedUntil,
    updated_at: nowIso,
  });
  return { locked: Boolean(lockedUntil), remaining: Math.max(0, 5 - count) };
}

export async function clearPinFailures(memberId: string) {
  return pgAttemptStore.deleteRow(`pin:${memberId}`);
}

export interface SessionInfo {
  member: {
    id: string;
    family_id: string;
    display_name: string;
    role: 'admin' | 'member';
    big_text: boolean;
    color: string;
    has_pin: boolean;
    zalo_chat_id: string | null;
  };
  family: {
    id: string;
    name: string;
    ics_token: string;
    settings: Record<string, any>;
  };
}

export async function getSessionMember(): Promise<SessionInfo | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE)?.value;
  if (!raw) return null;

  const tokenHash = sha256(raw);
  const res = await query(
    `SELECT
       m.id AS m_id, m.family_id AS m_family_id, m.display_name AS m_display_name,
       m.role AS m_role, m.big_text AS m_big_text, m.color AS m_color,
       (m.pin_hash IS NOT NULL) AS m_has_pin, m.zalo_chat_id AS m_zalo_chat_id,
       f.id AS f_id, f.name AS f_name, f.ics_token AS f_ics_token, f.settings AS f_settings,
       d.id AS d_id
     FROM lich_nha.devices d
     JOIN lich_nha.members m ON m.id = d.member_id
     JOIN lich_nha.families f ON f.id = m.family_id
     WHERE d.token_hash = $1 AND d.expires_at > now()
     LIMIT 1`,
    [tokenHash]
  );

  if (res.rows.length === 0) return null;
  const r = res.rows[0];

  // Cập nhật last_seen không chặn luồng
  query('UPDATE lich_nha.devices SET last_seen = now() WHERE id = $1', [r.d_id]).catch(() => {});

  return {
    member: {
      id: r.m_id,
      family_id: r.m_family_id,
      display_name: r.m_display_name,
      role: r.m_role,
      big_text: Boolean(r.m_big_text),
      color: r.m_color || '#92400E',
      has_pin: Boolean(r.m_has_pin),
      zalo_chat_id: r.m_zalo_chat_id,
    },
    family: {
      id: r.f_id,
      name: r.f_name,
      ics_token: r.f_ics_token,
      settings: r.f_settings || {},
    },
  };
}
