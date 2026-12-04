import Link from "next/link";
import { money, toFa, faNum, FREE_SHIPPING_THRESHOLD } from "@/lib/format";
import { photoForProduct, photoForCategory, photoAlt } from "@/lib/product-image";
import { QuickAdd } from "@/components/quick-add";
import type { ProductRow } from "@/lib/catalog";

/** Fallback mark when a product or category has no photo: vector, themeable, never an emoji. */
export function GrainGlyph({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 21V9" />
      <path d="M12 13c0-2.6 2.1-4.7 4.7-4.7 0 2.6-2.1 4.7-4.7 4.7Z" />
      <path d="M12 13c0-2.6-2.1-4.7-4.7-4.7 0 2.6 2.1 4.7 4.7 4.7Z" />
      <path d="M12 8.4c0-2.6 2.1-4.7 4.7-4.7 0 2.6-2.1 4.7-4.7 4.7Z" />
      <path d="M12 8.4c0-2.6-2.1-4.7-4.7-4.7 0 2.6 2.1 4.7 4.7 4.7Z" />
    </svg>
  );
}

export function ProductPhoto({
  product,
  className = "",
  eager = false,
  sizes = "(max-width: 640px) 78vw, 320px",
}: {
  product: Pick<ProductRow, "slug" | "name" | "categorySlug">;
  className?: string;
  eager?: boolean;
  sizes?: string;
}) {
  const photo = photoForProduct(product.slug, product.categorySlug);
  if (!photo) {
    return (
      <div className={"flex items-center justify-center bg-bz-sand text-bz-accent/70 " + className}>
        <GrainGlyph />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={photo.src}
      alt={photoAlt(product.name, photo)}
      width={photo.width}
      height={photo.height}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      sizes={sizes}
      className={"h-full w-full object-cover " + className}
    />
  );
}

function DiscountBadge({ price, oldPrice }: { price: number; oldPrice: number }) {
  const pct = Math.round(((oldPrice - price) / oldPrice) * 100);
  if (pct <= 0) return null;
  return (
    <span className="shrink-0 rounded-bz bg-bz-saffron px-2 py-0.5 text-caption font-extrabold text-white">
      {toFa(pct)}٪ تخفیف
    </span>
  );
}

function StockNote({ stock }: { stock: number }) {
  if (stock <= 0) return <span className="text-caption font-bold text-bz-saffron">ناموجود</span>;
  if (stock <= 5) return <span className="text-caption font-bold text-bz-saffron">{toFa(stock)} بسته باقی مانده</span>;
  return <span className="text-caption font-bold text-bz-accent">موجود در انبار</span>;
}

export function ProductCard({ product, eager = false }: { product: ProductRow; eager?: boolean }) {
  const freeShipping = product.price >= FREE_SHIPPING_THRESHOLD;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-bz border border-bz-line bg-white shadow-bz transition-colors hover:border-bz-accent/40 hover:shadow-bz-dark motion-reduce:transition-none motion-reduce:hover:shadow-bz">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-bz-sand">
        <ProductPhoto
          product={product}
          eager={eager}
          className="transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-1 p-2">
          {freeShipping ? (
            <span className="rounded-bz bg-bz-accent px-2 py-1 text-caption font-extrabold text-white">ارسال رایگان</span>
          ) : (
            <span />
          )}
          {product.oldPrice ? <DiscountBadge price={product.price} oldPrice={product.oldPrice} /> : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <h3 className="text-body font-extrabold leading-6 text-bz-ink">
          <Link
            href={`/product/${product.slug}`}
            className="after:absolute after:inset-0 after:content-[''] hover:text-bz-accent"
          >
            {product.name}
          </Link>
        </h3>
        <p className="clamp-2 text-caption leading-5 text-bz-muted">{product.shortDescription}</p>
        <p className="mt-auto flex flex-wrap items-baseline gap-x-2 gap-y-1 pt-1">
          <span className="price text-base">{money(product.price)}</span>
          {product.oldPrice ? <s className="text-caption text-bz-muted">{money(product.oldPrice)}</s> : null}
        </p>
        <div className="flex items-center justify-between gap-2">
          <StockNote stock={product.stock} />
          <span className="text-caption text-bz-muted">{product.pack || product.unit}</span>
        </div>
        <div className="relative z-10 mt-2">
          {product.stock > 0 ? (
            <QuickAdd productId={product.id} label="افزودن به سبد" variant="outline" />
          ) : (
            <span className="btn cursor-not-allowed border border-bz-line bg-bz-sand text-bz-muted" aria-disabled="true">
              ناموجود
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export function CategoryTile({
  slug,
  name,
  description,
  count,
}: {
  slug: string;
  name: string;
  description?: string;
  count?: number;
}) {
  const photo = photoForCategory(slug);
  const image = photo?.tile ?? photo;
  return (
    <Link
      href={`/category/${slug}`}
      className="group block overflow-hidden rounded-bz border border-bz-line bg-white shadow-bz transition-colors hover:border-bz-accent/40 motion-reduce:transition-none"
    >
      <div className="aspect-[3/2] w-full overflow-hidden bg-bz-sand">
        {photo && image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image.src}
            alt={photoAlt(name, photo)}
            width={image.width}
            height={image.height}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-bz-accent/70">
            <GrainGlyph className="h-14 w-14" />
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 p-3">
        <div className="min-w-0">
          <p className="text-sm font-extrabold text-bz-ink">{name}</p>
          {description ? <p className="mt-0.5 truncate text-caption text-bz-muted">{description}</p> : null}
        </div>
        {typeof count === "number" ? (
          <span className="shrink-0 rounded-bz bg-bz-soft px-2 py-1 text-caption font-bold text-bz-accent">
            {faNum(count)} کالا
          </span>
        ) : null}
      </div>
    </Link>
  );
}

export function SectionTitle({
  title,
  subtitle,
  href,
  linkLabel = "مشاهده همه",
}: {
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="text-h2 font-extrabold tracking-tight text-bz-ink">{title}</h2>
        {subtitle ? <p className="mt-1 text-body leading-7 text-bz-muted">{subtitle}</p> : null}
      </div>
      {href ? (
        <Link href={href} className="text-sm font-bold text-bz-accent underline-offset-4 hover:underline">
          {linkLabel} ←
        </Link>
      ) : null}
    </div>
  );
}
