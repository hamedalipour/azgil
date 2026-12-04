import crypto from "node:crypto";
import { CONFIG } from "../config-server.ts";

/**
 * API مدیریت با توکن محیطی محافظت می‌شود، نه با سشن خریدار؛
 * توکن هرگز در دیتابیس یا کد نمی‌نشیند.
 */
export type AdminAuth = { ok: true } | { ok: false; status: number; message: string };

function fingerprint(value: string): Buffer {
  return crypto.createHash("sha256").update(value).digest();
}

/** مقایسهٔ ثابت‌زمان؛ ابتدا هر دو مقدار hash می‌شوند تا طول‌ها همیشه برابر باشد. */
function sameSecret(given: string, expected: string): boolean {
  return crypto.timingSafeEqual(fingerprint(given), fingerprint(expected));
}

export function checkAdminAuth(header: string | null | undefined): AdminAuth {
  const expected = CONFIG.adminToken;
  if (expected.length === 0) {
    return {
      ok: false,
      status: 503,
      message: "توکن مدیریت تنظیم نشده است؛ AZGIL_ADMIN_TOKEN را در محیط سرور تعیین کنید.",
    };
  }

  const match = /^Bearer\s+(\S+)$/i.exec(String(header ?? "").trim());
  if (!match) {
    return { ok: false, status: 401, message: "برای دسترسی به API مدیریت توکن Bearer لازم است." };
  }
  if (!sameSecret(match[1]!, expected)) {
    return { ok: false, status: 401, message: "توکن مدیریت معتبر نیست." };
  }
  return { ok: true };
}
