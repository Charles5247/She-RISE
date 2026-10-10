import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { withErrorHandling } from "@/lib/apiError";
import {
  badRequest,
  textField,
  canManageParticipant,
  notify,
  trainerScope,
} from "@/lib/programme";
export const GET = withErrorHandling(async () => {
  const actor = await requireRole("admin", "trainer", "participant");
  if (actor instanceof Response) return actor;
  const where =
    actor.role === "admin"
      ? "TRUE"
      : actor.role === "participant"
        ? "u.id=?"
        : trainerScope;
  return Response.json({
    assignments: await getDb()
      .prepare(
        `SELECT a.*,u.first_name AS participant_name,t.first_name AS trainer_name FROM learning_assignments a JOIN users u ON u.id=a.participant_id LEFT JOIN users t ON t.id=a.assigned_by WHERE ${where} ORDER BY a.created_at DESC`,
      )
      .all(
        ...(actor.role === "admin"
          ? []
          : actor.role === "trainer"
            ? [actor.id, actor.id]
            : [actor.id]),
      ),
  });
});
export const PATCH = withErrorHandling(async (req: Request) => {
  const actor = await requireRole("admin", "trainer", "participant");
  if (actor instanceof Response) return actor;
  const b = await req.json().catch(() => null);
  if (!textField(b?.id)) return badRequest("Assignment ID required.");
  return getDb().transaction(async (tx) => {
    const a = await tx
      .prepare<{
        participant_id: string;
        assigned_by: string;
        submitted_at: string | null;
      }>("SELECT * FROM learning_assignments WHERE id=? FOR UPDATE")
      .get(b.id);
    if (!a) return badRequest("Assignment not found.", 404);
    if (actor.role === "participant") {
      if (a.participant_id !== actor.id)
        return badRequest("Not your assignment.", 403);
      if (!textField(b.submission, 10000))
        return badRequest(
          "Enter your answer or a description of your practical work.",
        );
      await tx
        .prepare(
          "UPDATE learning_assignments SET submission=?,submitted_at=NOW(),score=NULL,feedback=NULL,reviewed_at=NULL WHERE id=?",
        )
        .run(b.submission.trim(), b.id);
      if (a.assigned_by)
        await notify(
          tx,
          a.assigned_by,
          actor.id,
          "A participant submitted work for review.",
          "/trainer/programme",
        );
    } else {
      if (!(await canManageParticipant(actor, a.participant_id, tx)))
        return badRequest("Participant outside your track.", 403);
      if (!a.submitted_at) return badRequest("No submission to assess.", 409);
      if (
        !Number.isInteger(b.score) ||
        b.score < 0 ||
        b.score > 100 ||
        !textField(b.feedback, 3000)
      )
        return badRequest("Enter a score from 0 to 100 and feedback.");
      await tx
        .prepare(
          "UPDATE learning_assignments SET score=?,feedback=?,reviewed_at=NOW() WHERE id=?",
        )
        .run(b.score, b.feedback.trim(), b.id);
      await notify(
        tx,
        a.participant_id,
        actor.id,
        "Your assignment has been reviewed.",
        "/programme",
      );
    }
    return Response.json({ ok: true });
  })();
});
