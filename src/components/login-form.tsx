"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Step = "email" | "code";

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [destination, setDestination] = useState("");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function requestCode(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ channel: "email", destination }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
        devCode?: string | null;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "ارسال کد ناموفق بود.");
        return;
      }
      setMessage(data.message ?? "کد ارسال شد.");
      setDevCode(data.devCode ?? null);
      setStep("code");
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ channel: "email", destination, code }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "ورود ناموفق بود.");
        return;
      }
      router.push(next && next.startsWith("/") ? next : "/");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card mx-auto max-w-md space-y-4 p-6">
      <div className="space-y-1 text-center">
        <h1 className="text-lg font-extrabold text-bz-accent">ورود به ازگیل</h1>
        <p className="text-caption leading-6 text-bz-muted">
          ورود با ایمیل و کد یک‌بارمصرف است؛ ثبت‌نام خودکار انجام می‌شود و سبد خرید شما حفظ می‌شود.
        </p>
      </div>

      {step === "email" ? (
        <form onSubmit={requestCode} className="space-y-3">
          <label htmlFor="destination" className="block text-caption font-bold text-bz-muted">ایمیل</label>
          <input
            id="destination"
            type="email"
            required
            dir="ltr"
            autoComplete="email"
            value={destination}
            onChange={(event) => setDestination(event.target.value)}
            placeholder="you@example.com"
            className="field"
          />
          <button type="submit" disabled={busy} className="btn-primary w-full py-2 text-sm">
            {busy ? "در حال ارسال…" : "ارسال کد تأیید"}
          </button>
        </form>
      ) : (
        <form onSubmit={verifyCode} className="space-y-3">
          <p className="text-caption leading-6 text-bz-muted">{message}</p>
          {devCode ? (
            <p className="rounded-bz bg-cream px-3 py-2 text-caption text-bz-muted">
              حالت توسعه: کد ارسال‌شده <span className="font-extrabold" dir="ltr">{devCode}</span>
            </p>
          ) : null}
          <label htmlFor="code" className="block text-caption font-bold text-bz-muted">کد ۶ رقمی</label>
          <input
            id="code"
            inputMode="numeric"
            required
            dir="ltr"
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
            placeholder="123456"
            className="field text-center tracking-[0.5em]"
          />
          <button type="submit" disabled={busy} className="btn-primary w-full py-2 text-sm">
            {busy ? "در حال بررسی…" : "ورود"}
          </button>
          <button
            type="button"
            className="btn-outline w-full py-2 text-caption"
            onClick={() => { setStep("email"); setCode(""); setError(""); }}
          >
            تغییر ایمیل
          </button>
        </form>
      )}

      {error ? <p role="alert" className="text-caption font-bold text-red-600">{error}</p> : null}
      <p className="text-center text-caption leading-6 text-bz-muted">
        ارسال پیامک هنوز فعال نشده است؛ در آینده می‌توانید با شماره موبایل هم وارد شوید.
      </p>
    </div>
  );
}
