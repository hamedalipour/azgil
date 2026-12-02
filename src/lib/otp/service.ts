import type { DatabaseSync } from "node:sqlite";
import { all, one, run } from "../db.ts";
import {
  CODE_TTL_SECONDS,
  MAX_ATTEMPTS,
  MAX_REQUESTS_PER_HOUR,
  MAX_REQUESTS_PER_IP_HOUR,
  RESEND_COOLDOWN_SECONDS,
  generateCode,
  isValidDestination,
  normalizeDestination,
  hashCode,
  newId,
  nowSeconds,
  safeEqualHex,
  type Channel,
} from "../otp-core.ts";
import { sendCode, availableChannels } from "./dispatch.ts";
import type { SendResult } from "./drivers/types.ts";

export type RequestOutcome =
  | { ok: true; result: SendResult; expiresInSeconds: number }
  | { ok: false; reason: "invalid" | "rate_limited" | "cooldown" | "unavailable"; retryAfter?: number };

export type VerifyOutcome =
  | { ok: true }
  | { ok: false; reason: "invalid" | "expired" | "locked" | "unavailable" };

export function channels(): Channel[] {
  return availableChannels();
}

export async function requestCode(
  db: DatabaseSync,
  channel: Channel,
  destination: string,
  ip: string | null,
): Promise<RequestOutcome> {
  destination = normalizeDestination(channel, destination);
  if (!isValidDestination(channel, destination)) return { ok: false, reason: "invalid" };
  const now = nowSeconds();
  const ipKey = ip && ip.trim().length > 0 ? ip.trim() : "unknown";
  const last = one<{ createdAt: number }>(
    db,
    "SELECT created_at AS createdAt FROM verification_codes WHERE channel = ? AND destination = ? ORDER BY created_at DESC LIMIT 1",
    channel,
    destination,
  );
  if (last && now - last.createdAt < RESEND_COOLDOWN_SECONDS) {
    return { ok: false, reason: "cooldown", retryAfter: RESEND_COOLDOWN_SECONDS - (now - last.createdAt) };
  }
  const perDest = one<{ c: number }>(
    db,
    "SELECT COUNT(*) AS c FROM verification_codes WHERE channel = ? AND destination = ? AND created_at > ?",
    channel,
    destination,
    now - 3600,
  );
  if ((perDest?.c ?? 0) >= MAX_REQUESTS_PER_HOUR) return { ok: false, reason: "rate_limited" };
  const perIp = one<{ c: number }>(
    db,
    "SELECT COUNT(*) AS c FROM verification_codes WHERE ip = ? AND created_at > ?",
    ipKey,
    now - 3600,
  );
  if ((perIp?.c ?? 0) >= MAX_REQUESTS_PER_IP_HOUR) return { ok: false, reason: "rate_limited" };

  const code = generateCode();
  let result: SendResult;
  try {
    result = await sendCode({ channel, destination, value: code, purpose: "login", ttlSeconds: CODE_TTL_SECONDS });
  } catch (error) {
    console.error("[azgil:otp] dispatch failed", (error as Error).name);
    return { ok: false, reason: "unavailable" };
  }

  run(
    db,
    `INSERT INTO verification_codes (id, channel, destination, purpose, code_hash, expires_at, attempts, ip, created_at)
     VALUES (?, ?, ?, 'login', ?, ?, 0, ?, ?)`,
    newId("vc_"),
    channel,
    destination,
    hashCode(channel, destination, code),
    now + CODE_TTL_SECONDS,
    ipKey,
    now,
  );
  return { ok: true, result, expiresInSeconds: CODE_TTL_SECONDS };
}

export function verifyCode(
  db: DatabaseSync,
  channel: Channel,
  destination: string,
  code: string,
): VerifyOutcome {
  destination = normalizeDestination(channel, destination);
  const now = nowSeconds();
  const row = one<{
    id: string;
    codeHash: string;
    expiresAt: number;
    attempts: number;
  }>(
    db,
    `SELECT id, code_hash AS codeHash, expires_at AS expiresAt, attempts
       FROM verification_codes
      WHERE channel = ? AND destination = ? AND consumed_at IS NULL
      ORDER BY created_at DESC LIMIT 1`,
    channel,
    destination,
  );
  if (!row) return { ok: false, reason: "invalid" };
  if (row.expiresAt <= now) return { ok: false, reason: "expired" };
  if (row.attempts >= MAX_ATTEMPTS) return { ok: false, reason: "locked" };

  if (!safeEqualHex(row.codeHash, hashCode(channel, destination, code))) {
    run(db, "UPDATE verification_codes SET attempts = attempts + 1 WHERE id = ?", row.id);
    return { ok: false, reason: "invalid" };
  }
  run(db, "UPDATE verification_codes SET consumed_at = ? WHERE id = ?", now, row.id);
  // پاکسازی کدهای قبلی همان مقصد
  run(
    db,
    "UPDATE verification_codes SET consumed_at = ? WHERE channel = ? AND destination = ? AND consumed_at IS NULL",
    now,
    channel,
    destination,
  );
  return { ok: true };
}
