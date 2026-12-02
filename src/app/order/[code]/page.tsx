import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { getOrderByCode, getOrderItems, statusLabel } from "@/lib/orders";
import { money, faDate, toFa } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "پیگیری سفارش",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ code: string }> };

export default async function OrderPage({ params }: Props) {
  const { code } = await params;
  const db = getDb();
  const order = getOrderByCode(db, decodeURIComponent(code));
  if (!order) notFound();
  const items = getOrderItems(db, order.id);

  return (
    <div className="container-x space-y-6 py-10">
      <div className="card mx-auto max-w-2xl space-y-5 p-6">
        <header className="space-y-2 border-b border-pista-100 pb-4 text-center">
          <p className="text-xs font-bold text-pista-600">سفارش ثبت شد</p>
          <h1 className="text-xl font-extrabold text-ink">کد پیگیری: <span dir="ltr">{order.code}</span></h1>
          <p className="text-xs text-ink/60">
            {faDate(order.createdAt)} · وضعیت: {statusLabel(order.status)}
          </p>
        </header>

        <dl className="grid gap-2 text-xs sm:grid-cols-2">
          <div className="rounded-xl bg-cream px-3 py-2"><dt className="text-ink/50">گیرنده</dt><dd className="font-bold text-ink/80">{order.customerName}</dd></div>
          <div className="rounded-xl bg-cream px-3 py-2"><dt className="text-ink/50">موبایل</dt><dd className="font-bold text-ink/80" dir="ltr">{order.phone}</dd></div>
          <div className="rounded-xl bg-cream px-3 py-2"><dt className="text-ink/50">شهر</dt><dd className="font-bold text-ink/80">{order.city}</dd></div>
          <div className="rounded-xl bg-cream px-3 py-2"><dt className="text-ink/50">نشانی</dt><dd className="font-bold text-ink/80">{order.address}</dd></div>
        </dl>

        <ul className="space-y-2 border-y border-pista-100 py-3 text-xs text-ink/70">
          {items.map((item, index) => (
            <li key={index} className="flex justify-between gap-2">
              <span className="flex-1">{item.name} × {toFa(item.qty)}</span>
              <span>{money(item.price * item.qty)}</span>
            </li>
          ))}
        </ul>

        <div className="space-y-1 text-sm">
          <div className="flex justify-between"><span>جمع کالاها</span><span>{money(order.subtotal)}</span></div>
          <div className="flex justify-between"><span>هزینه ارسال</span><span>{order.shipping === 0 ? "رایگان" : money(order.shipping)}</span></div>
          <div className="flex justify-between border-t border-pista-100 pt-2 text-base font-extrabold text-pista-700">
            <span>مبلغ کل</span><span>{money(order.total)}</span>
          </div>
        </div>

        <p className="rounded-xl bg-cream px-3 py-2 text-xs leading-6 text-ink/60">
          این صفحه را ذخیره کنید؛ برای پیگیری سفارش کافی است نشانی همین صفحه را باز کنید. همکاران ما برای
          هماهنگی پرداخت و ارسال تماس می‌گیرند.
        </p>

        <div className="flex flex-wrap gap-2">
          <Link href="/" className="btn-primary px-4 py-2 text-xs">ادامه‌ی خرید</Link>
          <Link href="/blog" className="btn-outline px-4 py-2 text-xs">مقاله‌های ازگیل</Link>
        </div>
      </div>
    </div>
  );
}
