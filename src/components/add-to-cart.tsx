"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toFa } from "@/lib/format";

export function AddToCart({ productId, disabled }: { productId: string; disabled?: boolean }) {
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [error, setError] = useState("");

  async function submit() {
    setState("busy");
    setError("");
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ productId, qty }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        setState("done");
        router.refresh();
      } else {
        setState("error");
        setError(data.error ?? "افزودن به سبد انجام نشد.");
      }
    } catch {
      setState("error");
      setError("ارتباط با سرور برقرار نشد.");
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <span id="qty-label" className="text-caption text-bz-muted">تعداد</span>
        <div className="flex items-center rounded-bz border border-bz-line" role="group" aria-labelledby="qty-label">
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-s-bz text-lg text-bz-ink transition-colors hover:bg-bz-soft disabled:opacity-40"
            aria-label="کاهش تعداد"
            disabled={disabled || qty <= 1}
            onClick={() => setQty((q) => Math.max(1, q - 1))}
          >−</button>
          <span className="min-w-10 text-center text-body font-bold tabular-nums" aria-live="polite">{toFa(qty)}</span>
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-e-bz text-lg text-bz-ink transition-colors hover:bg-bz-soft disabled:opacity-40"
            aria-label="افزایش تعداد"
            disabled={disabled || qty >= 20}
            onClick={() => setQty((q) => Math.min(20, q + 1))}
          >+</button>
        </div>
      </div>
      <button type="button" className="btn-primary w-full" disabled={disabled || state === "busy"} onClick={submit} aria-live="polite">
        {disabled ? "ناموجود" : state === "busy" ? "در حال افزودن…" : state === "done" ? "به سبد اضافه شد" : "افزودن به سبد خرید"}
      </button>
      {state === "error" ? <p className="text-caption font-bold text-red-700" role="alert">{error}</p> : null}
    </div>
  );
}
