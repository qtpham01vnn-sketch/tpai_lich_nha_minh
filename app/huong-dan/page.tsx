import fs from 'node:fs';
import path from 'node:path';
import { parseGuideMarkdown } from '@/lib/parse-guide';
import { HuongDanClient } from '@/components/HuongDanClient';

export default function HuongDanPage() {
  const mdPath = path.join(process.cwd(), 'content', 'huong-dan.md');
  const raw = fs.readFileSync(mdPath, 'utf8');
  const parsed = parseGuideMarkdown(raw);

  return (
    <HuongDanClient
      title={parsed.title}
      subtitle={parsed.subtitle}
      sections={parsed.sections}
    />
  );
}
