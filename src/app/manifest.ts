import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Setu News",
    short_name: "Setu",
    description:
      "Independent world news in English, Nepali and German — global politics, markets and prices, with Nepal, Germany and diaspora desks.",
    start_url: "/en",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#faf7f2",
    theme_color: "#17120f",
    lang: "en",
    dir: "ltr",
    categories: ["news"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      { src: "/favicon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
    shortcuts: [
      { name: "Latest news", url: "/en/news", icons: [{ src: "/icons/icon-192.png", type: "image/png" }] },
      { name: "Calendar", url: "/en/calendar", icons: [{ src: "/icons/icon-192.png", type: "image/png" }] },
      { name: "Price Watch", url: "/en/prices", icons: [{ src: "/icons/icon-192.png", type: "image/png" }] },
    ],
  };
}
