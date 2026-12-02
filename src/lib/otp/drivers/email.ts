import { CONFIG } from "../../config-server.ts";
import { consoleDriver } from "./console.ts";
import type { OtpDriver, OtpMessage, SendResult } from "./types.ts";

const RESEND_ENDPOINT = "https://api.resend.com/emails";

export function emailHtml(value: string): string {
  return `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;background:#fbf8f1;padding:24px">
  <div style="max-width:520px;margin:auto;background:#fff;border-radius:16px;padding:28px;border:1px solid #e0ecd8">
    <h1 style="font-size:20px;color:#2f5026;margin:0 0 12px">ازگیل | کد ورود</h1>
    <p style="color:#333;line-height:2;margin:0 0 16px">کد یک‌بارمصرف شما برای ورود به فروشگاه ازگیل:</p>
    <p style="font-size:30px;letter-spacing:8px;font-weight:bold;color:#1d241a;background:#f2f7ef;border-radius:12px;text-align:center;padding:14px 0;margin:0 0 16px">${value}</p>
    <p style="color:#666;font-size:13px;line-height:2;margin:0">این کد ۵ دقیقه اعتبار دارد. اگر شما درخواست نداده‌اید، این ایمیل را نادیده بگیرید.</p>
  </div></div>`;
}

/** درایور ایمیل: اگر درایور resend و کلید سرویس تنظیم شده باشد ارسال واقعی، وگرنه لاگ سرور */
export function emailDriver(): OtpDriver {
  const serviceKey = CONFIG.resendKey;
  if (CONFIG.emailDriver.toLowerCase() !== "resend" || serviceKey.length === 0) return consoleDriver;

  return {
    id: "resend",
    async send(message: OtpMessage): Promise<SendResult> {
      try {
        const res = await fetch(RESEND_ENDPOINT, {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${serviceKey}` },
          body: JSON.stringify({
            from: CONFIG.fromEmail,
            to: [message.destination],
            subject: "کد ورود به فروشگاه ازگیل",
            html: emailHtml(message.value),
          }),
        });
        if (!res.ok) {
          console.error("[azgil:otp] resend status", res.status);
          return { delivered: false, driver: "resend" };
        }
        return { delivered: true, driver: "resend" };
      } catch (error) {
        console.error("[azgil:otp] resend failed", (error as Error).name);
        return { delivered: false, driver: "resend" };
      }
    },
  };
}
