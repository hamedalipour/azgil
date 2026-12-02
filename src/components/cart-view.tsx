"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { money } from "@/lib/format";
import type { CartLine, CartTotals } from "@/lib/cart";

export function CartView({ initialLines, initialTotals }: { initialLines: CartLine[]; initialTotals: CartTotals }) {
  const router = useRouter();
  const [lines, setLines] = useState(initialLines);
  const [totals, setTotals] = useState(initialTotals);
  const [busy, setBusy] = useState(false);

  async function change(productId: string, qty: number, remove = false) {
    setBusy(true);
    try {
      const res = await fetch("/api/cart/update", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ productId, qty, remove }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; lines?: CartLine[]; totals?: CartTotals };
      if (data.ok && data.lines && data.totals) {
        setLines(data.lines);
        setTotals(data.totals);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  if (lines.length === 0) {
    return (
      <div className="card p-8 text-center">
        <p className="text-sm text-ink/70">سبد خرید شما خالی است.</p>
        <Link href="/" className="btn-primary mt-4">شروع خرید</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <ul className="space-y-3">
        {lines.map((line) => (
          <li key={line.productId} className="card flex flex-wrap items-center gap-4 p-4">
            <div className="min-w-40 flex-1">
              <Link href={`/product/${line.slug}`} className="text-sm font-bold hover:text-pista-700">{line.name}</Link>
              <p className="mt-1 text-xs text-ink/50">{line.categoryName} · {line.pack || line.unit}</p>
              <p className="mt-1 text-xs text-pista-700">{money(line.price)}</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" className="h-8 w-8 rounded-lg border border-pista-100" disabled={busy} onClick={() => change(line.productId, line.qty - 1)} aria-label="کاهش تعداد">−</button>
              <span className="min-w-6 text-center text-sm font-bold">{line.qty}</span>
              <button type="button" className="h-8 w-8 rounded-lg border border-pista-100" disabled={busy} onClick={() => change(line.productId, line.qty + 1)} aria-label="افزایش تعداد">+</button>
              <button type="button" className="text-xs text-red-600" disabled={busy} onClick={() => change(line.productId, 0, true)}>حذف</button>
            </div>
          </li>
        ))}
      </ul>
      <aside className="card h-fit space-y-3 p-5 text-sm">
        <div className="flex justify-between"><span>جمع کالاها</span><span>{money(totals.subtotal)}</span></div>
        <div className="flex justify-between"><span>هزینه ارسال</span><span>{totals.shipping === 0 ? "رایگان" : money(totals.shipping)}</span></div>
        <div className="flex justify-between border-t border-pista-100 pt-3 text-base font-extrabold text-pista-700"><span>مبلغ قابل پرداخت</span><span>{money(totals.total)}</span></div>
        <Link href="/checkout" className="btn-primary w-full">ادامه و ثبت سفارش</Link>
        <p className="text-xs leading-6 text-ink/50">بدون ثبت‌نام اجباری می‌توانید سفارش دهید.</p>
      </aside>
    </div>
  );
}
