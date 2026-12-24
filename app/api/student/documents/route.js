import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import db from "@/lib/db";
import { authorizeStudent, studentDatabaseError } from "@/lib/student-api";
import {
  maxStudentDocumentBytes,
  paymentReceiptType,
  privateDocumentDirectory,
  safeStoredDocumentPath,
  studentProfilePhotoType,
  studentDocumentTypes,
} from "@/lib/student-documents";



function detectFileType(buffer) {
  if (buffer.subarray(0, 5).toString("ascii") === "%PDF-") return { mime: "application/pdf", extension: "pdf" };
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return { mime: "image/jpeg", extension: "jpg" };
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return { mime: "image/png", extension: "png" };
  }
  return null;
}

function safeOriginalName(name) {
  const basename = String(name || "dokumen")
    .split(/[\\/]/)
    .pop()
    .replace(/[\u0000-\u001f\u007f"]/g, "")
    .trim()
    .slice(0, 240);
  return basename || "dokumen";
}

export async function POST(request) {
  let newPath;
  try {
    const { user, error } = await authorizeStudent();
    if (error) return error;

    const contentLength = Number(request.headers.get("content-length"));
    if (Number.isFinite(contentLength) && contentLength > maxStudentDocumentBytes + 256 * 1024) {
      return Response.json({ error: "Ukuran unggahan maksimal 8 MB." }, { status: 413 });
    }

    let form;
    try {
      form = await request.formData();
    } catch {
      return Response.json({ error: "Format unggahan tidak valid." }, { status: 400 });
    }
    const documentType = form.get("type");
    const file = form.get("file");
    const allowedTypes = new Set([...studentDocumentTypes.map((item) => item.type), paymentReceiptType, studentProfilePhotoType]);
    if (typeof documentType !== "string" || !allowedTypes.has(documentType)) {
      return Response.json({ error: "Jenis dokumen tidak valid." }, { status: 400 });
    }
    if (!file || typeof file.arrayBuffer !== "function" || typeof file.size !== "number") {
      return Response.json({ error: "Pilih file yang akan diunggah." }, { status: 400 });
    }
    if (file.size < 1 || file.size > maxStudentDocumentBytes) {
      return Response.json({ error: "Ukuran file maksimal 8 MB." }, { status: 413 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectFileType(buffer);
    if (!detected || buffer.length !== file.size) {
      return Response.json({ error: "Format file harus PDF, JPG, JPEG, atau PNG yang valid." }, { status: 415 });
    }
    if (documentType === studentProfilePhotoType && !detected.mime.startsWith("image/")) {
      return Response.json({ error: "Foto profil harus berupa file JPG atau PNG." }, { status: 415 });
    }

    const [applicants] = await db.execute(
      "SELECT id FROM spmb_applicants WHERE user_id = ? LIMIT 1",
      [user.id],
    );
    if (!applicants.length) return Response.json({ error: "Data pendaftaran Siswa belum ditemukan." }, { status: 404 });
    const applicantId = applicants[0].id;

    const [existing] = await db.execute(
      `SELECT stored_name AS storedName FROM spmb_applicant_documents
       WHERE applicant_id = ? AND document_type = ? LIMIT 1`,
      [applicantId, documentType],
    );
    const storedName = `${randomUUID()}.${detected.extension}`;
    newPath = safeStoredDocumentPath(storedName);
    await mkdir(privateDocumentDirectory, { recursive: true });
    await writeFile(newPath, buffer, { flag: "wx" });
    try {
      await db.execute(
        `INSERT INTO spmb_applicant_documents
          (applicant_id, document_type, original_name, stored_name, mime_type, file_size, status)
         VALUES (?, ?, ?, ?, ?, ?, 'pending')
         ON DUPLICATE KEY UPDATE
           original_name = VALUES(original_name), stored_name = VALUES(stored_name),
           mime_type = VALUES(mime_type), file_size = VALUES(file_size),
           status = 'pending', updated_at = CURRENT_TIMESTAMP`,
        [applicantId, documentType, safeOriginalName(file.name), storedName, detected.mime, buffer.length],
      );
    } catch (error) {
      try {
        await unlink(newPath);
      } catch (cleanupError) {
        if (cleanupError.code !== "ENOENT") console.error("SPMB document cleanup failed:", cleanupError);
      }
      newPath = null;
      throw error;
    }

    if (existing[0]?.storedName) {
      try {
        await unlink(safeStoredDocumentPath(existing[0].storedName));
      } catch (cleanupError) {
        if (cleanupError.code !== "ENOENT") console.error("SPMB replaced document cleanup failed:", cleanupError);
      }
    }
    newPath = null;
    return Response.json({ success: true, status: "pending" }, { status: 201 });
  } catch (error) {
    if (newPath) {
      try {
        await unlink(newPath);
      } catch (cleanupError) {
        if (cleanupError.code !== "ENOENT") console.error("SPMB document cleanup failed:", cleanupError);
      }
    }
    return studentDatabaseError(error, "Dokumen tidak dapat disimpan.");
  }
}
