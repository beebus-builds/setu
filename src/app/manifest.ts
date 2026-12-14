import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Setu News",
    short_name: "Setu",
    description:
      "Independent trilingual news from Nepal, Germany and the Nepali world — in English, Nepali and German.",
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
      { src: "/favicon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
    shortcuts: [
      { name: "Latest news", url: "/en/news", icons: [{ src: "/favicon.svg", type: "image/svg+xml" }] },
      { name: "Topics", url: "/en/topics", icons: [{ src: "/favicon.svg", type: "image/svg+xml" }] },
    ],
  };
}
