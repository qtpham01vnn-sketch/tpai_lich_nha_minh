import crypto from 'node:crypto';
import { loadJson, seedFamilyData } from '../lib/seed-helper.mjs';
import { query, getPool } from '../lib/db.mjs';
import { calcCoupleDuration } from '../lib/lich-logic.mjs';

async function main() {
  const data = loadJson('seed/du-lieu-that.json');
  const envCode = process.env.REAL_FAMILY_CODE;
  const generatedCode = envCode ? null : String(crypto.randomInt(100000, 1000000));
  const code = envCode || generatedCode;

  const res = await seedFamilyData(data, { familyCode: code });
  console.log(`Đã nạp dữ liệu gia đình thành công: ${res.greetingCount} lời chúc, ${res.insertedCount} lần sự kiện.`);
  if (generatedCode) {
    console.log(`MÃ GIA ĐÌNH NGẪU NHIÊN (chỉ hiện 1 lần để Thầy chép): ${generatedCode}`);
  }

  // Chỉ kiểm tra kết quả logic (không in tên thật / chi tiết cá nhân)
  const fam = await query('SELECT settings FROM lich_nha.families WHERE id = $1', [res.familyId]);
  const weddingDate = fam.rows[0]?.settings?.wedding_date;
  if (weddingDate) {
    const dur = calcCoupleDuration(weddingDate, '2026-12-10');
    console.log(`Kiểm tra 10/12/2026: ${dur.years} năm ${dur.days} ngày.`);
  }

  const moc2030 = await query(
    `SELECT o.solar_date::text FROM lich_nha.occurrences o
     JOIN lich_nha.events e ON e.id = o.event_id
     WHERE e.family_id = $1 AND o.solar_date = '2030-05-15'`,
    [res.familyId]
  );
  console.log(`Kiểm tra 15/05/2030: có ${moc2030.rows.length} sự kiện đúng ngày.`);
}

main()
  .catch((err) => {
    console.error('Lỗi seed thật:', err.message);
    process.exitCode = 1;
  })
  .finally(() => getPool().end());
