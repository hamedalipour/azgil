import type { MetadataRoute } from "next";
import { CONFIG } from "@/lib/config-server";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const base = CONFIG.siteUrl.replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/cart", "/checkout", "/order/", "/login"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
