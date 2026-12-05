#!/bin/bash
# Auto-deploy azgil from GitHub (branch main) into the cPanel Node.js app.
#
# نصب: این فایل را در /home/renlhump/azgil-autodeploy.sh بگذارید و در
# cPanel → Cron Jobs این دستور را با بازهٔ دلخواه (مثلاً هر ۱۰ دقیقه) اضافه کنید:
#     /bin/bash /home/renlhump/azgil-autodeploy.sh
#
# هر بار فقط اگر کامیت جدیدی روی origin/main باشد pull و build می‌کند.
# اگر build شکست بخورد، همان کامیت دیگر تا آمدن کامیت بعدی دوباره تلاش نمی‌شود
# (برای تلاش دوباره: rm /home/renlhump/.azgil-autodeploy.failed).

set -u
umask 022

export PATH=/opt/alt/alt-nodejs22/root/usr/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:$PATH
export NODE_OPTIONS=--max-old-space-size=2048

APP_DIR=/home/renlhump/azgil
CPUSER=renlhump
APP_ROOT=azgil
SITE_URL=https://azgil-market.ir
HOME_DIR=/home/renlhump
LOG=$HOME_DIR/azgil-autodeploy.log
LOCK=$HOME_DIR/.azgil-autodeploy.lock
FAILED=$HOME_DIR/.azgil-autodeploy.failed

SELECTOR=$(command -v cloudlinux-selector 2>/dev/null || echo /sbin/cloudlinux-selector)

# لاگ را کوچک نگه می‌داریم
if [ -f "$LOG" ] && [ "$(stat -c%s "$LOG" 2>/dev/null || echo 0)" -gt 1048576 ]; then
  mv -f "$LOG" "$LOG.1"
fi

exec >> "$LOG" 2>&1
echo "--- $(date '+%Y-%m-%d %H:%M:%S') autodeploy start ---"

# قفل: اگر flock نبود (بعضی هاست‌ها ندارند) از قفل ساده با mkdir استفاده می‌کنیم
if command -v flock >/dev/null 2>&1; then
  exec 9>"$LOCK"
  if ! flock -n 9; then
    echo "another deploy is already running; skipping"
    exit 0
  fi
else
  if ! mkdir "$LOCK.d" 2>/dev/null; then
    echo "another deploy is already running (lock dir); skipping"
    exit 0
  fi
  trap 'rmdir "$LOCK.d" 2>/dev/null' EXIT
fi

cd "$APP_DIR" || { echo "ERROR: $APP_DIR not found"; exit 1; }

git fetch origin main --quiet || { echo "ERROR: git fetch failed"; exit 1; }
LOCAL=$(git rev-parse HEAD)
REMOTE=$(git rev-parse origin/main)

if [ "$LOCAL" = "$REMOTE" ]; then
  echo "already up to date at $LOCAL"
  exit 0
fi

if [ -f "$FAILED" ] && [ "$(cat "$FAILED")" = "$REMOTE" ]; then
  echo "commit $REMOTE already failed to deploy; waiting for a new commit"
  exit 0
fi

echo "deploying $LOCAL -> $REMOTE"

DEPS_CHANGED=0
if ! git diff --quiet "$LOCAL" "$REMOTE" -- package.json package-lock.json; then
  DEPS_CHANGED=1
fi

start_app() {
  "$SELECTOR" start --json --interpreter nodejs --user "$CPUSER" --app-root "$APP_ROOT" \
    || echo "WARN: app start failed"
}

# build را با اپ خوابیده انجام می‌دهیم؛ سهمیهٔ پروسهٔ LVE با خود اپ پر می‌شود
# و Next با «spawn EAGAIN» می‌افتد.
"$SELECTOR" stop --json --interpreter nodejs --user "$CPUSER" --app-root "$APP_ROOT" \
  || echo "WARN: app stop failed (continuing)"
sleep 3

if ! git reset --hard origin/main; then
  echo "ERROR: git reset failed"
  start_app
  exit 1
fi

rm -rf .next.bak
if [ -d .next ]; then
  cp -a .next .next.bak 2>/dev/null || echo "WARN: could not back up .next"
fi

fail() {
  echo "ERROR: $1"
  echo "$REMOTE" > "$FAILED"
  # برگرداندن build قبلی تا سایت با .next نیمه‌کاره بالا نیاید
  if [ -d .next.bak ]; then
    rm -rf .next
    mv .next.bak .next
    echo "restored previous .next"
  fi
  start_app
  exit 1
}

if [ "$DEPS_CHANGED" = "1" ]; then
  npm ci --include=dev || fail "npm ci failed"
else
  echo "package.json/package-lock.json unchanged; skipping npm ci"
fi

NEXT_PUBLIC_SITE_URL="$SITE_URL" AZGIL_BUILD_CPUS=1 npm run build || fail "next build failed"

rm -rf .next.bak
rm -f "$FAILED"
start_app
echo "deployed $REMOTE"
