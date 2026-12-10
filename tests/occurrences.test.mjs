import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeEventOccurrences,
  cloneChecklistItems,
  pickDailyGreeting,
  calcCoupleDuration,
  tenDipHienThi,
  filterMonthlyOverlappingLe,
} from '../lib/lich-logic.mjs';

const DEFAULT_SETTINGS = {
  ram_day: 15,
  monthly_kinds: ['mung1', 'ram', 'cuoi_thang'],
  day30_policy: 'ngay_29',
  leap_policy: 'thang_thuong',
  tien_thuong: true,
  count_death_day: true,
};

test('Giỗ ngày 30 tháng 3 thiếu (năm 2027) dời sang ngày 29 và ghi chú lunar_label', () => {
  const event = {
    id: 'ev-cu-ba',
    kind: 'gio',
    title: 'Giỗ Cụ',
    calendar: 'am',
    lunar_day: 30,
    lunar_month: 3,
    repeat: 'nam',
    with_tien_thuong: false,
  };
  const occs = computeEventOccurrences(event, DEFAULT_SETTINGS, '2027-01-01', '2027-12-31');
  const occ2027 = occs.find((o) => o.solar_date.startsWith('2027-05')); // 29/3/2027 âm rơi vào 05/05/2027
  assert.ok(occ2027, 'Phải có lần giỗ năm âm 2027');
  assert.match(occ2027.lunar_label, /29\/3 âm \(tháng thiếu, dời từ 30\)/);
});

test('Giỗ người mất tháng 6 nhuận (10/6 nhuận 2025) làm vào 10/6 thường năm 2026', () => {
  const event = {
    id: 'ev-ong-noi',
    kind: 'gio',
    title: 'Giỗ Ông Nội',
    calendar: 'am',
    lunar_day: 10,
    lunar_month: 6,
    repeat: 'nam',
    with_tien_thuong: false,
  };
  const occs = computeEventOccurrences(event, DEFAULT_SETTINGS, '2026-01-01', '2027-12-31');
  // 10/6/2026 âm = 23/07/2026 dương
  const occ2026 = occs.find((o) => o.solar_date === '2026-07-23');
  assert.ok(occ2026, 'Giỗ 10/6 âm 2026 phải rơi vào 2026-07-23');
  assert.equal(occ2026.lunar_label, '10/6 âm');
});

test('Năm có tháng nhuận (2025 nhuận tháng 6) sinh đủ 13 lần mùng 1', () => {
  const event = {
    id: 'ev-cung-thang',
    kind: 'cung_thang',
    title: 'Cúng mùng 1, Rằm, cuối tháng',
    calendar: 'am',
    repeat: 'thang',
    with_tien_thuong: false,
  };
  // Từ 2025-01-29 (mùng 1 Tết Ất Tỵ) đến 2026-02-16 (hết năm Ất Tỵ)
  const occs = computeEventOccurrences(event, DEFAULT_SETTINGS, '2025-01-29', '2026-02-16');
  const mung1s = occs.filter((o) => o.lunar_label.startsWith('1/'));
  assert.equal(mung1s.length, 13, 'Năm nhuận phải có 13 lần mùng 1');
});

test('Giỗ có tiên thường sinh thêm 1 lần is_tien_thuong = true vào ngày hôm trước', () => {
  const event = {
    id: 'ev-cu-ong',
    kind: 'gio',
    title: 'Giỗ Cụ Ông',
    calendar: 'am',
    lunar_day: 12,
    lunar_month: 3,
    repeat: 'nam',
    with_tien_thuong: true,
  };
  const occs = computeEventOccurrences(event, DEFAULT_SETTINGS, '2026-01-01', '2026-12-31');
  // 12/3/2026 âm = 28/04/2026 dương, tiên thường = 27/04/2026
  const tienThuong = occs.find((o) => o.is_tien_thuong === true);
  const chinhGio = occs.find((o) => o.is_tien_thuong === false);
  assert.ok(tienThuong && chinhGio, 'Phải có cả tiên thường và chính giỗ');
  assert.equal(tienThuong.solar_date, '2026-04-27');
  assert.equal(chinhGio.solar_date, '2026-04-28');
});

test('Chép danh sách việc: bỏ tick, giữ note, giữ thứ tự', () => {
  const prevItems = [
    { text: 'Mua hoa cúc vàng', note: 'Tiệm cô Ba', done: true, sort: 0 },
    { text: 'Đặt gà luộc', note: 'Con trống', done: true, sort: 1 },
  ];
  const cloned = cloneChecklistItems(prevItems, 'gio', {
    gio: ['Hoa', 'Trái cây'],
  });
  assert.equal(cloned.length, 2);
  assert.equal(cloned[0].done, false);
  assert.equal(cloned[0].note, 'Tiệm cô Ba');
  assert.equal(cloned[1].done, false);
  assert.equal(cloned[1].note, 'Con trống');

  const fallback = cloneChecklistItems([], 'gio', {
    gio: ['Mua hoa cúc vàng', 'Nấu xôi'],
  });
  assert.equal(fallback.length, 2);
  assert.equal(fallback[0].text, 'Mua hoa cúc vàng');
  assert.equal(fallback[0].done, false);
});

test('Lời chúc: 60 ngày liên tiếp không lặp câu, Út không thấy yeu_thuong, đúng dịp lễ', () => {
  const greetings = [];
  for (let i = 1; i <= 75; i++) {
    greetings.push({
      id: `g-${i}`,
      kind: i <= 60 ? 'sang' : i <= 70 ? 'yeu_thuong' : 'mung1',
      content: `Câu số ${i}`,
      source: 'TPAI',
      approved: true,
    });
  }
  const shownHistory = [];
  const pickedIds = new Set();
  for (let d = 0; d < 60; d++) {
    const dt = new Date(Date.UTC(2026, 0, 1 + d));
    const dateStr = dt.toISOString().slice(0, 10);
    const chosen = pickDailyGreeting({
      greetings,
      shownHistory,
      memberId: 'ut-id',
      isReceiver: false,
      todayStr: dateStr,
      occasionKinds: [],
      isWeekend: false,
    });
    assert.ok(chosen, `Ngày ${dateStr} phải chọn được lời chúc`);
    assert.notEqual(chosen.kind, 'yeu_thuong', 'Út không bao giờ thấy loại yeu_thuong');
    assert.equal(pickedIds.has(chosen.id), false, `Không được lặp lại trong 60 ngày (lặp ${chosen.id})`);
    pickedIds.add(chosen.id);
    shownHistory.push({ greeting_id: chosen.id, shown_on: dateStr });
  }
});

test('Đếm ngày kỷ niệm cưới: 15/05/2005 đến 10/12/2026 là 21 năm 209 ngày', () => {
  const dur = calcCoupleDuration('2005-05-15', '2026-12-10');
  assert.equal(dur.years, 21);
  assert.equal(dur.days, 209);
});

test('Giữ đúng 1 lời chúc trong cùng một ngày, sang ngày hôm sau đổi câu khác', () => {
  const greetings = [
    { id: 'g-1', kind: 'sang', content: 'Câu 1', source: 'TPAI', approved: true },
    { id: 'g-2', kind: 'gia_dinh', content: 'Câu 2', source: 'TPAI', approved: true },
    { id: 'g-3', kind: 'suc_khoe', content: 'Câu 3', source: 'TPAI', approved: true },
  ];
  const shownHistory = [];

  const first = pickDailyGreeting({
    greetings,
    shownHistory,
    memberId: 'me-id',
    isReceiver: true,
    todayStr: '2026-12-10',
  });
  assert.ok(first);
  shownHistory.push({ greeting_id: first.id, shown_on: '2026-12-10' });

  const second = pickDailyGreeting({
    greetings,
    shownHistory,
    memberId: 'me-id',
    isReceiver: true,
    todayStr: '2026-12-10',
  });
  const third = pickDailyGreeting({
    greetings,
    shownHistory,
    memberId: 'me-id',
    isReceiver: true,
    todayStr: '2026-12-10',
  });

  assert.equal(second.id, first.id, 'Lần 2 cùng ngày phải giữ nguyên câu');
  assert.equal(third.id, first.id, 'Lần 3 cùng ngày phải giữ nguyên câu');

  const nextDay = pickDailyGreeting({
    greetings,
    shownHistory,
    memberId: 'me-id',
    isReceiver: true,
    todayStr: '2026-12-11',
  });
  assert.ok(nextDay);
  assert.notEqual(nextDay.id, first.id, 'Sang ngày hôm sau phải đổi câu khác');
});

test('Sự kiện một lần (mot_lan) và mốc sau khi mất (so_ngay) sinh đúng occurrence', () => {
  const oneTimeEv = {
    id: 'ev-mot-lan',
    kind: 'ky_niem',
    title: 'Đám cưới bạc',
    calendar: 'duong',
    repeat: 'mot_lan',
    one_time_date: '2030-05-15',
  };
  const occs1 = computeEventOccurrences(oneTimeEv, DEFAULT_SETTINGS, '2026-01-01', '2031-01-01');
  assert.equal(occs1.length, 1);
  assert.equal(occs1[0].solar_date, '2030-05-15');

  const deathMilestone = {
    id: 'ev-49-ngay',
    kind: 'moc_tang',
    title: 'Cúng 49 ngày',
    calendar: 'so_ngay',
    base_solar: '2026-03-01',
    day_offset: 49,
    repeat: 'mot_lan',
  };
  const occs2 = computeEventOccurrences(deathMilestone, DEFAULT_SETTINGS, '2026-01-01', '2027-01-01');
  assert.equal(occs2.length, 1);
  assert.equal(occs2[0].solar_date, '2026-04-18');
});

test('tenDipHienThi: ghi rõ tên từng dịp cúng hằng tháng (thường, Giêng, Chạp, nhuận)', () => {
  const monthlyEvent = {
    kind: 'cung_thang',
    title: 'Cúng mùng 1, Rằm, cuối tháng',
  };

  assert.equal(
    tenDipHienThi({ solar_date: '2026-12-23', lunar_label: '15/11 âm' }, monthlyEvent, DEFAULT_SETTINGS),
    'Rằm tháng 11'
  );
  assert.equal(
    tenDipHienThi(
      { solar_date: '2027-01-07', lunar_label: '30/11 âm (cuối tháng)' },
      monthlyEvent,
      DEFAULT_SETTINGS
    ),
    'Cúng cuối tháng 11'
  );
  assert.equal(
    tenDipHienThi({ solar_date: '2027-01-08', lunar_label: '1/12 âm' }, monthlyEvent, DEFAULT_SETTINGS),
    'Mùng 1 tháng Chạp'
  );

  // Năm 2025 nhuận tháng 6 -> Rằm tháng 6 nhuận (08/08/2025 dương)
  const leapOccs = computeEventOccurrences(
    { kind: 'cung_thang', calendar: 'am', repeat: 'thang' },
    DEFAULT_SETTINGS,
    '2025-07-01',
    '2025-09-01'
  );
  const ram6Nhuan = leapOccs.find((o) => o.lunar_label.includes('15/6 nhuận'));
  assert.ok(ram6Nhuan, 'Phải có Rằm tháng 6 nhuận năm 2025');
  assert.equal(tenDipHienThi(ram6Nhuan, monthlyEvent, DEFAULT_SETTINGS), 'Rằm tháng 6 nhuận');

  // Sự kiện loại khác giữ nguyên tên
  assert.equal(
    tenDipHienThi(
      { solar_date: '2026-12-11', lunar_label: '3/11 âm' },
      { kind: 'gio', title: 'Giỗ Cô 6' },
      DEFAULT_SETTINGS
    ),
    'Giỗ Cô 6'
  );
});

test('filterMonthlyOverlappingLe: Rằm tháng Giêng 2027 trùng lễ chỉ hiện 1 thẻ lễ', () => {
  const ramThangGieng2027 = computeEventOccurrences(
    { kind: 'le', calendar: 'am', repeat: 'nam', lunar_day: 15, lunar_month: 1 },
    DEFAULT_SETTINGS,
    '2027-01-01',
    '2027-04-01'
  )[0];
  assert.ok(ramThangGieng2027);

  const items = [
    {
      id: 'occ-cung-thang',
      kind: 'cung_thang',
      title: 'Cúng mùng 1, Rằm, cuối tháng',
      solar_date: ramThangGieng2027.solar_date,
      lunar_label: '15/1 âm',
    },
    {
      id: 'occ-le',
      kind: 'le',
      title: 'Rằm tháng Giêng',
      solar_date: ramThangGieng2027.solar_date,
      lunar_label: '15/1 âm',
    },
    {
      id: 'occ-khac',
      kind: 'cung_thang',
      title: 'Cúng mùng 1, Rằm, cuối tháng',
      solar_date: '2027-01-08',
      lunar_label: '1/12 âm',
    },
  ];

  const filtered = filterMonthlyOverlappingLe(items);
  assert.equal(filtered.length, 2);
  assert.equal(filtered.some((i) => i.id === 'occ-cung-thang'), false);
  assert.equal(filtered.some((i) => i.id === 'occ-le'), true);
  assert.equal(filtered.some((i) => i.id === 'occ-khac'), true);
});
