import db from "@/lib/db";
import { authorizeAdmin, databaseError, isEmail, readJson } from "@/lib/admin-api";
import { hashPassword } from "@/lib/auth";

export async function GET() {
  try {
    const { error } = await authorizeAdmin();
    if (error) return error;
    const [rows] = await db.execute(
      `SELECT id, name, email, role, phone, identifier, school_npsn AS schoolNpsn, created_at AS createdAt
       FROM spmb_users WHERE role IN ('admin', 'kepala_sekolah')
       ORDER BY role, name`,
    );
    return Response.json({ users: rows.map((row) => ({ ...row, id: Number(row.id) })) }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return databaseError(error, "Daftar administrator tidak dapat dimuat.");
  }
}

export async function POST(request) {
  try {
    const { error } = await authorizeAdmin();
    if (error) return error;
    const parsed = await readJson(request);
    if (parsed.error) return parsed.error;
    const data = parsed.body;
    const name = typeof data.name === "string" ? data.name.trim() : "";
    const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
    const role = data.role;
    const password = typeof data.password === "string" ? data.password : "";
    const identifier = typeof data.identifier === "string" ? data.identifier.trim() : null;
    const schoolNpsn = typeof data.schoolNpsn === "string" ? data.schoolNpsn.trim() : null;
    const phone = typeof data.phone === "string" ? data.phone.trim() : null;

    if (!name || name.length > 150) return Response.json({ error: "Nama lengkap wajib diisi." }, { status: 400 });
    if (!isEmail(email)) return Response.json({ error: "Alamat email tidak valid." }, { status: 400 });
    if (!["admin", "kepala_sekolah"].includes(role)) {
      return Response.json({ error: "Jenis akun tidak valid." }, { status: 400 });
    }
    if (password.length < 8 || password.length > 128) {
      return Response.json({ error: "Kata sandi harus terdiri dari 8 sampai 128 karakter." }, { status: 400 });
    }
    if (role === "kepala_sekolah" && (!identifier || identifier.length > 40 || !schoolNpsn || schoolNpsn.length > 20)) {
      return Response.json({ error: "NIP dan NPSN sekolah wajib diisi." }, { status: 400 });
    }

    const passwordHash = await hashPassword(password);
    const [result] = await db.execute(
      `INSERT INTO spmb_users
        (name, email, password_hash, role, phone, identifier, school_npsn)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name, email, passwordHash, role, phone || null, identifier || null, schoolNpsn || null],
    );
    return Response.json({ id: Number(result.insertId) }, { status: 201 });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return Response.json({ error: "Email atau NIP sudah digunakan." }, { status: 409 });
    }
    return databaseError(error, "Akun tidak dapat dibuat.");
  }
}
