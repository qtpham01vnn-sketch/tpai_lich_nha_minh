const FIFTEEN_MIN_MS = 15 * 60 * 1000;
const ONE_HOUR_MS = 60 * 60 * 1000;

export function createRateLimiter(store, nowFn = () => Date.now()) {
  async function checkAllowed(ip) {
    const now = nowFn();
    const globalRow = await store.getRow('tat_ca');
    if (globalRow?.locked_until) {
      const lockMs = new Date(globalRow.locked_until).getTime();
      if (lockMs > now) {
        return {
          allowed: false,
          scope: 'global',
          waitMinutes: Math.max(1, Math.ceil((lockMs - now) / 60000)),
        };
      }
    }

    const ipRow = await store.getRow(`ip:${ip}`);
    if (ipRow?.locked_until) {
      const lockMs = new Date(ipRow.locked_until).getTime();
      if (lockMs > now) {
        return {
          allowed: false,
          scope: 'ip',
          waitMinutes: Math.max(1, Math.ceil((lockMs - now) / 60000)),
        };
      }
    }

    return { allowed: true };
  }

  async function recordFailure(ip) {
    const now = nowFn();
    const nowIso = new Date(now).toISOString();

    // 1. Theo IP: sai 5 lần trong 15 phút -> khóa 15 phút
    const ipKey = `ip:${ip}`;
    const prevIp = await store.getRow(ipKey);
    let ipCount = 1;
    let ipWindowStart = nowIso;
    let ipLockedUntil = null;

    if (prevIp && now - new Date(prevIp.window_start).getTime() <= FIFTEEN_MIN_MS) {
      ipCount = Number(prevIp.fail_count || 0) + 1;
      ipWindowStart = prevIp.window_start;
    }
    if (ipCount >= 5) {
      ipLockedUntil = new Date(now + FIFTEEN_MIN_MS).toISOString();
    }

    await store.upsertRow({
      key: ipKey,
      fail_count: ipCount,
      window_start: ipWindowStart,
      locked_until: ipLockedUntil,
      updated_at: nowIso,
    });

    // 2. Đếm chung mọi nơi: sai 30 lần trong 1 giờ -> khóa chung 1 giờ
    const prevGlobal = await store.getRow('tat_ca');
    let gCount = 1;
    let gWindowStart = nowIso;
    let gLockedUntil = null;

    if (prevGlobal && now - new Date(prevGlobal.window_start).getTime() <= ONE_HOUR_MS) {
      gCount = Number(prevGlobal.fail_count || 0) + 1;
      gWindowStart = prevGlobal.window_start;
    }
    if (gCount >= 30) {
      gLockedUntil = new Date(now + ONE_HOUR_MS).toISOString();
    }

    await store.upsertRow({
      key: 'tat_ca',
      fail_count: gCount,
      window_start: gWindowStart,
      locked_until: gLockedUntil,
      updated_at: nowIso,
    });

    return {
      ipLocked: Boolean(ipLockedUntil),
      globalLocked: Boolean(gLockedUntil),
      remaining: Math.max(0, 5 - ipCount),
    };
  }

  async function clearIp(ip) {
    await store.deleteRow(`ip:${ip}`);
  }

  return { checkAllowed, recordFailure, clearIp };
}
