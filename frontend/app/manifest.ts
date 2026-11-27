import type { MetadataRoute } from "next";
import { BAR_COLOUR } from "@/lib/themeBoot";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Stockwise",
    short_name: "Stockwise",
    description: "A calm morning brief for your portfolio, and research grounded in company filings.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: BAR_COLOUR.light,
    theme_color: BAR_COLOUR.light,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
