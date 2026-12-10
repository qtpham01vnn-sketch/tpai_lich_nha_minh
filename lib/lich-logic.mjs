import {
  solarToLunar,
  monthlyRituals,
  yearlyLunarDate,
  tietKhiStart,
  daysAfterDeath,
  addDays,
  jdFromDate,
  canChiYear,
} from './amlich.mjs';

const pad2 = (n) => String(n).padStart(2, '0');

export function toIsoDate({ day, month, year }) {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function parseIsoDate(iso) {
  if (!iso || typeof iso !== 'string') return null;
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return null;
  return { day: d, month: m, year: y };
}

export function formatLunarShort(lunar) {
  if (!lunar) return '';
  return `${lunar.day}/${lunar.month}${lunar.leap ? ' nhuận' : ''} âm`;
}

function isLeapSolarYear(y) {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

/**
 * Tính danh sách các lần cụ thể (occurrences) cho 1 sự kiện trong khoảng [fromDateStr, toDateStr].
 * Chỉ trả về mảng thuần, chưa ghi DB.
 */
export function computeEventOccurrences(event, settings = {}, fromDateStr, toDateStr) {
  const from = parseIsoDate(fromDateStr);
  const to = parseIsoDate(toDateStr);
  if (!from || !to) return [];

  const results = [];
  const seen = new Set();

  const pushOcc = (solar, lunarLabel, isTienThuong = false, ritualKind = null) => {
    if (!solar) return;
    const iso = toIsoDate(solar);
    if (iso < fromDateStr || iso > toDateStr) return;
    const key = `${iso}|${isTienThuong ? 1 : 0}`;
    if (seen.has(key)) return;
    seen.add(key);
    results.push({
      solar_date: iso,
      lunar_label: lunarLabel,
      is_tien_thuong: isTienThuong,
      ritual_kind: ritualKind,
    });
  };

  if (event.kind === 'cung_thang' || (event.calendar === 'am' && event.repeat === 'thang')) {
    const startLunarYear = solarToLunar(from.day, from.month, from.year).year - 1;
    const endLunarYear = solarToLunar(to.day, to.month, to.year).year + 1;
    const ramDay = settings.ram_day ?? 15;
    const kinds = Array.isArray(settings.monthly_kinds)
      ? settings.monthly_kinds
      : ['mung1', 'ram', 'cuoi_thang'];

    for (let ly = startLunarYear; ly <= endLunarYear; ly++) {
      const rituals = monthlyRituals(ly, { ramDay, kinds });
      for (const r of rituals) {
        const suffix = r.kind === 'cuoi_thang' ? ' (cuối tháng)' : '';
        const label = `${r.lunar.day}/${r.lunar.month}${r.lunar.leap ? ' nhuận' : ''} âm${suffix}`;
        pushOcc(r.solar, label, false, r.kind);
      }
    }
    return results;
  }

  if (event.calendar === 'am' && event.repeat === 'nam') {
    const startLunarYear = solarToLunar(from.day, from.month, from.year).year - 1;
    const endLunarYear = solarToLunar(to.day, to.month, to.year).year + 1;
    const day30Policy = settings.day30_policy || 'ngay_29';
    const allowTienThuong = Boolean(event.with_tien_thuong) && settings.tien_thuong !== false;

    for (let ly = startLunarYear; ly <= endLunarYear; ly++) {
      const res = yearlyLunarDate(event.lunar_day, event.lunar_month, ly, { day30Policy });
      if (!res || !res.solar) continue;

      let label = `${res.lunar.day}/${res.lunar.month} âm`;
      if (res.adjusted) {
        if (day30Policy === 'mung_1_sau') {
          label = `${res.lunar.day}/${res.lunar.month} âm (tháng thiếu, dời từ 30/${event.lunar_month})`;
        } else {
          label = `${res.lunar.day}/${res.lunar.month} âm (tháng thiếu, dời từ 30)`;
        }
      }

      pushOcc(res.solar, label, false);

      if (allowTienThuong) {
        const prevSolar = addDays(res.solar, -1);
        const prevLunar = solarToLunar(prevSolar.day, prevSolar.month, prevSolar.year);
        pushOcc(prevSolar, `${formatLunarShort(prevLunar)} (tiên thường)`, true);
      }
    }
    return results;
  }

  if (event.calendar === 'duong' && event.repeat === 'nam') {
    for (let y = from.year; y <= to.year; y++) {
      let d = event.solar_day;
      const m = event.solar_month;
      if (m === 2 && d === 29 && !isLeapSolarYear(y)) {
        d = 28;
      }
      const solar = { day: d, month: m, year: y };
      const lunar = solarToLunar(solar.day, solar.month, solar.year);
      pushOcc(solar, formatLunarShort(lunar), false);
    }
    return results;
  }

  if (event.calendar === 'tiet_khi' && event.repeat === 'nam') {
    for (let y = from.year; y <= to.year; y++) {
      const solar = tietKhiStart(event.term_index ?? 1, y);
      if (solar) {
        const lunar = solarToLunar(solar.day, solar.month, solar.year);
        pushOcc(solar, formatLunarShort(lunar), false);
      }
    }
    return results;
  }

  if (event.calendar === 'so_ngay') {
    const base = parseIsoDate(event.base_solar);
    if (base && event.day_offset != null) {
      const solar = daysAfterDeath(base, event.day_offset, settings.count_death_day !== false);
      const lunar = solarToLunar(solar.day, solar.month, solar.year);
      pushOcc(solar, formatLunarShort(lunar), false);
    }
    return results;
  }

  if (event.repeat === 'mot_lan' && event.one_time_date) {
    const solar = parseIsoDate(event.one_time_date);
    if (solar) {
      const lunar = solarToLunar(solar.day, solar.month, solar.year);
      pushOcc(solar, formatLunarShort(lunar), false);
    }
    return results;
  }

  return results;
}

/**
 * Chép danh sách việc từ lần trước (bỏ tick, giữ note) hoặc lấy từ checklist_mau.
 */
export function cloneChecklistItems(prevItems = [], eventKind = '', checklistMau = {}) {
  if (Array.isArray(prevItems) && prevItems.length > 0) {
    return prevItems
      .slice()
      .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
      .map((item, idx) => ({
        text: item.text,
        note: item.note ?? null,
        done: false,
        sort: idx,
      }));
  }
  const template = checklistMau?.[eventKind];
  if (Array.isArray(template) && template.length > 0) {
    return template.map((text, idx) => ({
      text,
      note: null,
      done: false,
      sort: idx,
    }));
  }
  return [];
}

/**
 * Tính số năm và số ngày đã bên nhau từ ngày cưới (weddingDateStr) đến todayStr.
 */
export function calcCoupleDuration(weddingDateStr, todayStr) {
  const start = parseIsoDate(weddingDateStr);
  const end = parseIsoDate(todayStr);
  if (!start || !end) return null;

  let years = end.year - start.year;
  let anniversaryThisYear = { day: start.day, month: start.month, year: end.year };
  if (start.month === 2 && start.day === 29 && !isLeapSolarYear(end.year)) {
    anniversaryThisYear.day = 28;
  }
  const endJd = jdFromDate(end.day, end.month, end.year);
  let annJd = jdFromDate(anniversaryThisYear.day, anniversaryThisYear.month, anniversaryThisYear.year);

  if (endJd < annJd) {
    years -= 1;
    let prevDay = start.day;
    if (start.month === 2 && start.day === 29 && !isLeapSolarYear(end.year - 1)) {
      prevDay = 28;
    }
    annJd = jdFromDate(prevDay, start.month, end.year - 1);
  }

  const days = Math.max(0, endJd - annJd);
  return { years: Math.max(0, years), days };
}

/**
 * Chọn lời chúc mỗi sáng theo quy tắc trong kho-loi-chuc.json:
 * - Dịp hôm nay > Cuối tuần > Xoay vòng (không lặp 60 ngày).
 * - Loại yeu_thuong và ky_niem_cuoi chỉ dành cho isReceiver = true.
 */
export function pickDailyGreeting({
  greetings = /** @type {any[]} */ ([]),
  shownHistory = /** @type {any[]} */ ([]),
  memberId,
  isReceiver = false,
  todayStr,
  occasionKinds = /** @type {string[]} */ ([]),
  isWeekend = false,
  vars = /** @type {Record<string, any>} */ ({}),
}) {
  const today = parseIsoDate(todayStr);
  if (!today) return null;
  const todayJd = jdFromDate(today.day, today.month, today.year);

  // Lọc các câu hợp lệ cho người dùng này
  const eligible = greetings.filter((g) => {
    if (g.approved === false) return false;
    if (!isReceiver && (g.kind === 'yeu_thuong' || g.kind === 'ky_niem_cuoi')) return false;
    if (g.private_to_member_id && g.private_to_member_id !== memberId) return false;
    return true;
  });

  if (eligible.length === 0) return null;

  // Nếu hôm nay đã có câu trong greeting_shown thì dùng lại đúng câu đó
  const todayShown = shownHistory.find((h) => h.shown_on === todayStr);
  let chosen = todayShown ? eligible.find((g) => g.id === todayShown.greeting_id) || null : null;

  // Các câu đã hiện trong 60 ngày trước hôm nay
  const recentIds = new Set();
  for (const h of shownHistory) {
    const d = parseIsoDate(h.shown_on);
    if (!d) continue;
    const diff = todayJd - jdFromDate(d.day, d.month, d.year);
    if (diff > 0 && diff < 60) {
      recentIds.add(h.greeting_id);
    }
  }

  const pickFromPool = (pool) => {
    if (pool.length === 0) return null;
    const fresh = pool.filter((g) => !recentIds.has(g.id));
    const candidates = fresh.length > 0 ? fresh : pool;
    const seed = todayJd + (memberId ? memberId.charCodeAt(0) : 0);
    return candidates[seed % candidates.length];
  };

  // 1. Theo dịp hôm nay
  if (!chosen) {
    for (const kind of occasionKinds) {
      if (!isReceiver && kind === 'ky_niem_cuoi') continue;
      const pool = eligible.filter((g) => g.kind === kind);
      const freshPool = pool.filter((g) => !recentIds.has(g.id));
      if (freshPool.length > 0) {
        chosen = pickFromPool(freshPool);
        break;
      }
      if (pool.length > 0 && !chosen) {
        chosen = pickFromPool(pool);
        break;
      }
    }
  }

  // 2. Cuối tuần
  if (!chosen && isWeekend) {
    const pool = eligible.filter((g) => g.kind === 'cuoi_tuan');
    const freshPool = pool.filter((g) => !recentIds.has(g.id));
    if (freshPool.length > 0) chosen = pickFromPool(freshPool);
  }

  // 3. Xoay vòng ngày thường
  if (!chosen) {
    const rotateKinds = isReceiver
      ? ['sang', 'yeu_thuong', 'gia_dinh', 'suc_khoe', 'ca_dao']
      : ['sang', 'gia_dinh', 'suc_khoe', 'ca_dao'];
    const pool = eligible.filter((g) => rotateKinds.includes(g.kind));
    chosen = pickFromPool(pool.length > 0 ? pool : eligible);
  }

  if (!chosen) return null;

  const lunar = solarToLunar(today.day, today.month, today.year);
  const filledContent = chosen.content
    .replaceAll('{ten}', vars.ten || 'cả nhà')
    .replaceAll('{so_nam}', String(vars.so_nam ?? ''))
    .replaceAll('{nam_can_chi}', vars.nam_can_chi || canChiYear(lunar.year));

  return {
    ...chosen,
    content: filledContent,
  };
}

/**
 * Tên hiển thị rõ ràng cho từng dịp: với cúng hằng tháng (kind = 'cung_thang'),
 * đổi sang "Mùng 1 tháng <X>", "Rằm tháng <X>", hoặc "Cúng cuối tháng <X>".
 * Tháng 1 = Giêng, 12 = Chạp, tháng nhuận thêm "nhuận". Loại khác giữ nguyên.
 */
export function tenDipHienThi(occurrence, event, settings = {}) {
  const kind = event?.kind ?? occurrence?.kind;
  const baseTitle = event?.title ?? occurrence?.title ?? '';
  if (kind !== 'cung_thang') return baseTitle;

  const solar = parseIsoDate(occurrence?.solar_date);
  if (!solar) return baseTitle;

  const lunar = solarToLunar(solar.day, solar.month, solar.year);
  const ramDay = settings?.ram_day ?? 15;
  const monthText = lunar.month === 1 ? 'Giêng' : lunar.month === 12 ? 'Chạp' : String(lunar.month);
  const monthFull = lunar.leap ? `${monthText} nhuận` : monthText;

  if (lunar.day === 1) return `Mùng 1 tháng ${monthFull}`;
  if (lunar.day === ramDay) return `Rằm tháng ${monthFull}`;

  const hasCuoiThangLabel =
    typeof occurrence?.lunar_label === 'string' && occurrence.lunar_label.includes('(cuối tháng)');
  const nextSolar = addDays(solar, 1);
  const nextLunar = solarToLunar(nextSolar.day, nextSolar.month, nextSolar.year);
  const isLastDayOfLunarMonth = nextLunar.day === 1;

  if (hasCuoiThangLabel || (isLastDayOfLunarMonth && (lunar.day === 29 || lunar.day === 30))) {
    return `Cúng cuối tháng ${monthFull}`;
  }

  return baseTitle;
}

/**
 * Nếu cùng ngày có sự kiện lễ (kind = 'le'), ẩn thẻ cúng hằng tháng (kind = 'cung_thang')
 * của ngày đó vì lễ đã bao gồm việc cúng.
 */
export function filterMonthlyOverlappingLe(items) {
  if (!Array.isArray(items)) return [];
  const leDates = new Set(
    items
      .filter((item) => item?.kind === 'le' && item?.solar_date)
      .map((item) => String(item.solar_date).slice(0, 10))
  );
  return items.filter(
    (item) => !(item?.kind === 'cung_thang' && item?.solar_date && leDates.has(String(item.solar_date).slice(0, 10)))
  );
}
