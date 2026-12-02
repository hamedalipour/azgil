import Link from "next/link";
import { getDb } from "@/lib/db";
import { featuredProducts, listCategories, listPosts, newestProducts } from "@/lib/catalog";
import { CategoryTile, ProductCard, SectionTitle, Thumb } from "@/components/ui";

const TRUST = [
  { title: "ضمانت اصالت کالا", text: "هر محموله با تأیید کیفیت و بسته‌بندی بهداشتی ارسال می‌شود و در صورت مغایرت، بازگشت کالا رایگان است." },
  { title: "ارسال سریع", text: "ارسال رایگان برای سفارش‌های بالای یک میلیون و پانصد هزار تومان؛ تهران ۲۴ ساعت، شهرستان ۲ تا ۴ روز کاری." },
  { title: "پرداخت در محل", text: "پرداخت هنگام تحویل در تهران و امکان پرداخت آنلاین در سراسر کشور." },
];

const HERO = [
  { kind: "rice", label: "برنج" },
  { kind: "tea", label: "چای" },
  { kind: "almond", label: "بادام" },
];

export default function HomePage() {
  const db = getDb();
  const featured = featuredProducts(db, 8);
  const newest = newestProducts(db, 4);
  const cats = listCategories(db).filter((c) => c.parentId === null);
  const posts = listPosts(db).slice(0, 3);

  return (
    <div className="space-y-12 pb-12">
      <section className="container-x pt-6">
        <div className="grid items-center gap-6 overflow-hidden rounded-3xl border border-pista-100 bg-white p-6 md:grid-cols-2 md:p-10">
          <div>
            <p className="mb-2 text-xs font-bold text-pista-600">از مزرعه تا سفره</p>
            <h1 className="text-2xl font-extrabold leading-10 text-ink md:text-3xl">
              برنج تازه، چای لاهیجان و بادام مرغوب را از ازگیل بخرید
            </h1>
            <p className="mt-3 text-sm leading-7 text-ink/70">
              خوشکبار و مواد غذایی را با کیفیت تضمین‌شده، وزن دقیق و قیمت شفاف سفارش دهید. بدون ثبت‌نام اجباری؛ سفارش مهمان هم پذیرفته می‌شود.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/category/rice" className="btn-primary">خرید برنج</Link>
              <Link href="/category/tea" className="btn-outline">خرید چای</Link>
              <Link href="/category/almond" className="btn-outline">خرید بادام</Link>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {HERO.map((item) => (
              <Thumb key={item.kind} kind={item.kind} seed={`hero-${item.kind}`} label={item.label} className="h-28 w-full" />
            ))}
          </div>
        </div>
      </section>

      <section className="container-x">
        <SectionTitle title="دسته‌بندی‌ها" subtitle="از برنج و چای تا خوشکبار و آجیل" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cats.map((c) => <CategoryTile key={c.id} category={c} />)}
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
            <p className="mb-1 text-sm font-bold text-pista-700">{item.title}</p>
            <p className="text-xs leading-6 text-ink/60">{item.text}</p>
          </div>
        ))}
      </section>

      <section className="container-x">
        <SectionTitle title="از بلاگ ازگیل" subtitle="راهنمای خرید و نگهداری خوشکبار" href="/blog" />
        <div className="grid gap-4 md:grid-cols-3">
          {posts.map((post) => (
            <article key={post.id} className="card p-5">
              <h3 className="text-sm font-bold leading-6">
                <Link href={`/blog/${post.slug}`} className="hover:text-pista-700">{post.title}</Link>
              </h3>
              <p className="mt-2 text-xs leading-6 text-ink/60">{post.excerpt}</p>
              <Link href={`/blog/${post.slug}`} className="mt-3 inline-block text-xs font-bold text-pista-600 hover:underline">مطالعه کنید</Link>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

