import type { NextConfig } from "next";

const configuredHost = process.env.NEXT_PUBLIC_POSTHOG_HOST || "";
const isEuHost = configuredHost.includes("eu.");
const posthogApiHost = isEuHost ? "https://eu.i.posthog.com" : "https://us.i.posthog.com";
const posthogAssetsHost = isEuHost
  ? "https://eu-assets.i.posthog.com"
  : "https://us-assets.i.posthog.com";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  skipTrailingSlashRedirect: true,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/ingest/static/:path*",
        destination: `${posthogAssetsHost}/static/:path*`,
      },
      {
        source: "/ingest/:path*",
        destination: `${posthogApiHost}/:path*`,
      },
    ];
  },
};

export default nextConfig;
