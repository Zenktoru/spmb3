import db from "@/lib/db";
import {
  createSession,
  hashPassword,
  isValidRole,
  safeEqualText,
  sessionCookie,
} from "@/lib/auth";

function invalid(message, status = 400) {
  return Response.json({ error: message }, { status });
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return invalid("Format data tidak valid.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return invalid("Data pendaftaran tidak valid.");
  }

  const role = body.role;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : null;
  const identifier = typeof body.identifier === "string" ? body.identifier.trim() : null;
  const schoolName = typeof body.schoolName === "string" ? body.schoolName.trim() : null;
  const schoolNpsn = typeof body.schoolNpsn === "string" ? body.schoolNpsn.trim() : null;

  if (!isValidRole(role)) return invalid("Jenis akun tidak valid.");
  if (!name || name.length > 150) return invalid("Nama lengkap wajib diisi (maksimal 150 karakter).");
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return invalid("Masukkan alamat email yang valid.");
  }
  if (password.length < 8 || password.length > 128) {
    return invalid("Kata sandi harus terdiri dari 8 sampai 128 karakter.");
  }

  if (role === "admin") {
    const expectedCode = process.env.ADMIN_INVITE_CODE;
    const submittedCode = typeof body.inviteCode === "string" ? body.inviteCode : "";
    if (!phone || phone.length > 40) return invalid("Nomor telepon wajib diisi (maksimal 40 karakter).");
    if (!expectedCode) {
      return invalid("Pendaftaran admin belum dibuka. Atur ADMIN_INVITE_CODE di .env.local.", 503);
    }
    if (!submittedCode || !safeEqualText(submittedCode, expectedCode)) {
      return invalid("Kode undangan admin tidak valid.", 403);
    }
  } else if (role === "kepala_sekolah") {
    const expectedCode = process.env.KEPALA_SEKOLAH_INVITE_CODE;
    const submittedCode = typeof body.inviteCode === "string" ? body.inviteCode : "";
    if (!identifier || identifier.length > 40) return invalid("NIP wajib diisi (maksimal 40 karakter).");
    if (!schoolNpsn || schoolNpsn.length > 20) return invalid("NPSN sekolah wajib diisi (maksimal 20 karakter).");
    if (!expectedCode) {
      return invalid("Pendaftaran Kepala Sekolah belum dibuka. Atur KEPALA_SEKOLAH_INVITE_CODE di .env.local.", 503);
    }
    if (!submittedCode || !safeEqualText(submittedCode, expectedCode)) {
      return invalid("Kode undangan Kepala Sekolah tidak valid.", 403);
    }
  } else {
    if (!identifier || identifier.length > 40) return invalid("NISN wajib diisi (maksimal 40 karakter).");
    if (!schoolName || schoolName.length > 180) return invalid("Asal sekolah wajib diisi (maksimal 180 karakter).");
  }

  let connection;
  let transactionStarted = false;
  try {
    if (role === "siswa") {
      const [[registration]] = await db.execute(
        `SELECT registration_open,
                (registration_start IS NULL OR registration_start <= CURDATE()) AS has_started,
                (registration_end IS NULL OR registration_end >= CURDATE()) AS has_not_ended
         FROM spmb_settings WHERE setting_id = 1`,
      );
      if (!registration) return invalid("Pengaturan pendaftaran belum tersedia.", 503);
      if (!registration.registration_open || !registration.has_started || !registration.has_not_ended) {
        return invalid("Pendaftaran siswa sedang ditutup.", 403);
      }
    }

    const passwordHash = await hashPassword(password);
    connection = await db.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;
    const [result] = await connection.execute(
      `INSERT INTO spmb_users
        (name, email, password_hash, role, phone, identifier, school_name, school_npsn)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, email, passwordHash, role, phone || null, identifier || null, schoolName || null, schoolNpsn || null],
    );
    if (role === "siswa") {
      const [settings] = await connection.execute(
        "SELECT registration_fee FROM spmb_settings WHERE setting_id = 1",
      );
      const [applicant] = await connection.execute(
        `INSERT INTO spmb_applicants
          (user_id, name, nisn, email, school_name, admission_track)
         VALUES (?, ?, ?, ?, ?, 'Jalur Umum')`,
        [result.insertId, name, identifier, email, schoolName],
      );
      await connection.execute(
        "INSERT INTO spmb_student_profiles (applicant_id) VALUES (?)",
        [applicant.insertId],
      );
      await connection.execute(
        "INSERT INTO spmb_payments (applicant_id, amount) VALUES (?, ?)",
        [applicant.insertId, settings[0]?.registration_fee || 2500000],
      );
    }
    await connection.commit();
    transactionStarted = false;
    connection.release();
    connection = null;
    const token = await createSession(result.insertId, Boolean(body.remember));
    const response = Response.json({
      user: {
        id: result.insertId,
        name,
        email,
        role,
        phone: phone || null,
        identifier: identifier || null,
        schoolName: schoolName || null,
        schoolNpsn: schoolNpsn || null,
      },
    }, { status: 201 });
    response.headers.set("Set-Cookie", sessionCookie(token, Boolean(body.remember)));
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    if (transactionStarted && connection) await connection.rollback();
    if (error.code === "ER_DUP_ENTRY") {
      return invalid("Email atau nomor identitas tersebut sudah terdaftar.", 409);
    }
    console.error("SPMB registration failed:", error);
    return invalid("Pendaftaran gagal karena layanan database bermasalah.", 503);
  } finally {
    if (connection) connection.release();
  }
}
