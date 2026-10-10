import { getDb, newId, type DbLike } from "./db";
import type { SessionUser } from "./auth";
import { NIGERIA_STATES } from "./nigeria-locations";

export function validLocation(state: unknown, lga: unknown) {
  return (
    typeof state === "string" &&
    typeof lga === "string" &&
    !!NIGERIA_STATES.find((s) => s.name === state)?.lgas.includes(lga)
  );
}
export const trainerScope = `(EXISTS (SELECT 1 FROM trainer_assignments ta WHERE ta.trainer_id = ? AND ta.participant_id = u.id AND ta.unassigned_at IS NULL)
  OR EXISTS (SELECT 1 FROM trainer_profiles tp WHERE tp.user_id = ? AND NULLIF(tp.specialty, '') = u.skill_category))`;
export async function canManageParticipant(
  actor: SessionUser,
  id: string,
  db: DbLike = getDb(),
) {
  if (actor.role === "admin") return true;
  if (actor.role !== "trainer") return false;
  return trainerCanAccess(actor.id, id, db);
}
export async function trainerCanAccess(
  trainerId: string,
  id: string,
  db: DbLike = getDb(),
) {
  return !!(await db
    .prepare(
      `SELECT u.id FROM users u WHERE u.id=? AND u.role='participant' AND EXISTS(SELECT 1 FROM users t WHERE t.id=? AND t.role='trainer') AND ${trainerScope}`,
    )
    .get(id, trainerId, trainerId, trainerId));
}
export async function notify(
  db: DbLike,
  userId: string,
  actorId: string | null,
  body: string,
  href: string,
) {
  await db
    .prepare(
      "INSERT INTO notifications(id,user_id,kind,actor_id,body,href) VALUES (?,?,'broadcast',?,?,?)",
    )
    .run(newId("ntf"), userId, actorId, body, href);
}
export async function notifyAdmins(
  db: DbLike,
  actorId: string | null,
  body: string,
  href: string,
) {
  for (const admin of await db
    .prepare<{ id: string }>("SELECT id FROM users WHERE role='admin'")
    .all())
    await notify(db, admin.id, actorId, body, href);
}
export const progressColumns = `(SELECT COUNT(*)::int FROM lessons l JOIN pathways p ON p.id=l.pathway_id WHERE p.skill_category=u.skill_category) AS total_lessons,
 (SELECT COUNT(*)::int FROM lesson_progress lp JOIN lessons l ON l.id=lp.lesson_id JOIN pathways p ON p.id=l.pathway_id WHERE lp.user_id=u.id AND lp.status='done' AND p.skill_category=u.skill_category) AS done_lessons`;
export interface ParticipantProfile {
  id: string;
  first_name: string;
  last_name?: string | null;
  bio: string | null;
  business: string | null;
  state: string | null;
  lga: string | null;
  avatar_url: string | null;
  skill_category: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  next_of_kin_name?: string | null;
  next_of_kin_phone?: string | null;
  next_of_kin_relationship?: string | null;
  graduation_status: string;
  graduated_at: string | null;
  total_lessons: number;
  done_lessons: number;
  progress_percent: number;
}
export async function readProfile(
  actor: SessionUser,
  id: string,
  db: DbLike = getDb(),
): Promise<ParticipantProfile | null> {
  if (actor.role === "participant" && actor.id !== id) return null;
  if (actor.role === "trainer" && !(await canManageParticipant(actor, id, db)))
    return null;
  const privateFields =
    actor.role !== "sponsor"
      ? ",u.last_name,u.phone,u.email,u.address,u.next_of_kin_name,u.next_of_kin_phone,u.next_of_kin_relationship"
      : "";
  const p = await db
    .prepare<ParticipantProfile>(
      `SELECT u.id,u.first_name,u.bio,u.business,u.state,u.lga,u.avatar_url,u.skill_category,u.graduation_status,u.graduated_at,${progressColumns}${privateFields} FROM users u WHERE u.id=? AND u.role='participant'`,
    )
    .get(id);
  return p
    ? {
        ...p,
        progress_percent: p.total_lessons
          ? Math.min(100, Math.round((100 * p.done_lessons) / p.total_lessons))
          : 0,
      }
    : null;
}
export function textField(value: unknown, max = 500) {
  return typeof value === "string" && value.trim().length <= max
    ? value.trim()
    : "";
}
export const badRequest = (message: string, status = 400) =>
  Response.json({ message }, { status });
