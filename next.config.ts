import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    // پیش‌فرض Next کارگرها را با fork (پروسهٔ فرزند) اجرا می‌کند؛ در محیط‌هایی که
    // ساخت پروسهٔ فرزند مجاز نیست این گزینه کارگرها را روی worker thread می‌برد.
    // فقط وقتی فعال می‌شود که AZGIL_WORKER_THREADS=1 ست شده باشد؛ `npm run dev` این کار را
    // می‌کند. پیش‌فرض عمداً خاموش است تا رفتار معمول `next build`/`next start` تغییر نکند.
    workerThreads: process.env.AZGIL_WORKER_THREADS === "1",
  },
};

export default nextConfig;
