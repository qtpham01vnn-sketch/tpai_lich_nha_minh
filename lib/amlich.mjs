// amlich.mjs - Bộ tính Âm lịch Việt Nam (múi giờ +7) cho app Lịch Nhà Mình.
// Thuật toán thiên văn của Hồ Ngọc Đức (https://www.informatik.uni-leipzig.de/~duc/amlich/).
// KHÔNG dùng thư viện âm lịch Trung Quốc (GMT+8): lệch ngày ở một số năm (vd Tết 1985, 2007).
// Đã kiểm bằng test-amlich.mjs (chạy: node test-amlich.mjs). Không sửa phần lõi nếu chưa chạy lại test.

export const TZ_VN = 7;
const PI = Math.PI;
const INT = Math.floor;

// ---------- LÕI THIÊN VĂN (giữ nguyên theo Hồ Ngọc Đức) ----------
export function jdFromDate(dd, mm, yy) {
  const a = INT((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
  if (jd < 2299161) jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
  return jd;
}

export function jdToDate(jd) {
  let a, b, c;
  if (jd > 2299160) { a = jd + 32044; b = INT((4 * a + 3) / 146097); c = a - INT((b * 146097) / 4); }
  else { b = 0; c = jd + 32082; }
  const d = INT((4 * c + 3) / 1461);
  const e = c - INT((1461 * d) / 4);
  const m = INT((5 * e + 2) / 153);
  const day = e - INT((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * INT(m / 10);
  const year = b * 100 + d - 4800 + INT(m / 10);
  return [day, month, year];
}

function newMoon(k) {
  const T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = PI / 180;
  let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
  C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  const deltat = T < -11
    ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
    : -0.000278 + 0.000265 * T + 0.000262 * T2;
  return Jd1 + C1 - deltat;
}

function sunLongitudeRad(jdn) {
  const T = (jdn - 2451545.0) / 36525, T2 = T * T, dr = PI / 180;
  const M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
  let L = (L0 + DL) * dr;
  L = L - PI * 2 * INT(L / (PI * 2));
  return L;
}

const getSunLongitude = (dayNumber, tz) => INT(sunLongitudeRad(dayNumber - 0.5 - tz / 24) / PI * 6);
const getNewMoonDay = (k, tz) => INT(newMoon(k) + 0.5 + tz / 24);

function getLunarMonth11(yy, tz) {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = INT(off / 29.530588853);
  let nm = getNewMoonDay(k, tz);
  if (getSunLongitude(nm, tz) >= 9) nm = getNewMoonDay(k - 1, tz);
  return nm;
}

function getLeapMonthOffset(a11, tz) {
  const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last, i = 1;
  let arc = getSunLongitude(getNewMoonDay(k + i, tz), tz);
  do { last = arc; i++; arc = getSunLongitude(getNewMoonDay(k + i, tz), tz); } while (arc !== last && i < 14);
  return i - 1;
}

/** Dương -> Âm. Trả { day, month, year, leap } (leap = true nếu tháng nhuận). */
export function solarToLunar(dd, mm, yy, tz = TZ_VN) {
  const dayNumber = jdFromDate(dd, mm, yy);
  const k = INT((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = getNewMoonDay(k + 1, tz);
  if (monthStart > dayNumber) monthStart = getNewMoonDay(k, tz);
  let a11 = getLunarMonth11(yy, tz), b11 = a11, lunarYear;
  if (a11 >= monthStart) { lunarYear = yy; a11 = getLunarMonth11(yy - 1, tz); }
  else { lunarYear = yy + 1; b11 = getLunarMonth11(yy + 1, tz); }
  const lunarDay = dayNumber - monthStart + 1;
  const diff = INT((monthStart - a11) / 29);
  let leap = false, lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    const leapDiff = getLeapMonthOffset(a11, tz);
    if (diff >= leapDiff) { lunarMonth = diff + 10; if (diff === leapDiff) leap = true; }
  }
  if (lunarMonth > 12) lunarMonth -= 12;
  if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;
  return { day: lunarDay, month: lunarMonth, year: lunarYear, leap };
}

/** Âm -> Dương. Trả { day, month, year } hoặc null nếu ngày âm không tồn tại (vd tháng nhuận không có). */
export function lunarToSolar(lDay, lMonth, lYear, leap = false, tz = TZ_VN) {
  let a11, b11;
  if (lMonth < 11) { a11 = getLunarMonth11(lYear - 1, tz); b11 = getLunarMonth11(lYear, tz); }
  else { a11 = getLunarMonth11(lYear, tz); b11 = getLunarMonth11(lYear + 1, tz); }
  const k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853);
  let off = lMonth - 11;
  if (off < 0) off += 12;
  if (b11 - a11 > 365) {
    const leapOff = getLeapMonthOffset(a11, tz);
    let leapMonth = leapOff - 2;
    if (leapMonth < 0) leapMonth += 12;
    if (leap && lMonth !== leapMonth) return null;
    if (leap || off >= leapOff) off += 1;
  } else if (leap) return null;
  const monthStart = getNewMoonDay(k + off, tz);
  const [d, m, y] = jdToDate(monthStart + lDay - 1);
  return { day: d, month: m, year: y };
}

// ---------- TIỆN ÍCH CHO APP ----------
const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
/** Tên năm âm: 2026 -> "Bính Ngọ". */
export const canChiYear = (lunarYear) => `${CAN[(lunarYear + 6) % 10]} ${CHI[(lunarYear + 8) % 12]}`;

const toJd = (s) => jdFromDate(s.day, s.month, s.year);
const fromJd = (jd) => { const [day, month, year] = jdToDate(jd); return { day, month, year }; };
export const addDays = (s, n) => fromJd(toJd(s) + n);

/** Số ngày của một tháng âm (29 = tháng thiếu, 30 = tháng đủ). Trả null nếu tháng không tồn tại. */
export function lunarMonthLength(lMonth, lYear, leap = false) {
  const start = lunarToSolar(1, lMonth, lYear, leap);
  if (!start) return null;
  const d30 = solarToLunar(...Object.values(addDays(start, 29)));
  return d30.day === 30 ? 30 : 29;
}

/** Tháng nhuận của năm âm (1-12) hoặc 0 nếu không có. */
export function leapMonthOf(lYear) {
  for (let m = 1; m <= 12; m++) if (lunarToSolar(1, m, lYear, true)) return m;
  return 0;
}

/** Danh sách tháng âm của một năm theo thứ tự, gồm cả tháng nhuận: [{month, leap}] */
export function lunarMonthsOf(lYear) {
  const leapM = leapMonthOf(lYear), list = [];
  for (let m = 1; m <= 12; m++) { list.push({ month: m, leap: false }); if (m === leapM) list.push({ month: m, leap: true }); }
  return list;
}

/**
 * Ngày lặp theo năm âm (giỗ, sinh nhật âm, lễ cố định).
 * Quy tắc mặc định (cài được theo từng nhà):
 *  - leapPolicy 'thang_thuong': sự kiện gốc ở tháng nhuận thì hằng năm làm vào tháng thường cùng số.
 *  - day30Policy 'ngay_29': ngày 30 mà năm đó tháng thiếu thì làm ngày 29; 'mung_1_sau' = mùng 1 tháng sau.
 * Trả { solar, lunar } hoặc null.
 */
export function yearlyLunarDate(lDay, lMonth, targetLunarYear, opts = {}) {
  const { day30Policy = 'ngay_29' } = opts; // leapPolicy hiện chỉ có 'thang_thuong'
  const len = lunarMonthLength(lMonth, targetLunarYear, false);
  let d = lDay;
  if (lDay === 30 && len === 29) {
    if (day30Policy === 'mung_1_sau') {
      const s = addDays(lunarToSolar(29, lMonth, targetLunarYear, false), 1);
      return { solar: s, lunar: solarToLunar(s.day, s.month, s.year), adjusted: true };
    }
    d = 29;
  }
  const solar = lunarToSolar(d, lMonth, targetLunarYear, false);
  return { solar, lunar: { day: d, month: lMonth, year: targetLunarYear, leap: false }, adjusted: d !== lDay };
}

/**
 * Các ngày cúng hằng tháng của một năm âm: mùng 1, rằm (14 hoặc 15), cuối tháng (29 hoặc 30).
 * Gồm cả tháng nhuận. Trả [{ kind: 'mung1'|'ram'|'cuoi_thang', lunar, solar }]
 */
export function monthlyRituals(lYear, opts = {}) {
  const { ramDay = 15, kinds = ['mung1', 'ram', 'cuoi_thang'] } = opts;
  const out = [];
  for (const { month, leap } of lunarMonthsOf(lYear)) {
    const len = lunarMonthLength(month, lYear, leap);
    const add = (kind, day) => { if (kinds.includes(kind)) out.push({ kind, lunar: { day, month, year: lYear, leap }, solar: lunarToSolar(day, month, lYear, leap), monthLength: len }); };
    add('mung1', 1); add('ram', ramDay); add('cuoi_thang', len);
  }
  return out;
}

/** Tiết khí (24 tiết, mỗi tiết 15 độ). Chỉ số 0 = Xuân phân, 1 = Thanh minh, ... */
export const TIET_KHI = ['Xuân phân', 'Thanh minh', 'Cốc vũ', 'Lập hạ', 'Tiểu mãn', 'Mang chủng', 'Hạ chí', 'Tiểu thử', 'Đại thử', 'Lập thu', 'Xử thử', 'Bạch lộ', 'Thu phân', 'Hàn lộ', 'Sương giáng', 'Lập đông', 'Tiểu tuyết', 'Đại tuyết', 'Đông chí', 'Tiểu hàn', 'Đại hàn', 'Lập xuân', 'Vũ thủy', 'Kinh trập'];
const termIndexEndOfDay = (jd, tz) => INT(sunLongitudeRad(jd + 0.5 - tz / 24) / PI * 12);

/** Ngày dương bắt đầu tiết khí (vd tietKhiStart(1, 2026) = Thanh minh 2026). */
export function tietKhiStart(termIndex, solarYear, tz = TZ_VN) {
  let jd = jdFromDate(1, 1, solarYear);
  const end = jdFromDate(31, 12, solarYear);
  for (; jd <= end; jd++) {
    if (termIndexEndOfDay(jd, tz) === termIndex && termIndexEndOfDay(jd - 1, tz) !== termIndex) return fromJd(jd);
  }
  return null;
}

/** Tuổi: tuổi tây theo ngày sinh dương, tuổi mụ theo năm âm (+1). */
export function ages(birthSolar, todaySolar) {
  let tay = todaySolar.year - birthSolar.year;
  if (todaySolar.month < birthSolar.month || (todaySolar.month === birthSolar.month && todaySolar.day < birthSolar.day)) tay--;
  const lb = solarToLunar(birthSolar.day, birthSolar.month, birthSolar.year).year;
  const lt = solarToLunar(todaySolar.day, todaySolar.month, todaySolar.year).year;
  return { tuoiTay: tay, tuoiMu: lt - lb + 1 };
}

/**
 * Mốc sau khi mất tính theo số ngày (cúng 7 ngày, 49, 100).
 * countDeathDay = true: tính cả ngày mất là ngày thứ 1 (cách phổ biến) -> ngày thứ N = ngày mất + N - 1.
 * [CẦN THẦY XÁC NHẬN cách tính của gia đình trước khi dùng thật.]
 */
export function daysAfterDeath(deathSolar, n, countDeathDay = true) {
  return addDays(deathSolar, countDeathDay ? n - 1 : n);
}

// ---------- CAN CHI, TIẾT KHÍ, HOÀNG ĐẠO (cho Lịch Vạn Niên) ----------
export { CAN, CHI };

/** Can Chi của ngày dương: (jd + 9) % 10, (jd + 1) % 12. */
export function canChiDay(dd, mm, yy) {
  const jd = jdFromDate(dd, mm, yy);
  return `${CAN[(jd + 9) % 10]} ${CHI[(jd + 1) % 12]}`;
}

export function getDayCanChiIndex(dd, mm, yy) {
  const jd = jdFromDate(dd, mm, yy);
  return { can: (jd + 9) % 10, chi: (jd + 1) % 12 };
}

/** Can Chi của tháng âm (Ngũ Hổ Độn): tháng 1 = Dần. */
export function canChiMonth(lunarMonth, lunarYear) {
  const can = (lunarYear * 12 + lunarMonth + 3) % 10;
  const chi = (lunarMonth + 1) % 12;
  return `${CAN[can]} ${CHI[chi]}`;
}

/** Tiết khí hiện tại của ngày dương (0..23 -> tên trong TIET_KHI). */
export function getTietKhi(dd, mm, yy, tz = TZ_VN) {
  const jd = jdFromDate(dd, mm, yy);
  const idx = termIndexEndOfDay(jd, tz);
  return TIET_KHI[((idx % 24) + 24) % 24];
}

// Bảng khởi Thanh Long Hoàng Đạo theo tháng âm (1..12 -> nhóm 6 chi Hoàng Đạo)
const HOANG_DAO_BY_MONTH = {
  1: [0, 1, 4, 5, 7, 10], 7: [0, 1, 4, 5, 7, 10],
  2: [2, 3, 6, 7, 9, 0],  8: [2, 3, 6, 7, 9, 0],
  3: [4, 5, 8, 9, 11, 2], 9: [4, 5, 8, 9, 11, 2],
  4: [6, 7, 10, 11, 1, 4], 10: [6, 7, 10, 11, 1, 4],
  5: [8, 9, 0, 1, 3, 6],  11: [8, 9, 0, 1, 3, 6],
  6: [10, 11, 2, 3, 5, 8], 12: [10, 11, 2, 3, 5, 8],
};

/** Ngày Hoàng Đạo (true) hay Hắc Đạo (false). */
export function isHoangDaoDay(dd, mm, yy) {
  const lunar = solarToLunar(dd, mm, yy);
  const { chi } = getDayCanChiIndex(dd, mm, yy);
  const list = HOANG_DAO_BY_MONTH[lunar.month] || [];
  return list.includes(chi);
}

// Giờ Hoàng Đạo theo Chi ngày (Tý=0..Hợi=11)
const HOANG_DAO_HOURS = {
  0: [0, 1, 3, 6, 8, 9],   6: [0, 1, 3, 6, 8, 9],
  1: [2, 3, 5, 8, 10, 11], 7: [2, 3, 5, 8, 10, 11],
  2: [0, 1, 4, 5, 7, 10],  8: [0, 1, 4, 5, 7, 10],
  3: [0, 2, 3, 6, 7, 9],   9: [0, 2, 3, 6, 7, 9],
  4: [2, 4, 5, 8, 9, 11],  10: [2, 4, 5, 8, 9, 11],
  5: [1, 4, 6, 7, 10, 11], 11: [1, 4, 6, 7, 10, 11],
};

/** Danh sách tên Chi các giờ Hoàng Đạo trong ngày. */
export function getHoangDaoHours(dd, mm, yy) {
  const { chi } = getDayCanChiIndex(dd, mm, yy);
  const list = HOANG_DAO_HOURS[chi] || [];
  return list.map((idx) => CHI[idx]);
}
