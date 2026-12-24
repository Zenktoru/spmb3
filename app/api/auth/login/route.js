import db from "@/lib/db";
import {
  createSession,
  isValidRole,
  sessionCookie,
  verifyPassword,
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
    return invalid("Data login tidak valid.");
  }

  const role = body.role;
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!isValidRole(role)) return invalid("Jenis akun tidak valid.");
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return invalid("Masukkan alamat email yang valid.");
  }
  if (!password || password.length > 128) return invalid("Kata sandi wajib diisi.");

  try {
    const [rows] = await db.execute(
      "SELECT id, name, email, password_hash, role, phone, identifier, school_name AS schoolName, school_npsn AS schoolNpsn FROM spmb_users WHERE email = ? AND role = ? LIMIT 1",
      [email, role],
    );
    const account = rows[0];
    if (!account || !(await verifyPassword(password, account.password_hash))) {
      return invalid("Email, kata sandi, atau jenis akun tidak sesuai.", 401);
    }

    const remember = body.remember === true;
    const token = await createSession(account.id, remember);
    const response = Response.json({
      user: {
        id: account.id,
        name: account.name,
        email: account.email,
        role: account.role,
        phone: account.phone,
        identifier: account.identifier,
        schoolName: account.schoolName,
        schoolNpsn: account.schoolNpsn,
      },
    });
    response.headers.set("Set-Cookie", sessionCookie(token, remember));
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    console.error("SPMB login failed:", error);
    return invalid("Login gagal karena layanan database bermasalah.", 503);
  }
}
