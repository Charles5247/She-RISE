import { requireRole } from "@/lib/auth";
import { getDb, newId } from "@/lib/db";
import { withErrorHandling } from "@/lib/apiError";
import { badRequest, textField, notify, notifyAdmins } from "@/lib/programme";
export const GET = withErrorHandling(async () => {
  const actor = await requireRole("admin", "sponsor", "participant");
  if (actor instanceof Response) return actor;
  const where =
    actor.role === "admin"
      ? "TRUE"
      : actor.role === "sponsor"
        ? "r.sponsor_id=?"
        : "r.participant_id=? AND r.status IN ('invited','accepted','declined')";
  const requests = await getDb()
    .prepare(
      `SELECT r.*,p.first_name AS participant_name,s.first_name AS sponsor_name FROM sponsorship_requests r JOIN users p ON p.id=r.participant_id JOIN users s ON s.id=r.sponsor_id WHERE ${where} ORDER BY r.created_at DESC`,
    )
    .all(...(actor.role === "admin" ? [] : [actor.id]));
  return Response.json({ requests });
});
export const POST = withErrorHandling(async (req: Request) => {
  const actor = await requireRole("sponsor");
  if (actor instanceof Response) return actor;
  const b = await req.json().catch(() => null);
  if (
    !b ||
    !textField(b.participantId) ||
    !["fees", "equipment", "mentorship", "business_grant", "other"].includes(
      b.supportType,
    ) ||
    !["once", "monthly", "quarterly"].includes(b.frequency) ||
    !Number.isInteger(b.durationMonths) ||
    b.durationMonths < 1 ||
    b.durationMonths > 120 ||
    !textField(b.details, 3000) ||
    (b.amount != null &&
      (typeof b.amount !== "number" ||
        !Number.isFinite(b.amount) ||
        b.amount <= 0 ||
        b.amount > 999999999999))
  )
    return badRequest(
      "Enter support type, frequency, duration, details and a valid optional amount in NGN.",
    );
  try {
    return await getDb().transaction(async (tx) => {
      if (
        !(await tx
          .prepare(
            "SELECT id FROM users WHERE id=? AND role='participant' FOR UPDATE",
          )
          .get(b.participantId))
      )
        return badRequest("Participant not found.", 404);
      if (
        await tx
          .prepare(
            "SELECT id FROM sponsor_sponsorships WHERE sponsor_id=? AND participant_id=? AND ended_at IS NULL",
          )
          .get(actor.id, b.participantId)
      )
        return badRequest("You already sponsor this participant.", 409);
      const id = newId("sreq");
      await tx
        .prepare(
          "INSERT INTO sponsorship_requests(id,sponsor_id,participant_id,support_type,amount,frequency,duration_months,details) VALUES (?,?,?,?,?,?,?,?)",
        )
        .run(
          id,
          actor.id,
          b.participantId,
          b.supportType,
          b.amount ?? null,
          b.frequency,
          b.durationMonths,
          b.details.trim(),
        );
      await notifyAdmins(
        tx,
        actor.id,
        `${actor.first_name} nominated a participant for sponsorship.`,
        "/admin/programme",
      );
      return Response.json({ ok: true, id }, { status: 201 });
    })();
  } catch (e) {
    if ((e as { code?: string }).code === "23505")
      return badRequest(
        "A sponsorship request already exists for this participant.",
        409,
      );
    throw e;
  }
});
export const PATCH = withErrorHandling(async (req: Request) => {
  const actor = await requireRole("admin", "sponsor", "participant");
  if (actor instanceof Response) return actor;
  const b = await req.json().catch(() => null);
  if (!b || !textField(b.id)) return badRequest("Request ID required.");
  return getDb().transaction(async (tx) => {
    const r = await tx
      .prepare<{
        id: string;
        sponsor_id: string;
        participant_id: string;
        status: string;
      }>("SELECT * FROM sponsorship_requests WHERE id=? FOR UPDATE")
      .get(b.id);
    if (!r) return badRequest("Request not found.", 404);
    let next = "";
    if (
      actor.role === "admin" &&
      r.status === "nominated" &&
      ["invite", "reject"].includes(b.action)
    )
      next = b.action === "invite" ? "invited" : "rejected";
    if (
      actor.role === "participant" &&
      actor.id === r.participant_id &&
      r.status === "invited" &&
      ["accept", "decline"].includes(b.action)
    )
      next = b.action === "accept" ? "accepted" : "declined";
    if (
      actor.role === "sponsor" &&
      actor.id === r.sponsor_id &&
      ["nominated", "invited"].includes(r.status) &&
      b.action === "withdraw"
    )
      next = "withdrawn";
    if (!next)
      return badRequest("This action is not available for this request.", 409);
    await tx
      .prepare(
        "UPDATE sponsorship_requests SET status=?,reviewed_by=COALESCE(?,reviewed_by),review_note=COALESCE(?,review_note),updated_at=NOW() WHERE id=?",
      )
      .run(
        next,
        actor.role === "admin" ? actor.id : null,
        actor.role === "admin" ? textField(b.note, 1000) : null,
        r.id,
      );
    if (next === "accepted")
      await tx
        .prepare(
          "INSERT INTO sponsor_sponsorships(id,sponsor_id,participant_id) VALUES (?,?,?) ON CONFLICT DO NOTHING",
        )
        .run(newId("spon"), r.sponsor_id, r.participant_id);
    if (next === "invited")
      await notify(
        tx,
        r.participant_id,
        actor.id,
        "A sponsorship offer is ready. Review the terms and accept or decline.",
        "/programme",
      );
    await notify(
      tx,
      r.sponsor_id,
      actor.id,
      `Sponsorship request ${next}.`,
      "/sponsor/programme",
    );
    if (["accepted", "declined"].includes(next))
      await notifyAdmins(
        tx,
        actor.id,
        `A participant ${next} a sponsorship offer.`,
        "/admin/programme",
      );
    return Response.json({ ok: true });
  })();
});
