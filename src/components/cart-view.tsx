"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toFa, money } from "@/lib/format";
import type { CartLine, CartTotals } from "@/lib/cart";

export function CartView({ initialLines, initialTotals }: { initialLines: CartLine[]; initialTotals: CartTotals }) {
  const router = useRouter();
  const [lines, setLines] = useState(initialLines);
  const [totals, setTotals] = useState(initialTotals);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function change(productId: string, qty: number, remove = false) {
    setBusy(productId);
    setError("");
    try {
      const res = await fetch("/api/cart/update", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ productId, qty, remove }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; lines?: CartLine[]; totals?: CartTotals; error?: string };
      if (res.ok && data.ok && data.lines && data.totals) {
        setLines(data.lines);
        setTotals(data.totals);
        router.refresh();
      } else {
        setError(data.error ?? "به‌روزرسانی سبد انجام نشد. دوباره تلاش کنید.");
      }
    } catch {
      setError("ارتباط با سرور برقرار نشد. دوباره تلاش کنید.");
    } finally {
      setBusy(null);
    }
  }

  if (lines.length === 0) {
    return (
      <div className="card p-8 text-center">
        <p className="text-h3 font-bold text-bz-ink">سبد خرید شما خالی است</p>
        <p className="mt-2 text-body text-bz-muted">
          از دسته‌های پرطرفدار شروع کنید. سفارش‌های بالای ۱٬۵۰۰٬۰۰۰ تومان ارسال رایگان دارند.
        </p>
        <ul className="mt-5 flex flex-wrap justify-center gap-3">
          <li>
            <Link href="/category/rice" className="btn-outline">برنج</Link>
          </li>
          <li>
            <Link href="/category/tea" className="btn-outline">چای</Link>
          </li>
          <li>
            <Link href="/category/almond" className="btn-outline">بادام</Link>
          </li>
        </ul>
        <Link href="/" className="btn-primary mt-5">دیدن همه‌ی محصولات</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <ul className="space-y-3">
        {lines.map((line) => (
          <li key={line.productId} className="card flex flex-wrap items-center gap-4 p-4">
            <div className="min-w-40 flex-1">
              <Link href={`/product/${line.slug}`} className="text-sm font-bold hover:text-bz-accent">{line.name}</Link>
              <p className="mt-1 text-caption text-bz-muted">{line.categoryName} · {line.pack || line.unit}</p>
              <p className="mt-1 text-caption text-bz-accent">{money(line.price)}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="flex items-center rounded-bz border border-bz-line">
                <button
                  type="button"
                  className="grid h-11 w-11 place-items-center rounded-s-bz text-lg transition-colors hover:bg-bz-soft disabled:opacity-40"
                  disabled={busy !== null}
                  onClick={() => change(line.productId, line.qty - 1)}
                  aria-label={`کاهش تعداد ${line.name}`}
                >−</button>
                <span className="min-w-10 text-center text-body font-bold tabular-nums" aria-live="polite">{toFa(line.qty)}</span>
                <button
                  type="button"
                  className="grid h-11 w-11 place-items-center rounded-e-bz text-lg transition-colors hover:bg-bz-soft disabled:opacity-40"
                  disabled={busy !== null}
                  onClick={() => change(line.productId, line.qty + 1)}
                  aria-label={`افزایش تعداد ${line.name}`}
                >+</button>
              </div>
              <button
                type="button"
                className="btn ms-1 px-3 text-caption text-red-700 hover:bg-red-50"
                disabled={busy !== null}
                onClick={() => change(line.productId, 0, true)}
              >حذف</button>
            </div>
          </li>
        ))}
      </ul>
      <aside className="card h-fit space-y-3 p-5 text-body">
        <div className="flex justify-between"><span>جمع کالاها</span><span>{money(totals.subtotal)}</span></div>
        <div className="flex justify-between"><span>هزینه ارسال</span><span>{totals.shipping === 0 ? "رایگان" : money(totals.shipping)}</span></div>
        <div className="flex justify-between border-t border-bz-line pt-3 text-base font-extrabold text-bz-accent"><span>مبلغ قابل پرداخت</span><span>{money(totals.total)}</span></div>
        <Link href="/checkout" className="btn-primary w-full">ادامه و ثبت سفارش</Link>
        {error ? (
          <p role="alert" className="rounded-bz bg-red-50 px-3 py-2 text-caption font-bold text-red-700">{error}</p>
        ) : null}
        <p className="text-caption leading-6 text-bz-muted">بدون ثبت‌نام اجباری می‌توانید سفارش دهید.</p>
      </aside>
    </div>
  );
}
