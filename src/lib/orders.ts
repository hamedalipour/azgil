import type { DatabaseSync } from "node:sqlite";
import { randomInt } from "node:crypto";
import { all, one, run } from "./db.ts";
import { cartLines, cartTotals, clearCart, type CartLine, type CartTotals } from "./cart.ts";
import { newId, nowSeconds } from "./otp-core.ts";
import { toFa } from "./format.ts";

export type ShippingMethod = "post" | "pickup";

export type CheckoutInput = {
  customerName: string;
  phone: string;
  email?: string;
  city: string;
  address: string;
  postalCode?: string;
  note?: string;
  shippingMethod: ShippingMethod;
};

export type OrderRow = {
  id: string;
  code: string;
  userId: string | null;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  subtotal: number;
  shipping: number;
  total: number;
  status: string;
  createdAt: number;
};

export type OrderItemRow = { name: string; price: number; qty: number };

const PHONE_RE = /^0?9\d{9}$/;

/** ایران با کد کشور به سه شکل نوشته می‌شود؛ طول رقم‌ها معیار نیست، خودِ شماره معیار است. */
const IRAN_PREFIXES = ["+98", "0098", "98"];

export function normalizePhone(raw: string): string {
  const digits = String(raw ?? "").replace(/[^\d+]/g, "");
  for (const prefix of IRAN_PREFIXES) {
    if (!digits.startsWith(prefix)) continue;
    // کد کشور فقط وقتی حذف می‌شود که باقی‌مانده یک موبایل معتبر ایران باشد
    const national = "0" + digits.slice(prefix.length);
    if (PHONE_RE.test(national)) return national;
  }
  return digits;
}

export function validateCheckout(input: CheckoutInput): string[] {
  const errors: string[] = [];
  if (input.customerName.trim().length < 3) errors.push("نام و نام خانوادگی را کامل وارد کنید.");
  if (!PHONE_RE.test(normalizePhone(input.phone))) errors.push("شمارهٔ موبایل معتبر نیست.");
  if (input.city.trim().length < 2) errors.push("شهر را وارد کنید.");
  if (input.address.trim().length < 10) errors.push("نشانی را کامل‌تر وارد کنید (حداقل ۱۰ نویسه).");
  if (input.email && input.email.trim().length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.email.trim())) {
    errors.push("ایمیل وارد‌شده معتبر نیست.");
  }
  if (input.shippingMethod === "pickup" && input.city.trim().length === 0) {
    errors.push("شهر تحویل حضوری را وارد کنید.");
  }
  return errors;
}

function orderCode(attempt = 0): string {
  const stamp = new Date();
  const y = String(stamp.getFullYear()).slice(2);
  const m = String(stamp.getMonth() + 1).padStart(2, "0");
  const d = String(stamp.getDate()).padStart(2, "0");
  // فضای تصادفی با هر تلاش بزرگ‌تر می‌شود تا برخورد کد پیگیری عملاً حذف شود
  const max = 10000;
  const rand = randomInt(0, max).toString().padStart(4, "0");
  return `AZ${y}${m}${d}-${rand}${attempt > 0 ? `-${attempt}` : ""}`;
}

function uniqueOrderCode(db: DatabaseSync): string {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = orderCode(attempt);
    if (!one(db, "SELECT id FROM orders WHERE code = ?", code)) return code;
  }
  throw new Error("order code collision");
}

/** ساخت سفارش؛ سفارش مهمان هم بدون حساب کاربری ثبت می‌شود */
export function createOrder(
  db: DatabaseSync,
  cartId: string | null,
  input: CheckoutInput,
  userId: string | null,
): { ok: true; code: string; total: number } | { ok: false; errors: string[] } {
  const errors = validateCheckout(input);
  if (errors.length > 0) return { ok: false, errors };

  const lines: CartLine[] = cartLines(db, cartId);
  if (lines.length === 0) return { ok: false, errors: ["سبد خرید خالی است."] };

  const invalidLine = lines.find((line) => !Number.isInteger(line.qty) || line.qty < 1);
  if (invalidLine) {
    return { ok: false, errors: ["سبد خرید نامعتبر است؛ تعداد اقلام را دوباره بررسی کنید."] };
  }
  const shortLine = lines.find((line) => line.qty > line.stock);
  if (shortLine) {
    return { ok: false, errors: [`موجودی «${shortLine.name}» کافی نیست؛ حداکثر ${toFa(shortLine.stock)} عدد قابل سفارش است.`] };
  }

  const totals: CartTotals = cartTotals(lines, input.shippingMethod);
  const id = newId("o_");

  // سفارش، اقلام، کسر موجودی و خالی‌کردن سبد باید یکجا ثبت شوند؛ وگرنه سفارشی
  // بدون اقلام یا با موجودی کم‌شدهٔ بی‌سفارش باقی می‌ماند.
  db.exec("BEGIN IMMEDIATE");
  try {
    const code = uniqueOrderCode(db);

    run(
      db,
      `INSERT INTO orders (id, code, user_id, customer_name, phone, email, address, city, postal_code, note,
                           shipping_method, subtotal, shipping, total, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
      id,
      code,
      userId,
      input.customerName.trim(),
      normalizePhone(input.phone),
      (input.email ?? "").trim().toLowerCase(),
      input.address.trim(),
      input.city.trim(),
      (input.postalCode ?? "").trim(),
      (input.note ?? "").trim(),
      input.shippingMethod,
      totals.subtotal,
      totals.shipping,
      totals.total,
      nowSeconds(),
    );

    for (const line of lines) {
      run(
        db,
        "INSERT INTO order_items (id, order_id, product_id, name, price, qty) VALUES (?, ?, ?, ?, ?, ?)",
        newId("oi_"),
        id,
        line.productId,
        line.name,
        line.price,
        line.qty,
      );
    }

    for (const line of lines) {
      const updated = run(
        db,
        "UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?",
        line.qty,
        line.productId,
        line.qty,
      );
      if (Number(updated.changes ?? 0) !== 1) {
        throw new Error("stock changed");
      }
    }

    if (cartId) clearCart(db, cartId);
    db.exec("COMMIT");
    return { ok: true, code, total: totals.total };
  } catch {
    db.exec("ROLLBACK");
    return { ok: false, errors: ["ثبت سفارش انجام نشد؛ احتمالاً موجودی یک کالا تغییر کرده است. صفحه را تازه کنید و دوباره تلاش کنید."] };
  }
}

export function getOrderByCode(db: DatabaseSync, code: string): OrderRow | null {
  return one<OrderRow>(
    db,
    `SELECT id, code, user_id AS userId, customer_name AS customerName, phone, city, address,
            subtotal, shipping, total, status, created_at AS createdAt
       FROM orders WHERE code = ?`,
    code,
  );
}

export function getOrderItems(db: DatabaseSync, orderId: string): OrderItemRow[] {
  return all<OrderItemRow>(db, "SELECT name, price, qty FROM order_items WHERE order_id = ?", orderId);
}

export function ordersOfUser(db: DatabaseSync, userId: string): OrderRow[] {
  return all<OrderRow>(
    db,
    `SELECT id, code, user_id AS userId, customer_name AS customerName, phone, city, address,
            subtotal, shipping, total, status, created_at AS createdAt
       FROM orders WHERE user_id = ? ORDER BY created_at DESC`,
    userId,
  );
}

export const ORDER_STATUS_FA: Record<string, string> = {
  pending: "در انتظار تأیید",
  paid: "پرداخت‌شده",
  shipped: "ارسال‌شده",
  delivered: "تحویل‌شده",
  canceled: "لغو‌شده",
};

export function statusLabel(status: string): string {
  return ORDER_STATUS_FA[status] ?? status;
}

export function orderSummaryText(code: string, total: number): string {
  return `سفارش ${code} با مبلغ ${toFa(total.toLocaleString("en-US"))} تومان ثبت شد.`;
}
