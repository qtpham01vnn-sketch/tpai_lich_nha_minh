import { splitZaloMessage } from './zalo.mjs';

export async function sendTelegramMessage(token, chatId, text, opts = {}) {
  const dryRun = opts.dryRun ?? process.env.TELEGRAM_DRY_RUN === '1';
  const parts = splitZaloMessage(text, 4000);

  if (dryRun) {
    console.log(`[TELEGRAM_DRY_RUN] -> chat_id=${chatId}`);
    for (const p of parts) {
      console.log('---');
      console.log(p);
    }
    return { ok: true, dryRun: true, parts };
  }

  if (!token) {
    return { ok: false, error: 'Thiếu TELEGRAM_BOT_TOKEN' };
  }
  if (!chatId) {
    return { ok: false, error: 'Thiếu telegram_chat_id' };
  }

  for (const part of parts) {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: part }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) {
      return {
        ok: false,
        error: data.description || `HTTP ${res.status}`,
      };
    }
  }

  return { ok: true, dryRun: false, parts };
}
