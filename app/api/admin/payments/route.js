import db from "@/lib/db";
import { authorizeDashboardViewer, databaseError } from "@/lib/admin-api";

const paymentStatuses = ["all", "pending", "verified", "failed"];

export async function GET(request) {
  try {
    const { user, error } = await authorizeDashboardViewer();
    if (error) return error;
    const params = new URL(request.url).searchParams;
    const status = params.get("status") || "all";
    const search = (params.get("search") || "").trim().slice(0, 100);
    if (!paymentStatuses.includes(status)) {
      return Response.json({ error: "Filter pembayaran tidak valid." }, { status: 400 });
    }

    const conditions = [];
    const values = [];
    if (status !== "all") {
      conditions.push("p.status = ?");
      values.push(status);
    }
    if (search) {
      conditions.push("(a.name LIKE ? OR a.nisn LIKE ?)");
      values.push(`%${search}%`, `%${search}%`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const [[summaryRows], [rows]] = await Promise.all([
      db.execute(
        `SELECT COALESCE(SUM(amount), 0) AS totalAmount,
                COALESCE(SUM(status = 'verified'), 0) AS verified,
                COALESCE(SUM(status = 'pending'), 0) AS pending,
                COALESCE(SUM(status = 'failed'), 0) AS failed
         FROM spmb_payments`,
      ),
      db.execute(
        `SELECT p.id, p.applicant_id AS applicantId, a.name, a.nisn, p.amount,
                p.method, p.status, p.paid_at AS paidAt, p.created_at AS createdAt,
                d.id AS receiptDocumentId, d.original_name AS receiptName
         FROM spmb_payments p
         INNER JOIN spmb_applicants a ON a.id = p.applicant_id
         LEFT JOIN spmb_applicant_documents d
           ON d.applicant_id = a.id AND d.document_type = 'payment_receipt'
         ${where}
         ORDER BY p.created_at DESC, p.id DESC
         LIMIT 100`,
        values,
      ),
    ]);
    const summary = summaryRows[0];
    return Response.json({
      summary: {
        totalAmount: Number(summary.totalAmount),
        verified: Number(summary.verified),
        pending: Number(summary.pending),
        failed: Number(summary.failed),
      },
      payments: rows.map((row) => ({
        ...row,
        id: Number(row.id),
        applicantId: Number(row.applicantId),
        amount: Number(row.amount),
        receiptDocumentId: user.role === "admin" && row.receiptDocumentId ? Number(row.receiptDocumentId) : null,
        receiptName: user.role === "admin" ? row.receiptName : null,
      })),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return databaseError(error, "Data pembayaran tidak dapat dimuat.");
  }
}
