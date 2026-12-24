import db from "@/lib/db";
import { authorizeAdmin, databaseError, readJson, validId } from "@/lib/admin-api";
import { validateAnnouncement } from "@/lib/admin-validation";

export async function PATCH(request, { params }) {
  try {
    const { error } = await authorizeAdmin();
    if (error) return error;
    const id = validId((await params).id);
    if (!id) return Response.json({ error: "ID pengumuman tidak valid." }, { status: 400 });
    const parsed = await readJson(request);
    if (parsed.error) return parsed.error;
    const validation = validateAnnouncement(parsed.body);
    if (validation.error) return Response.json({ error: validation.error }, { status: 400 });
    const [result] = await db.execute(
      `UPDATE spmb_announcements SET
        title = ?, category = ?, content = ?, status = ?,
        published_at = IF(? = 'published', COALESCE(published_at, CURRENT_TIMESTAMP), NULL)
       WHERE id = ?`,
      [...validation.values, validation.values[3], id],
    );
    if (result.affectedRows === 0) {
      const [rows] = await db.execute("SELECT id FROM spmb_announcements WHERE id = ?", [id]);
      if (rows.length === 0) return Response.json({ error: "Pengumuman tidak ditemukan." }, { status: 404 });
    }
    return Response.json({ success: true });
  } catch (error) {
    return databaseError(error, "Pengumuman tidak dapat diperbarui.");
  }
}

export async function DELETE(_request, { params }) {
  try {
    const { error } = await authorizeAdmin();
    if (error) return error;
    const id = validId((await params).id);
    if (!id) return Response.json({ error: "ID pengumuman tidak valid." }, { status: 400 });
    const [result] = await db.execute("DELETE FROM spmb_announcements WHERE id = ?", [id]);
    if (result.affectedRows === 0) return Response.json({ error: "Pengumuman tidak ditemukan." }, { status: 404 });
    return Response.json({ success: true });
  } catch (error) {
    return databaseError(error, "Pengumuman tidak dapat dihapus.");
  }
}
