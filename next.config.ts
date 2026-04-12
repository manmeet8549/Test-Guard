import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  allowedDevOrigins: [
    "preview-chat-2a908255-3964-46b2-aec8-549a835b2b2c.space.z.ai",
    "*.space.z.ai",
  ],
};

export default nextConfig;
