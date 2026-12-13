import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // `STATIC_EXPORT=1 npm run build` writes plain files to ./out for Firebase Hosting.
  ...(process.env.STATIC_EXPORT ? { output: "export" as const, trailingSlash: true } : {}),
  // These two options cannot be combined with a static export.
  cacheComponents: !process.env.STATIC_EXPORT,
  partialPrefetching: !process.env.STATIC_EXPORT,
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
