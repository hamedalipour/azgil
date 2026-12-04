import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // ریشهٔ trace همان پوشهٔ پروژه است (روی هاست هم چند lockfile ممکن است وجود داشته باشد).
  outputFileTracingRoot: path.resolve(process.cwd()),
  experimental: {
    // در برخی محیط‌ها (سندباکس، هاست‌های محدود) ساخت پروسهٔ فرزند ممنوع است و Next با
    // «spawn EPERM» می‌افتد؛ این گزینه وب‌پک را در همان پروسه بیلد می‌کند.
    webpackBuildWorker: false,
    // پیش‌فرض Next کارگرها را با fork (پروسهٔ فرزند) اجرا می‌کند؛ در محیط‌هایی که
    // ساخت پروسهٔ فرزند مجاز نیست این گزینه کارگرها را روی worker thread می‌برد.
    // فقط وقتی فعال می‌شود که AZGIL_WORKER_THREADS=1 ست شده باشد؛ `npm run dev` این کار را
    // می‌کند. پیش‌فرض عمداً خاموش است تا رفتار معمول `next build`/`next start` تغییر نکند.
    workerThreads: process.env.AZGIL_WORKER_THREADS === "1",
  },
};

export default nextConfig;
