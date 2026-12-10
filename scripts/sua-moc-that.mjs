import { query, getPool } from '../lib/db.mjs';
import { generateOccurrences } from '../lib/occurrences.mjs';

async function main() {
  const famRes = await query(
    "SELECT id FROM lich_nha.families WHERE name <> 'Nhà Mẫu' ORDER BY created_at DESC LIMIT 1"
  );
  if (famRes.rows.length === 0) {
    console.log('Không tìm thấy gia đình thật.');
    return;
  }
  const familyId = famRes.rows[0].id;

  const baRes = await query(
    "SELECT id FROM lich_nha.members WHERE family_id = $1 AND display_name = 'Ba' LIMIT 1",
    [familyId]
  );
  const baId = baRes.rows[0]?.id;
  if (!baId) throw new Error('Không tìm thấy thành viên Ba');

  // 1. Đổi tên sự kiện kỷ niệm 25 năm ngày cưới
  const upd = await query(
    `UPDATE lich_nha.events
     SET title = 'Kỷ niệm 25 năm ngày cưới (đám cưới bạc)'
     WHERE family_id = $1 AND title LIKE 'Kỷ niệm 25 năm ngày cưới%'`,
    [familyId]
  );

  // 2. Xóa sự kiện một lần "Kỷ niệm 22 năm ngày cưới"
  const del = await query(
    `DELETE FROM lich_nha.events
     WHERE family_id = $1 AND title = 'Kỷ niệm 22 năm ngày cưới'`,
    [familyId]
  );

  // 3. Thêm sự kiện một lần riêng của Ba (nếu chưa có)
  const existsPrivate = await query(
    `SELECT id FROM lich_nha.events
     WHERE family_id = $1 AND visibility = 'rieng' AND one_time_date = '2030-04-15'`,
    [familyId]
  );
  let insCount = 0;
  if (existsPrivate.rows.length === 0) {
    await query(
      `INSERT INTO lich_nha.events (
        family_id, kind, title, visibility, owner_member_id, calendar,
        repeat, one_time_date, color, created_by
      ) VALUES ($1,'ky_niem','Còn 1 tháng nữa là 25 năm ngày cưới: viết thư tay, chuẩn bị bất ngờ cho Mẹ','rieng',$2,'duong','mot_lan','2030-04-15','#9B1C1C',$2)`,
      [familyId, baId]
    );
    insCount = 1;
  }

  // 4. Sinh lại lịch cho gia đình thật (2026-2036 để đủ mọi mốc một lần)
  const gen = await generateOccurrences(familyId, '2026-01-01', '2036-01-01');

  // 5. Đếm số lần cụ thể của các sự kiện một lần (mot_lan) và mốc so_ngay
  const counts = await query(
    `SELECT e.id, e.visibility, e.one_time_date::text, count(o.id)::int AS occ_count
     FROM lich_nha.events e
     LEFT JOIN lich_nha.occurrences o ON o.event_id = e.id
     WHERE e.family_id = $1 AND e.repeat = 'mot_lan'
     GROUP BY e.id, e.visibility, e.one_time_date
     ORDER BY e.one_time_date ASC`,
    [familyId]
  );

  console.log(`Đã cập nhật: ${upd.rowCount} dòng | Đã xóa: ${del.rowCount} dòng | Đã thêm: ${insCount} dòng`);
  console.log(`Đã sinh thêm ${gen.insertedCount} lần cụ thể.`);
  console.log('Số lần cụ thể của các mốc một lần:', counts.rows.map((r) => `${r.one_time_date} (${r.visibility}): ${r.occ_count}`).join(' | '));
}

main()
  .catch((err) => {
    console.error('Lỗi sua-moc-that:', err.message);
    process.exitCode = 1;
  })
  .finally(() => getPool().end());
