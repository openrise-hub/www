import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { siteConfig } from "@/lib";
import PostHogProvider from "@/components/providers/PostHogProvider";
import TargetCursor from "@/components/ui/targetCursor";
import ToastProvider from "@/components/ui/ToastProvider";
import SceneLoader from "@/components/ui/SceneLoader";
import Header from "@/components/layout/Header";
import GlobalCanvas from "@/components/ui/GlobalCanvas";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} | Helpful Solutions for the Open Source Community`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: ["open source", "developer tools", "community", "github", "collaboration"],
  authors: [{ name: siteConfig.name }],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    title: siteConfig.name,
    description: siteConfig.description,
    siteName: siteConfig.name,
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.name,
    description: siteConfig.description,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          rel="preload"
          href="/WhiteLogo3DThick.glb"
          as="fetch"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/helvetiker_bold.typeface.json"
          as="fetch"
          crossOrigin="anonymous"
        />
      </head>
      <body className={`${inter.variable} antialiased min-h-[100dvh] flex flex-col`}>
        <PostHogProvider>
          <SceneLoader />
          <TargetCursor
            spinDuration={21}
            hideDefaultCursor
            parallaxOn={false}
            hoverDuration={0.3}
          />
          <Header />
          <GlobalCanvas>{children}</GlobalCanvas>
          <ToastProvider />
        </PostHogProvider>
      </body>
    </html>
  );
}
