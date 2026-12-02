import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { listPosts } from "@/lib/catalog";
import { Breadcrumbs, JsonLd, breadcrumbList } from "@/components/seo";
import { faDate } from "@/lib/format";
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
      <header className="rounded-3xl border border-pista-100 bg-white p-6">
        <h1 className="text-2xl font-extrabold text-ink">بلاگ ازگیل</h1>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-ink/70">
          هر چیزی که برای انتخاب و نگهداری خشکبار لازم است: مقایسه‌ی ارقام برنج، تفاوت چای بهاره و پاییزه،
          و راه‌های نگهداری بادام و پسته برای مدت طولانی.
        </p>
      </header>

      <section>
        <SectionTitle title="مقاله‌ها" subtitle={`${posts.length} مقاله`} />
        {posts.length === 0 ? (
          <div className="card p-8 text-center text-sm text-ink/60">هنوز مقاله‌ای منتشر نشده است.</div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <article key={post.id} className="card flex flex-col gap-3 p-5">
                <time className="text-xs text-ink/50" dateTime={new Date(post.publishedAt * 1000).toISOString()}>
                  {faDate(post.publishedAt)}
                </time>
                <h2 className="text-base font-extrabold leading-7 text-ink">
                  <Link href={`/blog/${post.slug}`} className="hover:text-pista-700">{post.title}</Link>
                </h2>
                <p className="flex-1 text-xs leading-6 text-ink/60">{post.excerpt}</p>
                <Link href={`/blog/${post.slug}`} className="btn-outline w-full py-2 text-xs">خواندن مقاله</Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
