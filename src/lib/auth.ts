import type { DatabaseSync } from "node:sqlite";
import { one, run } from "./db.ts";
import { newId, nowSeconds, randomToken, sha256, SESSION_TTL_SECONDS } from "./otp-core.ts";
import { mergeCarts, userCart } from "./cart.ts";

export type SessionUser = { id: string; email: string | null; phone: string | null; name: string | null };

/** ساخت session پس از ورود موفق: توکن خام فقط به کوکی می‌رود، دیتابیس فقط hash را نگه می‌دارد */
export function createSession(
  db: DatabaseSync,
  userId: string,
  guestCartId: string | null,
): { token: string; cartId: string } {
  const token = randomToken(32);
  run(
    db,
    "INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
    newId("s_"),
    userId,
    sha256(token),
    nowSeconds() + SESSION_TTL_SECONDS,
    nowSeconds(),
  );
  const cartId = userCart(db, userId);
  mergeCarts(db, guestCartId, cartId);
  return { token, cartId };
}

export function findSessionUser(db: DatabaseSync, token: string | null): SessionUser | null {
  if (!token) return null;
  const row = one<SessionUser>(
    db,
    `SELECT u.id AS id, u.email AS email, u.phone AS phone, u.name AS name
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ?`,
    sha256(token),
    nowSeconds(),
  );
  return row ?? null;
}

export function revokeSession(db: DatabaseSync, token: string | null): void {
  if (!token) return;
  run(db, "UPDATE sessions SET revoked_at = ? WHERE token_hash = ?", nowSeconds(), sha256(token));
}

export function upsertUserByEmail(db: DatabaseSync, email: string): SessionUser {
  const existing = one<SessionUser>(
    db,
    "SELECT id, email, phone, name FROM users WHERE email = ?",
    email,
  );
  if (existing) return existing;
  const id = newId("u_");
  run(db, "INSERT INTO users (id, email, created_at) VALUES (?, ?, ?)", id, email, nowSeconds());
  return { id, email, phone: null, name: null };
}
