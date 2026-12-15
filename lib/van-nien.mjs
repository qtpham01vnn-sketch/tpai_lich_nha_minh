// van-nien.mjs - Thông tin Lịch Vạn Niên (12 Trực, Ngũ hành Nạp Âm, Xem ngày hợp tuổi).
import {
  CAN,
  CHI,
  solarToLunar,
  canChiYear,
  canChiDay,
  canChiMonth,
  getDayCanChiIndex,
  getTietKhi,
  isHoangDaoDay,
  getHoangDaoHours,
} from './amlich.mjs';

export const GIO_KHUNG = {
  'Tý': '23:00 - 01:00',
  'Sửu': '01:00 - 03:00',
  'Dần': '03:00 - 05:00',
  'Mão': '05:00 - 07:00',
  'Thìn': '07:00 - 09:00',
  'Tỵ': '09:00 - 11:00',
  'Ngọ': '11:00 - 13:00',
  'Mùi': '13:00 - 15:00',
  'Thân': '15:00 - 17:00',
  'Dậu': '17:00 - 19:00',
  'Tuất': '19:00 - 21:00',
  'Hợi': '21:00 - 23:00',
};

// 30 cặp Nạp Âm (60 Hoa Giáp chia theo cặp liên tiếp)
const NAP_AM_PAIRS = [
  ['Hải Trung Kim', 'Kim'], ['Lư Trung Hỏa', 'Hỏa'], ['Đại Lâm Mộc', 'Mộc'],
  ['Lộ Bàng Thổ', 'Thổ'], ['Kiếm Phong Kim', 'Kim'], ['Sơn Đầu Hỏa', 'Hỏa'],
  ['Giản Hạ Thủy', 'Thủy'], ['Thành Đầu Thổ', 'Thổ'], ['Bạch Lạp Kim', 'Kim'],
  ['Dương Liễu Mộc', 'Mộc'], ['Tuyền Trung Thủy', 'Thủy'], ['Ốc Thượng Thổ', 'Thổ'],
  ['Tích Lịch Hỏa', 'Hỏa'], ['Tùng Bách Mộc', 'Mộc'], ['Trường Lưu Thủy', 'Thủy'],
  ['Sa Trung Kim', 'Kim'], ['Sơn Hạ Hỏa', 'Hỏa'], ['Bình Địa Mộc', 'Mộc'],
  ['Bích Thượng Thổ', 'Thổ'], ['Kim Bạch Kim', 'Kim'], ['Phú Đăng Hỏa', 'Hỏa'],
  ['Thiên Hà Thủy', 'Thủy'], ['Đại Trạch Thổ', 'Thổ'], ['Thoa Xuyến Kim', 'Kim'],
  ['Tang Đố Mộc', 'Mộc'], ['Đại Khê Thủy', 'Thủy'], ['Sa Trung Thổ', 'Thổ'],
  ['Thiên Thượng Hỏa', 'Hỏa'], ['Thạch Lựu Mộc', 'Mộc'], ['Đại Hải Thủy', 'Thủy'],
];

const NAP_AM_MAP = new Map();
for (let i = 0; i < 60; i++) {
  const cc = `${CAN[i % 10]} ${CHI[i % 12]}`;
  const [name, element] = NAP_AM_PAIRS[Math.floor(i / 2)];
  NAP_AM_MAP.set(cc, { name, element });
}

export function getNapAm(canChiStr) {
  return NAP_AM_MAP.get(canChiStr) || { name: 'Không rõ', element: 'Thổ' };
}

// 12 Trực (Kiến Trừ Thập Nhị Khách)
export const TRUC_LIST = [
  {
    name: 'Kiến',
    quality: 'trung_binh',
    goodFor: 'Xuất hành, nhậm chức, cầu tài, giao dịch',
    avoid: 'Động thổ, đào giếng, an táng',
  },
  {
    name: 'Trừ',
    quality: 'tot',
    goodFor: 'Cúng tế, giải hạn, dọn dẹp nhà cửa, chữa bệnh',
    avoid: 'Cưới hỏi, đi xa dài ngày',
  },
  {
    name: 'Mãn',
    quality: 'tot',
    goodFor: 'Cầu phúc, cúng bái, khai trương, mở kho, ký kết',
    avoid: 'Kiện tụng, uống thuốc mới',
  },
  {
    name: 'Bình',
    quality: 'trung_binh',
    goodFor: 'Sửa chữa nhỏ, san nền, tu tạo gia trạch',
    avoid: 'Khởi công lớn, tranh chấp',
  },
  {
    name: 'Định',
    quality: 'tot',
    goodFor: 'Cưới hỏi, đính hôn, nhập trạch, giao dịch, ký hợp đồng',
    avoid: 'Kiện tụng, xuất hành đi xa',
  },
  {
    name: 'Chấp',
    quality: 'trung_binh',
    goodFor: 'Xây dựng, sửa sang, tuyển dụng, lập khế ước',
    avoid: 'Chuyển nhà, xuất tiền lớn',
  },
  {
    name: 'Phá',
    quality: 'xau',
    goodFor: 'Phá dỡ công trình cũ, cắt bỏ việc dở dang',
    avoid: 'Cưới hỏi, khai trương, ký kết, nhập trạch',
  },
  {
    name: 'Nguy',
    quality: 'xau',
    goodFor: 'Cúng tế cầu an, làm việc nhẹ trong nhà',
    avoid: 'Leo cao, đi sông nước, khởi công lớn',
  },
  {
    name: 'Thành',
    quality: 'tot',
    goodFor: 'Khai trương, cưới hỏi, nhập trạch, cầu tài, học hành',
    avoid: 'Kiện tụng, tranh chấp',
  },
  {
    name: 'Thu',
    quality: 'trung_binh',
    goodFor: 'Thu hoạch, thu nợ, cất giữ tài sản, sửa kho',
    avoid: 'Khởi công, tang lễ',
  },
  {
    name: 'Khai',
    quality: 'tot',
    goodFor: 'Khai trương, mở hàng, xuất hành, nhập học, động thổ',
    avoid: 'An táng, việc u buồn',
  },
  {
    name: 'Bế',
    quality: 'xau',
    goodFor: 'Đắp đê, xây tường rào, lấp hố, nghỉ ngơi',
    avoid: 'Khai trương, xuất hành, cưới hỏi, mở rộng kinh doanh',
  },
];

export function getDayTruc(dd, mm, yy) {
  const lunar = solarToLunar(dd, mm, yy);
  const monthChi = (lunar.month + 1) % 12;
  const { chi: dayChi } = getDayCanChiIndex(dd, mm, yy);
  const idx = (dayChi - monthChi + 12) % 12;
  return TRUC_LIST[idx];
}

// Quan hệ Ngũ hành: A sinh B
const NGU_HANH_SINH = {
  'Mộc': 'Hỏa',
  'Hỏa': 'Thổ',
  'Thổ': 'Kim',
  'Kim': 'Thủy',
  'Thủy': 'Mộc',
};
const NGU_HANH_KHAC = {
  'Mộc': 'Thổ',
  'Thổ': 'Thủy',
  'Thủy': 'Hỏa',
  'Hỏa': 'Kim',
  'Kim': 'Mộc',
};

const TAM_HOP_GROUPS = [
  [8, 0, 4],  // Thân - Tý - Thìn
  [5, 9, 1],  // Tỵ - Dậu - Sửu
  [2, 6, 10], // Dần - Ngọ - Tuất
  [11, 3, 7], // Hợi - Mão - Mùi
];
const LUC_HOP_PAIRS = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
const LUC_XUNG_PAIRS = [[0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11]];
const LUC_HAI_PAIRS = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];
const TU_HANH_XUNG = [
  [0, 6, 3, 9],  // Tý Ngọ Mão Dậu
  [2, 8, 5, 11], // Dần Thân Tỵ Hợi
  [4, 10, 1, 7], // Thìn Tuất Sửu Mùi
];
const CAN_HOP_PAIRS = [[0, 5], [1, 6], [2, 7], [3, 8], [4, 9]]; // Giáp-Kỷ, Ất-Canh...

const HUONG_XUAT_HANH = {
  0: { hyThan: 'Đông Bắc', taiThan: 'Đông Nam' },
  5: { hyThan: 'Đông Bắc', taiThan: 'Đông Nam' },
  1: { hyThan: 'Tây Bắc', taiThan: 'Đông Nam' },
  6: { hyThan: 'Tây Bắc', taiThan: 'Đông Nam' },
  2: { hyThan: 'Tây Nam', taiThan: 'Chính Đông' },
  7: { hyThan: 'Tây Nam', taiThan: 'Chính Đông' },
  3: { hyThan: 'Chính Nam', taiThan: 'Chính Đông' },
  8: { hyThan: 'Chính Nam', taiThan: 'Chính Đông' },
  4: { hyThan: 'Đông Nam', taiThan: 'Chính Bắc' },
  9: { hyThan: 'Đông Nam', taiThan: 'Chính Bắc' },
};

export const PURPOSES = [
  { id: 'chung', label: 'Xem chung', goodTruc: [], badTruc: [] },
  { id: 'cung_te', label: 'Cúng tế / Cầu an', goodTruc: ['Trừ', 'Mãn', 'Định', 'Thành', 'Nguy'], badTruc: ['Phá'] },
  { id: 'xuat_hanh', label: 'Xuất hành / Đi xa', goodTruc: ['Kiến', 'Thành', 'Khai'], badTruc: ['Phá', 'Nguy', 'Bế'] },
  { id: 'khai_truong', label: 'Khai trương / Ký kết', goodTruc: ['Mãn', 'Định', 'Thành', 'Khai'], badTruc: ['Phá', 'Nguy', 'Bế'] },
  { id: 'cuoi_hoi', label: 'Cưới hỏi', goodTruc: ['Định', 'Thành', 'Khai'], badTruc: ['Phá', 'Nguy', 'Bế'] },
  { id: 'dong_tho', label: 'Nhập trạch / Sửa nhà', goodTruc: ['Định', 'Chấp', 'Thành', 'Khai'], badTruc: ['Phá', 'Nguy'] },
];

const hasPair = (pairs, a, b) =>
  pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** Trả về toàn bộ thông tin Lịch Vạn Niên cho một ngày dương. */
export function getDayVanNien(dd, mm, yy) {
  const lunar = solarToLunar(dd, mm, yy);
  const { can: dayCan } = getDayCanChiIndex(dd, mm, yy);
  const dayCC = canChiDay(dd, mm, yy);
  const monthCC = canChiMonth(lunar.month, lunar.year);
  const yearCC = canChiYear(lunar.year);
  const tietKhi = getTietKhi(dd, mm, yy);
  const hoangDao = isHoangDaoDay(dd, mm, yy);
  const hours = getHoangDaoHours(dd, mm, yy);
  const truc = getDayTruc(dd, mm, yy);
  const napAm = getNapAm(dayCC);
  const huongXuatHanh = HUONG_XUAT_HANH[dayCan] || { hyThan: 'Đông Nam', taiThan: 'Chính Đông' };

  return {
    lunar,
    dayCanChi: dayCC,
    monthCanChi: monthCC,
    yearCanChi: yearCC,
    tietKhi,
    isHoangDao: hoangDao,
    hoangDaoLabel: hoangDao ? 'Hoàng Đạo' : 'Hắc Đạo',
    hoangDaoHours: hours,
    hoangDaoHoursFull: hours.map((h) => ({ chi: h, time: GIO_KHUNG[h] || '' })),
    truc,
    napAm,
    huongXuatHanh,
  };
}

/** Đánh giá độ hợp/xung của ngày (dd/mm/yyyy) đối với tuổi năm sinh (birthYear) và mục đích việc. */
export function evaluateDayForAge(dd, mm, yy, birthYear, purposeId = 'chung') {
  const info = getDayVanNien(dd, mm, yy);
  const { can: dayCan, chi: dayChi } = getDayCanChiIndex(dd, mm, yy);

  const ageCan = (birthYear + 6) % 10;
  const ageChi = (birthYear + 8) % 12;
  const ageCanChi = canChiYear(birthYear);
  const ageNapAm = getNapAm(ageCanChi);

  let score = 6; // điểm nền
  const reasons = [];

  // 1. Địa Chi (quan trọng nhất)
  if (ageChi === dayChi) {
    reasons.push({ text: `Chi ngày (${CHI[dayChi]}) trùng tuổi (${CHI[ageChi]}) - Bình hòa`, tone: 'neutral' });
  } else if (TAM_HOP_GROUPS.some((g) => g.includes(ageChi) && g.includes(dayChi))) {
    score += 2;
    reasons.push({ text: `Tam hợp: Tuổi ${CHI[ageChi]} hợp ngày ${CHI[dayChi]} (rất thuận lợi)`, tone: 'good' });
  } else if (hasPair(LUC_HOP_PAIRS, ageChi, dayChi)) {
    score += 2;
    reasons.push({ text: `Lục hợp: Tuổi ${CHI[ageChi]} nhị hợp ngày ${CHI[dayChi]} (cát lợi)`, tone: 'good' });
  } else if (hasPair(LUC_XUNG_PAIRS, ageChi, dayChi)) {
    score -= 3;
    reasons.push({ text: `Lục xung: Tuổi ${CHI[ageChi]} xung trực tiếp ngày ${CHI[dayChi]} (nên tránh việc lớn)`, tone: 'bad' });
  } else if (TU_HANH_XUNG.some((g) => g.includes(ageChi) && g.includes(dayChi))) {
    score -= 1;
    reasons.push({ text: `Tứ hành xung nhẹ giữa ${CHI[ageChi]} và ${CHI[dayChi]}`, tone: 'bad' });
  } else if (hasPair(LUC_HAI_PAIRS, ageChi, dayChi)) {
    score -= 1;
    reasons.push({ text: `Lục hại: ${CHI[ageChi]} hại ${CHI[dayChi]} (cẩn trọng lời nói, giấy tờ)`, tone: 'bad' });
  }

  // 2. Thiên Can
  if (hasPair(CAN_HOP_PAIRS, ageCan, dayCan)) {
    score += 1;
    reasons.push({ text: `Thiên Can hợp: ${CAN[ageCan]} hợp ${CAN[dayCan]}`, tone: 'good' });
  } else if ((ageCan + 6) % 10 === dayCan || (dayCan + 6) % 10 === ageCan) {
    score -= 1;
    reasons.push({ text: `Thiên Can khắc: ${CAN[ageCan]} và ${CAN[dayCan]}`, tone: 'bad' });
  }

  // 3. Ngũ hành Nạp Âm
  const dEl = info.napAm.element;
  const aEl = ageNapAm.element;
  if (NGU_HANH_SINH[dEl] === aEl) {
    score += 2;
    reasons.push({ text: `Ngũ hành ngày (${dEl}) tương sinh cho mệnh (${aEl})`, tone: 'good' });
  } else if (NGU_HANH_SINH[aEl] === dEl) {
    score += 1;
    reasons.push({ text: `Mệnh (${aEl}) sinh xuất cho ngày (${dEl}) - Tạm ổn`, tone: 'neutral' });
  } else if (dEl === aEl) {
    score += 1;
    reasons.push({ text: `Ngũ hành ngày và mệnh cùng hành ${aEl} (Bình hòa)`, tone: 'good' });
  } else if (NGU_HANH_KHAC[dEl] === aEl) {
    score -= 2;
    reasons.push({ text: `Ngũ hành ngày (${dEl}) khắc mệnh (${aEl})`, tone: 'bad' });
  } else {
    reasons.push({ text: `Mệnh (${aEl}) chế khắc được ngày (${dEl}) - Bình thường`, tone: 'neutral' });
  }

  // 4. Hoàng Đạo & 12 Trực
  if (info.isHoangDao) {
    score += 1;
    reasons.push({ text: 'Ngày Hoàng Đạo (nhiều sao tốt chiếu)', tone: 'good' });
  } else {
    score -= 1;
    reasons.push({ text: 'Ngày Hắc Đạo (nên chọn giờ Hoàng Đạo nếu làm việc quan trọng)', tone: 'bad' });
  }

  if (info.truc.quality === 'tot') {
    score += 1;
    reasons.push({ text: `Trực ${info.truc.name}: Tốt cho ${info.truc.goodFor.toLowerCase()}`, tone: 'good' });
  } else if (info.truc.quality === 'xau') {
    score -= 1;
    reasons.push({ text: `Trực ${info.truc.name}: Nên tránh ${info.truc.avoid.toLowerCase()}`, tone: 'bad' });
  } else {
    reasons.push({ text: `Trực ${info.truc.name}: Bình thường`, tone: 'neutral' });
  }

  // 5. Theo mục đích công việc
  const purpose = PURPOSES.find((p) => p.id === purposeId);
  if (purpose && purpose.id !== 'chung') {
    if (purpose.goodTruc.includes(info.truc.name)) {
      score += 1;
      reasons.push({ text: `Hợp việc "${purpose.label}" (Trực ${info.truc.name})`, tone: 'good' });
    } else if (purpose.badTruc.includes(info.truc.name)) {
      score -= 2;
      reasons.push({ text: `Không hợp việc "${purpose.label}" (Trực ${info.truc.name})`, tone: 'bad' });
    }
  }

  score = Math.max(1, Math.min(10, score));

  let verdict = 'Bình thường';
  let level = 'neutral'; // 'great' | 'good' | 'neutral' | 'caution' | 'bad'
  if (score >= 8) {
    verdict = 'Rất hợp & Đại cát';
    level = 'great';
  } else if (score >= 7) {
    verdict = 'Ngày tốt, hợp tuổi';
    level = 'good';
  } else if (score >= 5) {
    verdict = 'Bình thường, làm việc nhỏ tốt';
    level = 'neutral';
  } else if (score >= 3) {
    verdict = 'Cần cân nhắc kỹ';
    level = 'caution';
  } else {
    verdict = 'Xung tuổi, nên tránh việc lớn';
    level = 'bad';
  }

  return {
    score,
    verdict,
    level,
    ageCanChi,
    ageNapAm,
    dayInfo: info,
    reasons,
  };
}
