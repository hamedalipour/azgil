"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Props = {
  productId: string;
  label: string;
  qty?: number;
  variant?: "primary" | "outline" | "ink";
  className?: string;
};

const VARIANT: Record<NonNullable<Props["variant"]>, string> = {
  primary: "btn-primary",
  outline: "btn-outline",
  ink: "btn-ink",
};

export function QuickAdd({ productId, label, qty = 1, variant = "primary", className = "" }: Props) {
  const router = useRouter();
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
        setError(data.error ?? "افزودن به سبد انجام نشد؛ دوباره تلاش کنید.");
      }
    } catch {
      setState("error");
      setError("ارتباط با سرور برقرار نشد؛ دوباره تلاش کنید.");
    }
  }

  if (state === "done") {
    return (
      <p role="status" className={"text-sm font-bold text-bz-accent " + className}>
        به سبد خرید اضافه شد
        {" · "}
        <Link href="/cart" className="underline underline-offset-4 hover:text-bz-accent-strong">
          مشاهدهٔ سبد
        </Link>
      </p>
    );
  }

  return (
    <div className={className}>
      <button type="button" onClick={submit} disabled={state === "busy"} className={VARIANT[variant] + " w-full disabled:opacity-70"}>
        {state === "busy" ? "در حال افزودن…" : label}
      </button>
      {state === "error" ? (
        <p role="alert" className="mt-2 text-caption font-bold text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
