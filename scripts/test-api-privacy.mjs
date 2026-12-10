import assert from 'node:assert/strict';
import { query, getPool } from '../lib/db.mjs';

async function main() {
  let testFamilyId = null;

  try {
    // 1. Tạo gia đình thử tạm thời (sẽ xóa sạch trong finally)
    const fam = await query(
      "INSERT INTO lich_nha.families (name, family_code_hash) VALUES ('__TEST_PRIVACY__', 'x') RETURNING id"
    );
    testFamilyId = fam.rows[0].id;

    const ba = (
      await query(
        "INSERT INTO lich_nha.members (family_id, display_name, role) VALUES ($1, 'Ba Test', 'admin') RETURNING id",
        [testFamilyId]
      )
    ).rows[0];
    const me = (
      await query(
        "INSERT INTO lich_nha.members (family_id, display_name, role) VALUES ($1, 'Mẹ Test', 'member') RETURNING id",
        [testFamilyId]
      )
    ).rows[0];
    const con = (
      await query(
        "INSERT INTO lich_nha.members (family_id, display_name, role) VALUES ($1, 'Con Test', 'member') RETURNING id",
        [testFamilyId]
      )
    ).rows[0];

    // Tạo dữ liệu riêng của Mẹ và thư Mẹ -> Con
    await query(
      "INSERT INTO lich_nha.quick_notes (family_id, member_id, text, due_date, visibility) VALUES ($1, $2, 'Ghi chú riêng của Mẹ', '2026-12-15', 'rieng')",
      [testFamilyId, me.id]
    );
    const evMe = (
      await query(
        "INSERT INTO lich_nha.events (family_id, kind, title, visibility, owner_member_id, calendar, repeat, one_time_date) VALUES ($1, 'ky_niem', 'Ngày riêng của Mẹ', 'rieng', $2, 'duong', 'mot_lan', '2026-12-15') RETURNING id",
        [testFamilyId, me.id]
      )
    ).rows[0];
    await query(
      "INSERT INTO lich_nha.occurrences (family_id, event_id, solar_date, lunar_label) VALUES ($1, $2, '2026-12-15', '7/11 âm')",
      [testFamilyId, evMe.id]
    );
    await query(
      "INSERT INTO lich_nha.contacts (family_id, owner_member_id, visibility, display_name) VALUES ($1, $2, 'rieng', 'Bạn riêng của Mẹ')",
      [testFamilyId, me.id]
    );
    await query(
      "INSERT INTO lich_nha.letters (family_id, from_member_id, to_member_id, show_on, content) VALUES ($1, $2, $3, '2026-12-10', 'Thư Mẹ gửi Con')",
      [testFamilyId, me.id, con.id]
    );

    // 2. Chạy chính các câu truy vấn lọc của 6 API dưới quyền Ba (admin)
    // /api/ghi-chu
    const rNotes = await query(
      "SELECT id FROM lich_nha.quick_notes WHERE family_id = $1 AND (visibility = 'ca_nha' OR member_id = $2)",
      [testFamilyId, ba.id]
    );
    assert.equal(rNotes.rows.length, 0, 'Ba không được lấy ghi chú riêng của Mẹ qua /api/ghi-chu');

    // /api/su-kien
    const rEvents = await query(
      "SELECT id FROM lich_nha.events WHERE family_id = $1 AND (visibility = 'ca_nha' OR owner_member_id = $2)",
      [testFamilyId, ba.id]
    );
    assert.equal(rEvents.rows.length, 0, 'Ba không được lấy ngày riêng của Mẹ qua /api/su-kien');

    // /api/nguoi-quen
    const rContacts = await query(
      "SELECT id FROM lich_nha.contacts WHERE family_id = $1 AND (visibility = 'ca_nha' OR owner_member_id = $2)",
      [testFamilyId, ba.id]
    );
    assert.equal(rContacts.rows.length, 0, 'Ba không được lấy người quen riêng của Mẹ qua /api/nguoi-quen');

    // /api/thu-tay (received + sent)
    const rLettersRec = await query(
      'SELECT id FROM lich_nha.letters WHERE family_id = $1 AND to_member_id = $2',
      [testFamilyId, ba.id]
    );
    const rLettersSent = await query(
      'SELECT id FROM lich_nha.letters WHERE family_id = $1 AND from_member_id = $2',
      [testFamilyId, ba.id]
    );
    assert.equal(rLettersRec.rows.length + rLettersSent.rows.length, 0, 'Ba không được thấy thư của Mẹ gửi Con');

    // /api/lich-thang (occurrences + notes)
    const rMonthOcc = await query(
      `SELECT o.id FROM lich_nha.occurrences o JOIN lich_nha.events e ON e.id = o.event_id
       WHERE o.family_id = $1 AND (e.visibility = 'ca_nha' OR e.owner_member_id = $2)`,
      [testFamilyId, ba.id]
    );
    const rMonthNotes = await query(
      "SELECT id FROM lich_nha.quick_notes WHERE family_id = $1 AND (visibility = 'ca_nha' OR member_id = $2)",
      [testFamilyId, ba.id]
    );
    assert.equal(rMonthOcc.rows.length + rMonthNotes.rows.length, 0, 'Ba không thấy mục riêng trên /api/lich-thang');

    // /api/nha-minh (chỉ lấy ca_nha)
    const rNhaMinhOcc = await query(
      "SELECT o.id FROM lich_nha.occurrences o JOIN lich_nha.events e ON e.id = o.event_id WHERE o.family_id = $1 AND e.visibility = 'ca_nha'",
      [testFamilyId]
    );
    const rNhaMinhNotes = await query(
      "SELECT id FROM lich_nha.quick_notes WHERE family_id = $1 AND visibility = 'ca_nha'",
      [testFamilyId]
    );
    assert.equal(rNhaMinhOcc.rows.length + rNhaMinhNotes.rows.length, 0, '/api/nha-minh không lộ mục riêng');

    // Kiểm tra Mẹ vẫn lấy được đủ đồ riêng của Mẹ
    const rMeNotes = await query(
      "SELECT id FROM lich_nha.quick_notes WHERE family_id = $1 AND (visibility = 'ca_nha' OR member_id = $2)",
      [testFamilyId, me.id]
    );
    assert.equal(rMeNotes.rows.length, 1, 'Mẹ phải lấy được ghi chú riêng của Mẹ');

    console.log('TEST QUYỀN RIÊNG TƯ MỨC API (SQL THẬT): 7/7 ĐẠT!');
  } finally {
    if (testFamilyId) {
      const del = await query('DELETE FROM lich_nha.families WHERE id = $1 RETURNING id', [testFamilyId]);
      console.log(`Đã xóa sạch ${del.rowCount} gia đình thử tạm thời (cascade toàn bộ bảng con).`);
    }
    await getPool().end();
  }
}

main().catch((err) => {
  console.error('LỖI TEST PRIVACY:', err);
  process.exitCode = 1;
});
