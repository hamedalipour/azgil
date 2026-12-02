import type { DatabaseSync } from "node:sqlite";
import { all, one, run } from "./db.ts";
import { newId, nowSeconds } from "./otp-core.ts";
import { shippingFor } from "./format.ts";

export const CART_COOKIE = "azgil_cart";

export type CartLine = {
  productId: string;
  slug: string;
  name: string;
  price: number;
  qty: number;
  unit: string;
  pack: string;
  stock: number;
  categorySlug: string;
  categoryName: string;
};

export type CartTotals = {
  count: number;
  subtotal: number;
  shipping: number;
  total: number;
};

export function createCart(db: DatabaseSync, userId: string | null = null): string {
  const id = newId("cart_");
  run(db, "INSERT INTO carts (id, user_id, created_at, updated_at) VALUES (?, ?, ?, ?)", id, userId, nowSeconds(), nowSeconds());
  return id;
}

export function cartExists(db: DatabaseSync, cartId: string): boolean {
  return Boolean(one(db, "SELECT id FROM carts WHERE id = ?", cartId));
}

/**
 * آیا این شناسه یک سبد مهمان معتبر است؟
 * سبدی که به کاربر تعلق دارد نباید با کوکی سبد مهمان خوانده شود؛ وگرنه هر کسی
 * با حدس/کپی یک cart_id محتویات سبد کاربر دیگر را می‌بیند.
 */
export function isGuestCart(db: DatabaseSync, cartId: string | null | undefined): boolean {
  if (!cartId) return false;
  return Boolean(one(db, "SELECT id FROM carts WHERE id = ? AND user_id IS NULL", cartId));
}

export function ensureGuestCart(db: DatabaseSync, cartId: string): string {
  if (cartExists(db, cartId)) return cartId;
  run(db, "INSERT INTO carts (id, user_id, created_at, updated_at) VALUES (?, NULL, ?, ?)", cartId, nowSeconds(), nowSeconds());
  return cartId;
}

/** سبد دائمی کاربر؛ اگر ندارد ساخته می‌شود */
export function userCart(db: DatabaseSync, userId: string): string {
  const existing = one<{ id: string }>(
    db,
    "SELECT id FROM carts WHERE user_id = ? ORDER BY created_at ASC LIMIT 1",
    userId,
  );
  if (existing) return existing.id;
  return createCart(db, userId);
}

/** حداکثر تعداد مجاز هر قلم: هم سقف ۲۰ عدد، هم موجودی واقعی انبار */
export function maxQtyFor(db: DatabaseSync, productId: string): number {
  const row = one<{ stock: number }>(db, "SELECT stock FROM products WHERE id = ? AND is_active = 1", productId);
  if (!row) return 0;
  return Math.max(0, Math.min(20, row.stock));
}

export function addToCart(db: DatabaseSync, cartId: string, productId: string, qty = 1): number {
  const cap = maxQtyFor(db, productId);
  if (cap <= 0) return 0;
  const amount = Math.max(1, Math.min(cap, Math.trunc(qty) || 1));
  const row = one<{ qty: number }>(db, "SELECT qty FROM cart_items WHERE cart_id = ? AND product_id = ?", cartId, productId);
  if (row) {
    run(db, "UPDATE cart_items SET qty = ? WHERE cart_id = ? AND product_id = ?", Math.min(cap, row.qty + amount), cartId, productId);
  } else {
    run(db, "INSERT INTO cart_items (id, cart_id, product_id, qty) VALUES (?, ?, ?, ?)", newId("ci_"), cartId, productId, amount);
  }
  run(db, "UPDATE carts SET updated_at = ? WHERE id = ?", nowSeconds(), cartId);
  return Math.min(cap, (row?.qty ?? 0) + amount);
}

export function coerceQty(raw: unknown, fallback = 1): number {
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.trunc(value);
}

export function setQty(db: DatabaseSync, cartId: string, productId: string, qty: number): void {
  // عدد اعشاری یا صفر نباید به یک قلم با تعداد ۰ تبدیل شود؛ هر چیز کمتر از ۱ حذف است.
  const wanted = Math.trunc(Number(qty));
  if (!Number.isFinite(wanted) || wanted <= 0) {
    removeFromCart(db, cartId, productId);
    return;
  }
  const cap = maxQtyFor(db, productId);
  if (cap <= 0) {
    removeFromCart(db, cartId, productId);
    return;
  }
  run(db, "UPDATE cart_items SET qty = ? WHERE cart_id = ? AND product_id = ?", Math.min(cap, wanted), cartId, productId);
  run(db, "UPDATE carts SET updated_at = ? WHERE id = ?", nowSeconds(), cartId);
}

export function removeFromCart(db: DatabaseSync, cartId: string, productId: string): void {
  run(db, "DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?", cartId, productId);
}

export function clearCart(db: DatabaseSync, cartId: string): void {
  run(db, "DELETE FROM cart_items WHERE cart_id = ?", cartId);
}

export function cartLines(db: DatabaseSync, cartId: string | null | undefined): CartLine[] {
  if (!cartId) return [];
  return all<CartLine>(
    db,
    `SELECT ci.product_id AS productId, p.slug AS slug, p.name AS name, p.price AS price,
            ci.qty AS qty, p.unit AS unit, p.pack AS pack, p.stock AS stock,
            c.slug AS categorySlug, c.name AS categoryName
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       JOIN categories c ON c.id = p.category_id
      WHERE ci.cart_id = ? AND p.is_active = 1
      ORDER BY ci.rowid ASC`,
    cartId,
  );
}

export function cartTotals(lines: CartLine[], shippingMethod: "post" | "pickup" = "post"): CartTotals {
  const count = lines.reduce((sum, line) => sum + line.qty, 0);
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
  const shipping = shippingMethod === "pickup" ? 0 : shippingFor(subtotal);
  return { count, subtotal, shipping, total: subtotal + shipping };
}

/** ادغام سبد مهمان در سبد کاربر بعد از ورود موفق */
export function cartCount(db: DatabaseSync, cartId: string | null | undefined): number {
  if (!cartId) return 0;
  const row = one<{ c: number }>(
    db,
    `SELECT COALESCE(SUM(ci.qty), 0) AS c
       FROM cart_items ci JOIN products p ON p.id = ci.product_id
      WHERE ci.cart_id = ? AND p.is_active = 1`,
    cartId,
  );
  return row?.c ?? 0;
}

export function mergeCarts(db: DatabaseSync, guestCartId: string | null, targetCartId: string): void {
  if (!guestCartId || guestCartId === targetCartId) return;
  // فقط سبد بدون مالک ادغام می‌شود. کوکیِ سبد می‌تواند از حساب قبلی همین مرورگر باقی مانده باشد؛
  // اگر مالکیت بررسی نشود، ورود به حساب دوم سبد حساب اول را خالی می‌کند.
  if (!isGuestCart(db, guestCartId)) return;
  const guestItems = all<{ productId: string; qty: number }>(
    db,
    "SELECT product_id AS productId, qty FROM cart_items WHERE cart_id = ?",
    guestCartId,
  );
  for (const item of guestItems) addToCart(db, targetCartId, item.productId, item.qty);
  clearCart(db, guestCartId);
  run(db, "DELETE FROM carts WHERE id = ?", guestCartId);
}
