import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { withErrorHandling } from "@/lib/apiError";
import {
  materialStorage,
  materialStorageConfigured,
} from "@/lib/material-storage";
import { badRequest } from "@/lib/programme";
export const GET = withErrorHandling(async (req: Request) => {
  const actor = await requireRole("participant");
  if (actor instanceof Response) return actor;
  const id = new URL(req.url).searchParams.get("id");
  const rows = await getDb()
    .prepare<{
      id: string;
      title: string;
      filename: string;
      course_title: string;
      storage_path: string;
    }>(
      `SELECT m.id,m.title,m.filename,p.title AS course_title,m.storage_path FROM course_materials m JOIN pathways p ON p.id=m.pathway_id JOIN users u ON u.skill_category=p.skill_category WHERE u.id=? AND m.published=TRUE AND m.status='ready' ${id ? "AND m.id=?" : ""} ORDER BY m.created_at DESC`,
    )
    .all(actor.id, ...(id ? [id] : []));
  if (!id)
    return Response.json({
      materials: rows.map(({ storage_path, ...r }) => {
        void storage_path;
        return r;
      }),
    });
  if (!rows[0]) return badRequest("Material not found.", 404);
  if (!materialStorageConfigured())
    return badRequest("Material storage is not configured.", 503);
  const { data, error } = await (
    await materialStorage()
  ).createSignedUrl(rows[0].storage_path, 300, { download: rows[0].filename });
  if (error) throw error;
  return Response.json(
    { url: data.signedUrl },
    { headers: { "Cache-Control": "no-store" } },
  );
});
