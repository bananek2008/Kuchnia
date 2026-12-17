import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    serverActions: {
      bodySizeLimit: "4mb",
    },
  },
  async redirects() {
    return [
      { source: "/centrum", destination: "/", permanent: false },
      { source: "/aplikacja", destination: "/", permanent: false },
      { source: "/logowanie", destination: "/", permanent: false },
      { source: "/rejestracja", destination: "/", permanent: false },
      { source: "/przepis/:path*", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
