import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { addToCart, cartLines, cartTotals, coerceQty, ensureGuestCart, isGuestCart, CART_COOKIE, userCart } from "@/lib/cart";
import { findSessionUser } from "@/lib/auth";
import { readCartId, readSessionToken } from "@/lib/session-cookie";
import { resolveCartId } from "@/lib/cart-session";
import { getProductById } from "@/lib/catalog";
import { newId } from "@/lib/otp-core";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  const lines = cartLines(db, await resolveCartId(db));
  return NextResponse.json({ ok: true, lines, totals: cartTotals(lines) });
}

export async function POST(request: Request) {
  const db = getDb();
  const body = (await request.json().catch(() => null)) as { productId?: string; qty?: number } | null;
  const productId = body?.productId ?? "";
  if (!productId || !getProductById(db, productId)) {
    return NextResponse.json({ ok: false, error: "محصول یافت نشد." }, { status: 404 });
  }

  const user = findSessionUser(db, await readSessionToken());
  const guestCart = await readCartId();
  let cartId: string;
  let setCookie = false;

  if (user) {
    cartId = userCart(db, user.id);
  } else if (isGuestCart(db, guestCart)) {
    // کوکی فقط وقتی پذیرفته می‌شود که سبد مهمان (بدون مالک) باشد
    cartId = guestCart as string;
  } else {
    cartId = ensureGuestCart(db, newId("cart_"));
    setCookie = true;
  }

  addToCart(db, cartId, productId, coerceQty(body?.qty));
  const lines = cartLines(db, cartId);
  const totals = cartTotals(lines);
  const response = NextResponse.json({ ok: true, count: totals.count, totals });
  if (setCookie) response.cookies.set(CART_COOKIE, cartId, cookieOptions());
  return response;
}

// فقط تابع داخلی است: route.ts نباید جز handler و config چیزی صادر کند (next تایپ‌چک روت را محدود می‌کند).
function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  };
}
