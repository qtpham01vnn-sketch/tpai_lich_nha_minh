import { loadJson, seedFamilyData } from '../lib/seed-helper.mjs';
import { query, getPool } from '../lib/db.mjs';
import { ages } from '../lib/amlich.mjs';

async function main() {
  const mau = loadJson('seed/du-lieu-mau.json');
  console.log('Đang nạp dữ liệu mẫu...');
  const res = await seedFamilyData(mau, { familyCode: mau.family?.family_code_demo || '246810' });
  console.log(`Đã nạp "${res.familyName}": ${res.greetingCount} lời chúc, ${res.insertedCount} lần sự kiện.`);

  // Kiểm tra các ca trong _ca_kiem
  console.log('\n--- KIỂM TRA CÁC CA MẪU ---');

  // 1. Người quen 'rieng' của Ba vs 'ca_nha'
  const contactsUt = await query(
    `SELECT c.display_name, c.visibility FROM lich_nha.contacts c
     JOIN lich_nha.members m ON m.family_id = c.family_id AND m.display_name = 'Út'
     WHERE c.family_id = $1 AND (c.visibility = 'ca_nha' OR c.owner_member_id = m.id)`,
    [res.familyId]
  );
  console.log('1. Út thấy người quen:', contactsUt.rows.map((r) => `${r.display_name} (${r.visibility})`).join(', '));

  // 2. Cụ Bà mất 30/11 âm: năm 2027 âm tháng 11 thiếu? Kiểm các lần giỗ Cụ Bà
  const gioCuBa = await query(
    `SELECT o.solar_date::text, o.lunar_label FROM lich_nha.occurrences o
     JOIN lich_nha.events e ON e.id = o.event_id
     WHERE e.family_id = $1 AND e.title = 'Giỗ Cụ Bà' AND o.is_tien_thuong = false
     ORDER BY o.solar_date LIMIT 4`,
    [res.familyId]
  );
  console.log('2. Giỗ Cụ Bà:', gioCuBa.rows.map((r) => `${r.solar_date} -> ${r.lunar_label}`).join(' | '));

  // 3. Ông Nội mất 10/6 nhuận 2025: giỗ 2026, giỗ đầu, giỗ hết
  const gioOngNoi = await query(
    `SELECT e.title, o.solar_date::text, o.lunar_label FROM lich_nha.occurrences o
     JOIN lich_nha.events e ON e.id = o.event_id
     WHERE e.family_id = $1 AND e.title LIKE '%Ông Nội%' AND o.is_tien_thuong = false
     ORDER BY o.solar_date`,
    [res.familyId]
  );
  console.log('3. Ông Nội:', gioOngNoi.rows.map((r) => `${r.title}: ${r.solar_date} (${r.lunar_label})`).join(' | '));

  // 4. Bà Nội sinh 5/8/1948 âm, năm 2027 tròn 80 tuổi mụ
  const baNoiAge = ages({ day: 7, month: 9, year: 1948 }, { day: 5, month: 9, year: 2027 });
  console.log('4. Bà Nội năm 2027:', `Tuổi mụ = ${baNoiAge.tuoiMu} (mốc mừng thọ 80)`);
}

main()
  .catch((err) => {
    console.error('Lỗi seed mẫu:', err);
    process.exitCode = 1;
  })
  .finally(() => getPool().end());
