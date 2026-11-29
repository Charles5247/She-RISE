import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/refer", "/community"].map((path) => ({
    url: `https://www.sherisetracka.com${path}`,
    changeFrequency: "monthly" as const,
    priority: path ? 0.6 : 1,
  }));
}
