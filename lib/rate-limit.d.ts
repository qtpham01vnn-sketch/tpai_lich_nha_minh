export interface AttemptRow {
  key: string;
  fail_count: number;
  window_start: string;
  locked_until: string | null;
  updated_at: string;
}

export interface AttemptStore {
  getRow(key: string): Promise<AttemptRow | null>;
  upsertRow(row: AttemptRow): Promise<void>;
  deleteRow(key: string): Promise<void>;
}

export function createRateLimiter(
  store: AttemptStore,
  nowFn?: () => number
): {
  checkAllowed(ip: string): Promise<{ allowed: boolean; scope?: 'ip' | 'global'; waitMinutes?: number }>;
  recordFailure(ip: string): Promise<{ ipLocked: boolean; globalLocked: boolean; remaining: number }>;
  clearIp(ip: string): Promise<void>;
};
