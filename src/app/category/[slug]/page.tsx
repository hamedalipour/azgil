import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { getCategory, listCategories, productsByCategory, productsInCategories } from "@/lib/catalog";
import { ProductCard, SectionTitle } from "@/components/ui";
import { Breadcrumbs, JsonLd, breadcrumbList } from "@/components/seo";
import { CONFIG } from "@/lib/config-server";
import { toFa } from "@/lib/format";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const db = getDb();
  const category = getCategory(db, slug);
  if (!category) return { title: "دسته‌بندی یافت نشد" };
  const title = category.productCount > 0
    ? `خرید ${category.name} (${category.productCount} کالا)`
    : `خرید ${category.name}`;
  const description = category.description || `خرید ${category.name} با کیفیت تضمین‌شده از فروشگاه ازگیل.`;
  return {
    title,
    description,
    keywords: [category.name, `خرید ${category.name}`, `قیمت ${category.name}`, "ازگیل"],
    alternates: { canonical: `/category/${category.slug}` },
    openGraph: { type: "website", locale: "fa_IR", title, description, url: `${CONFIG.siteUrl}/category/${category.slug}` },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const db = getDb();
  const category = getCategory(db, slug);
  if (!category) notFound();

  const all = listCategories(db);
  const children = all.filter((c) => c.parentId === category.id);
  const products = children.length > 0
    ? productsInCategories(db, [category.id, ...children.map((c) => c.id)], 60)
    : productsByCategory(db, category.id, 60);
  const parent = category.parentId ? all.find((c) => c.id === category.parentId) ?? null : null;
  const siblings = parent ? all.filter((c) => c.parentId === parent.id) : [];

  const crumbs = [
    { name: "خانه", url: "/" },
    ...(parent ? [{ name: parent.name, url: `/category/${parent.slug}` }] : []),
    { name: category.name, url: `/category/${category.slug}` },
  ];

  return (
    <div className="container-x space-y-8 py-8">
      <JsonLd data={breadcrumbList(crumbs)} />
      <Breadcrumbs items={crumbs} />

      <header className="rounded-bz border border-bz-line bg-white p-6 shadow-bz">
        <h1 className="text-h2 font-extrabold text-bz-ink">خرید {category.name}</h1>
        <p className="mt-2 max-w-2xl text-body leading-8 text-bz-muted">{category.description}</p>
      </header>

      {children.length > 0 ? (
        <section>
          <SectionTitle title="زیردسته‌ها" />
          <div className="flex flex-wrap gap-2">
            {children.map((child) => (
              <Link key={child.id} href={`/category/${child.slug}`} className="btn-outline px-4 py-2 text-caption">
                {child.name} ({toFa(child.productCount)})
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {siblings.length > 0 ? (
        <section>
          <SectionTitle title="دسته‌های مرتبط" />
          <div className="flex flex-wrap gap-2">
            {siblings.map((sib) => (
              <Link key={sib.id} href={`/category/${sib.slug}`} className={`px-4 text-caption ${sib.id === category.id ? "btn-primary" : "btn-outline"}`}>
                {sib.name}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section>
        <SectionTitle title="محصولات" subtitle={`${toFa(products.length)} کالا در این دسته`} />
        {products.length === 0 ? (
          <div className="card p-8 text-center text-sm text-bz-muted">
            هنوز محصولی در این دسته ثبت نشده است. از بخش جست‌وجو یا صفحهٔ اصلی خرید خود را ادامه دهید.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </section>
    </div>
  );
}

