import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    // Keep visited admin pages in the browser for 30 s, so going back and forth between
    // pages is instant. Saving or deleting anything refreshes them straight away.
    staleTimes: { dynamic: 30 },
  },
};

export default nextConfig;
