import crypto from "node:crypto";
import { CONFIG } from "./config-server.ts";

export type Channel = "email" | "sms";

/** تعداد رقم‌های کد یک‌بارمصرف؛ تنها منبع این عدد در کل پروژه */
export const CODE_LENGTH = 6;
export const CODE_TTL_SECONDS = 300;
export const MAX_ATTEMPTS = 5;
export const RESEND_COOLDOWN_SECONDS = 60;
export const MAX_REQUESTS_PER_HOUR = 5;
export const MAX_REQUESTS_PER_IP_HOUR = 20;
export const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;

/** pepper سمت سرور؛ کد خام هرگز در دیتابیس ذخیره نمی‌شود */
export function pepper(): string {
  return CONFIG.otpPepper;
}

export function normalizeDestination(channel: Channel, raw: string): string {
  const v = String(raw ?? "").trim();
  if (channel === "email") return v.toLowerCase();
  return v.replace(/[^\d+]/g, "");
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidDestination(channel: Channel, destination: string): boolean {
  if (channel === "email") return EMAIL_RE.test(destination) && destination.length <= 254;
  return /^\+?\d{10,15}$/.test(destination);
}

export function generateCode(): string {
  const max = 10 ** CODE_LENGTH;
  return String(crypto.randomInt(0, max)).padStart(CODE_LENGTH, "0");
}

/** کد معتبر باید دقیقاً به اندازه‌ی کدی باشد که ساخته می‌شود. */
export function isValidCodeFormat(code: string): boolean {
  return new RegExp(`^\\d{${CODE_LENGTH}}$`).test(code);
}

export function hashCode(channel: Channel, destination: string, code: string): string {
  return crypto
    .createHmac("sha256", pepper())
    .update(`${channel}:${destination}:${code}`)
    .digest("hex");
}

export function safeEqualHex(a: string, b: string): boolean {
  const ba = Buffer.from(String(a), "hex");
  const bb = Buffer.from(String(b), "hex");
  if (ba.length === 0 || ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export function randomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function newId(prefix = ""): string {
  return prefix + crypto.randomUUID();
}

export function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}
