import db from "@/lib/db";
import { authorizeStudent, studentDatabaseError } from "@/lib/student-api";

const methods = ["Virtual Account", "ATM / Mobile Banking", "QRIS"];

export async function PATCH(request) {
  try {
    const { user, error } = await authorizeStudent();
    if (error) return error;

    let data;
    try {
      data = await request.json();
    } catch {
      return Response.json({ error: "Format metode pembayaran tidak valid." }, { status: 400 });
    }
    if (!methods.includes(data?.method)) {
      return Response.json({ error: "Pilih metode pembayaran yang tersedia." }, { status: 400 });
    }

    const [rows] = await db.execute(
      `SELECT p.id, p.status
       FROM spmb_payments p
       INNER JOIN spmb_applicants a ON a.id = p.applicant_id
       WHERE a.user_id = ? LIMIT 1`,
      [user.id],
    );
    if (!rows.length) return Response.json({ error: "Tagihan pendaftaran tidak ditemukan." }, { status: 404 });
    if (rows[0].status === "verified") {
      return Response.json({ error: "Pembayaran ini sudah terverifikasi." }, { status: 409 });
    }

    await db.execute(
      "UPDATE spmb_payments SET method = ? WHERE id = ?",
      [data.method, rows[0].id],
    );
    return Response.json({
      success: true,
      gatewayConfigured: false,
      message: "Metode tersimpan. Pembayaran dilakukan melalui kanal resmi sekolah; unggah bukti agar Admin dapat memverifikasi.",
    });
  } catch (error) {
    return studentDatabaseError(error, "Metode pembayaran tidak dapat disimpan.");
  }
}
