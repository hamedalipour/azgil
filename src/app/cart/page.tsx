import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { cartLines, cartTotals } from "@/lib/cart";
import { resolveCartId } from "@/lib/cart-session";
import { CartView } from "@/components/cart-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "سبد خرید",
  description: "سبد خرید شما در فروشگاه ازگیل؛ بازبینی اقلام، تغییر تعداد و ادامه‌ی سفارش.",
  robots: { index: false, follow: true },
  alternates: { canonical: "/cart" },
};

export default async function CartPage() {
  const db = getDb();
  const cartId = await resolveCartId(db);
  const lines = cartLines(db, cartId);
  const totals = cartTotals(lines);

  return (
    <div className="container-x space-y-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-pista-700">سبد خرید</h1>
          <p className="mt-1 text-xs text-ink/60">
            {totals.count > 0 ? `${totals.count} قلم کالا در سبد شما` : "هنوز کالایی به سبد اضافه نکرده‌اید"}
          </p>
        </div>
        <Link href="/" className="text-xs font-bold text-pista-600 hover:underline">ادامه‌ی خرید</Link>
      </div>
      <CartView initialLines={lines} initialTotals={totals} />
    </div>
  );
}

