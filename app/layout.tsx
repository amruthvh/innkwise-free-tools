import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Free AI Hook Generator | Innkwise", template: "%s | Innkwise" },
  description: "Generate compelling video hooks for YouTube, Shorts, Instagram Reels and TikTok.",
  applicationName: "Innkwise Free Tools",
  category: "Content creation",
  creator: "Innkwise",
  publisher: "Innkwise",
  icons: [{ rel: "icon", url: "/favicon.svg", type: "image/svg+xml" }],
  verification: process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : undefined
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#07070a" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
