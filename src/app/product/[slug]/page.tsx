import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { getProduct, relatedProducts, parseSpecs } from "@/lib/catalog";
import { ProductCard, ProductPhoto, SectionTitle } from "@/components/ui";
import { AddToCart } from "@/components/add-to-cart";
import { Breadcrumbs, JsonLd, breadcrumbList, productSchema } from "@/components/seo";
import { CONFIG } from "@/lib/config-server";
import { money, toFa, shippingFor, FREE_SHIPPING_THRESHOLD } from "@/lib/format";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(getDb(), slug);
  if (!product) return { title: "محصول یافت نشد", robots: { index: false, follow: true } };
  const title = `خرید ${product.name} — ${money(product.price)}`;
  const description = product.shortDescription || `خرید ${product.name} از فروشگاه ازگیل با ارسال سریع و ضمانت اصالت.`;
  return {
    title,
    description,
    keywords: [product.name, `خرید ${product.name}`, `قیمت ${product.name}`, product.categoryName, "ازگیل"],
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: {
      type: "website",
      locale: "fa_IR",
      title,
      description,
      url: `${CONFIG.siteUrl}/product/${product.slug}`,
    },
    robots: { index: true, follow: true },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const db = getDb();
  const product = getProduct(db, slug);
  if (!product) notFound();

  const specs = parseSpecs(product.specs);
  const related = relatedProducts(db, product.categoryId, product.id, 4);
  const shipping = shippingFor(product.price);

  const crumbs = [
    { name: "خانه", url: "/" },
    { name: product.categoryName, url: `/category/${product.categorySlug}` },
    { name: product.name, url: `/product/${product.slug}` },
  ];

  return (
    <div className="container-x space-y-8 py-8">
      <JsonLd data={breadcrumbList(crumbs)} />
      <JsonLd
        data={productSchema({
          name: product.name,
          description: product.shortDescription || product.description,
          slug: product.slug,
          price: product.price,
          categoryName: product.categoryName,
          stock: product.stock,
          siteUrl: CONFIG.siteUrl,
        })}
      />
      <Breadcrumbs items={crumbs} />

      <article className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <div className="card overflow-hidden p-4">
          <div className="relative aspect-square w-full overflow-hidden rounded-bz bg-bz-sand">
            <ProductPhoto product={product} eager sizes="(max-width: 1024px) 100vw, 380px" />
          </div>
        </div>

        <div className="space-y-5">
          <header className="space-y-2">
            <Link href={`/category/${product.categorySlug}`} className="text-caption font-bold text-bz-accent hover:underline">
              {product.categoryName}
            </Link>
            <h1 className="text-h2 font-extrabold text-bz-ink">{product.name}</h1>
            <p className="text-body leading-8 text-bz-muted">{product.shortDescription}</p>
          </header>

          <div className="flex flex-wrap items-end gap-3 rounded-bz border border-bz-line bg-white p-4">
            <span className="price text-xl text-bz-accent">{money(product.price)}</span>
            {product.oldPrice ? <s className="text-sm text-bz-muted">{money(product.oldPrice)}</s> : null}
            <span className="text-caption text-bz-muted">
              {product.unit} · {product.pack} · {product.origin}
            </span>
          </div>

          <AddToCart productId={product.id} disabled={product.stock <= 0} />

          <ul className="space-y-2 rounded-bz border border-bz-line bg-white p-4 text-caption leading-7 text-bz-muted">
            <li>{product.stock > 0 ? `موجودی: ${toFa(product.stock)} بسته` : "این کالا فعلاً ناموجود است."}</li>
            <li>{shipping === 0 ? "ارسال این سفارش رایگان است." : `هزینهٔ ارسال: ${money(shipping)}`}</li>
            <li>سفارش‌های بالای {money(FREE_SHIPPING_THRESHOLD)} ارسال رایگان دارند.</li>
            <li>پرداخت در محل یا انتقال کارت به کارت پس از تأیید سفارش.</li>
          </ul>
        </div>
      </article>

      <section className="card space-y-4 p-6">
        <h2 className="text-h3 font-extrabold text-bz-accent">مشخصات {product.name}</h2>
        <p className="text-sm leading-7 text-bz-muted">{product.description}</p>
        {specs.length > 0 ? (
          <dl className="grid gap-2 sm:grid-cols-2">
            {specs.map((spec) => (
              <div key={spec.key} className="flex items-center justify-between rounded-bz bg-bz-bg px-3 py-2 text-caption">
                <dt className="text-bz-muted">{spec.key}</dt>
                <dd className="font-bold text-bz-ink">{spec.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </section>

      {related.length > 0 ? (
        <section>
          <SectionTitle title="محصولات مشابه" subtitle="پیشنهاد ازگیل برای شما" href={`/category/${product.categorySlug}`} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => <ProductCard key={item.id} product={item} />)}
          </div>
        </section>
      ) : null}
    </div>
  );
}
