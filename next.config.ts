import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  output: "export",
  trailingSlash: true,
  basePath: process.env.GITHUB_ACTIONS ? "/Cement-intelligence-platform" : undefined
};

export default nextConfig;
