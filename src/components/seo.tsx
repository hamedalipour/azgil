import Link from "next/link";

export type Crumb = { name: string; url: string };

/** تزریق امن JSON-LD در صفحه */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

export function breadcrumbList(items: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="مسیر صفحه" className="text-caption text-bz-muted">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={`${item.url}-${index}`} className="flex items-center gap-1">
              {last ? (
                <span aria-current="page" className="font-bold text-bz-ink">{item.name}</span>
              ) : (
                <>
                  <Link href={item.url} className="hover:text-bz-accent">{item.name}</Link>
                  <span aria-hidden="true">/</span>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function productSchema(input: {
  name: string;
  description: string;
  slug: string;
  price: number;
  categoryName: string;
  stock: number;
  siteUrl: string;
}) {
  const url = `${input.siteUrl}/product/${input.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.name,
    description: input.description,
    category: input.categoryName,
    sku: input.slug,
    url,
    brand: { "@type": "Brand", name: "ازگیل" },
    offers: {
      "@type": "Offer",
      price: input.price,
      priceCurrency: "IRR",
      availability: input.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url,
    },
  };
}

export function articleSchema(input: {
  title: string;
  description: string;
  slug: string;
  publishedAt: number;
  siteUrl: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: input.title,
    description: input.description,
    url: `${input.siteUrl}/blog/${input.slug}`,
    datePublished: new Date(input.publishedAt * 1000).toISOString(),
    author: { "@type": "Organization", name: "ازگیل" },
    publisher: { "@type": "Organization", name: "ازگیل" },
  };
}

export function webSiteSchema(siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "ازگیل",
    url: siteUrl,
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function organizationSchema(siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "ازگیل",
    url: siteUrl,
    description: "فروشگاه اینترنتی خشکبار؛ برنج، چای، بادام، پسته و میوه خشک",
    areaServed: "IR",
  };
}
