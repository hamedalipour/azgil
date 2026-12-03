import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { listPosts } from "@/lib/catalog";
import { Breadcrumbs, JsonLd, breadcrumbList } from "@/components/seo";
import { faDate, toFa } from "@/lib/format";
import { SectionTitle } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "بلاگ ازگیل | راهنمای خرید و نگهداری خشکبار",
  description: "مقاله‌های ازگیل درباره‌ی انتخاب برنج، تشخیص چای اصل، نگهداری بادام و پسته و دستورهای پخت با خشکبار.",
  alternates: { canonical: "/blog" },
  robots: { index: true, follow: true },
};

export default async function BlogIndexPage() {
  const posts = listPosts(getDb());
  const crumbs = [
    { name: "خانه", url: "/" },
    { name: "بلاگ", url: "/blog" },
  ];

  return (
    <div className="container-x space-y-8 py-8">
      <JsonLd data={breadcrumbList(crumbs)} />
      <Breadcrumbs items={crumbs} />
      <header className="rounded-bz border border-bz-line bg-white p-6">
        <h1 className="text-h2 font-extrabold text-bz-ink">بلاگ ازگیل</h1>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-bz-muted">
          هر چیزی که برای انتخاب و نگهداری خشکبار لازم است: مقایسه‌ی ارقام برنج، تفاوت چای بهاره و پاییزه،
          و راه‌های نگهداری بادام و پسته برای مدت طولانی.
        </p>
      </header>

      <section>
        <SectionTitle title="مقاله‌ها" subtitle={`${toFa(posts.length)} مقاله`} />
        {posts.length === 0 ? (
          <div className="card p-8 text-center text-sm text-bz-muted">هنوز مقاله‌ای منتشر نشده است.</div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <article key={post.id} className="card flex flex-col gap-3 p-5">
                <time className="text-caption text-bz-muted" dateTime={new Date(post.publishedAt * 1000).toISOString()}>
                  {faDate(post.publishedAt)}
                </time>
                <h2 className="text-body font-extrabold leading-7 text-bz-ink">
                  <Link href={`/blog/${post.slug}`} className="hover:text-bz-accent">{post.title}</Link>
                </h2>
                <p className="flex-1 text-caption leading-6 text-bz-muted">{post.excerpt}</p>
                <Link href={`/blog/${post.slug}`} className="btn-outline w-full py-2 text-caption">خواندن مقاله</Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
