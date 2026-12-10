export interface GuideSection {
  id: string;
  title: string;
  blocks: GuideBlock[];
}

export type GuideBlock =
  | { type: 'p'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'diagram' };

export function parseGuideMarkdown(md: string): {
  title: string;
  subtitle: string;
  sections: GuideSection[];
} {
  const lines = md.split(/\r?\n/);
  let title = 'Hướng dẫn sử dụng TPAI Lịch nhà mình';
  let subtitle = '';
  const sections: GuideSection[] = [];
  let current: GuideSection | null = null;
  let inCodeBlock = false;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith('```')) {
      if (!inCodeBlock) {
        inCodeBlock = true;
        if (current) current.blocks.push({ type: 'diagram' });
      } else {
        inCodeBlock = false;
      }
      i++;
      continue;
    }
    if (inCodeBlock) {
      i++;
      continue;
    }

    if (trimmed.startsWith('# ')) {
      title = trimmed.slice(2).trim();
      i++;
      continue;
    }

    if (!current && trimmed.startsWith('*') && trimmed.endsWith('*') && trimmed.length > 2) {
      subtitle = trimmed.slice(1, -1).trim();
      i++;
      continue;
    }

    if (trimmed.startsWith('## ')) {
      const heading = trimmed.slice(3).trim();
      const numMatch = heading.match(/^(\d+)\.\s+/);
      const id = numMatch
        ? `muc-${numMatch[1]}`
        : heading.toLowerCase().includes('cách hoạt động')
          ? 'cach-hoat-dong'
          : `sec-${sections.length + 1}`;
      current = { id, title: heading, blocks: [] };
      sections.push(current);
      i++;
      continue;
    }

    if (!current || trimmed === '' || trimmed === '---' || trimmed.startsWith('*Làm bởi TPAI')) {
      i++;
      continue;
    }

    // Table
    if (trimmed.startsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }
      if (tableLines.length >= 2) {
        const parseRow = (r: string) =>
          r
            .split('|')
            .slice(1, -1)
            .map((c) => c.trim());
        const headers = parseRow(tableLines[0]);
        const rows = tableLines
          .slice(1)
          .filter((r) => !/^\|[\s\-|:]+\|$/.test(r))
          .map(parseRow);
        current.blocks.push({ type: 'table', headers, rows });
      }
      continue;
    }

    // Unordered list
    if (trimmed.startsWith('- ')) {
      const items: string[] = [];
      while (i < lines.length && (lines[i].trim().startsWith('- ') || lines[i].trim().startsWith('   - '))) {
        const t = lines[i].trim();
        items.push(t.replace(/^- /, ''));
        i++;
      }
      current.blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      current.blocks.push({ type: 'ol', items });
      continue;
    }

    // Paragraph
    current.blocks.push({ type: 'p', text: trimmed });
    i++;
  }

  return { title, subtitle, sections };
}
