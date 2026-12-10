export function todayVnIso(): string;
export function addMonthsIso(isoDate: string, months: number): string;
export const DEFAULT_CHECKLIST_MAU: Record<string, string[]>;
export function generateOccurrences(
  familyId: string,
  fromDate?: string,
  toDate?: string,
  opts?: { eventId?: string; checklistMau?: Record<string, string[]> }
): Promise<{ insertedCount: number }>;
