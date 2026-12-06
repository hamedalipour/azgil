import Link from "next/link";
import { getDb } from "@/lib/db";
import { featuredProducts, listCategories, listPosts, newestProducts } from "@/lib/catalog";
import { CategoryTile, ProductCard, SectionTitle } from "@/components/ui";
import { HERO_PHOTO, photoAlt } from "@/lib/product-image";
import { faNum, money, FREE_SHIPPING_THRESHOLD } from "@/lib/format";

export const dynamic = "force-dynamic";

const TRUST = [
  { title: "ضمانت اصالت کالا", text: "هر محموله با تأیید کیفیت و بسته‌بندی بهداشتی ارسال می‌شود و در صورت مغایرت، بازگشت کالا رایگان است." },
  { title: "ارسال سریع", text: "ارسال رایگان برای سفارش‌های بالای یک میلیون و پانصد هزار تومان؛ تهران ۲۴ ساعت، شهرستان ۲ تا ۴ روز کاری." },
  { title: "پرداخت در محل", text: "پرداخت هنگام تحویل در تهران و امکان پرداخت آنلاین در سراسر کشور." }, ];

export default function HomePage() {
  const db = getDb();
  const featured = featuredProducts(db, 8);
  const newest = newestProducts(db, 4);
  const cats = listCategories(db).filter((c) => c.parentId === null);
  const posts = listPosts(db).slice(0, 3);

  return (
    <div className="space-y-12 pb-12">
      <section className="container-x pt-4">
        <div className="grid overflow-hidden rounded-bz border border-bz-line bg-white shadow-bz lg:grid-cols-[1.05fr_1fr]">
          <div className="flex flex-col justify-center gap-4 p-6 sm:p-8 lg:p-10">
            <p className="eyebrow">از مزرعه تا سفره</p>
            <h1 className="text-display font-extrabold text-bz-ink">
              برنج تازه، چای لاهیجان و بادام مرغوب را از ازگیل بخرید
            </h1>
            <p className="max-w-prose text-base leading-8 text-bz-muted">
              خوشکبار و مواد غذایی را با کیفیت تضمین‌شده، وزن دقیق و قیمت شفاف سفارش دهید. بدون ثبت‌نام اجباری؛ سفارش مهمان هم پذیرفته می‌شود.
            </p>
            <div className="flex flex-wrap gap-2 sm:gap-3">
              <Link href="/category/rice" className="btn-primary px-3 sm:px-4">خرید برنج</Link>
              <Link href="/category/tea" className="btn-outline px-3 sm:px-4">خرید چای</Link>
              <Link href="/category/almond" className="btn-outline px-3 sm:px-4">خرید بادام</Link>
            </div>
            <dl className="mt-1 flex flex-wrap gap-x-6 gap-y-2 border-t border-bz-line pt-4 text-sm">
              <div className="flex items-baseline gap-1.5">
                <dt className="text-bz-muted">ارسال رایگان از</dt>
                <dd className="price">{money(FREE_SHIPPING_THRESHOLD)}</dd>
              </div>
              <div className="flex items-baseline gap-1.5">
                <dt className="text-bz-muted">تحویل تهران</dt>
                <dd className="font-bold text-bz-ink">{faNum(24)} ساعت</dd>
              </div>
            </dl>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden border-t border-bz-line sm:aspect-[16/9] lg:aspect-auto lg:min-h-full lg:border-s lg:border-t-0">
            {/* پرکنندهٔ تار: پس‌زمینهٔ قاب را پر می‌کند تا عکس اصلی هیچ‌وقت بریده نشود */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={HERO_PHOTO.src}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full scale-125 object-cover blur-3xl brightness-105 saturate-75"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={HERO_PHOTO.src}
              alt={photoAlt("برنج تازه و خشکبار", HERO_PHOTO)}
              width={HERO_PHOTO.width}
              height={HERO_PHOTO.height}
              fetchPriority="high"
              decoding="async"
              className="absolute inset-0 h-full w-full object-contain object-center"
            />
          </div>
        </div>
      </section>

      <section className="container-x">
        <SectionTitle title="دسته‌بندی‌ها" subtitle="از برنج و چای تا خوشکبار و آجیل" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {cats.map((c) => (
            <CategoryTile key={c.id} slug={c.slug} name={c.name} description={c.description} count={c.productCount} />
          ))}
        </div>
      </section>

      <section className="container-x">
        <SectionTitle title="پیشنهاد ویژه ازگیل" subtitle="محصولات منتخب با کیفیت تضمین‌شده" href="/search" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      <section className="container-x">
        <SectionTitle title="تازه‌ترین محصولات" href="/search" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {newest.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      <section className="container-x grid gap-4 md:grid-cols-3">
        {TRUST.map((item) => (
          <div key={item.title} className="card p-5">
            <p className="mb-1 text-sm font-bold text-bz-accent">{item.title}</p>
            <p className="text-caption leading-6 text-bz-muted">{item.text}</p>
          </div>
        ))}
      </section>

      <section className="container-x">
        <SectionTitle title="از بلاگ ازگیل" subtitle="راهنمای خرید و نگهداری خوشکبار" href="/blog" />
        <div className="grid gap-4 md:grid-cols-3">
          {posts.map((post) => (
            <article key={post.id} className="card p-5">
              <h3 className="text-sm font-bold leading-6">
                <Link href={`/blog/${post.slug}`} className="hover:text-bz-accent">{post.title}</Link>
              </h3>
              <p className="mt-2 text-caption leading-6 text-bz-muted">{post.excerpt}</p>
              <Link href={`/blog/${post.slug}`} className="mt-3 inline-block text-caption font-bold text-bz-accent hover:underline">مطالعه کنید</Link>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

