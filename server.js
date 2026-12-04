/**
 * نقطهٔ شروع اپلیکیشن برای cPanel میهن‌وب‌هاست (Setup Node.js App).
 *
 * چرا این فایل؟ cPanel می‌خواهد «Application startup file» فایلی باشد که خودش سرور را بالا بیاورد.
 * این فایل همان کار را با API عمومی Next انجام می‌دهد و پورت و آدرس شنود را از متغیرهایی
 * می‌خواند که cPanel تزریق می‌کند (PORT و در صورت نیاز HOSTNAME).
 *
 * پیش‌نیاز: پیش از اجرا باید `npm run build` در همین پوشه انجام شده باشد تا `.next/` وجود داشته باشد.
 * اجرا: node server.js   (یا npm run start:cpanel)
 */
const http = require("node:http");
const next = require("next");

const rawPort = process.env.PORT;
const port = Number(rawPort || 3000);
if (!Number.isInteger(port) || port <= 0 || port > 65535) {
  console.error("[server] مقدار PORT معتبر نیست.");
  process.exit(1);
}

// روی هاست باید روی همهٔ اینترفیس‌ها گوش داده شود تا پروکسی cPanel وصل شود.
// ⚠️ در هاست لینوکس، متغیر HOSTNAME معمولاً نام ماشین است و اگر سرور روی آن گوش بدهد Passenger نمی‌تواند وصل شود.
// پس فقط AZGIL_HOST را می‌خوانیم؛ پیش‌فرض 0.0.0.0 تا روی همهٔ اینترفیس‌ها ببینید.
const hostname = process.env.AZGIL_HOST || "0.0.0.0";

const app = next({ dev: false, dir: __dirname });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    const server = http.createServer((req, res) => {
      handle(req, res).catch((err) => {
        console.error("[server] request failed:", err);
        res.statusCode = 500;
        res.end("Internal Server Error");
      });
    });
    server.on("error", (err) => {
      console.error("[server] listen failed:", err);
      process.exit(1);
    });
    server.listen(port, hostname, () => {
      console.log("[server] azgil ready on http://" + hostname + ":" + port);
    });
  })
  .catch((err) => {
    console.error("[server] next prepare failed (آیا npm run build اجرا شده؟):", err);
    process.exit(1);
  });

