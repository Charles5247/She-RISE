import { requireRole } from "@/lib/auth";
import { readProfile, badRequest } from "@/lib/programme";
import { withErrorHandling } from "@/lib/apiError";
export const GET = withErrorHandling(
  async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
    const actor = await requireRole(
      "admin",
      "trainer",
      "sponsor",
      "participant",
    );
    if (actor instanceof Response) return actor;
    const profile = await readProfile(actor, (await params).id);
    return profile
      ? Response.json({ profile }, { headers: { "Cache-Control": "no-store" } })
      : badRequest("Profile not found.", 404);
  },
);
