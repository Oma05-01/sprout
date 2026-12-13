import type { MetadataRoute } from "next";

const productionHost = "https://sproutpragency.com";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: productionHost,
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: `${productionHost}/about`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];
}
