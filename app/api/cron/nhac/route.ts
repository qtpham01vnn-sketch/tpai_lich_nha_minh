import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db.mjs';
import { generateOccurrences, todayVnIso, addMonthsIso } from '@/lib/occurrences.mjs';
import { parseIsoDate, pickDailyGreeting, tenDipHienThi, filterMonthlyOverlappingLe } from '@/lib/lich-logic.mjs';
import { jdFromDate, solarToLunar, canChiYear } from '@/lib/amlich.mjs';
import { sendZaloMessage } from '@/lib/zalo.mjs';
import { sendTelegramMessage } from '@/lib/telegram.mjs';

const WEEKDAYS_VI = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

function addDaysIso(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get('authorization');
  const querySecret = req.nextUrl.searchParams.get('secret');
  const provided = authHeader?.replace(/^Bearer\s+/i, '') || querySecret;

  if (secret && provided !== secret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const todayStr = todayVnIso();
  const todayParsed = parseIsoDate(todayStr)!;
  const todayJd = jdFromDate(todayParsed.day, todayParsed.month, todayParsed.year);
  const dow = new Date(Date.UTC(todayParsed.year, todayParsed.month - 1, todayParsed.day)).getUTCDay();
  const isMonday = dow === 1;
  const isWeekend = dow === 0 || dow === 6;
  const dryRun = process.env.ZALO_DRY_RUN === '1';

  const famRes = await query('SELECT id, name, settings FROM lich_nha.families');
  const report: any[] = [];

  for (const fam of famRes.rows) {
    const settings = fam.settings || {};
    // Giữ đủ 24 tháng tới mỗi ngày
    await generateOccurrences(fam.id, todayStr, addMonthsIso(todayStr, 24)).catch(() => {});

    // Đếm số tin Zalo đã gửi trong tháng này
    const countRes = await query(
      `SELECT count(*)::int AS cnt
       FROM lich_nha.reminder_log rl
       JOIN lich_nha.occurrences o ON o.id = rl.occurrence_id
       WHERE o.family_id = $1 AND rl.channel = 'zalo' AND rl.ok = true AND rl.sent_at >= date_trunc('month', now())`,
      [fam.id]
    );
    const monthlySent = countRes.rows[0]?.cnt ?? 0;
    const overThreshold = monthlySent >= 300;

    // Lấy occurrences trong 7 ngày tới để kiểm offset
    const maxDateStr = addDaysIso(todayStr, 7);
    const occRes = await query(
      `SELECT
         o.id AS occ_id, o.solar_date::text, o.lunar_label, o.is_tien_thuong,
         e.id AS event_id, e.kind, e.title, e.visibility, e.owner_member_id, e.remind_offsets,
         (SELECT count(*)::int FROM lich_nha.checklist_items ci WHERE ci.occurrence_id = o.id AND ci.done = false) AS pending_tasks,
         (SELECT array_agg(ci.text ORDER BY ci.sort) FROM lich_nha.checklist_items ci WHERE ci.occurrence_id = o.id AND ci.done = false) AS pending_texts
       FROM lich_nha.occurrences o
       JOIN lich_nha.events e ON e.id = o.event_id
       WHERE o.family_id = $1
         AND o.solar_date >= $2::date
         AND o.solar_date <= $3::date
         AND o.status = 'sap_toi'
       ORDER BY o.solar_date ASC`,
      [fam.id, todayStr, maxDateStr]
    );

    const defaultOffsets: number[] = Array.isArray(settings.reminder_offsets)
      ? settings.reminder_offsets
      : [3, 1, 0];

    const groupItems: any[] = [];
    const privateByOwner = new Map<string, any[]>();
    const mondayBirthdaysByOwner = new Map<string, any[]>();

    for (const occ of filterMonthlyOverlappingLe(occRes.rows)) {
      const displayTitle = tenDipHienThi(occ, occ, settings);
      const occWithTitle = { ...occ, title: displayTitle };
      const p = parseIsoDate(occ.solar_date)!;
      const offsetDays = jdFromDate(p.day, p.month, p.year) - todayJd;
      const offsets: number[] = Array.isArray(occ.remind_offsets)
        ? occ.remind_offsets
        : defaultOffsets;

      if (isMonday && occ.visibility === 'rieng' && occ.kind === 'sinh_nhat' && occ.owner_member_id) {
        const arr = mondayBirthdaysByOwner.get(occ.owner_member_id) || [];
        arr.push({ ...occWithTitle, offsetDays });
        mondayBirthdaysByOwner.set(occ.owner_member_id, arr);
      }

      if (!offsets.includes(offsetDays)) continue;

      // Kiểm đã gửi Zalo / Telegram chưa
      const loggedRes = await query(
        `SELECT channel FROM lich_nha.reminder_log
         WHERE occurrence_id = $1 AND offset_days = $2 AND channel IN ('zalo','webpush')`,
        [occ.occ_id, offsetDays]
      );
      const loggedChannels = new Set(loggedRes.rows.map((r: any) => r.channel));
      const tgGroupConfigured = Boolean(settings.telegram_chat_id || process.env.TELEGRAM_FAMILY_CHAT_ID);
      const tgMemberConfigured = Boolean(occ.owner_member_id && settings.member_telegram_chat_ids?.[occ.owner_member_id]);
      const needZalo = !loggedChannels.has('zalo');
      const needTg = (occ.visibility === 'ca_nha' ? tgGroupConfigured : tgMemberConfigured) && !loggedChannels.has('webpush');
      if (!needZalo && !needTg) continue;

      if (occ.visibility === 'ca_nha') {
        groupItems.push({ ...occWithTitle, offsetDays, needZalo, needTg });
      } else if (occ.owner_member_id) {
        const arr = privateByOwner.get(occ.owner_member_id) || [];
        arr.push({ ...occWithTitle, offsetDays, needZalo, needTg });
        privateByOwner.set(occ.owner_member_id, arr);
      }
    }

    // 1. Gửi 1 tin nhóm
    let groupPreview = null;
    if (groupItems.length > 0) {
      const lunar = solarToLunar(todayParsed.day, todayParsed.month, todayParsed.year);
      const greetingsRes = await query(
        `SELECT id, kind, content, source, approved, private_to_member_id
         FROM lich_nha.greetings WHERE family_id = $1 AND approved = true`,
        [fam.id]
      );
      const greeting = pickDailyGreeting({
        greetings: greetingsRes.rows,
        shownHistory: [],
        memberId: 'group',
        isReceiver: false, // KHÔNG dùng loại yeu_thuong cho nhóm
        todayStr,
        occasionKinds: lunar.day === 1 ? ['mung1'] : lunar.day === 15 ? ['ram'] : [],
        isWeekend,
        vars: { ten: 'cả nhà', nam_can_chi: canChiYear(lunar.year) },
      });

      const lines = [
        `Pu chào cả nhà buổi sáng! ${greeting?.content || ''}`.trim(),
        'Lịch nhà mình:',
      ];

      for (const item of groupItems) {
        const p = parseIsoDate(item.solar_date)!;
        const itemDow = WEEKDAYS_VI[new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay()];
        const prefix =
          item.offsetDays === 0
            ? `HÔM NAY (${itemDow})`
            : item.offsetDays === 1
              ? 'Ngày mai'
              : `Còn ${item.offsetDays} ngày`;
        let line = `- ${prefix}: ${item.title} (${item.lunar_label}).`;
        if (item.pending_tasks > 0 && Array.isArray(item.pending_texts)) {
          line += ` Còn ${item.pending_tasks} việc: ${item.pending_texts.slice(0, 4).join(', ')}.`;
        }
        lines.push(line);
      }

      const messageText = lines.join('\n');
      groupPreview = messageText;

      const groupChatId = settings.zalo_chat_id || process.env.ZALO_FAMILY_CHAT_ID;
      const zaloItems = groupItems.filter((i) => i.needZalo);
      if (zaloItems.length > 0) {
        const sendRes = await sendZaloMessage(process.env.ZALO_BOT_TOKEN, groupChatId, messageText, {
          dryRun,
        });

        if (!dryRun) {
          for (const item of zaloItems) {
            await query(
              `INSERT INTO lich_nha.reminder_log (occurrence_id, offset_days, channel, ok, error)
               VALUES ($1, $2, 'zalo', $3, $4)
               ON CONFLICT (occurrence_id, offset_days, channel) DO NOTHING`,
              [item.occ_id, item.offsetDays, sendRes.ok, sendRes.ok ? null : sendRes.error]
            );
          }
        }
      }

      const tgGroupChatId = settings.telegram_chat_id || process.env.TELEGRAM_FAMILY_CHAT_ID;
      const tgItems = groupItems.filter((i) => i.needTg);
      if (tgGroupChatId && tgItems.length > 0) {
        const tgRes = await sendTelegramMessage(process.env.TELEGRAM_BOT_TOKEN, tgGroupChatId, messageText, {
          dryRun,
        });
        if (!dryRun) {
          for (const item of tgItems) {
            await query(
              `INSERT INTO lich_nha.reminder_log (occurrence_id, offset_days, channel, ok, error)
               VALUES ($1, $2, 'webpush', $3, $4)
               ON CONFLICT (occurrence_id, offset_days, channel) DO NOTHING`,
              [item.occ_id, item.offsetDays, tgRes.ok, tgRes.ok ? null : tgRes.error]
            );
          }
        }
      }
    }

    // 2. Gửi tin riêng cho từng thành viên (KHÔNG BAO GIỜ vào nhóm)
    const privatePreviews: any[] = [];
    for (const [ownerId, items] of privateByOwner.entries()) {
      const mRes = await query(
        'SELECT display_name, zalo_chat_id FROM lich_nha.members WHERE id = $1',
        [ownerId]
      );
      const member = mRes.rows[0];
      const chatId = member?.zalo_chat_id;

      const lines = [`Nhắc riêng ${member?.display_name || 'bạn'}:`];
      for (const item of items) {
        const prefix = item.offsetDays === 0 ? 'Hôm nay' : item.offsetDays === 1 ? 'Ngày mai' : `Còn ${item.offsetDays} ngày`;
        lines.push(`- ${prefix} là ${item.title} (${item.lunar_label}). Bấm Soạn lời chúc trong app.`);
      }
      const text = lines.join('\n');
      privatePreviews.push({ owner: member?.display_name, text });

      const tgPrivateChatId = settings.member_telegram_chat_ids?.[ownerId];
      const tgPrivateItems = items.filter((i) => i.needTg);
      if (tgPrivateChatId && tgPrivateItems.length > 0) {
        const tgRes = await sendTelegramMessage(process.env.TELEGRAM_BOT_TOKEN, tgPrivateChatId, text, {
          dryRun,
        });
        if (!dryRun) {
          for (const item of tgPrivateItems) {
            await query(
              `INSERT INTO lich_nha.reminder_log (occurrence_id, offset_days, channel, ok, error)
               VALUES ($1, $2, 'webpush', $3, $4)
               ON CONFLICT (occurrence_id, offset_days, channel) DO NOTHING`,
              [item.occ_id, item.offsetDays, tgRes.ok, tgRes.ok ? null : tgRes.error]
            );
          }
        }
      }

      const zaloPrivateItems = items.filter((i) => i.needZalo);
      if (zaloPrivateItems.length === 0) continue;

      if (!chatId) {
        if (!dryRun) {
          for (const item of zaloPrivateItems) {
            await query(
              `INSERT INTO lich_nha.reminder_log (occurrence_id, offset_days, channel, ok, error)
               VALUES ($1, $2, 'zalo', false, 'Thành viên chưa có zalo_chat_id')
               ON CONFLICT (occurrence_id, offset_days, channel) DO NOTHING`,
              [item.occ_id, item.offsetDays]
            );
          }
        }
        continue;
      }

      const sendRes = await sendZaloMessage(process.env.ZALO_BOT_TOKEN, chatId, text, { dryRun });
      if (!dryRun) {
        for (const item of zaloPrivateItems) {
          await query(
            `INSERT INTO lich_nha.reminder_log (occurrence_id, offset_days, channel, ok, error)
             VALUES ($1, $2, 'zalo', $3, $4)
             ON CONFLICT (occurrence_id, offset_days, channel) DO NOTHING`,
            [item.occ_id, item.offsetDays, sendRes.ok, sendRes.ok ? null : sendRes.error]
          );
        }
      }
    }

    // 3. Sáng thứ Hai: tin tổng hợp sinh nhật người quen trong tuần (bỏ qua nếu vượt ngưỡng 300 tin/tháng)
    if (isMonday && !overThreshold) {
      for (const [ownerId, bdays] of mondayBirthdaysByOwner.entries()) {
        const mRes = await query('SELECT zalo_chat_id FROM lich_nha.members WHERE id = $1', [ownerId]);
        const chatId = mRes.rows[0]?.zalo_chat_id;
        if (!chatId) continue;
        const summary = `Tuần này có ${bdays.length} sinh nhật người quen: ${bdays
          .map((b) => `${b.title.replace(/^Sinh nhật\s+/i, '')} (${b.solar_date})`)
          .join(', ')}.`;
        await sendZaloMessage(process.env.ZALO_BOT_TOKEN, chatId, summary, { dryRun });
      }
    }

    report.push({
      family: fam.name,
      dryRun,
      monthlySent,
      overThreshold,
      groupMessage: groupPreview,
      privateMessages: privatePreviews,
    });
  }

  return NextResponse.json({ ok: true, date: todayStr, dryRun, report });
}
