import { z } from "zod";

export const mediaPurposes = ["campaign", "brand", "founder", "site"] as const;

export const CloudinaryMediaAssetSchema = z.object({
  publicId: z.string().trim().min(1).max(255),
  secureUrl: z.string().url(),
  assetFolder: z.string().trim().min(1).max(255),
  format: z.enum(["jpg", "jpeg", "png", "webp", "avif"]),
  bytes: z.number().int().positive(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  resourceType: z.literal("image"),
  createdAt: z.string().min(1),
  purpose: z.enum(mediaPurposes),
}).strict();

export type CloudinaryMediaAsset = z.infer<
  typeof CloudinaryMediaAssetSchema
>;

export const CampaignMediaAssetSchema = CloudinaryMediaAssetSchema.extend({
  purpose: z.literal("campaign"),
});

export const BrandMediaAssetSchema = CloudinaryMediaAssetSchema.extend({
  purpose: z.literal("brand"),
});

export const FounderMediaAssetSchema = CloudinaryMediaAssetSchema.extend({
  purpose: z.literal("founder"),
});

export const SiteMediaAssetSchema = CloudinaryMediaAssetSchema.extend({
  purpose: z.literal("site"),
});
