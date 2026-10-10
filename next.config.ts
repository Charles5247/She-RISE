import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/api/participants/*/export": ["./public/fonts/NotoSans.ttf"],
  },
};

export default nextConfig;
