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

const nextConfig: NextConfig = {
  agentRules: false,
  cacheComponents: true,
  images: {
    remotePatterns: r2Url ? [{
      protocol: "https",
      hostname: escapePatternLiteral(r2Url.hostname),
      port: r2Url.port,
      pathname: escapePatternLiteral(r2Url.pathname).replace(/\/?$/, "/**/*"),
      search: "",
    }] : [],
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
