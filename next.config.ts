import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  async rewrites() {
    const backendURL = (
      process.env.API_URL ||
      process.env.NEXT_PUBLIC_AUTH_URL ||
      "http://localhost:5000"
    ).replace(/\/+$/, "");

    return [
      {
        source: "/api/auth/:path*",
        destination: `${backendURL}/api/auth/:path*`,
      },
      {
        source: "/api/users/me",
        destination: `${backendURL}/api/users/me`,
      },
    ];
  },

  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
