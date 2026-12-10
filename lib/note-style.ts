export const NOTE_TEXT_COLORS = [
  { id: '#3B2A1A', label: 'Nâu đậm' },
  { id: '#9B1C1C', label: 'Đỏ' },
  { id: '#C2410C', label: 'Cam' },
  { id: '#166534', label: 'Xanh lá' },
  { id: '#1D4ED8', label: 'Xanh dương' },
  { id: '#7C3AED', label: 'Tím' },
] as const;

export const NOTE_FONT_STYLES = [
  { id: 'normal', label: 'Thường' },
  { id: 'bold', label: 'Đậm' },
  { id: 'italic', label: 'Nghiêng' },
  { id: 'large', label: 'Chữ to' },
] as const;

export type NoteFontStyle = (typeof NOTE_FONT_STYLES)[number]['id'];

export function encodeNoteStyle(
  rawText: string,
  color = '#3B2A1A',
  fontStyle: NoteFontStyle = 'normal'
): string {
  const clean = rawText.replace(/^\[\[style:[^\]]+\]\]/, '').trim();
  if (color === '#3B2A1A' && fontStyle === 'normal') return clean;
  return `[[style:${color}|${fontStyle}]]${clean}`;
}

export function parseNoteStyle(storedText: string): {
  text: string;
  color: string;
  fontStyle: NoteFontStyle;
} {
  if (!storedText) return { text: '', color: '#3B2A1A', fontStyle: 'normal' };
  const m = storedText.match(/^\[\[style:([^|\]]+)\|([^\]]+)\]\]([\s\S]*)$/);
  if (!m) return { text: storedText, color: '#3B2A1A', fontStyle: 'normal' };
  const color = m[1] || '#3B2A1A';
  const fontStyle = (['normal', 'bold', 'italic', 'large'].includes(m[2])
    ? m[2]
    : 'normal') as NoteFontStyle;
  return { text: m[3], color, fontStyle };
}

export function noteStyleClass(fontStyle: NoteFontStyle): string {
  if (fontStyle === 'bold') return 'font-bold';
  if (fontStyle === 'italic') return 'italic';
  if (fontStyle === 'large') return 'font-bold text-xl sm:text-2xl';
  return 'font-medium';
}
