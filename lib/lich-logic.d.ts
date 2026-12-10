export function toIsoDate(d: { day: number; month: number; year: number }): string;
export function parseIsoDate(iso: string): { day: number; month: number; year: number } | null;
export function formatLunarShort(lunar: { day: number; month: number; leap?: boolean } | null): string;

export function computeEventOccurrences(
  event: Record<string, any>,
  settings: Record<string, any>,
  fromDateStr: string,
  toDateStr: string
): Array<{
  solar_date: string;
  lunar_label: string;
  is_tien_thuong: boolean;
  ritual_kind: string | null;
}>;

export function cloneChecklistItems(
  prevItems: Array<{ text: string; note?: string | null; done?: boolean; sort?: number }>,
  eventKind: string,
  checklistMau?: Record<string, string[]>
): Array<{ text: string; note: string | null; done: boolean; sort: number }>;

export function calcCoupleDuration(
  weddingDateStr: string,
  todayStr: string
): { years: number; days: number } | null;

export function pickDailyGreeting(opts: {
  greetings?: any[];
  shownHistory?: any[];
  memberId?: string;
  isReceiver?: boolean;
  todayStr: string;
  occasionKinds?: string[];
  isWeekend?: boolean;
  vars?: Record<string, string | number>;
}): { id: string; kind: string; content: string; source: string | null } | null;
