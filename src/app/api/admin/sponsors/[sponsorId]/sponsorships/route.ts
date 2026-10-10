import { requireRole } from "@/lib/auth";
import { manageRelationship } from "@/lib/relationships";
import { withErrorHandling } from "@/lib/apiError";
const handle = withErrorHandling(
  async (
    req: Request,
    { params }: { params: Promise<{ sponsorId: string }> },
  ) => manageRelationship(req, "sponsor", (await params).sponsorId),
);
export { handle as GET, handle as DELETE };
export const POST = withErrorHandling(async () => {
  const actor = await requireRole("admin");
  if (actor instanceof Response) return actor;
  return Response.json(
    {
      message:
        "Sponsorship requires a sponsor nomination, administrator invitation and participant acceptance. Use Programme to review requests.",
    },
    { status: 409 },
  );
});
