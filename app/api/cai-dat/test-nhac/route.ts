import { NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { sendZaloMessage } from '@/lib/zalo.mjs';
import { sendTelegramMessage } from '@/lib/telegram.mjs';

export async function POST() {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
  if (session.member.role !== 'admin') {
    return NextResponse.json({ error: 'Chỉ quản trị mới gửi thử được.' }, { status: 403 });
  }

  const settings = session.family.settings || {};
  const dryRun = process.env.ZALO_DRY_RUN === '1';
  const results: Array<{ channel: string; target: string; ok: boolean; detail: string }> = [];
  const sampleText = `[Thử nghiệm] TPAI Lịch nhà mình kết nối thành công lúc ${new Date().toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}.`;

  const zaloGroup = String(settings.zalo_chat_id || process.env.ZALO_FAMILY_CHAT_ID || '').trim();
  if (zaloGroup && process.env.ZALO_BOT_TOKEN) {
    const r = await sendZaloMessage(process.env.ZALO_BOT_TOKEN, zaloGroup, sampleText, { dryRun });
    results.push({
      channel: 'Zalo nhóm gia đình',
      target: zaloGroup,
      ok: Boolean(r.ok),
      detail: r.ok ? (dryRun ? 'Chế độ thử (ZALO_DRY_RUN=1)' : 'Đã gửi thật') : r.error || 'Lỗi gửi',
    });
  } else {
    results.push({
      channel: 'Zalo nhóm gia đình',
      target: '-',
      ok: false,
      detail: 'Chưa có ZALO_BOT_TOKEN hoặc mã nhóm Zalo',
    });
  }

  const tgTarget = String(
    settings.telegram_chat_id ||
      process.env.TELEGRAM_FAMILY_CHAT_ID ||
      settings.member_telegram_chat_ids?.[session.member.id] ||
      ''
  ).trim();
  if (tgTarget && process.env.TELEGRAM_BOT_TOKEN) {
    const r = await sendTelegramMessage(process.env.TELEGRAM_BOT_TOKEN, tgTarget, sampleText, { dryRun });
    results.push({
      channel: 'Telegram TPAI OS',
      target: tgTarget,
      ok: Boolean(r.ok),
      detail: r.ok ? (dryRun ? 'Chế độ thử (ZALO_DRY_RUN=1)' : 'Đã gửi thật') : r.error || 'Lỗi gửi',
    });
  } else {
    results.push({
      channel: 'Telegram TPAI OS',
      target: '-',
      ok: false,
      detail: 'Chưa có TELEGRAM_BOT_TOKEN hoặc mã chat Telegram',
    });
  }

  return NextResponse.json({ ok: true, results });
}
