import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/refer", "/community"], disallow: ["/admin/", "/trainer/", "/sponsor/", "/api/", "/login", "/dashboard", "/programme", "/inbox"] },
    sitemap: "https://www.sherisetracka.com/sitemap.xml",
  };
}
