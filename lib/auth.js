import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import db from "@/lib/db";

const scryptAsync = promisify(scrypt);
export const SESSION_COOKIE = "spmb3_session";
const SESSION_DAYS = 30;
const TEMP_SESSION_HOURS = 24;

export const roles = ["admin", "kepala_sekolah", "siswa"];

export function isValidRole(role) {
  return roles.includes(role);
}

export function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = await scryptAsync(password, salt, 64);
  return `${salt}:${derivedKey.toString("hex")}`;
}

export async function verifyPassword(password, storedHash) {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex || !/^[a-f0-9]{128}$/i.test(keyHex)) return false;
  const storedKey = Buffer.from(keyHex, "hex");
  const derivedKey = await scryptAsync(password, salt, storedKey.length);
  return timingSafeEqual(storedKey, derivedKey);
}

export function safeEqualText(left, right) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export async function createSession(userId, remember) {
  const token = randomBytes(32).toString("hex");
  const lifetimeMs = remember
    ? SESSION_DAYS * 24 * 60 * 60 * 1000
    : TEMP_SESSION_HOURS * 60 * 60 * 1000;
  const expiresAt = new Date(Date.now() + lifetimeMs);

  await db.query("DELETE FROM spmb_sessions WHERE expires_at <= CURRENT_TIMESTAMP");
  await db.execute(
    "INSERT INTO spmb_sessions (user_id, token_hash, expires_at) VALUES (?, ?, ?)",
    [userId, hashToken(token), expiresAt],
  );

  return token;
}

export function sessionCookie(token, remember) {
  const attributes = [
    `${SESSION_COOKIE}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (remember) attributes.push(`Max-Age=${SESSION_DAYS * 24 * 60 * 60}`);
  if (process.env.NODE_ENV === "production") attributes.push("Secure");
  return attributes.join("; ");
}

export function clearSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;
}

export async function getSessionToken() {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE)?.value || null;
}

export async function getUserForToken(token) {
  if (!token || !/^[a-f0-9]{64}$/i.test(token)) return null;

  const [rows] = await db.execute(
    `SELECT u.id, u.name, u.email, u.role, u.phone, u.identifier,
            u.school_name AS schoolName, u.school_npsn AS schoolNpsn
     FROM spmb_sessions s
     INNER JOIN spmb_users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > CURRENT_TIMESTAMP
     LIMIT 1`,
    [hashToken(token)],
  );
  return rows[0] || null;
}
