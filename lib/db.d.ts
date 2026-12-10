import type { Pool, PoolClient, QueryResult } from 'pg';

export function getPool(): Pool;
export function query(text: string, params?: unknown[]): Promise<QueryResult>;
export function withTx<T>(fn: (client: PoolClient) => Promise<T>): Promise<T>;
