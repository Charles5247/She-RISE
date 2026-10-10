import { requireRole } from "@/lib/auth";
import { getDb, newId } from "@/lib/db";
import { withErrorHandling } from "@/lib/apiError";
import { badRequest, textField, notify, trainerScope } from "@/lib/programme";
import { NIGERIA_STATES } from "@/lib/nigeria-locations";
export const GET = withErrorHandling(async () => {
  const actor = await requireRole("admin", "trainer");
  if (actor instanceof Response) return actor;
  return Response.json({
    broadcasts: await getDb()
      .prepare(
        `SELECT * FROM broadcasts ${actor.role === "trainer" ? "WHERE sender_id=?" : ""} ORDER BY sent_at DESC LIMIT 50`,
      )
      .all(...(actor.role === "trainer" ? [actor.id] : [])),
  });
});
export const POST = withErrorHandling(async (req: Request) => {
  const actor = await requireRole("admin", "trainer");
  if (actor instanceof Response) return actor;
  const b = await req.json().catch(() => null);
  if (
    !b ||
    !textField(b.title, 150) ||
    !textField(b.body, 3000) ||
    !["participant", "trainer", "sponsor", "all"].includes(b.role)
  )
    return badRequest("Choose an audience and enter a title and message.");
  if (b.state && !NIGERIA_STATES.some((s) => s.name === b.state))
    return badRequest("Invalid state.");
  if (
    b.lga &&
    !NIGERIA_STATES.find((s) => s.name === b.state)?.lgas.includes(b.lga)
  )
    return badRequest("Select the state that contains this LGA.");
  if (
    b.recipientIds !== undefined &&
    (!Array.isArray(b.recipientIds) ||
      b.recipientIds.length > 500 ||
      b.recipientIds.some((id: unknown) => typeof id !== "string"))
  )
    return badRequest("Invalid recipient selection.");
  if (b.mode === "selected" && !b.recipientIds?.length)
    return badRequest("Select at least one person.");
  if (!["selected", "filtered"].includes(b.mode))
    return badRequest("Choose selected people or the filtered audience.");
  const conditions = ["u.role<>'admin'"],
    values: unknown[] = [];
  if (actor.role === "trainer") {
    if (b.role !== "participant")
      return badRequest(
        "Trainers may message participants in their track.",
        403,
      );
    conditions.push(trainerScope);
    values.push(actor.id, actor.id);
  }
  if (b.role !== "all") {
    conditions.push("u.role=?");
    values.push(b.role);
  }
  for (const key of ["state", "lga"])
    if (b[key]) {
      conditions.push("u." + key + "=?");
      values.push(b[key]);
    }
  if (b.mode === "selected") {
    conditions.push("u.id = ANY(?::text[])");
    values.push(b.recipientIds);
  }
  return getDb().transaction(async (tx) => {
    const recipients = await tx
      .prepare<{ id: string }>(
        `SELECT u.id FROM users u WHERE ${conditions.join(" AND ")}`,
      )
      .all(...values);
    if (!recipients.length)
      return badRequest("No recipients match this audience.");
    if (
      b.mode === "selected" &&
      recipients.length !== new Set(b.recipientIds).size
    )
      return badRequest(
        "Some selected people no longer match this audience. Refresh the selection.",
      );
    const id = newId("bc"),
      audience = JSON.stringify({
        role: b.role,
        state: b.state || null,
        lga: b.lga || null,
        mode: b.mode,
        recipientIds: b.mode === "selected" ? b.recipientIds : [],
      });
    await tx
      .prepare(
        "INSERT INTO broadcasts(id,sender_id,audience_filter,title,body,reach_count) VALUES (?,?,?,?,?,?)",
      )
      .run(
        id,
        actor.id,
        audience,
        b.title.trim(),
        b.body.trim(),
        recipients.length,
      );
    for (const r of recipients)
      await notify(
        tx,
        r.id,
        actor.id,
        b.title.trim() + ": " + b.body.trim(),
        "/inbox",
      );
    return Response.json({ ok: true, id, reach: recipients.length });
  })();
});
