import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';
import { generateOccurrences, todayVnIso, addMonthsIso } from '@/lib/occurrences.mjs';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));

  const check = await query(
    `SELECT id, display_name FROM lich_nha.contacts
     WHERE id = $1 AND family_id = $2 AND owner_member_id = $3`,
    [id, session.family.id, session.member.id]
  );
  if (check.rows.length === 0) {
    return NextResponse.json({ error: 'Không có quyền sửa người quen này.' }, { status: 403 });
  }

  const displayName = body.display_name?.trim() || check.rows[0].display_name;
  const visibility = body.visibility === 'ca_nha' ? 'ca_nha' : 'rieng';
  const hasBirthPayload =
    'birth_calendar' in body || 'birth_day' in body || 'birth_month' in body || 'birth_year' in body;

  const birthCalendar =
    body.birth_calendar === 'am' ? 'am' : body.birth_calendar === 'duong' ? 'duong' : null;
  const birthDay = body.birth_day ? Number(body.birth_day) : null;
  const birthMonth = body.birth_month ? Number(body.birth_month) : null;
  const birthYear = body.birth_year ? Number(body.birth_year) : null;

  if (hasBirthPayload) {
    await query(
      `UPDATE lich_nha.contacts
       SET display_name = $1,
           visibility = $2,
           notes = $3,
           birth_calendar = $4,
           birth_day = $5,
           birth_month = $6,
           birth_year = $7
       WHERE id = $8`,
      [
        displayName,
        visibility,
        body.notes ?? null,
        birthCalendar && birthDay && birthMonth ? birthCalendar : null,
        birthCalendar && birthDay && birthMonth ? birthDay : null,
        birthCalendar && birthDay && birthMonth ? birthMonth : null,
        birthYear,
        id,
      ]
    );
  } else {
    await query(
      `UPDATE lich_nha.contacts
       SET display_name = $1,
           visibility = $2,
           notes = $3
       WHERE id = $4`,
      [displayName, visibility, body.notes ?? null, id]
    );
  }

  // Đồng bộ visibility sang các sự kiện gắn với người quen này
  await query('UPDATE lich_nha.events SET visibility = $1 WHERE source_contact_id = $2', [
    visibility,
    id,
  ]);

  if (hasBirthPayload) {
    const existingEv = await query(
      `SELECT id FROM lich_nha.events
       WHERE source_contact_id = $1 AND kind = 'sinh_nhat'
       LIMIT 1`,
      [id]
    );

    if (birthCalendar && birthDay && birthMonth) {
      let evId = existingEv.rows[0]?.id;
      if (evId) {
        await query(
          `UPDATE lich_nha.events
           SET title = $1,
               calendar = $2,
               lunar_day = $3,
               lunar_month = $4,
               solar_day = $5,
               solar_month = $6,
               visibility = $7
           WHERE id = $8`,
          [
            `Sinh nhật ${displayName}`,
            birthCalendar,
            birthCalendar === 'am' ? birthDay : null,
            birthCalendar === 'am' ? birthMonth : null,
            birthCalendar === 'duong' ? birthDay : null,
            birthCalendar === 'duong' ? birthMonth : null,
            visibility,
            evId,
          ]
        );
        await query('DELETE FROM lich_nha.occurrences WHERE event_id = $1', [evId]);
      } else {
        const insEv = await query(
          `INSERT INTO lich_nha.events (
            family_id, kind, title, source_contact_id, visibility, owner_member_id,
            calendar, lunar_day, lunar_month, solar_day, solar_month,
            repeat, remind_offsets, color, created_by
          ) VALUES ($1,'sinh_nhat',$2,$3,$4,$5,$6,$7,$8,$9,$10,'nam',$11,'#C2410C',$5) RETURNING id`,
          [
            session.family.id,
            `Sinh nhật ${displayName}`,
            id,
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
        evId = insEv.rows[0].id;
      }
      await generateOccurrences(session.family.id, todayVnIso(), addMonthsIso(todayVnIso(), 24), {
        eventId: evId,
      });
    } else if (existingEv.rows[0]?.id) {
      await query('DELETE FROM lich_nha.events WHERE id = $1', [existingEv.rows[0].id]);
    }
  }

  if (Array.isArray(body.tag_ids)) {
    await query('DELETE FROM lich_nha.contact_tags WHERE contact_id = $1', [id]);
    for (const tId of body.tag_ids) {
      await query(
        'INSERT INTO lich_nha.contact_tags (contact_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [id, tId]
      );
    }
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
  const { id } = await context.params;

  const check = await query(
    `SELECT id FROM lich_nha.contacts
     WHERE id = $1 AND family_id = $2 AND owner_member_id = $3`,
    [id, session.family.id, session.member.id]
  );
  if (check.rows.length === 0) {
    return NextResponse.json({ error: 'Không có quyền xóa.' }, { status: 403 });
  }

  await query('DELETE FROM lich_nha.events WHERE source_contact_id = $1', [id]);
  await query('DELETE FROM lich_nha.contacts WHERE id = $1', [id]);
  return NextResponse.json({ ok: true });
}
