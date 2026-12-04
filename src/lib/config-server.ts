/**
 * خواندن تنظیمات سمت سرور.
 * همهٔ نام‌ها با پیشوند AZGIL_ شروع می‌شوند تا از متغیرهای سیستمی جدا بمانند.
 */
/**
 * خواندن متغیر محیطی با پشتیبانی از نام قدیمی (نام‌های داخل .env.example).
 */
export function setting(name: string, fallback = "", ...aliases: string[]): string {
  const value = [name, ...aliases].map((key) => rawSetting(key)).find((item) => item && item.length > 0);
  return value ?? fallback;
}

function rawSetting(name: string): string | undefined {
  const bag = (globalThis as unknown as Record<string, unknown>).process as
    | { env?: Record<string, string | undefined> }
    | undefined;
  const value = bag?.env?.[name];
  return value && value.length > 0 ? value : undefined;
}

export const CONFIG = {
  get siteUrl() {
    return setting("AZGIL_SITE_URL", "http://localhost:3000", "NEXT_PUBLIC_SITE_URL");
  },
  get otpPepper() {
    return setting("AZGIL_OTP_PEPPER", "dev-only-pepper-change-in-production", "OTP_SECRET");
  },
  get emailDriver() {
    return setting("AZGIL_EMAIL_DRIVER", "console", "OTP_EMAIL_DRIVER");
  },
  get resendKey() {
    return setting("AZGIL_RESEND_KEY", "", "RESEND_API_KEY");
  },
  get fromEmail() {
    return setting("AZGIL_FROM_EMAIL", "onboarding@resend.dev", "OTP_FROM_EMAIL");
  },
  get adminToken() {
    return setting("AZGIL_ADMIN_TOKEN", "", "ADMIN_TOKEN");
  },
  get isDev() {
    return setting("NODE_ENV", "development") !== "production";
  },
};

