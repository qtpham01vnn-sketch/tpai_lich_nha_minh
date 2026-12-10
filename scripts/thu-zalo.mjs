import { sendZaloMessage } from '../lib/zalo.mjs';

const token = process.env.ZALO_BOT_TOKEN;
const familyChatId = process.env.ZALO_FAMILY_CHAT_ID;
const ownerChatId = process.env.ZALO_OWNER_CHAT_ID;

async function main() {
  if (!token) {
    console.error('Chưa có ZALO_BOT_TOKEN trong .env.local');
    process.exit(1);
  }

  console.log('1. Thử gửi tin vào nhóm gia đình...');
  if (!familyChatId) {
    console.error('  -> Thiếu ZALO_FAMILY_CHAT_ID trong .env.local');
  } else {
    const r1 = await sendZaloMessage(token, familyChatId, 'Thử nhắc lịch nhà mình', { dryRun: false });
    console.log('  -> Kết quả nhóm:', r1);
  }

  console.log('2. Thử gửi tin riêng tới Thầy...');
  if (!ownerChatId) {
    console.error('  -> Thiếu ZALO_OWNER_CHAT_ID trong .env.local');
  } else {
    const r2 = await sendZaloMessage(
      token,
      ownerChatId,
      'Thử nhắc riêng sinh nhật người quen - TPAI Lịch nhà mình',
      { dryRun: false }
    );
    console.log('  -> Kết quả tin riêng:', r2);
  }
}

main().catch((err) => {
  console.error('Lỗi chạy thu-zalo:', err);
  process.exit(1);
});
