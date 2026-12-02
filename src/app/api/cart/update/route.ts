import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { cartLines, cartTotals, coerceQty, removeFromCart, setQty } from "@/lib/cart";
import { resolveCartId } from "@/lib/cart-session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const db = getDb();
  const body = (await request.json().catch(() => null)) as
    | { productId?: string; qty?: number; remove?: boolean }
    | null;
  const cartId = await resolveCartId(db);
  if (!cartId) return NextResponse.json({ ok: false, error: "سبد خرید یافت نشد." }, { status: 400 });
  const productId = body?.productId ?? "";
  if (!productId) return NextResponse.json({ ok: false, error: "محصول نامعتبر است." }, { status: 400 });

  if (body?.remove) removeFromCart(db, cartId, productId);
  else setQty(db, cartId, productId, coerceQty(body?.qty));

  const lines = cartLines(db, cartId);
  return NextResponse.json({ ok: true, lines, totals: cartTotals(lines) });
}
