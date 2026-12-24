import { getSessionToken, getUserForToken } from "@/lib/auth";

export async function authorizeStudent() {
  const token = await getSessionToken();
  const user = await getUserForToken(token);
  if (!user) {
    return { error: Response.json({ error: "Silakan masuk untuk melanjutkan." }, { status: 401 }) };
  }
  if (user.role !== "siswa") {
    return { error: Response.json({ error: "Fitur ini hanya tersedia untuk akun Siswa." }, { status: 403 }) };
  }
  return { user };
}

export function studentDatabaseError(error, message) {
  console.error("SPMB student API failed:", error);
  if (["ER_NO_SUCH_TABLE", "ER_BAD_FIELD_ERROR"].includes(error.code)) {
    return Response.json({
      error: "Skema database portal Siswa belum diperbarui. Jalankan ulang database.sql melalui HeidiSQL.",
    }, { status: 503 });
  }
  return Response.json({ error: message }, { status: 503 });
}
