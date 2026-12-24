import db from "@/lib/db";
import { authorizeAdmin, authorizeDashboardViewer, databaseError, readJson } from "@/lib/admin-api";
import { validateAnnouncement } from "@/lib/admin-validation";

export async function GET() {
  try {
    const { error } = await authorizeDashboardViewer();
    if (error) return error;
    const [rows] = await db.execute(
      `SELECT id, title, category, content, status, published_at AS publishedAt,
              created_at AS createdAt
       FROM spmb_announcements
       ORDER BY created_at DESC, id DESC`,
    );
    return Response.json({ announcements: rows.map((row) => ({ ...row, id: Number(row.id) })) }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return databaseError(error, "Pengumuman tidak dapat dimuat.");
  }
}

export async function POST(request) {
  try {
    const { user, error } = await authorizeAdmin();
    if (error) return error;
    const parsed = await readJson(request);
    if (parsed.error) return parsed.error;
    const validation = validateAnnouncement(parsed.body);
    if (validation.error) return Response.json({ error: validation.error }, { status: 400 });
    const [result] = await db.execute(
      `INSERT INTO spmb_announcements
        (title, category, content, status, author_id, published_at)
       VALUES (?, ?, ?, ?, ?, IF(? = 'published', CURRENT_TIMESTAMP, NULL))`,
      [...validation.values, user.id, validation.values[3]],
    );
    return Response.json({ id: Number(result.insertId) }, { status: 201 });
  } catch (error) {
    return databaseError(error, "Pengumuman tidak dapat disimpan.");
  }
}

