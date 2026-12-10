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
  if (session.member.role !== 'admin') {
    return NextResponse.json({ error: 'Chỉ quản trị mới sửa được sự kiện.' }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));

  const check = await query(
    'SELECT id FROM lich_nha.events WHERE id = $1 AND family_id = $2',
    [id, session.family.id]
  );
  if (check.rows.length === 0) {
    return NextResponse.json({ error: 'Không tìm thấy sự kiện.' }, { status: 404 });
  }

  const visibility = body.visibility === 'rieng' ? 'rieng' : body.visibility === 'ca_nha' ? 'ca_nha' : null;
  await query(
    `UPDATE lich_nha.events SET
      title = COALESCE($1, title),
      kind = COALESCE($2, kind),
      calendar = COALESCE($3, calendar),
      lunar_day = $4,
      lunar_month = $5,
      solar_day = $6,
      solar_month = $7,
      repeat = COALESCE($8, repeat),
      one_time_date = $9,
      with_tien_thuong = COALESCE($10, with_tien_thuong),
      location = $11,
      active = COALESCE($12, active),
      visibility = COALESCE($13, visibility),
      owner_member_id = CASE WHEN $13 = 'rieng' THEN $14::uuid WHEN $13 = 'ca_nha' THEN NULL ELSE owner_member_id END
    WHERE id = $15 AND family_id = $16`,
    [
      body.title ? String(body.title).trim() : null,
      body.kind || null,
      body.calendar || null,
      body.calendar === 'am' ? Number(body.lunar_day) || null : null,
      body.calendar === 'am' ? Number(body.lunar_month) || null : null,
      body.calendar === 'duong' ? Number(body.solar_day) || null : null,
      body.calendar === 'duong' ? Number(body.solar_month) || null : null,
      body.repeat || null,
      body.repeat === 'mot_lan' ? body.one_time_date || null : null,
      body.with_tien_thuong !== undefined ? Boolean(body.with_tien_thuong) : null,
      body.location !== undefined ? body.location?.trim() || null : null,
      body.active !== undefined ? Boolean(body.active) : null,
      visibility,
      session.member.id,
      id,
      session.family.id,
    ]
  );

  const today = todayVnIso();
  // Xóa các lần sắp tới chưa làm để sinh lại theo lịch mới
  await query(
    `DELETE FROM lich_nha.occurrences
     WHERE event_id = $1 AND solar_date >= $2::date AND status = 'sap_toi'`,
    [id, today]
  );

  if (body.active !== false) {
    const defaultTo = addMonthsIso(today, 24);
    const toDate =
      body.repeat === 'mot_lan' && body.one_time_date && body.one_time_date > defaultTo
        ? body.one_time_date
        : defaultTo;
    await generateOccurrences(session.family.id, today, toDate, {
      eventId: id,
    });
  }

  return NextResponse.json({ ok: true });
}
