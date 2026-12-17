import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: "https://fb.satools.xyz/", lastModified: new Date("2026-12-17") },
  ];
}
