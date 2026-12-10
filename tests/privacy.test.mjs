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

// Giả lập hàm kiểm tra quyền giống hệt các API routes
function canViewEvent(ev, member) {
  return ev.visibility === 'ca_nha' || ev.owner_member_id === member.id;
}

function canEditEvent(ev, member) {
  const isOwner = ev.owner_member_id === member.id;
  const isAdminShared = member.role === 'admin' && ev.visibility === 'ca_nha' && !ev.owner_member_id;
  return isOwner || isAdminShared;
}

function canViewNote(note, member) {
  return note.visibility === 'ca_nha' || note.member_id === member.id;
}

function canViewLetter(letter, member, todayStr) {
  if (letter.from_member_id === member.id) return true;
  if (letter.to_member_id === member.id) {
    return Boolean(letter.show_on && letter.show_on <= todayStr);
  }
  return false;
}

test('Quyền riêng tư 4 thành viên: Ba không thấy đồ riêng của Mẹ/Con, Con không sửa được sự kiện chung', () => {
  const ba = { id: 'ba', role: 'admin' };
  const me = { id: 'me', role: 'member' };
  const con1 = { id: 'con1', role: 'member' };

  const sharedEvent = { id: 'e1', visibility: 'ca_nha', owner_member_id: null };
  const mePrivateEvent = { id: 'e2', visibility: 'rieng', owner_member_id: 'me' };
  const meNote = { id: 'n1', visibility: 'rieng', member_id: 'me' };
  const sharedNote = { id: 'n2', visibility: 'ca_nha', member_id: 'con1' };
  const letterMeToConFuture = {
    id: 'l1',
    from_member_id: 'me',
    to_member_id: 'con1',
    show_on: '2026-12-20',
  };

  // Ba không thấy ngày riêng, ghi chú riêng, thư của Mẹ gửi con
  assert.equal(canViewEvent(mePrivateEvent, ba), false);
  assert.equal(canEditEvent(mePrivateEvent, ba), false);
  assert.equal(canViewNote(meNote, ba), false);
  assert.equal(canViewLetter(letterMeToConFuture, ba, '2026-12-10'), false);

  // Con không sửa được sự kiện chung, nhưng thấy được
  assert.equal(canViewEvent(sharedEvent, con1), true);
  assert.equal(canEditEvent(sharedEvent, con1), false);

  // Mẹ sửa được ngày riêng của Mẹ
  assert.equal(canViewEvent(mePrivateEvent, me), true);
  assert.equal(canEditEvent(mePrivateEvent, me), true);

  // Ghi chú chung cả nhà đều thấy
  assert.equal(canViewNote(sharedNote, ba), true);
  assert.equal(canViewNote(sharedNote, me), true);

  // Thư chưa tới ngày không hiện ở hộp thư người nhận, đúng ngày mới hiện
  assert.equal(canViewLetter(letterMeToConFuture, con1, '2026-12-10'), false);
  assert.equal(canViewLetter(letterMeToConFuture, con1, '2026-12-20'), true);
  assert.equal(canViewLetter(letterMeToConFuture, me, '2026-12-10'), true);
});

test('PIN 4 số sai 5 lần bị khóa 15 phút theo key pin:<member_id>', async () => {
  const store = makeMemoryStore();
  const now = Date.UTC(2026, 11, 10, 12, 0, 0);
  const limiter = createRateLimiter(store, () => now);

  for (let i = 1; i <= 5; i++) {
    const check = await limiter.checkAllowed('pin:me-id');
    assert.equal(check.allowed, true);
    await limiter.recordFailure('pin:me-id');
  }

  const blocked = await limiter.checkAllowed('pin:me-id');
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.waitMinutes >= 14);

  // Thành viên khác vẫn chọn được bình thường
  const otherAllowed = await limiter.checkAllowed('pin:con1-id');
  assert.equal(otherAllowed.allowed, true);
});
