import Link from "next/link";
import { listCategories } from "@/lib/catalog";
import { getDb } from "@/lib/db";
import { cartCount } from "@/lib/cart";
import { resolveCartId } from "@/lib/cart-session";

export async function SiteHeader() {
  let cats: { slug: string; name: string }[] = [];
  let count = 0;
  try {
    const db = getDb();
    cats = listCategories(db).filter((c) => c.parentId === null).map((c) => ({ slug: c.slug, name: c.name }));
    count = cartCount(db, await resolveCartId(db));
  } catch {
    cats = [];
  }
  return (
    <header className="sticky top-0 z-40 border-b border-pista-100 bg-cream/95 backdrop-blur">
      <div className="container-x flex items-center gap-4 py-3">
        <Link href="/" className="text-lg font-extrabold text-pista-700">ازگیل</Link>
        <nav aria-label="دسته‌بندی‌ها" className="hidden flex-1 items-center gap-4 text-sm md:flex">
          {cats.map((c) => (
            <Link key={c.slug} href={`/category/${c.slug}`} className="text-ink/80 hover:text-pista-700">{c.name}</Link>
          ))}
          <Link href="/blog" className="text-ink/80 hover:text-pista-700">بلاگ</Link>
        </nav>
        <div className="mr-auto flex items-center gap-2">
          <Link href="/search" aria-label="جست‌وجو" className="btn-outline px-3 py-2 text-xs">جست‌وجو</Link>
          <Link href="/login" className="btn-outline px-3 py-2 text-xs">ورود</Link>
          <Link href="/cart" className="btn-primary px-4 py-2 text-xs">سبد خرید{count > 0 ? ` (${count})` : ""}</Link>
        </div>
      </div>
    </header>
  );
}
