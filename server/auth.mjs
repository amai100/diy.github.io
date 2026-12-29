import crypto from "node:crypto";
import { db, nowIso } from "./db.mjs";
import { env } from "./config.mjs";

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, KEY_LEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt}$${derived.toString("hex")}`;
}

export function verifyPassword(password, stored) {
  if (typeof password !== "string" || typeof stored !== "string") return false;
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, n, r, p, salt, hash] = parts;
  try {
    const derived = crypto.scryptSync(password, salt, KEY_LEN, {
      N: Number(n),
      r: Number(r),
      p: Number(p),
    });
    const expected = Buffer.from(hash, "hex");
    return expected.length === derived.length && crypto.timingSafeEqual(expected, derived);
  } catch {
    return false;
  }
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function createSession(userId) {
  const token = crypto.randomBytes(32).toString("base64url");
  const createdAt = nowIso();
  const expires = new Date(Date.now() + env.sessionDays * 24 * 60 * 60 * 1000).toISOString();
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)").run(
    hashToken(token),
    userId,
    expires,
    createdAt,
  );
  return { token, expires };
}

export function sessionCookieOptions(req, expires) {
  const secure = Boolean(req.secure || req.headers["x-forwarded-proto"] === "https");
  return {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    expires: new Date(expires),
  };
}

export function clearSessionCookieOptions(req) {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: Boolean(req.secure || req.headers["x-forwarded-proto"] === "https"),
    path: "/",
  };
}

export function destroySessionFromRequest(req) {
  const token = req.cookies?.[env.sessionCookie];
  if (!token) return;
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
}

export function destroyAllSessionsForUser(userId) {
  db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
}

export function getUserFromRequest(req) {
  const token = req.cookies?.[env.sessionCookie];
  if (!token) return null;
  const tokenHash = hashToken(token);
  const row = db
    .prepare(
      `SELECT s.token_hash, s.expires_at, u.id, u.username
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`,
    )
    .get(tokenHash);
  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
    return null;
  }
  return { id: Number(row.id), username: row.username };
}

export function publicUser(user) {
  return user ? { id: Number(user.id), username: user.username } : null;
}

export function getAdminUser() {
  return db.prepare("SELECT id, username FROM users ORDER BY id LIMIT 1").get() ?? null;
}
