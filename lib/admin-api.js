import { getSessionToken, getUserForToken } from "@/lib/auth";

export async function authorizeAdmin() {
  const token = await getSessionToken();
  const user = await getUserForToken(token);
  if (!user) {
    return {
      error: Response.json({ error: "Silakan masuk untuk melanjutkan." }, { status: 401 }),
    };
  }
  if (user.role !== "admin") {
    return {
      error: Response.json({ error: "Akses hanya tersedia untuk Admin." }, { status: 403 }),
    };
  }
  return { user };
}

export async function authorizeDashboardViewer() {
  const token = await getSessionToken();
  const user = await getUserForToken(token);
  if (!user) {
    return {
      error: Response.json({ error: "Silakan masuk untuk melanjutkan." }, { status: 401 }),
    };
  }
  if (!["admin", "kepala_sekolah"].includes(user.role)) {
    return {
      error: Response.json({ error: "Akses hanya tersedia untuk Admin dan Kepala Sekolah." }, { status: 403 }),
    };
  }
  return { user };
}

export async function readJson(request) {
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return { error: Response.json({ error: "Data permintaan tidak valid." }, { status: 400 }) };
    }
    return { body };
  } catch {
    return { error: Response.json({ error: "Format data tidak valid." }, { status: 400 }) };
  }
}

export function validId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function databaseError(error, message) {
  console.error("SPMB admin API failed:", error);
  return Response.json({ error: message }, { status: 503 });
}

export function isEmail(value) {
  return typeof value === "string" &&
    value.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function isDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function isTime(value) {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value);
}
