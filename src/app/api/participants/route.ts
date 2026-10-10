import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { withErrorHandling } from "@/lib/apiError";
import { progressColumns, trainerScope } from "@/lib/programme";

export const GET = withErrorHandling(async (req: Request) => {
  const actor = await requireRole("admin", "trainer", "sponsor");
  if (actor instanceof Response) return actor;
  const q = new URL(req.url).searchParams,
    values: unknown[] = [],
    conditions = ["u.role='participant'"];
  if (actor.role === "trainer") {
    conditions.push(trainerScope);
    values.push(actor.id, actor.id);
  }
  for (const [key, column] of [
    ["state", "state"],
    ["lga", "lga"],
    ["skill", "skill_category"],
  ] as const)
    if (q.get(key)) {
      conditions.push(`u.${column}=?`);
      values.push(q.get(key));
    }
  if (q.get("q")) {
    conditions.push(
      "(u.first_name ILIKE ? OR COALESCE(u.business,'') ILIKE ?)",
    );
    values.push("%" + q.get("q") + "%", "%" + q.get("q") + "%");
  }
  const participants = await getDb()
    .prepare(
      `SELECT u.id,u.first_name,u.bio,u.business,u.state,u.lga,u.avatar_url,u.skill_category,u.graduation_status,${progressColumns} FROM users u WHERE ${conditions.join(" AND ")} ORDER BY u.first_name,u.id`,
    )
    .all(...values);
  return Response.json(
    { participants },
    { headers: { "Cache-Control": "no-store" } },
  );
});
