import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canChiDay,
  canChiMonth,
  getTietKhi,
  isHoangDaoDay,
  getHoangDaoHours,
} from '../lib/amlich.mjs';
import {
  getDayTruc,
  getNapAm,
  evaluateDayForAge,
} from '../lib/van-nien.mjs';

test('14/12/2026 (06/11 AL): Can Chi, Tiết khí, Hắc Đạo, Giờ Hoàng Đạo khớp chuẩn', () => {
  assert.equal(canChiDay(14, 12, 2026), 'Nhâm Tuất');
  assert.equal(canChiMonth(11, 2026), 'Canh Tý');
  assert.equal(getTietKhi(14, 12, 2026), 'Đại tuyết');
  assert.equal(isHoangDaoDay(14, 12, 2026), false); // Hắc Đạo
  assert.deepEqual(getHoangDaoHours(14, 12, 2026), ['Dần', 'Thìn', 'Tỵ', 'Thân', 'Dậu', 'Hợi']);
});

test('Hoàng Đạo ngày Tý tháng 11 âm (ví dụ ngày Nhâm Tý hoặc Giáp Tý)', () => {
  // 16/12/2026 là 08/11 AL, ngày Giáp Tý (Tý nằm trong Hoàng Đạo tháng 11)
  assert.equal(canChiDay(16, 12, 2026), 'Giáp Tý');
  assert.equal(isHoangDaoDay(16, 12, 2026), true);
  assert.deepEqual(getHoangDaoHours(16, 12, 2026), ['Tý', 'Sửu', 'Mão', 'Ngọ', 'Thân', 'Dậu']);
});

test('12 Trực và Ngũ hành Nạp Âm', () => {
  const truc = getDayTruc(14, 12, 2026);
  assert.ok(truc && typeof truc.name === 'string' && truc.goodFor.length > 0);
  const napAm2026 = getNapAm('Bính Ngọ');
  assert.equal(napAm2026.element, 'Thủy');
  assert.equal(napAm2026.name, 'Thiên Hà Thủy');
});

test('Đánh giá ngày hợp tuổi: Tam Hợp (Dần/Ngọ hợp Tuất) vs Lục Xung (Thìn xung Tuất)', () => {
  // Ngày 14/12/2026 là Nhâm Tuất
  // Tuổi Canh Ngọ (1990) -> Ngọ - Tuất Tam Hợp, Lộ Bàng Thổ vs Đại Hải Thủy (1982 Nhâm Tuất)
  const hop = evaluateDayForAge(14, 12, 2026, 1990);
  const xung = evaluateDayForAge(14, 12, 2026, 1976); // Bính Thìn (Thìn xung Tuất)
  assert.ok(hop.score > xung.score, `Điểm hợp (${hop.score}) phải cao hơn xung (${xung.score})`);
  assert.ok(hop.reasons.some((r) => r.includes('Tam hợp')));
  assert.ok(xung.reasons.some((r) => r.includes('Lục xung')));
});
