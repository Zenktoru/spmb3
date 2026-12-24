import { getSessionToken, getUserForToken } from "@/lib/auth";

export async function GET() {
  try {
    const token = await getSessionToken();
    const user = await getUserForToken(token);
    const response = Response.json({ user });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    console.error("SPMB session lookup failed:", error);
    return Response.json(
      { error: "Sesi tidak dapat diperiksa karena layanan database bermasalah." },
      { status: 503 },
    );
  }
}
