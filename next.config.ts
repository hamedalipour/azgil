import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["*.vercel.run", "*.p2.mlaiworld.com"],
  poweredByHeader: false,
  // روی هاست، build خودش typecheck می‌کند. در برخی محیط‌های محدود (sandbox/CI بدون اجازهٔ spawn)
  // اگر AZGIL_SKIP_TYPECHECK=1 ست شود، این مرحله رد می‌شود؛ در آن حالت باید `npm run check`
  // (tsc --noEmit) جداگانه و موفق اجرا شده باشد. پیش‌فرض: خاموش، یعنی typecheck انجام می‌شود.
  typescript: { ignoreBuildErrors: process.env.AZGIL_SKIP_TYPECHECK === "1" },
  // پروژه ESLint نصب/تنظیم نکرده است؛ بدون این خط، Next در هاست منتظر نصب ESLint می‌ماند.
  eslint: { ignoreDuringBuilds: true },
  // ریشهٔ trace همان پوشهٔ پروژه است (روی هاست هم چند lockfile ممکن است وجود داشته باشد).
  outputFileTracingRoot: path.resolve(process.cwd()),
  experimental: {
    // تعداد workerهای مرحلهٔ «Collecting page data». روی هاست اشتراکی که LVE اجازهٔ
    // ساخت چند پروسهٔ فرزند را نمی‌دهد (خطای spawn EAGAIN / kill EPERM)، با
    // AZGIL_BUILD_CPUS=1 فقط یک worker ساخته می‌شود.
    ...(process.env.AZGIL_BUILD_CPUS ? { cpus: Number(process.env.AZGIL_BUILD_CPUS) } : {}),
    // در برخی محیط‌ها (سندباکس، هاست‌های محدود) ساخت پروسهٔ فرزند ممنوع است و Next با
    // «spawn EPERM» می‌افتد؛ این گزینه وب‌پک را در همان پروسه بیلد می‌کند.
    webpackBuildWorker: false,
    // پیش‌فرض Next کارگرها را با fork (پروسهٔ فرزند) اجرا می‌کند؛ در محیط‌هایی که
    // ساخت پروسهٔ فرزند مجاز نیست این گزینه کارگرها را روی worker thread می‌برد.
    // با Next 15.5.x مرحلهٔ «Collecting page data»ِ next build با این گزینه با
    // DataCloneError می‌شکند، پس فقط در حالت dev و با AZGIL_WORKER_THREADS=1 فعال می‌شود.
    workerThreads:
      process.env.AZGIL_WORKER_THREADS === "1" && process.env.NODE_ENV !== "production",
  },
};

export default nextConfig;
