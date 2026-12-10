export function splitZaloMessage(text, maxLen = 2000) {
  if (!text || text.length <= maxLen) return [text];
  const lines = text.split('\n');
  const chunks = [];
  let current = '';
  for (const line of lines) {
    if ((current + '\n' + line).length > maxLen) {
      if (current) chunks.push(current);
      if (line.length > maxLen) {
        for (let i = 0; i < line.length; i += maxLen) {
          chunks.push(line.slice(i, i + maxLen));
        }
        current = '';
      } else {
        current = line;
      }
    } else {
      current = current ? `${current}\n${line}` : line;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export async function sendZaloMessage(token, chatId, text, opts = {}) {
  const dryRun = opts.dryRun ?? process.env.ZALO_DRY_RUN === '1';
  const parts = splitZaloMessage(text, 2000);

  if (dryRun) {
    console.log(`[ZALO_DRY_RUN] -> chat_id=${chatId}`);
    for (const p of parts) {
      console.log('---');
      console.log(p);
    }
    return { ok: true, dryRun: true, parts };
  }

  if (!token) {
    return { ok: false, error: 'Thiếu ZALO_BOT_TOKEN' };
  }
  if (!chatId) {
    return { ok: false, error: 'Thiếu chat_id' };
  }

  for (const part of parts) {
    const res = await fetch(`https://bot-api.zapps.me/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: part }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) {
      return {
        ok: false,
        error: data.description || data.message || `HTTP ${res.status}`,
      };
    }
  }

  return { ok: true, dryRun: false, parts };
}
