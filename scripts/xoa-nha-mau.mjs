import { query, getPool } from '../lib/db.mjs';

async function main() {
  const res = await query(
    "DELETE FROM lich_nha.families WHERE name = 'Nhà Mẫu' RETURNING id, name"
  );
  console.log(`Đã xóa ${res.rowCount} gia đình mẫu ("Nhà Mẫu"). Các bảng con tự động xóa theo cascade.`);
}

main()
  .catch((err) => {
    console.error('Lỗi xóa Nhà Mẫu:', err.message);
    process.exitCode = 1;
  })
  .finally(() => getPool().end());
