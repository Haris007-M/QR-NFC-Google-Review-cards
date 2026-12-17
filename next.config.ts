import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Allow logo uploads (max 2 MB) through Server Actions.
    serverActions: { bodySizeLimit: "3mb" },
  },
  poweredByHeader: false,
};

export default nextConfig;
