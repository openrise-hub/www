import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Space_Grotesk } from "next/font/google";
import { siteConfig } from "@/lib";
import PostHogProvider from "@/components/providers/PostHogProvider";
import TargetCursor from "@/components/ui/targetCursor";
import ToastProvider from "@/components/ui/ToastProvider";
import SceneLoader from "@/components/ui/SceneLoader";
import Header from "@/components/layout/Header";
import GlobalCanvas from "@/components/ui/GlobalCanvas";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const ibmPlexSans = IBM_Plex_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-code",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#242423",
};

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
      <body
        className={`${spaceGrotesk.variable} ${ibmPlexSans.variable} ${ibmPlexMono.variable} antialiased min-h-[100dvh] flex flex-col`}
      >
        <PostHogProvider>
          <SceneLoader />
          <TargetCursor
            spinDuration={21}
            hideDefaultCursor
            parallaxOn={false}
            hoverDuration={0.3}
          />
          <a href="#main-content" className="skip-link">
            Skip to main content
          </a>
          <Header />
          <GlobalCanvas>{children}</GlobalCanvas>
          <ToastProvider />
        </PostHogProvider>
      </body>
    </html>
  );
}
