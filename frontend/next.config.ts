import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Configuration for better hydration handling
  compiler: {
    // Remove console logs in production
    removeConsole: process.env.NODE_ENV === "production",
  },
};

export default nextConfig;
