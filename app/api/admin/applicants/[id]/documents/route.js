import db from "@/lib/db";
import { authorizeDashboardViewer, databaseError, validId } from "@/lib/admin-api";

export async function GET(_request, { params }) {
  try {
    const { error } = await authorizeDashboardViewer();
    if (error) return error;
    const applicantId = validId((await params).id);
    if (!applicantId) return Response.json({ error: "ID pendaftar tidak valid." }, { status: 400 });
    const [rows] = await db.execute(
      `SELECT id, document_type AS type, original_name AS originalName,
              file_size AS fileSize, status, created_at AS createdAt
       FROM spmb_applicant_documents
       WHERE applicant_id = ?
       ORDER BY created_at DESC`,
      [applicantId],
    );
    return Response.json({
      documents: rows.map((row) => ({ ...row, id: Number(row.id), fileSize: Number(row.fileSize) })),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return databaseError(error, "Dokumen pendaftar tidak dapat dimuat.");
  }
}
