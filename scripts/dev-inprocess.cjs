/**
 * اجرای in-process سرور توسعهٔ Next.
 *
 * چرا: دستور `next dev` برای کارگرهای خود (static paths و type-check) فرایند
 * فرزند می‌سازد و در محیط‌هایی که spawn مجاز نیست با `spawn EPERM` می‌خوابد.
 * این اسکریپت همان سرور را داخل همین فرایند بالا می‌آورد و با
 * AZGIL_WORKER_THREADS=1 کارگرها را روی worker thread می‌برد (next.config.ts).
 *
 * استفاده: npm run dev   |   PORT=4000 npm run dev   |   AZGIL_HOST=0.0.0.0 npm run dev
 *
 * توجه: `npm run dev:next` همان `next dev` اصلی است و فقط جایی کار می‌کند که
 * ساخت فرایند فرزند مجاز باشد؛ همین محدودیت برای `next build` هم هست.
 */
process.env.NODE_ENV = 'development';
if (process.env.AZGIL_WORKER_THREADS === undefined) {
  process.env.AZGIL_WORKER_THREADS = '1';
}
const path = require('node:path');
const dir = path.resolve(__dirname, '..');
const { startServer } = require('next/dist/server/lib/start-server');
const shared = require('next/dist/trace/shared');
const constants = require('next/dist/shared/lib/constants');

const rawPort = process.env.PORT ?? '3000';
const port = Number(rawPort);
if (!Number.isInteger(port) || port <= 0 || port > 65535) {
  console.error(`[dev-inprocess] PORT نامعتبر است: "${rawPort}"`);
  process.exit(1);
}
// آدرس شنود از یک متغیر اختصاصی خوانده می‌شود؛ HOSTNAME در شل و Docker ست است
// و استفاده از آن باعث می‌شود سرور روی localhost جواب ندهد.
const hostname = process.env.AZGIL_HOST || 'localhost';

(async () => {
  shared.setGlobal('phase', constants.PHASE_DEVELOPMENT_SERVER);
  shared.setGlobal('distDir', path.join(dir, '.next'));
  await startServer({
    dir,
    port,
    hostname,
    isDev: true,
    allowRetry: true,
  });
})().catch((err) => {
  console.error('[dev-inprocess] failed:', err);
  process.exit(1);
});
