import type { MetadataRoute } from "next";
import { siteUrl } from "../lib/discovery";

export default function robots(): MetadataRoute.Robots {
  return {
    // The wildcard includes search crawlers such as Googlebot, Bingbot and
    // OAI-SearchBot. Do not add bot-specific groups that lose this exclusion.
    rules: { userAgent: "*", allow: "/", disallow: ["/admin/", "/portal", "/owner/"] },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
