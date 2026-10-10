import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { validLocation, textField, badRequest } from "@/lib/programme";
import { withErrorHandling } from "@/lib/apiError";

// GET /api/me/profile — My profile (screen 19)
export async function GET() {
  const user = await getSessionUser();
  if (!user)
    return Response.json(
      { code: "UNAUTHORIZED", message: "Sign in required." },
      { status: 401 },
    );

  const db = getDb();
  const row = (await db
    .prepare(
      `SELECT first_name, last_name, bio, skill_category, lga, state, phone, email, address, business, next_of_kin_name, next_of_kin_phone, next_of_kin_relationship, graduation_status, avatar_url, xp_total, streak_count, crosspost_fb_connected, crosspost_li_connected
       FROM users WHERE id = ?`,
    )
    .get(user.id)) as Record<string, unknown>;
  const medalsEarned = (
    (await db
      .prepare(`SELECT COUNT(*) as c FROM medals WHERE user_id = ?`)
      .get(user.id)) as { c: number }
  ).c;

  return Response.json({
    profile: {
      id: user.id,
      firstName: row.first_name,
      // last_name IS included: this is the participant reading her OWN
      // record. Never expose this field for any OTHER user's profile read.
      lastName: row.last_name,
      bio: row.bio,
      skillCategory: row.skill_category,
      state: row.state,
      phone: row.phone,
      email: row.email,
      address: row.address,
      business: row.business,
      nextOfKinName: row.next_of_kin_name,
      nextOfKinPhone: row.next_of_kin_phone,
      nextOfKinRelationship: row.next_of_kin_relationship,
      graduationStatus: row.graduation_status,
      lga: row.lga,
      avatarUrl: row.avatar_url,
      xpTotal: row.xp_total,
      streakCount: row.streak_count,
      medalsEarned,
      fbConnected: !!row.crosspost_fb_connected,
      liConnected: !!row.crosspost_li_connected,
    },
  });
}

// PATCH /api/me/profile — edit profile (screen 20)
export const PATCH = withErrorHandling(async (req: Request) => {
  const user = await getSessionUser();
  if (!user)
    return Response.json(
      { code: "UNAUTHORIZED", message: "Sign in required." },
      { status: 401 },
    );

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body))
    return badRequest("Invalid profile.");
  const fields = {
    skillCategory: "skill_category",
    firstName: "first_name",
    lastName: "last_name",
    bio: "bio",
    state: "state",
    lga: "lga",
    phone: "phone",
    email: "email",
    address: "address",
    business: "business",
    nextOfKinName: "next_of_kin_name",
    nextOfKinPhone: "next_of_kin_phone",
    nextOfKinRelationship: "next_of_kin_relationship",
  };
  const required = [
    "firstName",
    "bio",
    "state",
    "lga",
    "phone",
    "email",
    "address",
    "business",
    "nextOfKinName",
    "nextOfKinPhone",
    "nextOfKinRelationship",
  ];
  if (
    user.role === "participant" &&
    required.some((key) => !textField(body[key], 1000))
  )
    return badRequest("Complete all required profile and next-of-kin fields.");
  if (!validLocation(body.state, body.lga))
    return badRequest("Select a valid state and LGA.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email || ""))
    return badRequest("Enter a valid email.");
  for (const key of ["phone", "nextOfKinPhone"])
    if (!/^\+?[0-9 ()-]{7,24}$/.test(body[key] || ""))
      return badRequest("Enter valid phone numbers.");
  if (
    body.skillCategory &&
    (typeof body.skillCategory !== "string" ||
      !(await getDb()
        .prepare("SELECT id FROM pathways WHERE skill_category=?")
        .get(body.skillCategory)))
  )
    return badRequest("Select an available training track.");
  const avatar = body.avatarUrl;
  if (
    avatar !== undefined &&
    avatar !== null &&
    (typeof avatar !== "string" ||
      avatar.length > 1500000 ||
      !/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(avatar))
  )
    return badRequest("Choose a JPG or PNG profile photo.");
  const updates: string[] = [],
    values: unknown[] = [];
  for (const [key, column] of Object.entries(fields))
    if (Object.hasOwn(body, key)) {
      const value = textField(body[key], 1000);
      updates.push(column + "=?");
      values.push(key === "email" ? value.toLowerCase() : value);
    }
  if (Object.hasOwn(body, "avatarUrl")) {
    updates.push("avatar_url=?");
    values.push(avatar);
  }
  try {
    await getDb()
      .prepare(
        "UPDATE users SET " +
          updates.join(",") +
          ", updated_at=NOW() WHERE id=?",
      )
      .run(...values, user.id);
  } catch (error) {
    if ((error as { code?: string }).code === "23505")
      return badRequest("That email or phone is already registered.", 409);
    throw error;
  }
  return Response.json({ ok: true });
});
