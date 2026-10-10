import { requireRole, getSessionUser } from "@/lib/auth";
import { getDb, newId } from "@/lib/db";
import { withErrorHandling } from "@/lib/apiError";
import {
  badRequest,
  textField,
  validLocation,
  notifyAdmins,
} from "@/lib/programme";
export const POST = withErrorHandling(async (req: Request) => {
  const b = await req.json().catch(() => null);
  if (
    !b ||
    !textField(b.fullName, 150) ||
    !/^\+?[0-9 ()-]{7,24}$/.test(b.phone || "") ||
    !validLocation(b.state, b.lga) ||
    !textField(b.source, 150) ||
    !textField(b.interest, 500) ||
    b.consent !== true ||
    (b.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email))
  )
    return badRequest(
      "Complete the referral details and confirm permission to contact the participant.",
    );
  const actor = await getSessionUser();
  try {
    return await getDb().transaction(async (tx) => {
      const id = newId("ref");
      await tx
        .prepare(
          "INSERT INTO referrals(id,full_name,phone,email,state,lga,source,interest,consent_at) VALUES (?,?,?,?,?,?,?,?,NOW())",
        )
        .run(
          id,
          b.fullName.trim(),
          b.phone.trim(),
          b.email?.trim().toLowerCase() || null,
          b.state,
          b.lga,
          b.source.trim(),
          b.interest.trim(),
        );
      await notifyAdmins(
        tx,
        actor?.id ?? null,
        "A new programme referral is ready for screening.",
        "/admin/intake",
      );
      return Response.json({ ok: true }, { status: 201 });
    })();
  } catch (e) {
    if ((e as { code?: string }).code === "23505")
      return Response.json({ ok: true }, { status: 201 });
    throw e;
  }
});
export const GET = withErrorHandling(async () => {
  const actor = await requireRole("admin");
  if (actor instanceof Response) return actor;
  return Response.json({
    referrals: await getDb()
      .prepare("SELECT * FROM referrals ORDER BY created_at DESC LIMIT 500")
      .all(),
  });
});
export const PATCH = withErrorHandling(async (req: Request) => {
  const actor = await requireRole("admin");
  if (actor instanceof Response) return actor;
  const b = await req.json().catch(() => null),
    stages = ["referred", "screened", "eligible", "enrolled"];
  if (!b || !textField(b.id) || !stages.includes(b.stage))
    return badRequest("Invalid referral stage.");
  return getDb().transaction(async (tx) => {
    const row = await tx
      .prepare<{ stage: string }>(
        "SELECT stage FROM referrals WHERE id=? FOR UPDATE",
      )
      .get(b.id);
    if (!row) return badRequest("Referral not found.", 404);
    if (
      stages.indexOf(b.stage) < stages.indexOf(row.stage) ||
      stages.indexOf(b.stage) > stages.indexOf(row.stage) + 1
    )
      return badRequest("Move forward one screening stage at a time.", 409);
    let participantId = null;
    if (b.stage === "enrolled") {
      participantId = textField(b.participantId);
      if (
        !participantId ||
        !(await tx
          .prepare("SELECT id FROM users WHERE id=? AND role='participant'")
          .get(participantId))
      )
        return badRequest(
          "Create or select the participant account before enrolment.",
        );
    }
    await tx
      .prepare(
        "UPDATE referrals SET stage=?,participant_id=COALESCE(?,participant_id),drop_off_reason=?,updated_at=NOW() WHERE id=?",
      )
      .run(b.stage, participantId, textField(b.note, 1000) || null, b.id);
    return Response.json({ ok: true });
  })();
});
