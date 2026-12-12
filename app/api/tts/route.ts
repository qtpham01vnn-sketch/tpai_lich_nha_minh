import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';

function splitVietnameseChunks(text: string, maxLen = 170): string[] {
  const clean = text.replace(/\s+/g, ' ').trim().slice(0, 2500);
  if (!clean) return [];
  const sentences = clean.split(/(?<=[.!?\n,;:])\s+/);
  const chunks: string[] = [];
  let buf = '';

  for (const s of sentences) {
    if (!s) continue;
    if ((buf + ' ' + s).trim().length <= maxLen) {
      buf = (buf + ' ' + s).trim();
    } else {
      if (buf) chunks.push(buf);
      if (s.length <= maxLen) {
        buf = s;
      } else {
        for (let i = 0; i < s.length; i += maxLen) {
          chunks.push(s.slice(i, i + maxLen));
        }
        buf = '';
      }
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

export async function POST(req: NextRequest) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const text = String(body.text || '').trim();
  const chunks = splitVietnameseChunks(text);
  if (chunks.length === 0) {
    return NextResponse.json({ error: 'Chưa có nội dung cần đọc.' }, { status: 400 });
  }

  try {
    const buffers: Buffer[] = [];
    for (const chunk of chunks) {
      const url = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=tw-ob&tl=vi&q=${encodeURIComponent(chunk)}`;
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`TTS HTTP ${res.status}`);
      const arr = await res.arrayBuffer();
      buffers.push(Buffer.from(arr));
    }

    const combined = Buffer.concat(buffers);
    return new NextResponse(combined, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Không tạo được giọng đọc tiếng Việt.' }, { status: 502 });
  }
}
