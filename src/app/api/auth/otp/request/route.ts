import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requestCode } from "@/lib/otp/service";
import { isValidDestination, normalizeDestination, type Channel } from "@/lib/otp-core";
import { clientIp } from "@/lib/http";

export const dynamic = "force-dynamic";

const GENERIC = "اگر این نشانی در دسترس باشد، کد تأیید ارسال شد.";

export async function POST(request: Request) {
  const db = getDb();
  const body = (await request.json().catch(() => null)) as { channel?: string; destination?: string } | null;
  const channel: Channel = body?.channel === "sms" ? "sms" : "email";
  const destination = normalizeDestination(channel, body?.destination ?? "");

  if (!isValidDestination(channel, destination)) {
    return NextResponse.json({ ok: false, error: "نشانی وارد‌شده معتبر نیست." }, { status: 422 });
  }

  const outcome = await requestCode(db, channel, destination, clientIp(request.headers));
  if (!outcome.ok) {
    if (outcome.reason === "cooldown") {
      return NextResponse.json(
        { ok: false, error: `برای ارسال دوباره ${outcome.retryAfter ?? 60} ثانیه صبر کنید.`, retryAfter: outcome.retryAfter },
        { status: 429 },
      );
    }
    if (outcome.reason === "rate_limited") {
      return NextResponse.json({ ok: false, error: "تعداد درخواست‌ها زیاد است؛ کمی بعد تلاش کنید." }, { status: 429 });
    }
    if (outcome.reason === "unavailable") {
      return NextResponse.json(
        { ok: false, error: "ارسال پیامک هنوز فعال نشده است؛ فعلاً با ایمیل وارد شوید." },
        { status: 400 },
      );
    }
    return NextResponse.json({ ok: false, error: "درخواست نامعتبر است." }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    message: GENERIC,
    channel,
    expiresInSeconds: outcome.expiresInSeconds,
    devCode: process.env.NODE_ENV === "production" ? null : outcome.result.devValue ?? null,
  });
}
