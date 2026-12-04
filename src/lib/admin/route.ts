import { NextResponse } from "next/server";
import { errorBody, guard } from "./common.ts";

/** پاسخ خطای یکدست؛ همان شکل بدنه در کل API مدیریت. */
export function errorResponse(status: number, message: string, errors?: string[]): NextResponse {
  return NextResponse.json(errorBody(message, errors), { status });
}

/** لایهٔ نازک روت: احراز هویت توکن، سپس اجرای منطق؛ منطق خودش در سرویس‌ها تست می‌شود. */
export async function adminRoute(
  request: Request,
  handler: () => Promise<NextResponse>,
): Promise<NextResponse> {
  const auth = guard(request);
  if (!auth.ok) return errorResponse(auth.status, auth.message);
  try {
    return await handler();
  } catch {
    return errorResponse(500, "خطای داخلی سرور.");
  }
}
