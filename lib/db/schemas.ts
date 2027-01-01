
import { z } from "zod";
import { PublicContentSchema } from "./public-content-schema";
import { BrandMediaAssetSchema, CampaignMediaAssetSchema } from "./media-schema";
import { CAMPAIGN_CATEGORY_IDS, LEGACY_CAMPAIGN_CATEGORY_IDS, STORED_CAMPAIGN_CATEGORY_IDS } from "../campaign-taxonomy";

const slugSchema = z
  .string()
  .trim()
  .min(1)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug");

const timestampFields = {
  createdAt: z.date(),
  updatedAt: z.date(),
};

export const campaignCategories = CAMPAIGN_CATEGORY_IDS;
export const legacyCampaignCategories = LEGACY_CAMPAIGN_CATEGORY_IDS;

export const campaignStatuses = [
  "draft",
  "published",
  "archived",
] as const;

export const CampaignGalleryImageSchema = z.object({
  imageUrl: z.string().trim().url(),
  imagePublicId: z.string().trim().min(1).max(255),
  imageAsset: CampaignMediaAssetSchema,
  imageAlt: z.string().trim().min(1).max(300),
  caption: z.string().trim().max(180).optional(),
}).strict();

export type CampaignGalleryImage = z.infer<typeof CampaignGalleryImageSchema>;

export const CampaignSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(1),
  // categoryIds is the current multi-category taxonomy. categoryId remains
  // optional for backward compatibility with records created before the
  // taxonomy migration.
  categoryIds: z.array(z.enum(STORED_CAMPAIGN_CATEGORY_IDS)).max(7).optional(),
  categoryId: z.enum(legacyCampaignCategories).optional(),
  category: z.string().trim().min(1),
  format: z.string().trim().min(1),
  formats: z.array(z.string().trim().min(1).max(120)).min(1).max(12).optional(),
  location: z.string().trim().min(1),
  locations: z.array(z.string().trim().min(1).max(160)).max(20).optional(),
  imageUrl: z.string().trim().min(1),
  imagePublicId: z.string().nullable(),
  imageAsset: CampaignMediaAssetSchema.nullable().optional(),
  imageAlt: z.string().trim().min(1),
  // Optional for compatibility with campaigns created before galleries existed.
  gallery: z.array(CampaignGalleryImageSchema).max(100).optional(),
  layout: z.enum(["standard", "wide"]),
  displayOrder: z.number().int().nonnegative(),
  status: z.enum(campaignStatuses),
  ...timestampFields,
});

export type CampaignDocument = z.infer<typeof CampaignSchema>;

export const BrandSchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(1),
  logoUrl: z.string().trim().min(1).nullable(),
  logoPublicId: z.string().nullable(),
  logoAsset: BrandMediaAssetSchema.nullable().optional(),
  websiteUrl: z.string().url().nullable(),
  status: z.enum(["draft", "published", "archived"]),
  displayOrder: z.number().int().nonnegative(),
  ...timestampFields,
});

export type BrandDocument = z.infer<typeof BrandSchema>;

export const applicationStatuses = [
  "new",
  "reviewing",
  "shortlisted",
  "rejected",
  "accepted",
] as const;

export const ApplicationSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().trim().max(40).optional(),
  roleInterest: z.string().trim().min(2).max(120),
  message: z.string().trim().min(10).max(5000),
  attachment: z
    .object({
      storageKey: z.string().trim().min(1),
      originalFilename: z.string().trim().min(1),
      contentType: z.string().trim().min(1),
      sizeBytes: z.number().int().positive(),
    })
    .strict()
    .optional(),
  status: z.enum(applicationStatuses),
  privacyConsentAt: z.date(),
  submittedAt: z.date(),
  ...timestampFields,
});

export type ApplicationDocument = z.infer<typeof ApplicationSchema>;

export const AdminSchema = z.object({
  id: z.string().min(1),

  name: z.string().trim().min(2).max(120),

  email: z.string().trim().toLowerCase().email(),

  emailVerified: z.boolean(),

  image: z.string().nullable().optional(),

  role: z.enum(["owner", "admin", "editor"]),

  banned: z.boolean().optional(),

  banReason: z.string().nullable().optional(),

  banExpires: z.date().nullable().optional(),

  ...timestampFields,
});

export type AdminDocument = z.infer<typeof AdminSchema>;

export const SiteSettingsSchema = z.object({
  key: z.literal("primary"),
  site: z.object({
    name: z.string().trim().min(1),
    displayName: z.string().trim().min(1),
    descriptor: z.string().trim().min(1),
    tagline: z.string().trim().min(1),
  }).strict(),
  contact: z.object({
    email: z.string().trim().toLowerCase().email(),
    phoneDisplay: z.string().trim().min(1),
    phoneE164: z.string().regex(/^\d+$/),
    whatsappMessage: z.string().trim().min(1),
  }).strict(),
  social: z.object({
    instagramUrl: z.string().url(),
    xUrl: z.string().url(),
  }).strict(),
  content: PublicContentSchema.optional(),
  ...timestampFields,
}).strict();

export type SiteSettingsDocument = z.infer<typeof SiteSettingsSchema>;


