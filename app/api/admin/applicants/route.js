import db from "@/lib/db";
import {
  authorizeAdmin,
  authorizeDashboardViewer,
  databaseError,
  isEmail,
  readJson,
} from "@/lib/admin-api";

const pageSize = 10;
const allowedStatuses = ["pending", "verified", "exam", "accepted", "rejected"];

export async function GET(request) {
  try {
    const { error } = await authorizeDashboardViewer();
    if (error) return error;

    const params = new URL(request.url).searchParams;
    const page = Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1);
    const search = (params.get("search") || "").trim().slice(0, 100);
    const status = params.get("status") || "all";
    const conditions = [];
    const values = [];
    if (search) {
      conditions.push("(name LIKE ? OR nisn LIKE ? OR school_name LIKE ?)");
      values.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (status !== "all" && allowedStatuses.includes(status)) {
      conditions.push("status = ?");
      values.push(status);
    }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const [[countRows], [rows]] = await Promise.all([
      db.execute(`SELECT COUNT(*) AS total FROM spmb_applicants ${where}`, values),
      db.execute(
        `SELECT id, name, nisn, school_name AS schoolName, email,
                admission_track AS track, status, admin_score AS adminScore,
                exam_score AS examScore, interview_score AS interviewScore,
                created_at AS registeredAt
         FROM spmb_applicants ${where}
         ORDER BY created_at DESC, id DESC
         LIMIT ? OFFSET ?`,
        [...values, pageSize, (page - 1) * pageSize],
      ),
    ]);
    const total = Number(countRows[0].total);
    return Response.json({
      applicants: rows.map((row) => ({ ...row, id: Number(row.id) })),
      page,
      pageSize,
      total,
      pages: Math.max(1, Math.ceil(total / pageSize)),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return databaseError(error, "Daftar pendaftar tidak dapat dimuat.");
  }
}

export async function POST(request) {
  let connection;
  try {
    const { user, error } = await authorizeAdmin();
    if (error) return error;
    const parsed = await readJson(request);
    if (parsed.error) return parsed.error;

    const { name, nisn, schoolName, email, track } = parsed.body;
    if (typeof name !== "string" || !name.trim() || name.trim().length > 150) {
      return Response.json({ error: "Nama lengkap wajib diisi." }, { status: 400 });
    }
    if (typeof nisn !== "string" || !nisn.trim() || nisn.trim().length > 40) {
      return Response.json({ error: "NISN wajib diisi." }, { status: 400 });
    }
    if (typeof schoolName !== "string" || !schoolName.trim() || schoolName.trim().length > 180) {
      return Response.json({ error: "Asal sekolah wajib diisi." }, { status: 400 });
    }
    if (!isEmail(email)) return Response.json({ error: "Email pendaftar tidak valid." }, { status: 400 });
    if (typeof track !== "string" || !track.trim() || track.trim().length > 80) {
      return Response.json({ error: "Jalur masuk wajib dipilih." }, { status: 400 });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();
    const [[settingsRows]] = await connection.execute(
      "SELECT registration_fee FROM spmb_settings WHERE setting_id = 1",
    );
    const [result] = await connection.execute(
      `INSERT INTO spmb_applicants (name, nisn, email, school_name, admission_track)
       VALUES (?, ?, ?, ?, ?)`,
      [name.trim(), nisn.trim(), email.trim().toLowerCase(), schoolName.trim(), track.trim()],
    );
    await connection.execute(
      "INSERT INTO spmb_payments (applicant_id, amount) VALUES (?, ?)",
      [result.insertId, settingsRows[0]?.registration_fee || 2500000],
    );
    await connection.commit();
    return Response.json({ id: Number(result.insertId), createdBy: user.id }, { status: 201 });
  } catch (error) {
    if (connection) await connection.rollback();
    if (error.code === "ER_DUP_ENTRY") {
      return Response.json({ error: "NISN tersebut sudah terdaftar." }, { status: 409 });
    }
    return databaseError(error, "Pendaftar tidak dapat disimpan.");
  } finally {
    if (connection) connection.release();
  }
}
