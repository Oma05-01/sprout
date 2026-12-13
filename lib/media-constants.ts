
export const MEDIA_POLICIES = {
  campaign: {
    assetFolder: "sprout-pr/campaigns",
    maxBytes: 12 * 1024 * 1024,
    allowedFormats: ["jpg", "jpeg", "png", "webp", "avif"],
    allowedMimeTypes: [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
    ],
  },

  brand: {
    assetFolder: "sprout-pr/brands",
    maxBytes: 4 * 1024 * 1024,
    allowedFormats: ["jpg", "jpeg", "png", "webp", "avif"],
    allowedMimeTypes: [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
    ],
  },

  founder: {
    assetFolder: "sprout-pr/founder",
    maxBytes: 8 * 1024 * 1024,
    allowedFormats: ["jpg", "jpeg", "png", "webp", "avif"],
    allowedMimeTypes: [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
    ],
  },

  site: {
    assetFolder: "sprout-pr/site",
    maxBytes: 12 * 1024 * 1024,
    allowedFormats: ["jpg", "jpeg", "png", "webp", "avif"],
    allowedMimeTypes: [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
    ],
  },
} as const;

export type MediaPurpose = keyof typeof MEDIA_POLICIES;
