import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';
import { generateOccurrences, todayVnIso, addMonthsIso } from '@/lib/occurrences.mjs';

export async function GET(req: NextRequest) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

  const tagId = req.nextUrl.searchParams.get('tagId');
  const q = req.nextUrl.searchParams.get('q')?.trim();

  // BẮT BUỘC lọc quyền xem ở máy chủ!
  let sql = `
    SELECT c.*,
      COALESCE(
        (SELECT json_agg(json_build_object('id', t.id, 'name', t.name, 'color', t.color))
         FROM lich_nha.contact_tags ct
         JOIN lich_nha.tags t ON t.id = ct.tag_id
         WHERE ct.contact_id = c.id),
        '[]'::json
      ) AS tags,
      (SELECT json_agg(json_build_object('id', e.id, 'title', e.title, 'calendar', e.calendar, 'lunar_day', e.lunar_day, 'lunar_month', e.lunar_month, 'solar_day', e.solar_day, 'solar_month', e.solar_month))
       FROM lich_nha.events e
       WHERE e.source_contact_id = c.id AND e.kind = 'ky_niem') AS anniversaries
    FROM lich_nha.contacts c
    WHERE c.family_id = $1
      AND (c.visibility = 'ca_nha' OR c.owner_member_id = $2)
  `;
  const params: any[] = [session.family.id, session.member.id];

  if (q) {
    params.push(`%${q}%`);
    sql += ` AND c.display_name ILIKE $${params.length}`;
  }
  if (tagId) {
    params.push(tagId);
    sql += ` AND EXISTS (SELECT 1 FROM lich_nha.contact_tags ct WHERE ct.contact_id = c.id AND ct.tag_id = $${params.length})`;
  }
  sql += ' ORDER BY c.display_name ASC';

  const contactsRes = await query(sql, params);
  const tagsRes = await query(
    'SELECT id, name, color FROM lich_nha.tags WHERE family_id = $1 ORDER BY name ASC',
    [session.family.id]
  );

  return NextResponse.json({
    contacts: contactsRes.rows,
    tags: tagsRes.rows,
    current_member_id: session.member.id,
  });
}

export async function POST(req: NextRequest) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const displayName = String(body.display_name || '').trim();
  if (!displayName) {
    return NextResponse.json({ error: 'Chưa nhập tên người quen.' }, { status: 400 });
  }

  const visibility = body.visibility === 'ca_nha' ? 'ca_nha' : 'rieng';
  const birthCalendar = body.birth_calendar === 'am' ? 'am' : body.birth_calendar === 'duong' ? 'duong' : null;
  const birthDay = body.birth_day ? Number(body.birth_day) : null;
  const birthMonth = body.birth_month ? Number(body.birth_month) : null;
  const birthYear = body.birth_year ? Number(body.birth_year) : null;

  const ins = await query(
    `INSERT INTO lich_nha.contacts (
      family_id, owner_member_id, visibility, display_name,
      birth_calendar, birth_day, birth_month, birth_year, zalo_phone, notes
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
    [
      session.family.id,
      session.member.id,
      visibility,
      displayName,
      birthCalendar,
      birthDay,
      birthMonth,
      birthYear,
      body.zalo_phone?.trim() || null,
      body.notes?.trim() || null,
    ]
  );

  const contactId = ins.rows[0].id;

  // Gắn nhãn
  for (const tId of body.tag_ids || []) {
    await query(
      'INSERT INTO lich_nha.contact_tags (contact_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [contactId, tId]
    );
  }

  // Tạo sự kiện sinh nhật nếu có ngày tháng
  if (birthCalendar && birthDay && birthMonth) {
    const ev = await query(
      `INSERT INTO lich_nha.events (
        family_id, kind, title, source_contact_id, visibility, owner_member_id,
        calendar, lunar_day, lunar_month, solar_day, solar_month,
        repeat, remind_offsets, color, created_by
      ) VALUES ($1,'sinh_nhat',$2,$3,$4,$5,$6,$7,$8,$9,$10,'nam',$11,'#C2410C',$5) RETURNING id`,
      [
        session.family.id,
        `Sinh nhật ${displayName}`,
        contactId,
        visibility,
        session.member.id,
        birthCalendar,
        birthCalendar === 'am' ? birthDay : null,
        birthCalendar === 'am' ? birthMonth : null,
        birthCalendar === 'duong' ? birthDay : null,
        birthCalendar === 'duong' ? birthMonth : null,
        [1, 0],
      ]
    );
    await generateOccurrences(session.family.id, todayVnIso(), addMonthsIso(todayVnIso(), 24), {
      eventId: ev.rows[0].id,
    });
  }

  // Tạo ngày kỷ niệm khác nếu có
  if (body.anniversary_title && body.anniversary_day && body.anniversary_month) {
    const annCal = body.anniversary_calendar === 'am' ? 'am' : 'duong';
    const annDay = Number(body.anniversary_day);
    const annMonth = Number(body.anniversary_month);
    const evAnn = await query(
      `INSERT INTO lich_nha.events (
        family_id, kind, title, source_contact_id, visibility, owner_member_id,
        calendar, lunar_day, lunar_month, solar_day, solar_month,
        repeat, remind_offsets, color, created_by
      ) VALUES ($1,'ky_niem',$2,$3,$4,$5,$6,$7,$8,$9,$10,'nam',$11,'#A16207',$5) RETURNING id`,
      [
        session.family.id,
        String(body.anniversary_title).trim(),
        contactId,
        visibility,
        session.member.id,
        annCal,
        annCal === 'am' ? annDay : null,
        annCal === 'am' ? annMonth : null,
        annCal === 'duong' ? annDay : null,
        annCal === 'duong' ? annMonth : null,
        [1, 0],
      ]
    );
    await generateOccurrences(session.family.id, todayVnIso(), addMonthsIso(todayVnIso(), 24), {
      eventId: evAnn.rows[0].id,
    });
  }

  return NextResponse.json({ ok: true, id: contactId });
}
