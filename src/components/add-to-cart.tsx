"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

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
        <span className="text-xs text-ink/60">تعداد</span>
        <div className="flex items-center rounded-xl border border-pista-100">
          <button type="button" className="px-3 py-2" aria-label="کاهش تعداد" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
          <span className="min-w-8 text-center text-sm font-bold">{qty}</span>
          <button type="button" className="px-3 py-2" aria-label="افزایش تعداد" onClick={() => setQty((q) => Math.min(20, q + 1))}>+</button>
        </div>
      </div>
      <button type="button" className="btn-primary w-full" disabled={disabled || state === "busy"} onClick={submit}>
        {disabled ? "ناموجود" : state === "busy" ? "در حال افزودن…" : state === "done" ? "به سبد اضافه شد" : "افزودن به سبد خرید"}
      </button>
      {state === "error" ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
