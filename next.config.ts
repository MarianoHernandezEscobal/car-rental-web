import type { NextConfig } from "next";

// Puerto del backend en desarrollo (BackendGema/.env → PORT).
const DEV_API = process.env.DEV_API_URL ?? "http://localhost:4001";

const nextConfig: NextConfig = {
  // Genera .next/standalone: una imagen Docker chica, sin node_modules completo.
  output: "standalone",
  devIndicators: false,
  poweredByHeader: false,

  // En producción Nginx manda /api/* al backend. En desarrollo no hay Nginx,
  // así que Next hace ese mismo trabajo y el código usa siempre "/api".
  async rewrites() {
    if (process.env.NODE_ENV !== "development") return [];
    return [{ source: "/api/:path*", destination: `${DEV_API}/api/:path*` }];
  },
};

export default nextConfig;
