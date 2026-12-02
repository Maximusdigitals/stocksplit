import type { NextConfig } from "next";

// GitHub Pages hosting: when GITHUB_PAGES=true (set by the deploy workflow),
// the app is built as a static export under the /stocksplit base path, which
// is where a project site lives: https://maximusdigitals.github.io/stocksplit/
// Local dev / a server deploy (e.g. Vercel) leaves both unset, so nothing
// changes there. Static export has no server, so /api/rwas is baked at build
// time (see src/app/api/rwas/route.ts) and the client falls back to demo
// data if that fetch ever fails.
const isPages = process.env.GITHUB_PAGES === "true";

const nextConfig: NextConfig = {
  ...(isPages
    ? {
        output: "export" as const,
        basePath: "/stocksplit",
        assetPrefix: "/stocksplit/",
        // Emit /stocksplit/index.html (not stocksplit.html) so GitHub
        // Pages serves the /stocksplit/ URL as a directory.
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {}),
  /* config options here */
  // Cache Components (which implies Partial Prerendering) cannot be
  // enabled in export mode, so both are off for the GitHub Pages static
  // export only. A static site has no server to cache for anyway.
  cacheComponents: !isPages,
  partialPrefetching: !isPages,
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
