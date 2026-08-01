import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  // react-three-fiber ships as ESM-only source that Next doesn't transpile by default.
  transpilePackages: ["three"],
};

export default withNextIntl(nextConfig);
