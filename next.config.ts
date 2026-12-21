import type { NextConfig } from "next";

const r2PublicBaseUrl = process.env.R2_PUBLIC_BASE_URL?.trim();
const r2Url = r2PublicBaseUrl ? URL.parse(r2PublicBaseUrl) : null;

if (r2PublicBaseUrl && (
  r2Url?.protocol !== "https:" ||
  r2Url.username ||
  r2Url.password ||
  r2Url.hostname.includes("*") ||
  r2Url.pathname.includes("*") ||
  r2Url.search ||
  r2Url.hash
)) {
  throw new Error("R2_PUBLIC_BASE_URL must be an HTTPS base URL without credentials, wildcards, query, or fragment.");
}

// Next treats both the hostname and pathname as glob patterns.
function escapePatternLiteral(value: string) {
  return value.replace(/[\\^$.*+?()[\]{}|!@"]/g, "\\$&");
}

// Next's root globstar requires a separate pattern for direct children.
const r2PathSuffixes = r2Url?.pathname === "/" ? ["/*", "/**/*"] : ["/**/*"];

const nextConfig: NextConfig = {
  agentRules: false,
  cacheComponents: true,
  htmlLimitedBots: /.*/,
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
      ],
    }];
  },
  // Preserve the router origin so unavailable-program rewrites stay internal behind TLS termination.
  skipProxyUrlNormalize: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "i.ytimg.com", port: "", pathname: "/vi/**", search: "" },
      ...(r2Url ? r2PathSuffixes.map((suffix) => ({
        protocol: "https" as const,
        hostname: escapePatternLiteral(r2Url.hostname),
        port: r2Url.port,
        pathname: escapePatternLiteral(r2Url.pathname).replace(/\/$/, "") + suffix,
        search: "",
      })) : []),
    ],
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
