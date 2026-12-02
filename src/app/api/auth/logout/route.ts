import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { revokeSession } from "@/lib/auth";
import { clearCartCookie, clearSessionCookie, readSessionToken } from "@/lib/session-cookie";

export const dynamic = "force-dynamic";

export async function POST() {
  revokeSession(getDb(), await readSessionToken());
  await clearSessionCookie();
  // کوکی سبد هم پاک می‌شود تا مرورگر بعدی محتوای سبد کاربر قبلی را نبیند
  await clearCartCookie();
  return NextResponse.json({ ok: true });
}
