import type { NextConfig } from "next";

// OpenNext (`pnpm cf:build`) runs `next build` with NEXT_PRIVATE_STANDALONE=true. That build targets
// Cloudflare Workers, where the app always uses Hyperdrive, so PGlite and its WASM are left out.
const workerBuild = process.env.NEXT_PRIVATE_STANDALONE === "true";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // PGlite ships WebAssembly and data files; node-postgres has optional native bits. Load both from node_modules.
  serverExternalPackages: workerBuild ? ["pg"] : ["@electric-sql/pglite", "pg"],
  webpack(config, { webpack }) {
    if (workerBuild) {
      // Swap the dev/test PGlite module (src/server/db/pglite.ts) for a throwing stub.
      config.plugins.push(new webpack.NormalModuleReplacementPlugin(/^\.\/pglite$/, "./pglite-stub"));
    }
    return config;
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
