import { requireRole } from "@/lib/auth";
import { withErrorHandling } from "@/lib/apiError";
import { readProfile, badRequest, textField } from "@/lib/programme";
import { withExportAudit } from "@/lib/access";
import { profileExport } from "@/lib/profile-export";
export const POST = withErrorHandling(
  async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
    const actor = await requireRole(
      "admin",
      "trainer",
      "participant",
      "sponsor",
    );
    if (actor instanceof Response) return actor;
    const b = await req.json().catch(() => null);
    if (!b || !["pdf", "xlsx"].includes(b.format) || !textField(b.purpose, 500))
      return badRequest("Choose PDF or Excel and state the export purpose.");
    const { id } = await params;
    const p = await withExportAudit(
      actor.id,
      "participant profile " + id,
      b.purpose,
      (tx) => readProfile(actor, id, tx),
    );
    if (!p) return badRequest("Profile not found.", 404);
    const bytes = await profileExport(p, b.format);
    return new Response(Buffer.from(bytes), {
      headers: {
        "Content-Type":
          b.format === "pdf"
            ? "application/pdf"
            : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="participant-profile.${b.format}"`,
        "Cache-Control": "no-store",
      },
    });
  },
);
