import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ISR via `export const revalidate` on public pages (see docs)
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
