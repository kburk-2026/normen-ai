import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // P1-4: the all-projects Pulse page became the Portfolio.
  async redirects() {
    return [{ source: "/pulse", destination: "/portfolio", permanent: true }];
  },
};

export default nextConfig;
