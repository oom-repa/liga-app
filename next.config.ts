import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Samostatný server pro Docker (záložní cesta mimo Vercel).
  output: "standalone",
  // Denní obnova demo dat (lib/demo-reset.ts) čte SQL soubory za běhu.
  outputFileTracingIncludes: {
    "/api/auth/[...path]": ["./seed.sql", "./demo-roles.sql"],
  },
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
