import db from "@/lib/db";
import { authorizeDashboardViewer, databaseError } from "@/lib/admin-api";

export async function GET() {
  try {
    const { error } = await authorizeDashboardViewer();
    if (error) return error;

    const [[summaryRows], [monthly], [tracks], [recent], [paymentRows]] = await Promise.all([
      db.execute(
        `SELECT COUNT(*) AS total,
          COUNT(DISTINCT school_name) AS schools,
          COALESCE(SUM(status = 'verified'), 0) AS verified,
          COALESCE(SUM(status = 'exam'), 0) AS exam,
          COALESCE(SUM(status = 'accepted'), 0) AS accepted
         FROM spmb_applicants`,
      ),
      db.execute(
        `SELECT DATE_FORMAT(created_at, '%Y-%m') AS period, COUNT(*) AS total
         FROM spmb_applicants
         WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 5 MONTH)
         GROUP BY DATE_FORMAT(created_at, '%Y-%m')
         ORDER BY period`,
      ),
      db.execute(
        `SELECT admission_track AS name, COUNT(*) AS total
         FROM spmb_applicants
         GROUP BY admission_track
         ORDER BY total DESC`,
      ),
      db.execute(
        `SELECT id, name, nisn, admission_track AS track, status, created_at AS registeredAt
         FROM spmb_applicants
         ORDER BY created_at DESC, id DESC
         LIMIT 6`,
      ),
      db.execute(
        `SELECT COALESCE(SUM(amount), 0) AS totalAmount,
                COALESCE(SUM(status = 'verified'), 0) AS verified,
                COALESCE(SUM(status = 'pending'), 0) AS pending,
                COALESCE(SUM(status = 'failed'), 0) AS failed
         FROM spmb_payments`,
      ),
    ]);

    const summary = summaryRows[0];
    const paymentSummary = paymentRows[0];
    return Response.json({
      stats: {
        total: Number(summary.total),
        schools: Number(summary.schools),
        verified: Number(summary.verified),
        exam: Number(summary.exam),
        accepted: Number(summary.accepted),
      },
      monthly: monthly.map((row) => ({ period: row.period, total: Number(row.total) })),
      tracks: tracks.map((row) => ({ name: row.name, total: Number(row.total) })),
      recent: recent.map((row) => ({ ...row, id: Number(row.id), registeredAt: row.registeredAt })),
      paymentSummary: {
        totalAmount: Number(paymentSummary.totalAmount),
        verified: Number(paymentSummary.verified),
        pending: Number(paymentSummary.pending),
        failed: Number(paymentSummary.failed),
      },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return databaseError(error, "Ringkasan dashboard tidak dapat dimuat.");
  }
}
