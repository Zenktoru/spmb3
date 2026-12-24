import { get } from "@vercel/blob";
import db from "@/lib/db";
import { authorizeStudent, studentDatabaseError } from "@/lib/student-api";
import { safeStoredBlobPathname, studentProfilePhotoType } from "@/lib/student-documents";

export async function GET() {
  try {
    const { user, error } = await authorizeStudent();
    if (error) return error;
    const [rows] = await db.execute(
      `SELECT d.stored_name AS storedName, d.mime_type AS mimeType
       FROM spmb_applicant_documents d
       INNER JOIN spmb_applicants a ON a.id = d.applicant_id
       WHERE a.user_id = ? AND d.document_type = ? LIMIT 1`,
      [user.id, studentProfilePhotoType],
    );
    if (!rows.length) return Response.json({ error: "Foto profil belum diunggah." }, { status: 404 });
    if (!["image/jpeg", "image/png"].includes(rows[0].mimeType)) {
      return Response.json({ error: "Format foto profil tidak valid." }, { status: 415 });
    }
    const blob = await get(safeStoredBlobPathname(rows[0].storedName), { access: "private" });
    if (!blob?.stream) return Response.json({ error: "Foto profil tidak tersedia." }, { status: 404 });
    return new Response(blob.stream, {
      headers: {
        "Content-Type": rows[0].mimeType,
        "Content-Length": String(blob.blob.size),
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return studentDatabaseError(error, "Foto profil tidak dapat dimuat.");
  }
}
