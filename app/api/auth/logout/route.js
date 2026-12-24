import { clearSessionCookie, getSessionToken, hashToken } from "@/lib/auth";
import db from "@/lib/db";

export async function POST() {
  try {
    const token = await getSessionToken();
    if (token) {
      await db.execute("DELETE FROM spmb_sessions WHERE token_hash = ?", [hashToken(token)]);
    }
    const response = Response.json({ success: true });
    response.headers.set("Set-Cookie", clearSessionCookie());
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    console.error("SPMB logout failed:", error);
    return Response.json(
      { error: "Tidak dapat mengakhiri sesi karena layanan database bermasalah." },
      { status: 503 },
    );
  }
}
