import type { NextConfig } from "next";

// Frontend only: static export (no server, no API routes).
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
