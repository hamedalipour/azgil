import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createOrder, type ShippingMethod } from "@/lib/orders";
import { findSessionUser } from "@/lib/auth";
import { readSessionToken } from "@/lib/session-cookie";
import { resolveCartId } from "@/lib/cart-session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const db = getDb();
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ ok: false, errors: ["درخواست نامعتبر است."] }, { status: 400 });

  const method: ShippingMethod = body.shippingMethod === "pickup" ? "pickup" : "post";
  const user = findSessionUser(db, await readSessionToken());
  const result = createOrder(
    db,
    await resolveCartId(db),
    {
      customerName: String(body.customerName ?? ""),
      phone: String(body.phone ?? ""),
      email: String(body.email ?? ""),
      city: String(body.city ?? ""),
      address: String(body.address ?? ""),
      postalCode: String(body.postalCode ?? ""),
      note: String(body.note ?? ""),
      shippingMethod: method,
    },
    user?.id ?? null,
  );

  if (!result.ok) return NextResponse.json({ ok: false, errors: result.errors }, { status: 422 });
  return NextResponse.json({ ok: true, code: result.code, total: result.total });
}
