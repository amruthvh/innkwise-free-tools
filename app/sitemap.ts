import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "http://localhost:3000";
  return [{ url: `${base}/free-tools/ai-hook-generator`, changeFrequency: "weekly", priority: 1 }];
}
