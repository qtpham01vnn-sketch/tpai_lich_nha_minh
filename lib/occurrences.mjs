import { query } from './db.mjs';
import { computeEventOccurrences, cloneChecklistItems, toIsoDate } from './lich-logic.mjs';

export function todayVnIso() {
  const now = new Date(Date.now() + 7 * 3600 * 1000);
  return now.toISOString().slice(0, 10);
}

export function addMonthsIso(isoDate, months) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + months, d));
  return toIsoDate({
    year: dt.getUTCFullYear(),
    month: dt.getUTCMonth() + 1,
    day: dt.getUTCDate(),
  });
}

export const DEFAULT_CHECKLIST_MAU = {
  gio: [
    'Mua hoa cúc vàng',
    'Mua trái cây ngũ quả',
    'Đặt gà luộc',
    'Nấu xôi',
    'Mời họ hàng',
    'Dọn bàn thờ, thay nước',
  ],
  cung_thang: ['Mua hoa', 'Thay nước, lau bàn thờ', 'Thắp hương'],
};

/**
 * Sinh occurrences cho tất cả sự kiện active của familyId trong khoảng [fromDate, toDate].
 * Chống trùng nhờ unique (event_id, solar_date, is_tien_thuong).
 * Khi tạo occurrence mới, chép checklist_items từ lần gần nhất trước đó (bỏ tick, giữ note) hoặc checklist_mau.
 */
export async function generateOccurrences(
  familyId,
  fromDate = todayVnIso(),
  toDate = addMonthsIso(todayVnIso(), 24),
  opts = {}
) {
  const checklistMau = opts.checklistMau || DEFAULT_CHECKLIST_MAU;

  const famRes = await query('SELECT settings FROM lich_nha.families WHERE id = $1', [familyId]);
  if (famRes.rows.length === 0) throw new Error('Không tìm thấy gia đình');
  const settings = famRes.rows[0].settings || {};

  const evQuery = opts.eventId
    ? await query(
        'SELECT * FROM lich_nha.events WHERE family_id = $1 AND id = $2 AND active = true',
        [familyId, opts.eventId]
      )
    : await query('SELECT * FROM lich_nha.events WHERE family_id = $1 AND active = true', [familyId]);

  let insertedCount = 0;

  for (const ev of evQuery.rows) {
    const occs = computeEventOccurrences(ev, settings, fromDate, toDate);
    if (occs.length === 0) continue;

    // Lấy lần gần nhất đã có của sự kiện này để làm mẫu checklist
    const prevOccRes = await query(
      `SELECT o.id FROM lich_nha.occurrences o
       WHERE o.event_id = $1
         AND EXISTS (SELECT 1 FROM lich_nha.checklist_items ci WHERE ci.occurrence_id = o.id)
       ORDER BY o.solar_date DESC LIMIT 1`,
      [ev.id]
    );

    let prevItems = [];
    if (prevOccRes.rows.length > 0) {
      const itemsRes = await query(
        'SELECT text, note, sort FROM lich_nha.checklist_items WHERE occurrence_id = $1 ORDER BY sort ASC',
        [prevOccRes.rows[0].id]
      );
      prevItems = itemsRes.rows;
    }

    for (const occ of occs) {
      const ins = await query(
        `INSERT INTO lich_nha.occurrences (family_id, event_id, solar_date, lunar_label, is_tien_thuong)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (event_id, solar_date, is_tien_thuong) DO NOTHING
         RETURNING id`,
        [familyId, ev.id, occ.solar_date, occ.lunar_label, occ.is_tien_thuong]
      );

      if (ins.rows.length > 0) {
        insertedCount++;
        const newOccId = ins.rows[0].id;
        // Chỉ chép checklist cho lần chính (không chép trùng vào ngày tiên thường)
        if (!occ.is_tien_thuong) {
          const items = cloneChecklistItems(prevItems, ev.kind, checklistMau);
          for (const item of items) {
            await query(
              `INSERT INTO lich_nha.checklist_items (occurrence_id, text, note, done, sort)
               VALUES ($1, $2, $3, false, $4)`,
              [newOccId, item.text, item.note, item.sort]
            );
          }
          // Cập nhật prevItems nếu chưa có để các lần tiếp theo trong cùng đợt sinh cũng có checklist
          if (prevItems.length === 0 && items.length > 0) {
            prevItems = items;
          }
        }
      }
    }
  }

  return { insertedCount };
}
