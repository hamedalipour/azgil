import type { DatabaseSync } from "node:sqlite";
import { findSessionUser } from "./auth.ts";
import { isGuestCart, userCart } from "./cart.ts";
import { readCartId, readSessionToken } from "./session-cookie.ts";

/**
 * شناسهٔ سبد فعال برای این درخواست.
 * کاربر واردشده: سبد دائمی کاربر (نه کوکی سبد مهمان)؛
 * مهمان: همان سبد کوکی.
 * بدون این یکدست‌سازی، سبد کاربر واردشده در صفحهٔ سبد/چک‌اوت/سفارش نادیده گرفته می‌شد.
 */
export async function resolveCartId(db: DatabaseSync): Promise<string | null> {
  const user = findSessionUser(db, await readSessionToken());
  if (user) return userCart(db, user.id);
  const guest = await readCartId();
  return isGuestCart(db, guest) ? guest : null;
}
