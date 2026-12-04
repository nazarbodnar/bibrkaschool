import type { MetadataRoute } from "next";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const now = new Date();
  const [news, pages] = await Promise.all([
    db.newsPost.findMany({
      where: { OR: [
        { status: "PUBLISHED", publishedAt: { lte: now } },
        { status: "SCHEDULED", scheduledAt: { lte: now } },
      ] },
      select: { slug: true, updatedAt: true },
    }),
    db.page.findMany({
      where: { status: "PUBLISHED" },
      select: { slug: true, updatedAt: true },
    }),
  ]);
  return [
    ...["", "/about", "/news", "/events", "/documents", "/gallery", "/contact", "/search"].map((path) => ({
      url: `${baseUrl}${path}`,
      lastModified: now,
    })),
    ...news.map((item) => ({ url: `${baseUrl}/news/${item.slug}`, lastModified: item.updatedAt })),
    ...pages.map((item) => ({ url: `${baseUrl}/pages/${item.slug}`, lastModified: item.updatedAt })),
  ];
}
