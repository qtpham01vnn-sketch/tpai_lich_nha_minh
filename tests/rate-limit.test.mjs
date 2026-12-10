import test from 'node:test';
import assert from 'node:assert/strict';
import { createRateLimiter } from '../lib/rate-limit.mjs';

function makeMemoryStore() {
  const db = new Map();
  return {
    async getRow(key) {
      return db.get(key) || null;
    },
    async upsertRow(row) {
      db.set(row.key, { ...row });
    },
    async deleteRow(key) {
      db.delete(key);
    },
  };
}

test('5 lần sai cùng IP -> lần 6 bị khóa, kể cả khi tạo lại limiter (giả lập restart)', async () => {
  const sharedDb = makeMemoryStore();
  let now = Date.UTC(2026, 11, 10, 10, 0, 0);

  const limiter1 = createRateLimiter(sharedDb, () => now);
  for (let i = 1; i <= 5; i++) {
    const check = await limiter1.checkAllowed('1.2.3.4');
    assert.equal(check.allowed, true);
    await limiter1.recordFailure('1.2.3.4');
  }

  // Giả lập serverless khởi động lại: tạo instance limiter mới với cùng DB
  const limiter2 = createRateLimiter(sharedDb, () => now + 60_000);
  const blocked = await limiter2.checkAllowed('1.2.3.4');
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.scope, 'ip');
  assert.ok(blocked.waitMinutes >= 14);
});

test('30 lần sai từ nhiều IP -> khóa chung toàn hệ thống', async () => {
  const sharedDb = makeMemoryStore();
  const now = Date.UTC(2026, 11, 10, 10, 0, 0);
  const limiter = createRateLimiter(sharedDb, () => now);

  for (let i = 1; i <= 30; i++) {
    const ip = `10.0.0.${i}`;
    await limiter.recordFailure(ip);
  }

  // Một IP hoàn toàn mới cũng bị khóa chung
  const blockedNewIp = await limiter.checkAllowed('99.99.99.99');
  assert.equal(blockedNewIp.allowed, false);
  assert.equal(blockedNewIp.scope, 'global');
});

test('Nhập đúng mã xóa bộ đếm IP đó', async () => {
  const sharedDb = makeMemoryStore();
  const now = Date.UTC(2026, 11, 10, 10, 0, 0);
  const limiter = createRateLimiter(sharedDb, () => now);

  await limiter.recordFailure('5.6.7.8');
  await limiter.recordFailure('5.6.7.8');
  await limiter.clearIp('5.6.7.8');

  const row = await sharedDb.getRow('ip:5.6.7.8');
  assert.equal(row, null);
});
