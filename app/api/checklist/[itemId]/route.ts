import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { query } from '@/lib/db.mjs';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ itemId: string }> }
) {
  const session = await getSessionMember();
  if (!session) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
  const { itemId } = await context.params;
  const body = await req.json().catch(() => ({}));
  const hasDone = typeof body.done === 'boolean';
  const hasAssignee = Object.prototype.hasOwnProperty.call(body, 'assignee_member_id');

  const check = await query(
    `SELECT ci.id FROM lich_nha.checklist_items ci
     JOIN lich_nha.occurrences o ON o.id = ci.occurrence_id
     JOIN lich_nha.events e ON e.id = o.event_id
     WHERE ci.id = $1 AND o.family_id = $2 AND (e.visibility = 'ca_nha' OR e.owner_member_id = $3)`,
    [itemId, session.family.id, session.member.id]
  );
  if (check.rows.length === 0) {
    return NextResponse.json({ error: 'Không tìm thấy việc này.' }, { status: 404 });
  }

  if (hasDone) {
    const done = Boolean(body.done);
    await query(
      `UPDATE lich_nha.checklist_items
       SET done = $1,
           done_by = CASE WHEN $1 THEN $2::uuid ELSE NULL END,
           done_at = CASE WHEN $1 THEN now() ELSE NULL END
       WHERE id = $3`,
      [done, session.member.id, itemId]
    );
  }

  if (hasAssignee) {
    const rawId = body.assignee_member_id ? String(body.assignee_member_id).trim() : null;
    let validId: string | null = null;
    if (rawId) {
      const mCheck = await query(
        'SELECT id FROM lich_nha.members WHERE id = $1 AND family_id = $2',
        [rawId, session.family.id]
      );
      if (mCheck.rows[0]) validId = mCheck.rows[0].id;
    }
    await query(
      `UPDATE lich_nha.checklist_items SET assignee_member_id = $1 WHERE id = $2`,
      [validId, itemId]
    );
  }

  return NextResponse.json({ ok: true });
}
