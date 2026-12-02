import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";
import { listCategories, allProducts, listPosts } from "@/lib/catalog";
import { CONFIG } from "@/lib/config-server";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = CONFIG.siteUrl.replace(/\/$/, "");
  const db = getDb();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${base}/blog`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/search`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
  ];

  const categories = listCategories(db).map((category) => ({
    url: `${base}/category/${category.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: category.parentId === null ? 0.9 : 0.8,
  }));

  const products = allProducts(db).map((product) => ({
    url: `${base}/product/${product.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  const posts = listPosts(db).map((post) => ({
    url: `${base}/blog/${post.slug}`,
    lastModified: new Date(post.publishedAt * 1000),
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [...staticRoutes, ...categories, ...products, ...posts];
}
