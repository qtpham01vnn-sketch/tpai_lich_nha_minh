import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db.mjs';
import { generateOccurrences, todayVnIso } from '@/lib/occurrences.mjs';
import { parseIsoDate, tenDipHienThi, filterMonthlyOverlappingLe } from '@/lib/lich-logic.mjs';
import { jdFromDate, solarToLunar, canChiYear } from '@/lib/amlich.mjs';

const WEEKDAYS_VI = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

function addDaysIso(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

function formatDayInfo(iso: string) {
  const p = parseIsoDate(iso)!;
  const dow = WEEKDAYS_VI[new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay()];
  const lunar = solarToLunar(p.day, p.month, p.year);
  return {
    solar_date: iso,
    weekday: dow,
    lunar_label: `${lunar.day}/${lunar.month}${lunar.leap ? ' nhuận' : ''} âm lịch (năm ${canChiYear(lunar.year)})`,
  };
}

function verifySecret(req: NextRequest): boolean {
  const expected = process.env.PU_API_SECRET || '';
  if (!expected) return false;
  const auth = req.headers.get('authorization') || '';
  const bearer = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const headerSecret = (req.headers.get('x-pu-secret') || '').trim();
  const provided = bearer || headerSecret;
  if (!provided || provided.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(expected));
}

export async function GET(req: NextRequest) {
  if (!verifySecret(req)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const sp = req.nextUrl.searchParams;
  const isGroup = sp.get('is_group') === '1' || sp.get('is_group') === 'true';
  const zaloUserId = (sp.get('zalo_user_id') || '').trim();
  const groupId = (sp.get('group_id') || '').trim();
  const rawDays = Number(sp.get('days') || 30);
  const days = Number.isFinite(rawDays) ? Math.min(Math.max(Math.trunc(rawDays), 1), 365) : 30;

  let family: { id: string; name: string; settings: Record<string, any> } | null = null;
  let member: { id: string; display_name: string } | null = null;

  if (isGroup) {
    if (!groupId) {
      return NextResponse.json({ ok: false, error: 'Thiếu group_id cho tin nhắn nhóm.' }, { status: 400 });
    }
    const famRes = await query('SELECT id, name, settings FROM lich_nha.families');
    const envGroup = (process.env.ZALO_FAMILY_CHAT_ID || '').trim();
    family =
      famRes.rows.find((f: any) => {
        const famZalo = String(f.settings?.zalo_chat_id || '').trim();
        return famZalo === groupId || (!famZalo && envGroup && envGroup === groupId);
      }) || null;

    if (!family) {
      return NextResponse.json(
        { ok: false, authorized: false, error: 'Nhóm Zalo này chưa được gắn vào Lịch nhà mình.' },
        { status: 403 }
      );
    }
  } else {
    if (!zaloUserId) {
      return NextResponse.json({ ok: false, error: 'Thiếu zalo_user_id.' }, { status: 400 });
    }
    const memRes = await query(
      `SELECT m.id AS member_id, m.display_name, f.id AS family_id, f.name AS family_name, f.settings
       FROM lich_nha.members m
       JOIN lich_nha.families f ON f.id = m.family_id
       WHERE m.zalo_chat_id = $1
       LIMIT 1`,
      [zaloUserId]
    );
    const row = memRes.rows[0];
    if (!row) {
      return NextResponse.json(
        {
          ok: false,
          authorized: false,
          error: 'Tài khoản Zalo này chưa được gắn với thành viên nào trong Lịch nhà mình.',
        },
        { status: 403 }
      );
    }
    family = { id: row.family_id, name: row.family_name, settings: row.settings || {} };
    member = { id: row.member_id, display_name: row.display_name };
  }

  const todayStr = todayVnIso();
  const startStr = addDaysIso(todayStr, -7);
  const endStr = addDaysIso(todayStr, days);
  const todayParsed = parseIsoDate(todayStr)!;
  const todayJd = jdFromDate(todayParsed.day, todayParsed.month, todayParsed.year);

  await generateOccurrences(family.id, startStr, addDaysIso(todayStr, Math.max(days + 5, 95))).catch(() => {});

  // Phân quyền chặt:
  // - Trong nhóm: CHỈ lấy sự kiện chung (ca_nha).
  // - Nhắn riêng: lấy sự kiện chung (ca_nha) + sự kiện riêng của đúng thành viên đang nhắn.
  const occRes = isGroup
    ? await query(
        `SELECT
           o.id AS occ_id, o.solar_date::text, o.lunar_label, o.is_tien_thuong, o.status,
           e.id AS event_id, e.kind, e.title, e.visibility, e.location,
           (SELECT count(*)::int FROM lich_nha.checklist_items ci WHERE ci.occurrence_id = o.id AND ci.done = false) AS pending_tasks,
           (SELECT array_agg(ci.text ORDER BY ci.sort) FROM lich_nha.checklist_items ci WHERE ci.occurrence_id = o.id AND ci.done = false) AS pending_texts
         FROM lich_nha.occurrences o
         JOIN lich_nha.events e ON e.id = o.event_id
         WHERE o.family_id = $1
           AND o.solar_date >= $2::date
           AND o.solar_date <= $3::date
           AND o.status IN ('sap_toi', 'da_xong')
           AND e.visibility = 'ca_nha'
         ORDER BY o.solar_date ASC`,
        [family.id, startStr, endStr]
      )
    : await query(
        `SELECT
           o.id AS occ_id, o.solar_date::text, o.lunar_label, o.is_tien_thuong, o.status,
           e.id AS event_id, e.kind, e.title, e.visibility, e.location,
           (SELECT count(*)::int FROM lich_nha.checklist_items ci WHERE ci.occurrence_id = o.id AND ci.done = false) AS pending_tasks,
           (SELECT array_agg(ci.text ORDER BY ci.sort) FROM lich_nha.checklist_items ci WHERE ci.occurrence_id = o.id AND ci.done = false) AS pending_texts
         FROM lich_nha.occurrences o
         JOIN lich_nha.events e ON e.id = o.event_id
         WHERE o.family_id = $1
           AND o.solar_date >= $2::date
           AND o.solar_date <= $3::date
           AND o.status IN ('sap_toi', 'da_xong')
           AND (e.visibility = 'ca_nha' OR (e.visibility = 'rieng' AND e.owner_member_id = $4))
         ORDER BY o.solar_date ASC`,
        [family.id, startStr, endStr, member!.id]
      );

  const settings = family.settings || {};
  const filtered = filterMonthlyOverlappingLe(occRes.rows);
  const items = filtered.map((occ: any) => {
    const p = parseIsoDate(occ.solar_date)!;
    const offsetDays = jdFromDate(p.day, p.month, p.year) - todayJd;
    const dow = WEEKDAYS_VI[new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay()];
    return {
      solar_date: occ.solar_date,
      weekday: dow,
      offset_days: offsetDays,
      lunar_label: occ.lunar_label,
      title: tenDipHienThi(occ, occ, settings),
      kind: occ.kind,
      visibility: occ.visibility,
      is_tien_thuong: Boolean(occ.is_tien_thuong),
      status: occ.status,
      location: occ.location || null,
      pending_tasks: occ.pending_tasks || 0,
      pending_texts: Array.isArray(occ.pending_texts) ? occ.pending_texts : [],
    };
  });

  return NextResponse.json({
    ok: true,
    authorized: true,
    scope: isGroup ? 'ca_nha' : 'ca_nha_va_rieng',
    member_name: member?.display_name || null,
    family_name: family.name,
    today: formatDayInfo(todayStr),
    tomorrow: formatDayInfo(addDaysIso(todayStr, 1)),
    days,
    items,
  });
}
