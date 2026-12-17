import type { NextConfig } from "next";

// Export statique : fonctionne sur GitHub Pages et dans l'APK (Capacitor).
// NEXT_PUBLIC_BASE_PATH = "/nom-du-depot" pour GitHub Pages, vide pour l'APK.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  assetPrefix: basePath || undefined,
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false
};

export default nextConfig;
