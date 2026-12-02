import type { OtpDriver, OtpMessage, SendResult } from "./types.ts";

/** درایور توسعه: محتوا فقط در لاگ سرور چاپ می‌شود */
export const consoleDriver: OtpDriver = {
  id: "console",
  async send(message: OtpMessage): Promise<SendResult> {
    const label = message.channel === "email" ? "ایمیل" : "پیامک";
    console.info(
      `[azgil:otp] ${label} -> ${message.destination} | ${message.value} | ttl=${message.ttlSeconds}s`,
    );
    return { delivered: true, driver: "console", devValue: message.value };
  },
};
