import type { NextConfig } from "next";

/** The shop admin has no database of its own: every /api call goes to the one PraniDoctor backend. */
const backendOrigin =
  process.env.BACKEND_URL ??
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, "") ??
  "http://localhost:3000";

const nextConfig: NextConfig = {
  output: "standalone",
  sassOptions: {
    // Larkon ships Bootstrap 5.3, which still uses @import and global color functions. Those are
    // vendored third-party files (src/assets/scss), so the warnings are not actionable here.
    quietDeps: true,
    silenceDeprecations: ["import", "global-builtin", "color-functions", "if-function", "legacy-js-api"],
  },
  async headers() {
    return [
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
  async rewrites() {
    // Same-origin proxy so the session cookie set by the backend belongs to the shop origin.
    return [{ source: "/api/:path*", destination: `${backendOrigin}/api/:path*` }];
  },
};

export default nextConfig;
