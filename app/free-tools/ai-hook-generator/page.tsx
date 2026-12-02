import type { Metadata } from "next";
import { AiHookGeneratorPage } from "@/components/ai-hook-generator-page";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "http://localhost:3000";
const canonicalUrl = `${siteUrl}/free-tools/ai-hook-generator`;

export const metadata: Metadata = {
  title: { absolute: "Free AI Hook Generator for YouTube, Shorts & Reels | Innkwise" },
  description: "Generate 10 compelling video hooks for YouTube, Shorts, Instagram Reels and TikTok. Free and no signup required.",
  alternates: { canonical: canonicalUrl },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    url: canonicalUrl,
    siteName: "Innkwise",
    title: "Free AI Hook Generator for YouTube, Shorts & Reels",
    description: "Turn one topic into 10 distinct, platform-ready video hooks."
  },
  twitter: { card: "summary", title: "Free AI Hook Generator | Innkwise", description: "Generate 10 compelling video hooks." }
};

const structuredData = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Innkwise Free AI Hook Generator",
  url: canonicalUrl,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  description: metadata.description
};

export default function Page() {
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} /><AiHookGeneratorPage /></>;
}
