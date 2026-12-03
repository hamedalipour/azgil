import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { getPost, listPosts, featuredProducts } from "@/lib/catalog";
import { Breadcrumbs, JsonLd, articleSchema, breadcrumbList } from "@/components/seo";
import { faDate } from "@/lib/format";
import { ProductCard, SectionTitle } from "@/components/ui";
import { CONFIG } from "@/lib/config-server";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(getDb(), slug);
  if (!post) return { title: "مقاله یافت نشد", robots: { index: false, follow: true } };
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      locale: "fa_IR",
      title: post.title,
      description: post.excerpt,
      url: `${CONFIG.siteUrl}/blog/${post.slug}`,
      publishedTime: new Date(post.publishedAt * 1000).toISOString(),
    },
    robots: { index: true, follow: true },
  };
}

function paragraphs(body: string): string[] {
  return body
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const db = getDb();
  const post = getPost(db, slug);
  if (!post) notFound();

  const others = listPosts(db).filter((item) => item.slug !== post.slug).slice(0, 3);
  const picks = featuredProducts(db, 4);

  const crumbs = [
    { name: "خانه", url: "/" },
    { name: "بلاگ", url: "/blog" },
    { name: post.title, url: `/blog/${post.slug}` },
  ];

  return (
    <div className="container-x space-y-8 py-8">
      <JsonLd data={breadcrumbList(crumbs)} />
      <JsonLd
        data={articleSchema({
          title: post.title,
          description: post.excerpt,
          slug: post.slug,
          publishedAt: post.publishedAt,
          siteUrl: CONFIG.siteUrl,
        })}
      />
      <Breadcrumbs items={crumbs} />

      <article className="card mx-auto max-w-3xl space-y-5 p-6">
        <header className="space-y-2 border-b border-bz-line pb-4">
          <time className="text-caption text-bz-muted" dateTime={new Date(post.publishedAt * 1000).toISOString()}>
            {faDate(post.publishedAt)}
          </time>
          <h1 className="text-h2 font-extrabold leading-9 text-bz-ink">{post.title}</h1>
          <p className="text-sm leading-7 text-bz-muted">{post.excerpt}</p>
        </header>
        <div className="space-y-4">
          {paragraphs(post.body).map((part, index) => (
            <p key={index} className="text-sm leading-8 text-bz-ink">{part}</p>
          ))}
        </div>
        {post.keywords ? (
          <p className="border-t border-bz-line pt-4 text-caption text-bz-muted">برچسب‌ها: {post.keywords}</p>
        ) : null}
        <Link href="/blog" className="btn-outline inline-block px-4 py-2 text-caption">بازگشت به بلاگ</Link>
      </article>

      {picks.length > 0 ? (
        <section>
          <SectionTitle title="از این مقاله تا سبد خرید" subtitle="کالاهای پیشنهادی ازگیل" href="/" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {picks.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        </section>
      ) : null}

      {others.length > 0 ? (
        <section>
          <SectionTitle title="مقاله‌های دیگر" href="/blog" />
          <div className="grid gap-4 sm:grid-cols-3">
            {others.map((item) => (
              <article key={item.id} className="card space-y-2 p-5">
                <h2 className="text-caption font-extrabold leading-6 text-bz-ink">
                  <Link href={`/blog/${item.slug}`} className="hover:text-bz-accent">{item.title}</Link>
                </h2>
                <p className="text-caption leading-6 text-bz-muted">{item.excerpt}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
