import type { NextConfig } from "next";

const CANONICAL_HOST = "duudlga-manlais-projects.vercel.app";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "duudlga-cyan.vercel.app" }],
        destination: `https://${CANONICAL_HOST}/:path*`,
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
