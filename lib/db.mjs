import pg from 'pg';

const { Pool, types } = pg;

// Giữ cột Postgres kiểu DATE (OID 1082) là chuỗi YYYY-MM-DD, tránh chuyển thành Date gây lệch múi giờ
types.setTypeParser(1082, (v) => v);

const globalForPg = globalThis;

export function getPool() {
  if (!globalForPg.__lichNhaPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('Thiếu biến môi trường DATABASE_URL');
    }
    globalForPg.__lichNhaPool = new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
      max: 1,
    });
  }
  return globalForPg.__lichNhaPool;
}

export async function query(text, params = []) {
  const pool = getPool();
  return pool.query(text, params);
}

export async function withTx(fn) {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL search_path = lich_nha');
    const res = await fn(client);
    await client.query('COMMIT');
    return res;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
