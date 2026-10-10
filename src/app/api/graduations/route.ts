import { requireRole } from "@/lib/auth";
import { getDb, newId } from "@/lib/db";
import { withErrorHandling } from "@/lib/apiError";
import {
  badRequest,
  textField,
  notify,
  notifyAdmins,
  canManageParticipant,
  progressColumns,
  trainerScope,
} from "@/lib/programme";
export const GET = withErrorHandling(async () => {
  const actor = await requireRole("admin", "trainer", "participant");
  if (actor instanceof Response) return actor;
  const scope =
    actor.role === "admin"
      ? "TRUE"
      : actor.role === "participant"
        ? "u.id=?"
        : trainerScope;
  const nominations = await getDb()
    .prepare(
      `SELECT n.*,u.first_name,${progressColumns} FROM graduation_nominations n JOIN users u ON u.id=n.participant_id WHERE ${scope} ORDER BY n.created_at DESC`,
    )
    .all(
      ...(actor.role === "admin"
        ? []
        : actor.role === "trainer"
          ? [actor.id, actor.id]
          : [actor.id]),
    );
  return Response.json({ nominations });
});
export const POST = withErrorHandling(async (req: Request) => {
  const actor = await requireRole("trainer", "admin");
  if (actor instanceof Response) return actor;
  const b = await req.json().catch(() => null);
  if (!textField(b?.participantId) || !textField(b?.reason, 3000))
    return badRequest("Participant and assessment evidence are required.");
  return getDb().transaction(async (tx) => {
    const p = await tx
      .prepare<{ graduation_status: string }>(
        "SELECT graduation_status FROM users WHERE id=? AND role='participant' FOR UPDATE",
      )
      .get(b.participantId);
    if (!p) return badRequest("Participant not found.", 404);
    if (!(await canManageParticipant(actor, b.participantId, tx)))
      return badRequest("This participant is outside your track.", 403);
    if (p.graduation_status !== "learning")
      return badRequest("Participant is already nominated or graduated.", 409);
    const id = newId("grad");
    await tx
      .prepare(
        "INSERT INTO graduation_nominations(id,participant_id,nominated_by,reason) VALUES (?,?,?,?)",
      )
      .run(id, b.participantId, actor.id, b.reason.trim());
    await tx
      .prepare("UPDATE users SET graduation_status='nominated' WHERE id=?")
      .run(b.participantId);
    await notifyAdmins(
      tx,
      actor.id,
      "A graduation nomination needs review.",
      "/admin/programme",
    );
    await notify(
      tx,
      b.participantId,
      actor.id,
      "Your trainer nominated you for graduation. An administrator will review it.",
      "/programme",
    );
    return Response.json({ ok: true, id }, { status: 201 });
  })();
});
export const PATCH = withErrorHandling(async (req: Request) => {
  const actor = await requireRole("admin");
  if (actor instanceof Response) return actor;
  const b = await req.json().catch(() => null);
  if (
    !textField(b?.id) ||
    !["approve", "reject"].includes(b?.action) ||
    !textField(b?.note, 1000)
  )
    return badRequest("Select a decision and add your review note.");
  return getDb().transaction(async (tx) => {
    const n = await tx
      .prepare<{
        participant_id: string;
        nominated_by: string;
        status: string;
      }>("SELECT * FROM graduation_nominations WHERE id=? FOR UPDATE")
      .get(b.id);
    if (!n || n.status !== "pending")
      return badRequest("Nomination is no longer pending.", 409);
    const approved = b.action === "approve";
    await tx
      .prepare(
        "UPDATE graduation_nominations SET status=?,reviewed_by=?,review_note=?,reviewed_at=NOW() WHERE id=?",
      )
      .run(approved ? "approved" : "rejected", actor.id, b.note.trim(), b.id);
    await tx
      .prepare(
        "UPDATE users SET graduation_status=?,graduated_at=CASE WHEN ? THEN NOW() ELSE NULL END WHERE id=?",
      )
      .run(approved ? "graduated" : "learning", approved, n.participant_id);
    await notify(
      tx,
      n.participant_id,
      actor.id,
      approved
        ? "Congratulations! Your graduation has been approved."
        : "Your graduation review needs further work. See the review note.",
      "/programme",
    );
    if (n.nominated_by)
      await notify(
        tx,
        n.nominated_by,
        actor.id,
        `Graduation nomination ${approved ? "approved" : "returned for further work"}.`,
        "/trainer/programme",
      );
    return Response.json({ ok: true });
  })();
});
