import pg from 'pg';

const { Pool } = pg;
const url = process.env.DATABASE_URL;

if (!url) {
  console.error('CHƯA CÓ DATABASE_URL trong .env.local');
  process.exit(1);
}

const pool = new Pool({
  connectionString: url,
  ssl: { rejectUnauthorized: false },
});

try {
  await pool.query('set search_path = lich_nha');
  const res = await pool.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'lich_nha' ORDER BY table_name"
  );
  console.log('KẾT NỐI THÀNH CÔNG. Số bảng trong schema lich_nha:', res.rows.length);
  console.log(res.rows.map((r) => r.table_name).join(', '));
} catch (err) {
  console.error('LỖI KẾT NỐI DB:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
