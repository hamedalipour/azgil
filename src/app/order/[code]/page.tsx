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
        <header className="space-y-2 border-b border-bz-line pb-4 text-center">
          <p className="text-caption font-bold text-bz-accent">سفارش ثبت شد</p>
          <h1 className="text-h2 font-extrabold text-bz-ink">کد پیگیری: <span dir="ltr">{order.code}</span></h1>
          <p className="text-caption text-bz-muted">
            {faDate(order.createdAt)} · وضعیت: {statusLabel(order.status)}
          </p>
        </header>

        <dl className="grid gap-2 text-caption sm:grid-cols-2">
          <div className="rounded-bz bg-cream px-3 py-2"><dt className="text-bz-muted">گیرنده</dt><dd className="font-bold text-bz-ink">{order.customerName}</dd></div>
          <div className="rounded-bz bg-cream px-3 py-2"><dt className="text-bz-muted">موبایل</dt><dd className="font-bold text-bz-ink" dir="ltr">{order.phone}</dd></div>
          <div className="rounded-bz bg-cream px-3 py-2"><dt className="text-bz-muted">شهر</dt><dd className="font-bold text-bz-ink">{order.city}</dd></div>
          <div className="rounded-bz bg-cream px-3 py-2"><dt className="text-bz-muted">نشانی</dt><dd className="font-bold text-bz-ink">{order.address}</dd></div>
        </dl>

        <ul className="space-y-2 border-y border-bz-line py-3 text-caption text-bz-muted">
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
          <div className="flex justify-between border-t border-bz-line pt-2 text-base font-extrabold text-bz-accent">
            <span>مبلغ کل</span><span>{money(order.total)}</span>
          </div>
        </div>

        <p className="rounded-bz bg-cream px-3 py-2 text-caption leading-6 text-bz-muted">
          این صفحه را ذخیره کنید؛ برای پیگیری سفارش کافی است نشانی همین صفحه را باز کنید. همکاران ما برای
          هماهنگی پرداخت و ارسال تماس می‌گیرند.
        </p>

        <div className="flex flex-wrap gap-2">
          <Link href="/" className="btn-primary px-4 py-2 text-caption">ادامه‌ی خرید</Link>
          <Link href="/blog" className="btn-outline px-4 py-2 text-caption">مقاله‌های ازگیل</Link>
        </div>
      </div>
    </div>
  );
}
