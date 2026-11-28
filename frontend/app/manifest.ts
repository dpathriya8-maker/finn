import type { MetadataRoute } from "next";
import { BAR_COLOUR, BRAND_ICONS, BRAND_NAME } from "@/lib/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND_NAME,
    short_name: BRAND_NAME,
    description: "A calm morning brief for your portfolio, and research grounded in company filings.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: BAR_COLOUR,
    theme_color: BAR_COLOUR,
    icons: [
      { src: `${BRAND_ICONS}/icon-192.png`, sizes: "192x192", type: "image/png", purpose: "any" },
      { src: `${BRAND_ICONS}/icon-512.png`, sizes: "512x512", type: "image/png", purpose: "any" },
      { src: `${BRAND_ICONS}/maskable-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
