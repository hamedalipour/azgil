import Link from "next/link";
import { listCategories } from "@/lib/catalog";
import { getDb } from "@/lib/db";
import { cartCount } from "@/lib/cart";
import { resolveCartId } from "@/lib/cart-session";
import { toFa } from "@/lib/format";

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
    <header className="sticky top-0 z-40 border-b border-bz-line bg-bz-bg/95 backdrop-blur">
      <div className="container-x flex flex-wrap items-center gap-3 py-2.5 md:flex-nowrap md:gap-4 md:py-3">
        <Link href="/" className="text-xl font-extrabold tracking-tight text-bz-accent">ازگیل</Link>

        <nav aria-label="دسته‌بندی‌ها" className="hidden flex-1 items-center gap-5 text-sm md:flex">
          {cats.map((c) => (
            <Link key={c.slug} href={`/category/${c.slug}`} className="text-bz-ink transition-colors hover:text-bz-accent">{c.name}</Link>
          ))}
          <Link href="/blog" className="text-bz-ink transition-colors hover:text-bz-accent">بلاگ</Link>
        </nav>

        <div className="mr-auto flex items-center gap-2">
          <Link href="/search" aria-label="جست‌وجو" className="btn-outline px-3 text-caption">
            جست‌وجو
          </Link>
          <Link href="/login" className="btn-outline hidden px-3 text-caption sm:inline-flex">ورود</Link>
          <Link href="/cart" className="btn-primary gap-1.5 px-3.5 text-caption">
            سبد خرید
            <span className="inline-flex min-w-[1.5rem] justify-center rounded-full bg-white/20 px-1.5 tabular-nums">
              {toFa(count)}
            </span>
          </Link>

          <details className="nav-drawer relative md:hidden">
            <summary
              className="btn-outline cursor-pointer px-3 text-caption"
              aria-label="منوی دسته‌بندی‌ها"
            >
              منو
            </summary>
            <nav
              aria-label="منوی موبایل"
              className="absolute end-0 top-[calc(100%+0.5rem)] z-50 w-60 rounded-bz border border-bz-line bg-white p-2 shadow-bz"
            >
              <ul className="flex flex-col">
                {cats.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/category/${c.slug}`} className="flex min-h-11 items-center rounded-bz px-3 text-sm font-bold text-bz-ink hover:bg-bz-soft hover:text-bz-accent">
                      {c.name}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/blog" className="flex min-h-11 items-center rounded-bz px-3 text-sm font-bold text-bz-ink hover:bg-bz-soft hover:text-bz-accent">بلاگ</Link>
                </li>
                <li className="mt-1 border-t border-bz-line pt-1">
                  <Link href="/login" className="flex min-h-11 items-center rounded-bz px-3 text-sm font-bold text-bz-ink hover:bg-bz-soft hover:text-bz-accent">ورود / ثبت‌نام</Link>
                </li>
              </ul>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
