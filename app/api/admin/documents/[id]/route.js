import { readFile } from "node:fs/promises";
import db from "@/lib/db";
import { authorizeAdmin, databaseError, readJson, validId } from "@/lib/admin-api";
import { safeStoredDocumentPath } from "@/lib/student-documents";

const documentStatuses = ["pending", "verified", "rejected"];

export async function GET(_request, { params }) {
  try {
    const { error } = await authorizeAdmin();
    if (error) return error;
    const id = validId((await params).id);
    if (!id) return Response.json({ error: "ID dokumen tidak valid." }, { status: 400 });
    const [rows] = await db.execute(
      `SELECT original_name AS originalName, stored_name AS storedName,
              mime_type AS mimeType
       FROM spmb_applicant_documents WHERE id = ? LIMIT 1`,
      [id],
    );
    if (!rows.length) return Response.json({ error: "Dokumen tidak ditemukan." }, { status: 404 });
    const file = await readFile(safeStoredDocumentPath(rows[0].storedName));
    return new Response(file, {
      headers: {
        "Content-Type": rows[0].mimeType,
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(rows[0].originalName || "dokumen")}`,
        "Content-Length": String(file.length),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error.code === "ENOENT") return Response.json({ error: "Berkas tidak tersedia di penyimpanan." }, { status: 404 });
    return databaseError(error, "Dokumen pendaftar tidak dapat diunduh.");
  }
}

export async function PATCH(request, { params }) {
  try {
    const { error } = await authorizeAdmin();
    if (error) return error;
    const id = validId((await params).id);
    if (!id) return Response.json({ error: "ID dokumen tidak valid." }, { status: 400 });
    const parsed = await readJson(request);
    if (parsed.error) return parsed.error;
    if (!documentStatuses.includes(parsed.body.status)) {
      return Response.json({ error: "Status dokumen tidak valid." }, { status: 400 });
    }
    const [result] = await db.execute(
      "UPDATE spmb_applicant_documents SET status = ? WHERE id = ?",
      [parsed.body.status, id],
    );
    if (!result.affectedRows) {
      const [rows] = await db.execute("SELECT id FROM spmb_applicant_documents WHERE id = ?", [id]);
      if (!rows.length) return Response.json({ error: "Dokumen tidak ditemukan." }, { status: 404 });
    }
    return Response.json({ success: true });
  } catch (error) {
    return databaseError(error, "Status dokumen tidak dapat diperbarui.");
  }
}
