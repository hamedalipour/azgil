import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { verifyCode } from "@/lib/otp/service";
import { isValidCodeFormat, isValidDestination, normalizeDestination, type Channel } from "@/lib/otp-core";
import { createSession, upsertUserByEmail } from "@/lib/auth";
import { readCartId, setCartCookie, setSessionCookie } from "@/lib/session-cookie";

export const dynamic = "force-dynamic";

const MESSAGES: Record<string, string> = {
  invalid: "کد وارد‌شده درست نیست.",
  expired: "کد منقضی شده است؛ کد تازه بگیرید.",
  locked: "تعداد تلاش‌ها زیاد شد؛ کد تازه بگیرید.",
  unavailable: "این روش ورود فعلاً در دسترس نیست.",
};

export async function POST(request: Request) {
  const db = getDb();
  const body = (await request.json().catch(() => null)) as
    | { channel?: string; destination?: string; code?: string }
    | null;
  const channel: Channel = body?.channel === "sms" ? "sms" : "email";
  const destination = normalizeDestination(channel, body?.destination ?? "");
  const code = String(body?.code ?? "").replace(/\D/g, "");

  if (channel !== "email") {
    return NextResponse.json({ ok: false, error: "این روش ورود فعلاً در دسترس نیست." }, { status: 400 });
  }
  if (!isValidDestination(channel, destination) || !isValidCodeFormat(code)) {
    return NextResponse.json({ ok: false, error: "اطلاعات ورود کامل نیست." }, { status: 422 });
  }

  const result = verifyCode(db, channel, destination, code);
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: MESSAGES[result.reason] ?? "ورود ناموفق بود." }, { status: 400 });
  }

  const guestCart = await readCartId();
  const user = upsertUserByEmail(db, destination);
  const { token, cartId } = createSession(db, user.id, guestCart);
  await setSessionCookie(token);
  await setCartCookie(cartId);

  return NextResponse.json({ ok: true, user: { email: user.email } });
}
