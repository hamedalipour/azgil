import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { cartLines, cartTotals } from "@/lib/cart";
import { findSessionUser } from "@/lib/auth";
import { readSessionToken } from "@/lib/session-cookie";
import { resolveCartId } from "@/lib/cart-session";
import { CheckoutForm } from "@/components/checkout-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ثبت سفارش",
  description: "تکمیل سفارش در فروشگاه ازگیل؛ بدون نیاز به ثبت‌نام.",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const db = getDb();
  const cartId = await resolveCartId(db);
  const lines = cartLines(db, cartId);
  const totals = cartTotals(lines);
  const user = findSessionUser(db, await readSessionToken());

  return (
    <div className="container-x space-y-6 py-8">
      <header className="space-y-1">
        <h1 className="text-h2 font-extrabold text-bz-ink">تکمیل سفارش</h1>
        <p className="text-caption text-bz-muted">برای ثبت سفارش نیازی به ثبت‌نام نیست؛ فقط اطلاعات ارسال را وارد کنید.</p>
      </header>

      {lines.length === 0 ? (
        <div className="card space-y-3 p-8 text-center">
          <p className="text-sm text-bz-muted">سبد خرید شما خالی است.</p>
          <Link href="/" className="btn-primary inline-block px-4 py-2 text-sm">شروع خرید</Link>
        </div>
      ) : (
        <CheckoutForm lines={lines} totals={totals} defaultEmail={user?.email ?? ""} />
      )}
    </div>
  );
}
