import { get } from "@vercel/blob";
import db from "@/lib/db";
import { authorizeStudent, studentDatabaseError } from "@/lib/student-api";
import { safeStoredBlobPathname } from "@/lib/student-documents";

export async function GET(_request, { params }) {
  try {
    const { user, error } = await authorizeStudent();
    if (error) return error;
    const id = Number((await params).id);
    if (!Number.isSafeInteger(id) || id < 1) {
      return Response.json({ error: "ID dokumen tidak valid." }, { status: 400 });
    }
    const [rows] = await db.execute(
      `SELECT d.original_name AS originalName, d.stored_name AS storedName,
              d.mime_type AS mimeType
       FROM spmb_applicant_documents d
       INNER JOIN spmb_applicants a ON a.id = d.applicant_id
       WHERE d.id = ? AND a.user_id = ? LIMIT 1`,
      [id, user.id],
    );
    if (!rows.length) return Response.json({ error: "Dokumen tidak ditemukan." }, { status: 404 });

    const blob = await get(safeStoredBlobPathname(rows[0].storedName), { access: "private" });
    if (!blob?.stream) return Response.json({ error: "Berkas tidak tersedia di penyimpanan." }, { status: 404 });
    const filename = encodeURIComponent(rows[0].originalName || "dokumen");
    return new Response(blob.stream, {
      headers: {
        "Content-Type": rows[0].mimeType,
        "Content-Disposition": `attachment; filename*=UTF-8''${filename}`,
        "Content-Length": String(blob.blob.size),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return studentDatabaseError(error, "Dokumen tidak dapat diunduh.");
  }
}
