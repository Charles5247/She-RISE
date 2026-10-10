import { getSessionUser } from "@/lib/auth";
import { getDb, newId } from "@/lib/db";
import { withErrorHandling } from "@/lib/apiError";
import { badRequest, textField, validLocation } from "@/lib/programme";
export const GET = withErrorHandling(async () => {
  const actor = await getSessionUser();
  if (!actor || actor.role !== "participant")
    return badRequest("Participant sign-in required.", 401);
  return Response.json({
    responses: await getDb()
      .prepare(
        "SELECT survey_wave,collected_at FROM survey_responses WHERE participant_id=? ORDER BY collected_at DESC",
      )
      .all(actor.id),
  });
});
export const POST = withErrorHandling(async (req: Request) => {
  const actor = await getSessionUser(),
    b = await req.json().catch(() => null);
  if (
    !b ||
    !validLocation(b.state, b.lga) ||
    !["baseline", "midline", "endline"].includes(b.wave) ||
    !["high", "medium", "low"].includes(b.acceptance) ||
    !textField(b.challenge, 500) ||
    !textField(b.skill, 150) ||
    b.consent !== true ||
    ["stigma", "counselling", "support", "refer"].some(
      (k) => typeof b[k] !== "boolean",
    )
  )
    return badRequest("Complete the survey and consent fields.");
  if (b.respondentType === "participant" && actor?.role !== "participant")
    return badRequest("Sign in as a participant.", 401);
  if (!["community", "participant"].includes(b.respondentType))
    return badRequest("Invalid response type.");
  const participantId = b.respondentType === "participant" ? actor!.id : null;
  const answers = {
    community_acceptance: b.acceptance,
    reports_stigma: b.stigma,
    discrimination_types: textField(b.discrimination, 500) || "None reported",
    main_challenge: b.challenge.trim(),
    digital_skill_demand: b.skill.trim(),
    wants_counselling: b.counselling,
    willing_to_support: b.support,
    willing_to_refer: b.refer,
  };
  try {
    await getDb()
      .prepare(
        "INSERT INTO survey_responses(id,participant_id,respondent_type,survey_wave,state,lga,community,answers) VALUES (?,?,?,?,?,?,?,?::jsonb)",
      )
      .run(
        newId("survey"),
        participantId,
        b.respondentType,
        b.wave,
        b.state,
        b.lga,
        textField(b.community, 150),
        JSON.stringify(answers),
      );
  } catch (e) {
    if ((e as { code?: string }).code === "23505")
      return badRequest("You have already completed this survey wave.", 409);
    throw e;
  }
  return Response.json({ ok: true }, { status: 201 });
});
