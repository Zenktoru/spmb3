import db from "@/lib/db";
import { authorizeAdmin, databaseError, readJson, validId } from "@/lib/admin-api";

export async function PATCH(request, { params }) {
  let connection;
  let transactionStarted = false;
  try {
    const { user, error } = await authorizeAdmin();
    if (error) return error;
    const id = validId((await params).id);
    if (!id) return Response.json({ error: "ID pembayaran tidak valid." }, { status: 400 });
    const parsed = await readJson(request);
    if (parsed.error) return parsed.error;
    const { status, method } = parsed.body;
    if (!["pending", "verified", "failed"].includes(status)) {
      return Response.json({ error: "Status pembayaran tidak valid." }, { status: 400 });
    }
    const normalizedMethod = typeof method === "string" ? method.trim().slice(0, 80) : null;
    connection = await db.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;
    const [result] = await connection.execute(
      `UPDATE spmb_payments
       SET status = ?,
           method = COALESCE(?, method),
           paid_at = IF(? = 'verified', COALESCE(paid_at, CURRENT_TIMESTAMP), paid_at),
           verified_by = IF(? = 'verified', ?, NULL)
       WHERE id = ?`,
      [status, normalizedMethod, status, status, user.id, id],
    );
    if (result.affectedRows === 0) {
      const [rows] = await connection.execute("SELECT id FROM spmb_payments WHERE id = ?", [id]);
      if (rows.length === 0) {
        await connection.rollback();
        transactionStarted = false;
        return Response.json({ error: "Pembayaran tidak ditemukan." }, { status: 404 });
      }
    }
    await connection.execute(
      `UPDATE spmb_applicant_documents d
       INNER JOIN spmb_payments p ON p.applicant_id = d.applicant_id
       SET d.status = ?
       WHERE p.id = ? AND d.document_type = 'payment_receipt'`,
      [status === "verified" ? "verified" : status === "failed" ? "rejected" : "pending", id],
    );
    await connection.commit();
    transactionStarted = false;
    return Response.json({ success: true });
  } catch (error) {
    if (transactionStarted && connection) await connection.rollback();
    return databaseError(error, "Status pembayaran tidak dapat diperbarui.");
  } finally {
    if (connection) connection.release();
  }
}
