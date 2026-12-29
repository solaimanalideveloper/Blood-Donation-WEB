/** @type {import('next').NextConfig} */
const apiProxyTarget = process.env.API_PROXY_TARGET?.replace(/\/+$/, "");
const useSameOriginApiProxy = process.env.NEXT_PUBLIC_API_URL?.startsWith("/api-proxy");

if (useSameOriginApiProxy && !apiProxyTarget) {
  throw new Error("Set API_PROXY_TARGET when NEXT_PUBLIC_API_URL uses /api-proxy");
}

const nextConfig = {
  reactStrictMode: false,
  transpilePackages: ["@blood-donation/shared"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/:all",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "origin-when-cross-origin",
          },
        ],
      },
    ];
  },
  async rewrites() {
    if (!apiProxyTarget) return [];
    return [
      {
        source: "/api-proxy/:path*",
        destination: `${apiProxyTarget}/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;