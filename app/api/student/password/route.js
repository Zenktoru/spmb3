import db from "@/lib/db";
import { getSessionToken, hashPassword, hashToken, verifyPassword } from "@/lib/auth";
import { authorizeStudent, studentDatabaseError } from "@/lib/student-api";

export async function PATCH(request) {
  try {
    const { user, error } = await authorizeStudent();
    if (error) return error;

    let data;
    try {
      data = await request.json();
    } catch {
      return Response.json({ error: "Format data kata sandi tidak valid." }, { status: 400 });
    }
    const currentPassword = typeof data?.currentPassword === "string" ? data.currentPassword : "";
    const newPassword = typeof data?.newPassword === "string" ? data.newPassword : "";
    const confirmPassword = typeof data?.confirmPassword === "string" ? data.confirmPassword : "";
    if (newPassword.length < 8 || newPassword.length > 128) {
      return Response.json({ error: "Kata sandi baru harus terdiri dari 8 sampai 128 karakter." }, { status: 400 });
    }
    if (newPassword !== confirmPassword) {
      return Response.json({ error: "Konfirmasi kata sandi baru tidak sama." }, { status: 400 });
    }

    const [rows] = await db.execute(
      "SELECT password_hash AS passwordHash FROM spmb_users WHERE id = ? LIMIT 1",
      [user.id],
    );
    if (!rows.length || !(await verifyPassword(currentPassword, rows[0].passwordHash))) {
      return Response.json({ error: "Kata sandi saat ini tidak sesuai." }, { status: 400 });
    }

    const sessionToken = await getSessionToken();
    await db.execute(
      "UPDATE spmb_users SET password_hash = ? WHERE id = ?",
      [await hashPassword(newPassword), user.id],
    );
    await db.execute(
      "DELETE FROM spmb_sessions WHERE user_id = ? AND token_hash <> ?",
      [user.id, hashToken(sessionToken)],
    );
    return Response.json({ success: true });
  } catch (error) {
    return studentDatabaseError(error, "Kata sandi tidak dapat diperbarui.");
  }
}
