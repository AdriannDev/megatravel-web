import type { NextConfig } from "next";

const r2PublicBaseUrl = process.env.R2_PUBLIC_BASE_URL?.trim();
const r2ImagePattern = r2PublicBaseUrl ? URL.parse(r2PublicBaseUrl) : null;

if (r2PublicBaseUrl && (
  r2ImagePattern?.protocol !== "https:" ||
  r2ImagePattern.username ||
  r2ImagePattern.password ||
  r2ImagePattern.hostname.includes("*") ||
  r2ImagePattern.pathname.includes("*") ||
  r2ImagePattern.search ||
  r2ImagePattern.hash
)) {
  throw new Error("R2_PUBLIC_BASE_URL must be an HTTPS base URL without credentials, wildcards, query, or fragment.");
}

if (r2ImagePattern) {
  r2ImagePattern.pathname = `${r2ImagePattern.pathname.replace(/\/+$/, "")}/**`;
}

const nextConfig: NextConfig = {
  agentRules: false,
  cacheComponents: true,
  images: {
    remotePatterns: r2ImagePattern ? [r2ImagePattern] : [],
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
