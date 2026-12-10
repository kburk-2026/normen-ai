import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // P1-4: the all-projects Pulse page became the Portfolio.
  async redirects() {
    return [
      { source: "/pulse", destination: "/portfolio", permanent: true },
      // P2-5: the Console's address now matches its name.
      { source: "/workbench", destination: "/console", permanent: true },
      { source: "/workbench/:path*", destination: "/console/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
