import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { searchProducts, allProducts } from "@/lib/catalog";
import { ProductCard, SectionTitle } from "@/components/ui";
import { Breadcrumbs, JsonLd, breadcrumbList } from "@/components/seo";
import { toFa } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "جست‌وجوی محصولات",
  description: "جست‌وجو در محصولات فروشگاه ازگیل: برنج، چای، بادام، پسته و خشکبار.",
  alternates: { canonical: "/search" },
  robots: { index: false, follow: true },
};

const SUGGESTIONS = ["برنج هاشمی", "برنج تارم", "چای لاهیجان", "بادام مامرا", "پسته", "خرما"];

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const query = q.trim();
  const db = getDb();
  const products = query.length > 0 ? searchProducts(db, query, 40) : [];
  const fallback = query.length === 0 ? allProducts(db).slice(0, 8) : [];

  const crumbs = [
    { name: "خانه", url: "/" },
    { name: "جست‌وجو", url: "/search" },
  ];

  return (
    <div className="container-x space-y-8 py-8">
      <JsonLd data={breadcrumbList(crumbs)} />
      <Breadcrumbs items={crumbs} />

      <header className="space-y-4 rounded-bz border border-bz-line bg-white p-6">
        <h1 className="text-h2 font-extrabold text-bz-ink">جست‌وجو در ازگیل</h1>
        <form action="/search" method="get" className="flex flex-wrap items-center gap-2">
          <label htmlFor="q" className="sr-only">عبارت جست‌وجو</label>
          <input
            id="q"
            name="q"
            defaultValue={query}
            placeholder="مثلاً برنج هاشمی یا چای لاهیجان"
            className="field flex-1 min-w-52"
          />
          <button type="submit" className="btn-primary px-5 py-2 text-sm">جست‌وجو</button>
        </form>
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((item) => (
            <Link key={item} href={`/search?q=${encodeURIComponent(item)}`} className="btn-outline px-3 py-1.5 text-caption">
              {item}
            </Link>
          ))}
        </div>
      </header>

      {query.length > 0 ? (
        <section>
          <SectionTitle
            title={`نتیجه برای «${query}»`}
            subtitle={products.length > 0 ? `${toFa(products.length)} کالا پیدا شد` : "کالایی پیدا نشد"}
          />
          {products.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
          ) : (
            <div className="card space-y-3 p-8 text-center text-sm text-bz-muted">
              <p>برای «{query}» نتیجه‌ای نداشتیم. املای عبارت را بررسی کنید یا از پیشنهادها بالا استفاده کنید.</p>
              <Link href="/" className="btn-outline inline-block px-4 py-2 text-caption">بازگشت به صفحه‌ی اصلی</Link>
            </div>
          )}
        </section>
      ) : (
        <section>
          <SectionTitle title="پیشنهاد ازگیل" subtitle="اگر دنبال چیز خاصی هستید، این‌ها پرفروش‌ترین‌ها هستند" href="/" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {fallback.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        </section>
      )}
    </div>
  );
}
