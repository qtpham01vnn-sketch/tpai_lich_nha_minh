import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';
import { generateOccurrences, todayVnIso, addMonthsIso } from '@/lib/occurrences.mjs';

async function getEditableEvent(eventId: string, familyId: string, memberId: string, role: string) {
  const res = await query(
    'SELECT id, owner_member_id, visibility FROM lich_nha.events WHERE id = $1 AND family_id = $2',
    [eventId, familyId]
  );
  if (res.rows.length === 0) return { error: 'Không tìm thấy sự kiện.', status: 404 };
  const ev = res.rows[0];

  const isOwner = ev.owner_member_id === memberId;
  const isAdminShared = role === 'admin' && ev.visibility === 'ca_nha' && !ev.owner_member_id;
  if (!isOwner && !isAdminShared) {
    return { error: 'Bạn không có quyền sửa hoặc xóa sự kiện này.', status: 403 };
  }
  return { ev };
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

  const { id } = await context.params;
  const perm = await getEditableEvent(id, session.family.id, session.member.id, session.member.role);
  if ('error' in perm) {
    return NextResponse.json({ error: perm.error }, { status: perm.status });
  }

  const body = await req.json().catch(() => ({}));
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
      owner_member_id = COALESCE(owner_member_id, CASE WHEN $13 = 'rieng' THEN $14::uuid ELSE NULL END)
    WHERE id = $15 AND family_id = $16`,
    [
      body.title ? String(body.title).trim() : null,
      body.kind || null,
      body.calendar || null,
      body.calendar === 'am' && body.repeat !== 'mot_lan' ? Number(body.lunar_day) || null : null,
      body.calendar === 'am' && body.repeat !== 'mot_lan' ? Number(body.lunar_month) || null : null,
      body.calendar === 'duong' && body.repeat !== 'mot_lan' ? Number(body.solar_day) || null : null,
      body.calendar === 'duong' && body.repeat !== 'mot_lan' ? Number(body.solar_month) || null : null,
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

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });

  const { id } = await context.params;
  const perm = await getEditableEvent(id, session.family.id, session.member.id, session.member.role);
  if ('error' in perm) {
    return NextResponse.json({ error: perm.error }, { status: perm.status });
  }

  await query('DELETE FROM lich_nha.events WHERE id = $1 AND family_id = $2', [
    id,
    session.family.id,
  ]);
  return NextResponse.json({ ok: true });
}
