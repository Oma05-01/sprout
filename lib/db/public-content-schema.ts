
import { z } from "zod";
import { FounderMediaAssetSchema, SiteMediaAssetSchema } from "./media-schema";

const text = z.string().trim().min(1);
const textList = z.array(text).min(1);

const campaignSlugReference = z.object({
  campaignSlug: text,
  imageAlt: text,
  label: text,
}).strict();

const homepageHeroMediaSchema = z.object({
  campaignSlug: text.nullable().optional(),
  imageUrl: z.string().trim().url().nullable().optional(),
  imagePublicId: z.string().trim().min(1).max(255).nullable().optional(),
  imageAsset: SiteMediaAssetSchema.nullable().optional(),
  imageAlt: text,
  label: text,
}).strict();

const serviceFamilySchema = z.object({
  number: text,
  title: text,
  tag: text,
  description: text,
  items: textList,
}).strict();

const campaignCategorySchema = z.object({
  id: z.enum([
    "all",
    "billboards-campaigns",
    "brt-campaign",
    "flm-bus",
    "keke",
    "lamp-post",
    "shuttles",
    "unilag-electric-bus",
    "outdoor-media",
    "transit-fleet",
    "street-level",
    "billboards",
    "transit",
    "activations",
  ]),
  label: text,
}).strict();

const reasonSchema = z.object({
  number: text,
  title: text,
  description: text,
}).strict();

export const FounderPortraitImageSchema = z.object({
  imageUrl: z.string().trim().min(1),
  imagePublicId: z.string().trim().min(1).max(255).nullable(),
  imageAsset: FounderMediaAssetSchema.nullable().optional(),
  imageAlt: z.string().trim().min(1).max(240),
}).strict();

export const PublicContentSchema = z.object({
  homepage: z.object({
    hero: z.object({
      headingBefore: text,
      headingHighlight: text,
      headingAfter: text,
      description: text,
      primaryCtaLabel: text,
      secondaryCtaLabel: text,
      footnote: text,

      media: z.object({
        primary: homepageHeroMediaSchema,
        secondary: homepageHeroMediaSchema,
        stickerLines: z.tuple([text, text, text]),
        indexCurrent: text,
        indexTotal: text,
      }).strict(),
    }).strict(),

    tickerItems: textList,

    services: z.object({
      kicker: text,
      headingBefore: text,
      headingEmphasis: text,
      description: text,
      families: z.array(serviceFamilySchema).min(1),
      footerStatement: text,
      footerLinkLabel: text,
    }).strict(),

    portfolio: z.object({
      kicker: text,
      headingBefore: text,
      headingEmphasis: text,
      description: text,
      categories: z.array(campaignCategorySchema).min(1),
    }).strict(),

    brands: z.object({
      kicker: text,
      headingBefore: text,
      headingEmphasis: text,
      description: text,
      footerFirst: text,
      footerSecond: text,
    }).strict(),

    statement: z.object({
      label: text,
      headingBefore: text,
      headingEmphasis: text,
      linkLabel: text,
    }).strict(),

    contact: z.object({
      kicker: text,
      headingBefore: text,
      headingEmphasis: text,
      description: text,
      sideLabel: text,
      sideDescription: text,
    }).strict(),
  }).strict(),

  about: z.object({
    introduction: z.object({
      label: text,
      headingBefore: text,
      headingEmphasis: text,
      supportingText: text,
      paragraphs: textList,
    }).strict(),

    visualStrip: z.object({
      primary: campaignSlugReference,
      secondary: campaignSlugReference,
    }).strict(),

    founder: z.object({
      kicker: text,
      headingBefore: text,
      headingEmphasis: text,
      name: text,
      role: text,
      introduction: text,
      biography: textList,
      signature: text,

      portrait: z.object({
        imageUrl: z.string().nullable(),
        imagePublicId: z.string().nullable(),
        imageAsset: FounderMediaAssetSchema.nullable().optional(),
        imageAlt: text,
        images: z.array(FounderPortraitImageSchema).max(12).optional(),
        fallbackMonogram: text,
        placeholderLabel: text,
        note: text,
      }).strict(),
    }).strict(),

    purpose: z.object({
      kicker: text,
      headingBefore: text,
      headingEmphasis: text,
      missionLabel: text,
      missionHeading: text,
      mission: text,
      visionLabel: text,
      visionHeading: text,
      vision: text,
    }).strict(),

    services: z.object({
      kicker: text,
      headingBefore: text,
      headingEmphasis: text,
      description: text,
    }).strict(),

    difference: z.object({
      kicker: text,
      headingBefore: text,
      headingEmphasis: text,
      description: text,
      reasons: z.array(reasonSchema).min(1),
    }).strict(),

    joinTeam: z.object({
      label: text,
      heading: text,
      description: text,
      supportingText: text,
      interests: textList,
      emailSubject: text,
      floatingCtaLabel: text,
      buttonLabel: text,
      note: text,
    }).strict(),

    contact: z.object({
      kicker: text,
      headingBefore: text,
      headingEmphasis: text,
      description: text,
      ctaLabel: text,
      backLinkLabel: text,
    }).strict(),
  }).strict(),
}).strict();

export type PublicContent = z.infer<typeof PublicContentSchema>;
