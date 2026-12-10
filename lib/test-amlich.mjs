// Kiểm bộ tính âm lịch. Chạy: node test-amlich.mjs  (phải ra "TẤT CẢ ĐẠT")
import {
  solarToLunar, lunarToSolar, jdFromDate, jdToDate, leapMonthOf, lunarMonthLength,
  yearlyLunarDate, monthlyRituals, tietKhiStart, canChiYear, ages, daysAfterDeath,
} from './amlich.mjs';

let pass = 0, fail = 0;
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  ok ? pass++ : fail++;
  console.log(`${ok ? 'ĐẠT ' : 'SAI '} ${name}${ok ? '' : `  -> ra ${JSON.stringify(got)}, đúng phải là ${JSON.stringify(want)}`}`);
};
const s = (d, m, y) => ({ day: d, month: m, year: y });

// 1. Tết Nguyên đán (mùng 1 tháng Giêng) theo lịch Việt Nam
eq('Tết 1985 (VN khác Trung Quốc)', lunarToSolar(1, 1, 1985), s(21, 1, 1985));
eq('Tết 2007 (VN khác Trung Quốc)', lunarToSolar(1, 1, 2007), s(17, 2, 2007));
eq('Tết 2023', lunarToSolar(1, 1, 2023), s(22, 1, 2023));
eq('Tết 2025', lunarToSolar(1, 1, 2025), s(29, 1, 2025));
eq('Tết 2026 Bính Ngọ', lunarToSolar(1, 1, 2026), s(17, 2, 2026));
eq('Tết 2027 Đinh Mùi', lunarToSolar(1, 1, 2027), s(6, 2, 2027));
// Đối chứng: tính theo giờ Trung Quốc (+8) thì Tết 1985 ra 20/02 -> vì sao không dùng thư viện Trung Quốc
eq('Đối chứng múi giờ +8: Tết 1985', lunarToSolar(1, 1, 1985, false, 8), s(20, 2, 1985));

// 2. Dương -> Âm
eq('01/01/2000 = 25/11 Kỷ Mão', solarToLunar(1, 1, 2000), { day: 25, month: 11, year: 1999, leap: false });

// 3. Tháng nhuận
eq('Năm 2020 nhuận tháng 4', leapMonthOf(2020), 4);
eq('Năm 2023 nhuận tháng 2', leapMonthOf(2023), 2);
eq('Năm 2025 nhuận tháng 6', leapMonthOf(2025), 6);
eq('Tháng nhuận không có thì trả null', lunarToSolar(1, 3, 2025, true), null);

// 4. Đi vòng Dương -> Âm -> Dương cho mọi ngày 1900-2100
let roundFail = 0, days = 0;
for (let jd = jdFromDate(1, 1, 1900); jd <= jdFromDate(31, 12, 2100); jd++) {
  const [d, m, y] = jdToDate(jd);
  const l = solarToLunar(d, m, y);
  const back = lunarToSolar(l.day, l.month, l.year, l.leap);
  days++;
  if (!back || back.day !== d || back.month !== m || back.year !== y) { roundFail++; if (roundFail < 5) console.log('  lệch', d, m, y, l, back); }
}
eq(`Đi vòng ${days} ngày (1900-2100) không lệch ngày nào`, roundFail, 0);

// 5. Độ dài tháng luôn 29 hoặc 30, tổng số ngày khớp
let badLen = 0;
for (let y = 1900; y <= 2100; y++) for (let m = 1; m <= 12; m++) { const n = lunarMonthLength(m, y); if (n !== 29 && n !== 30) badLen++; }
eq('Mọi tháng âm 1900-2100 dài 29 hoặc 30 ngày', badLen, 0);

// 6. Cúng hằng tháng: năm 2025 có 13 tháng -> 39 ngày cúng; cuối tháng là 29 hoặc 30
const r25 = monthlyRituals(2025);
eq('Năm 2025 (có nhuận) ra 39 ngày cúng', r25.length, 39);
eq('Ngày cuối tháng luôn là ngày trước mùng 1 tháng sau', r25.filter(x => x.kind === 'cuoi_thang').every((x, i, arr) => {
  const nextMung1 = r25.filter(y => y.kind === 'mung1')[i + 1];
  if (!nextMung1) return true;
  return jdFromDate(nextMung1.solar.day, nextMung1.solar.month, nextMung1.solar.year) - jdFromDate(x.solar.day, x.solar.month, x.solar.year) === 1;
}), true);

// 7. Giỗ ngày 30: năm tháng thiếu thì dời 29 (mặc định) hoặc mùng 1 tháng sau
let found = null;
for (let y = 2027; y <= 2040 && !found; y++) for (let m = 1; m <= 12 && !found; m++) if (lunarMonthLength(m, y) === 29) found = { y, m };
const g29 = yearlyLunarDate(30, found.m, found.y);
eq(`Giỗ 30/${found.m} năm ${found.y} (tháng thiếu) dời ngày 29`, [g29.lunar.day, g29.adjusted], [29, true]);
const g1 = yearlyLunarDate(30, found.m, found.y, { day30Policy: 'mung_1_sau' });
eq('Cách "mùng 1 tháng sau" ra đúng mùng 1', g1.lunar.day, 1);
// Người mất tháng nhuận (vd 10/6 nhuận 2025): hằng năm làm tháng 6 thường
eq('Giỗ người mất tháng 6 nhuận -> làm 10/6 thường năm 2026', yearlyLunarDate(10, 6, 2026).solar, lunarToSolar(10, 6, 2026, false));

// 8. Tiết Thanh minh (tảo mộ) tính theo mặt trời, không theo ngày âm
eq('Thanh minh 2025', tietKhiStart(1, 2025), s(4, 4, 2025));
eq('Thanh minh 2026', tietKhiStart(1, 2026), s(5, 4, 2026));

// 9. Năm can chi, tuổi
eq('2026 = Bính Ngọ', canChiYear(2026), 'Bính Ngọ');
eq('2027 = Đinh Mùi', canChiYear(2027), 'Đinh Mùi');
eq('Sinh 20/03/1956, hôm nay 10/12/2026: 70 tuổi tây, 71 tuổi mụ', ages(s(20, 3, 1956), s(10, 12, 2026)), { tuoiTay: 70, tuoiMu: 71 });
eq('Mất 01/03/2026 -> 49 ngày (tính cả ngày mất) = 18/04/2026', daysAfterDeath(s(1, 3, 2026), 49), s(18, 4, 2026));

console.log(`\n${fail === 0 ? 'TẤT CẢ ĐẠT' : 'CÓ LỖI'}: ${pass} đạt, ${fail} sai`);
process.exit(fail ? 1 : 0);
