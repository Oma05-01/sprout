import type { MetadataRoute } from "next";

const productionHost = "https://sproutpragency.com";

export default function robots(): MetadataRoute.Robots {
  // Preview deployments and local builds must not be indexed.
  if (process.env.VERCEL_ENV !== "production") {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api"],
    },
    sitemap: `${productionHost}/sitemap.xml`,
    host: productionHost,
  };
}
