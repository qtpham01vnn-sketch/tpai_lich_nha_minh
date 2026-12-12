import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db.mjs';
import { todayVnIso } from '@/lib/occurrences.mjs';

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

export async function POST(req: NextRequest) {
  if (!verifySecret(req)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const zaloUserId = String(body.zalo_user_id || '').trim();
  const action = String(body.action || '').trim();

  if (!zaloUserId) {
    return NextResponse.json({ ok: false, error: 'Thiếu zalo_user_id' }, { status: 400 });
  }

  const memRes = await query(
    `SELECT m.id AS member_id, m.display_name, m.family_id
     FROM lich_nha.members m
     WHERE m.zalo_chat_id = $1
     LIMIT 1`,
    [zaloUserId]
  );
  const member = memRes.rows[0];
  if (!member) {
    return NextResponse.json(
      { ok: false, authorized: false, error: 'Tài khoản Zalo chưa gắn vào thành viên nào trong Lịch nhà mình.' },
      { status: 403 }
    );
  }

  if (action === 'check_member') {
    return NextResponse.json({ ok: true, authorized: true, member_name: member.display_name });
  }

  if (action === 'add_note') {
    const text = String(body.text || '').trim().slice(0, 300);
    if (!text) {
      return NextResponse.json({ ok: false, error: 'Nội dung ghi chú trống.' }, { status: 400 });
    }
    const visibility = body.is_group ? 'ca_nha' : 'rieng';
    const ins = await query(
      `INSERT INTO lich_nha.quick_notes (family_id, member_id, text, due_date, visibility)
       VALUES ($1, $2, $3, $4::date, $5)
       RETURNING id, text, visibility`,
      [member.family_id, member.member_id, text, todayVnIso(), visibility]
    );
    return NextResponse.json({
      ok: true,
      member_name: member.display_name,
      note: ins.rows[0],
    });
  }

  if (action === 'done_task') {
    const keyword = String(body.keyword || '').trim().slice(0, 120);
    if (!keyword) {
      return NextResponse.json({ ok: false, error: 'Chưa rõ tên việc cần đánh dấu xong.' }, { status: 400 });
    }
    const isGroup = Boolean(body.is_group);
    const findRes = await query(
      `SELECT ci.id, ci.text, e.title AS event_title, o.solar_date::text
       FROM lich_nha.checklist_items ci
       JOIN lich_nha.occurrences o ON o.id = ci.occurrence_id
       JOIN lich_nha.events e ON e.id = o.event_id
       WHERE o.family_id = $1
         AND ci.done = false
         AND o.solar_date >= ($2::date - interval '1 day')
         AND o.solar_date <= ($2::date + interval '30 days')
         AND ($3::boolean = true AND e.visibility = 'ca_nha' OR $3::boolean = false AND (e.visibility = 'ca_nha' OR e.owner_member_id = $4))
         AND ci.text ILIKE $5
       ORDER BY o.solar_date ASC, ci.sort ASC
       LIMIT 1`,
      [member.family_id, todayVnIso(), isGroup, member.member_id, `%${keyword}%`]
    );
    const item = findRes.rows[0];
    if (!item) {
      return NextResponse.json(
        { ok: false, error: `Không tìm thấy việc chưa xong nào khớp "${keyword}" trong 30 ngày tới.` },
        { status: 404 }
      );
    }

    await query(
      `UPDATE lich_nha.checklist_items
       SET done = true, done_by = $1, done_at = now()
       WHERE id = $2`,
      [member.member_id, item.id]
    );

    return NextResponse.json({
      ok: true,
      member_name: member.display_name,
      item,
    });
  }

  return NextResponse.json({ ok: false, error: 'Hành động không hợp lệ.' }, { status: 400 });
}
