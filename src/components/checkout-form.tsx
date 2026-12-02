"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { money } from "@/lib/format";
import type { CartLine, CartTotals } from "@/lib/cart";

export function CheckoutForm({
  lines,
  totals,
  defaultEmail,
}: {
  lines: CartLine[];
  totals: CartTotals;
  defaultEmail: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [form, setForm] = useState({
    customerName: "",
    phone: "",
    email: defaultEmail,
    city: "",
    address: "",
    postalCode: "",
    note: "",
    shippingMethod: "post" as "post" | "pickup",
  });

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setErrors([]);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; code?: string; errors?: string[] };
      if (!res.ok || !data.ok || !data.code) {
        setErrors(data.errors ?? ["ثبت سفارش ناموفق بود."]);
        return;
      }
      router.push(`/order/${data.code}`);
      router.refresh();
    } catch {
      setErrors(["ارتباط با سرور برقرار نشد؛ دوباره تلاش کنید."]);
    } finally {
      setBusy(false);
    }
  }

  const shippingNow = form.shippingMethod === "pickup" ? 0 : totals.shipping;
  const totalNow = totals.subtotal + shippingNow;

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <div className="card space-y-4 p-6">
        <h2 className="text-lg font-extrabold text-pista-700">اطلاعات گیرنده</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="customerName" className="block text-xs font-bold text-ink/70">نام و نام خانوادگی</label>
            <input id="customerName" required minLength={3} className="field" value={form.customerName}
              onChange={(event) => update("customerName", event.target.value)} />
          </div>
          <div className="space-y-1">
            <label htmlFor="phone" className="block text-xs font-bold text-ink/70">شماره موبایل</label>
            <input id="phone" required dir="ltr" inputMode="tel" placeholder="09xxxxxxxxx" className="field" value={form.phone}
              onChange={(event) => update("phone", event.target.value)} />
          </div>
          <div className="space-y-1">
            <label htmlFor="city" className="block text-xs font-bold text-ink/70">شهر</label>
            <input id="city" required className="field" value={form.city}
              onChange={(event) => update("city", event.target.value)} />
          </div>
          <div className="space-y-1">
            <label htmlFor="postalCode" className="block text-xs font-bold text-ink/70">کد پستی (اختیاری)</label>
            <input id="postalCode" dir="ltr" inputMode="numeric" className="field" value={form.postalCode}
              onChange={(event) => update("postalCode", event.target.value)} />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label htmlFor="email" className="block text-xs font-bold text-ink/70">ایمیل برای پیگیری سفارش (اختیاری)</label>
            <input id="email" type="email" dir="ltr" className="field" value={form.email}
              onChange={(event) => update("email", event.target.value)} />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label htmlFor="address" className="block text-xs font-bold text-ink/70">نشانی کامل</label>
            <textarea id="address" required minLength={10} rows={3} className="field" value={form.address}
              onChange={(event) => update("address", event.target.value)} />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label htmlFor="note" className="block text-xs font-bold text-ink/70">یادداشت سفارش (اختیاری)</label>
            <input id="note" className="field" value={form.note}
              onChange={(event) => update("note", event.target.value)} />
          </div>
        </div>

        <fieldset className="space-y-2 border-t border-pista-100 pt-4">
          <legend className="text-xs font-bold text-ink/70">روش تحویل</legend>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" name="shippingMethod" checked={form.shippingMethod === "post"}
              onChange={() => update("shippingMethod", "post")} />
            ارسال با پست{shippingNow === totals.shipping && totals.shipping === 0 ? " (رایگان)" : ""}
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" name="shippingMethod" checked={form.shippingMethod === "pickup"}
              onChange={() => update("shippingMethod", "pickup")} />
            تحویل حضوری در فروشگاه (بدون هزینه‌ی ارسال)
          </label>
        </fieldset>

        {errors.length > 0 ? (
          <ul role="alert" className="space-y-1 rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700">
            {errors.map((item, index) => <li key={index}>{item}</li>)}
          </ul>
        ) : null}
      </div>

      <aside className="card h-fit space-y-3 p-5 text-sm">
        <h2 className="text-sm font-extrabold text-pista-700">خلاصه‌ی سفارش</h2>
        <ul className="space-y-2 border-b border-pista-100 pb-3 text-xs text-ink/70">
          {lines.map((line) => (
            <li key={line.productId} className="flex justify-between gap-2">
              <span className="flex-1">{line.name} × {line.qty}</span>
              <span>{money(line.price * line.qty)}</span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between"><span>جمع کالاها</span><span>{money(totals.subtotal)}</span></div>
        <div className="flex justify-between"><span>هزینه ارسال</span><span>{shippingNow === 0 ? "رایگان" : money(shippingNow)}</span></div>
        <div className="flex justify-between border-t border-pista-100 pt-3 text-base font-extrabold text-pista-700">
          <span>مبلغ قابل پرداخت</span><span>{money(totalNow)}</span>
        </div>
        <button type="submit" disabled={busy || lines.length === 0} className="btn-primary w-full py-2 text-sm">
          {busy ? "در حال ثبت…" : "ثبت سفارش"}
        </button>
        <p className="text-xs leading-6 text-ink/50">
          پرداخت در محل یا انتقال کارت پس از تأیید سفارش. کد پیگیری بلافاصله نمایش داده می‌شود.
        </p>
        <Link href="/cart" className="btn-outline block w-full py-2 text-center text-xs">بازگشت به سبد</Link>
      </aside>
    </form>
  );
}
