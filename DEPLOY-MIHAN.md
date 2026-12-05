# راهنمای بالا آوردن ازگیل روی میهن‌وب‌هاست

هدف: اجرای نسخهٔ production سایت روی هاست اشتراکی لینوکس میهن‌وب‌هاست با
cPanel → Software → Setup Node.js App.

میهن‌وب‌هاست نسخهٔ Node را تا 22 ارائه می‌دهد و این پروژه حداقل Node 22 لازم دارد
(دیتابیس از node:sqlite استفاده می‌کند).

نکته: build را روی همان هاست بسازید. پوشه‌های .next و node_modules را از ویندوز آپلود نکنید.

## 1) آپلود کد
با SSH:
    cd ~
    git clone https://github.com/hamedalipour/azgil.git azgil
    cd azgil

یا با File Manager / FTP: فایل‌های پروژه را در ~/azgil بریزید، بدون node_modules،
.next، data/*.db، reports، .agents و .mlai.

## 2) ساخت اپلیکیشن Node
- Node.js version: 22.x
- Application mode: Production
- Application root: azgil
- Application URL: دامنهٔ اصلی
- Application startup file: server.js
- Environment variables: بخش 3

معادل خط فرمان (cPanel → Advanced → Terminal):
    cloudlinux-selector create --json --interpreter nodejs --user USER \
      --domain example.com --app-root azgil --app-uri / \
      --version 22 --app-mode production --startup-file server.js
برای دامنهٔ اصلی باید --domain بدهید و --app-uri را «/» بگذارید؛ اگر نام دامنه را
به‌جای app-uri بگذارید، اپ زیر /example.com سرو می‌شود نه در ریشهٔ دامنه.

## 3) متغیرهای محیطی
AZGIL_SITE_URL       = https://example.com   آدرس عمومی سایت، بدون اسلش انتهایی
NEXT_PUBLIC_SITE_URL = https://example.com   همان مقدار برای کلاینت
AZGIL_OTP_PEPPER     = رشتهٔ تصادفی طولانی    کلید امضای کد OTP؛ حتماً عوض شود
AZGIL_EMAIL_DRIVER   = resend یا console     console فقط برای تست
AZGIL_RESEND_KEY     = re_...                فقط در حالت resend
AZGIL_FROM_EMAIL     = no-reply@example.com  دامنه باید در Resend تأیید شده باشد
DATABASE_PATH        = /home/USER/azgil-data/azgil.db   بیرون از پوشهٔ پروژه
# اختیاری — cPanel خودش PORT را ست می‌کند؛ فقط برای اجرای دستی لازم است:
# PORT      = 3000
# AZGIL_HOST = 0.0.0.0   (عمداً HOSTNAME نه: در لینوکس HOSTNAME نام ماشین است و Passenger وصل نمی‌شود)

ساخت مقدار تصادفی برای pepper:
    node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"

## 4) دیتابیس
    mkdir -p ~/azgil-data
جدول‌ها در اولین درخواست خودکار ساخته می‌شوند. برای کاتالوگ نمونه:
    cd ~/azgil
    npm run seed

## 5) نصب وابستگی‌ها و build
    cd ~/azgil
    npm ci --include=dev
    AZGIL_BUILD_CPUS=1 npm run build
اگر build با کمبود حافظه شکست خورد، از پشتیبانی افزایش memory_limit را بخواهید،
یا build را روی ماشین خودتان بزنید و .next و node_modules و public را آپلود کنید.

اگر build روی هاست با خطای «spawn EAGAIN» یا «kill EPERM» در مرحلهٔ
Collecting page data شکست خورد، یعنی LVE اجازهٔ ساخت چند پروسهٔ فرزند را نمی‌دهد؛
با AZGIL_BUILD_CPUS=1 فقط یک worker ساخته می‌شود و build کامل می‌شود.

اگر با AZGIL_BUILD_CPUS=1 هم EAGAIN دیدید، سهمیهٔ پروسهٔ LVE با پروسهٔ خود اپ پر شده؛
اول اپ را stop کنید، build بزنید، بعد start:
    cloudlinux-selector stop --json --interpreter nodejs --user USER --app-root azgil
    AZGIL_BUILD_CPUS=1 npm run build
    cloudlinux-selector start --json --interpreter nodejs --user USER --app-root azgil

اگر build روی هاست با خطای «spawn EPERM» شکست خورد، یعنی محیط اجازهٔ ساخت پروسهٔ فرزند نمی‌دهد.
پرچم AZGIL_WORKER_THREADS=1 را نزنید: با Next 15.5.29 در مرحلهٔ «Collecting page data»
با خطای DataCloneError («()=>null could not be cloned») می‌شکند. در آن حالت build را روی
ماشین خودتان بزنید و پوشه‌های .next و public و node_modules را آپلود کنید، یا از پشتیبانی
هاست بخواهید محیط build را آزاد کند.
اگر لازم شد typecheck رد شود، فقط AZGIL_SKIP_TYPECHECK=1 را ست کنید و قبلش یک بار
    npm run check
را جداگانه اجرا کنید و باید بدون خطا تمام شود.

## 6) اجرا
در cPanel روی اپ دکمهٔ Restart را بزنید. فایل شروع server.js است و پورت را از PORT می‌خواند.
پیام موفق در لاگ:
    [server] azgil ready on http://0.0.0.0:<PORT>

## 7) چک بعد از بالا آمدن
    curl -sI https://example.com/ | head -1              انتظار 200
    curl -sI https://example.com/cart | head -1          انتظار 200
    curl -sI https://example.com/product/nope | head -1  انتظار 404
    curl -s  https://example.com/sitemap.xml | head -5   باید دامنهٔ واقعی را نشان دهد
دستی هم ببینید: ثبت‌نام با ایمیل و دریافت کد، افزودن به سبد، تسویه حساب، ثبت سفارش تستی.

## 8) امنیت و نگهداری
- AZGIL_EMAIL_DRIVER=console را در محیط واقعی نگذارید؛ کد OTP در لاگ نوشته می‌شود.
- پشتیبان: azgil.db به‌همراه -wal و -shm و فایل .env.
- مجوز فایل دیتابیس 660 و مالک همان کاربر اپ.
- به‌روزرسانی دستی: git pull، سپس npm ci --include=dev، npm run build، Restart.
  برای خودکار شدن این کار بخش ۱۰ را ببینید.

## 9) عیب‌یابی
ERR_UNKNOWN_BUILTIN_MODULE: node:sqlite → نسخهٔ اپ را روی 22 بگذارید.
503 از Passenger → build انجام نشده یا مسیر startup اشتباه است؛ لاگ اپ را ببینید.
خطای دسترسی به دیتابیس → مسیر DATABASE_PATH قابل‌نوشتن نیست یا مالکیت اشتباه است.
ایمیل نمی‌آید → دامنه در Resend تأیید نشده یا کلید اشتباه است.
spawn EPERM هنگام build → build را روی هاست یا ماشین دیگر انجام دهید.

## 10) به‌روزرسانی خودکار از گیت‌هاب

فایل `scripts/cpanel-autodeploy.sh` در ریپو همین کار را می‌کند: اگر کامیت جدیدی روی
`origin/main` باشد، اپ را stop می‌کند، `git reset --hard origin/main` می‌زند، در صورت
تغییر `package.json`/`package-lock.json` یک `npm ci` می‌زند، با `AZGIL_BUILD_CPUS=1`
build می‌کند و دوباره start می‌کند. اگر build شکست بخورد، `.next` قبلی برگردانده می‌شود
تا سایت با build نیمه‌کاره بالا نیاید.

نصب یک‌باره:

    # 1) اسکریپت را در خانهٔ کاربر بگذارید (با FTP یا File Manager)
    #    منبع: scripts/cpanel-autodeploy.sh  →  مقصد: /home/USER/azgil-autodeploy.sh

    # 2) در cPanel → Advanced → Cron Jobs یک Cron Job با این دستور بسازید
    #    (بازهٔ پیشنهادی: هر ۱۰ دقیقه)
    */10 * * * * /bin/bash /home/USER/azgil-autodeploy.sh >/dev/null 2>&1

    # 3) یک بار دستی اجرا کنید تا اولین deploy انجام شود
    /bin/bash /home/USER/azgil-autodeploy.sh

لاگ: `/home/USER/azgil-autodeploy.log` (بیش از ۱ مگابایت که شد به `.log.1` منتقل می‌شود).

نکته‌ها:
- cPanel → Git Version Control به‌تنهایی فقط `pull` می‌کند و Next را rebuild نمی‌کند؛
  همین اسکریپت است که build و restart را انجام می‌دهد.
- اگر یک کامیت شکست بخورد، تا آمدن کامیت بعدی دوباره تلاش نمی‌شود (جلوگیری از حلقهٔ
  build). برای تلاش دوباره: `rm /home/USER/.azgil-autodeploy.failed`
- هر deploy حدود ۱ تا ۲ دقیقه طول می‌کشد و در این مدت سایت down است.
- اگر `flock` روی هاست نباشد، اسکریپت خودش از قفل پوشه‌ای استفاده می‌کند.
