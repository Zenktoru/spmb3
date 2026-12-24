import { del } from "@vercel/blob";
import db from "@/lib/db";
import { safeStoredBlobPathname } from "@/lib/student-documents";
import {
  authorizeAdmin,
  databaseError,
  isEmail,
  readJson,
  validId,
} from "@/lib/admin-api";

const statuses = ["pending", "verified", "exam", "accepted", "rejected"];
const scoreColumns = {
  adminScore: "admin_score",
  examScore: "exam_score",
  interviewScore: "interview_score",
};

export async function PATCH(request, { params }) {
  try {
    const { error } = await authorizeAdmin();
    if (error) return error;
    const id = validId((await params).id);
    if (!id) return Response.json({ error: "ID pendaftar tidak valid." }, { status: 400 });
    const parsed = await readJson(request);
    if (parsed.error) return parsed.error;

    const updates = [];
    const values = [];
    for (const [field, column] of Object.entries(scoreColumns)) {
      if (Object.hasOwn(parsed.body, field)) {
        const score = parsed.body[field] === "" || parsed.body[field] === null
          ? null
          : Number(parsed.body[field]);
        if (score !== null && (!Number.isFinite(score) || score < 0 || score > 100)) {
          return Response.json({ error: "Nilai harus berada di antara 0 dan 100." }, { status: 400 });
        }
        updates.push(`${column} = ?`);
        values.push(score);
      }
    }
    if (Object.hasOwn(parsed.body, "status")) {
      if (!statuses.includes(parsed.body.status)) {
        return Response.json({ error: "Status pendaftar tidak valid." }, { status: 400 });
      }
      updates.push("status = ?");
      values.push(parsed.body.status);
    }
    if (Object.hasOwn(parsed.body, "name")) {
      const name = typeof parsed.body.name === "string" ? parsed.body.name.trim() : "";
      if (!name || name.length > 150) return Response.json({ error: "Nama tidak valid." }, { status: 400 });
      updates.push("name = ?");
      values.push(name);
    }
    if (Object.hasOwn(parsed.body, "email")) {
      const email = typeof parsed.body.email === "string" ? parsed.body.email.trim().toLowerCase() : "";
      if (!isEmail(email)) return Response.json({ error: "Email tidak valid." }, { status: 400 });
      updates.push("email = ?");
      values.push(email);
    }
    if (updates.length === 0) return Response.json({ error: "Tidak ada perubahan untuk disimpan." }, { status: 400 });

    const [result] = await db.execute(
      `UPDATE spmb_applicants SET ${updates.join(", ")} WHERE id = ?`,
      [...values, id],
    );
    if (result.affectedRows === 0) {
      const [rows] = await db.execute("SELECT id FROM spmb_applicants WHERE id = ?", [id]);
      if (rows.length === 0) return Response.json({ error: "Pendaftar tidak ditemukan." }, { status: 404 });
    }
    return Response.json({ success: true });
  } catch (error) {
    return databaseError(error, "Perubahan pendaftar tidak dapat disimpan.");
  }
}

export async function DELETE(_request, { params }) {
  try {
    const { error } = await authorizeAdmin();
    if (error) return error;
    const id = validId((await params).id);
    if (!id) return Response.json({ error: "ID pendaftar tidak valid." }, { status: 400 });
    const [documents] = await db.execute(
      "SELECT stored_name AS storedName FROM spmb_applicant_documents WHERE applicant_id = ?",
      [id],
    );
    const [result] = await db.execute("DELETE FROM spmb_applicants WHERE id = ?", [id]);
    if (result.affectedRows === 0) return Response.json({ error: "Pendaftar tidak ditemukan." }, { status: 404 });
    for (const document of documents) {
      try {
        await del(safeStoredBlobPathname(document.storedName));
      } catch (cleanupError) {
        console.error("SPMB deleted applicant document cleanup failed:", cleanupError);
      }
    }
    return Response.json({ success: true });
  } catch (error) {
    return databaseError(error, "Pendaftar tidak dapat dihapus.");
  }
}
