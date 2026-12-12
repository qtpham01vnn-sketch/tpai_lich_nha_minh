import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';
import { jdFromDate } from '@/lib/amlich.mjs';
import { parseIsoDate, tenDipHienThi } from '@/lib/lich-logic.mjs';
import { todayVnIso } from '@/lib/occurrences.mjs';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
  const { id } = await context.params;

  const res = await query(
    `SELECT
       o.id, o.solar_date::text, o.lunar_label, o.is_tien_thuong, o.status, o.done_at,
       e.id AS event_id, e.kind, e.title, e.location, e.visibility, e.owner_member_id,
       p.full_name AS person_name, p.burial_place, p.favorite_dishes
     FROM lich_nha.occurrences o
     JOIN lich_nha.events e ON e.id = o.event_id
     LEFT JOIN lich_nha.persons p ON p.id = e.source_person_id
     WHERE o.id = $1
       AND o.family_id = $2
       AND (e.visibility = 'ca_nha' OR e.owner_member_id = $3)`,
    [id, session.family.id, session.member.id]
  );

  if (res.rows.length === 0) {
    return NextResponse.json({ error: 'Không tìm thấy dịp này.' }, { status: 404 });
  }

  const occ = res.rows[0];
  const settings = session.family.settings || {};
  const displayTitle = tenDipHienThi(occ, occ, settings);

  const todayParsed = parseIsoDate(todayVnIso())!;
  const occParsed = parseIsoDate(occ.solar_date)!;
  const daysLeft =
    jdFromDate(occParsed.day, occParsed.month, occParsed.year) -
    jdFromDate(todayParsed.day, todayParsed.month, todayParsed.year);

  const itemsRes = await query(
    `SELECT ci.id, ci.text, ci.note, ci.done, ci.done_at, ci.sort,
            ci.assignee_member_id,
            m.display_name AS done_by_name,
            am.display_name AS assignee_name
     FROM lich_nha.checklist_items ci
     LEFT JOIN lich_nha.members m ON m.id = ci.done_by
     LEFT JOIN lich_nha.members am ON am.id = ci.assignee_member_id
     WHERE ci.occurrence_id = $1
     ORDER BY ci.done ASC, ci.sort ASC, ci.id ASC`,
    [id]
  );

  const membersRes = await query(
    `SELECT id, display_name FROM lich_nha.members WHERE family_id = $1 ORDER BY created_at ASC`,
    [session.family.id]
  );

  return NextResponse.json({
    occurrence: { ...occ, title: displayTitle, days_left: daysLeft },
    checklist: itemsRes.rows,
    members: membersRes.rows,
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const status = body.status === 'xong' ? 'xong' : 'sap_toi';

  const check = await query(
    `SELECT o.id FROM lich_nha.occurrences o
     JOIN lich_nha.events e ON e.id = o.event_id
     WHERE o.id = $1 AND o.family_id = $2 AND (e.visibility = 'ca_nha' OR e.owner_member_id = $3)`,
    [id, session.family.id, session.member.id]
  );
  if (check.rows.length === 0) {
    return NextResponse.json({ error: 'Không có quyền cập nhật dịp này.' }, { status: 404 });
  }

  await query(
    `UPDATE lich_nha.occurrences
     SET status = $1, done_at = CASE WHEN $1 = 'xong' THEN now() ELSE NULL END
     WHERE id = $2`,
    [status, id]
  );

  return NextResponse.json({ ok: true, status });
}
