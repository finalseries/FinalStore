import type { NextConfig } from "next";

// Set when the site is served from a sub-path, such as GitHub Pages without its own domain.
const basePath = process.env.BASE_PATH ?? "";

const nextConfig: NextConfig = {
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  // Two root layouts, one per language, leave no single layout for a plain not-found page.
  experimental: { globalNotFound: true },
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
