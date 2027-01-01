import { z } from "zod";
import { NextResponse } from "next/server";

import { getAdminSession } from "../../../../lib/admin-session";
import { invalidatePublicContent } from "../../../../lib/invalidate-public-content";
import { getDb } from "../../../../lib/mongodb";
import { SiteSettingsSchema } from "../../../../lib/db/schemas";
import { SiteMediaAssetSchema } from "../../../../lib/db/media-schema";
import {
  CloudinaryMediaVerificationError,
  getVerifiedCloudinaryAsset,
} from "../../../../lib/verify-cloudinary-asset";

const HeroMediaInputSchema = z.object({
  campaignSlug: z.string().trim().min(1).nullable(),
  imageUrl: z.string().trim().url().nullable(),
  imagePublicId: z.string().trim().min(1).max(255).nullable(),
  imageAsset: SiteMediaAssetSchema.nullable(),
  imageAlt: z.string().trim().min(1).max(240),
  label: z.string().trim().min(1).max(80),
}).strict();

// Read only the fields this page manages. Other public content sections have
// legacy and evolving shapes, so they should not block settings management.
const StoredHeroMediaSchema = z.object({
  campaignSlug: z.string().trim().min(1).nullable().optional(),
  imageUrl: z.string().trim().url().nullable().optional(),
  imagePublicId: z.string().trim().min(1).max(255).nullable().optional(),
  imageAsset: SiteMediaAssetSchema.nullable().optional(),
  imageAlt: z.string().trim().min(1),
  label: z.string().trim().min(1),
}).passthrough();

const StoredSiteSettingsSchema = z.object({
  key: z.literal("primary"),
  site: SiteSettingsSchema.shape.site,
  contact: SiteSettingsSchema.shape.contact,
  social: SiteSettingsSchema.shape.social,
  content: z.object({
    homepage: z.object({
      hero: z.object({
        media: z.object({
          primary: StoredHeroMediaSchema,
          secondary: StoredHeroMediaSchema,
        }).passthrough(),
      }).passthrough(),
    }).passthrough(),
  }).passthrough().optional(),
}).passthrough();

const SiteSettingsUpdateSchema = z.object({
  site: z.object({
    name: z.string().trim().min(1).max(120),
    displayName: z.string().trim().min(1).max(80),
    descriptor: z.string().trim().min(1).max(180),
    tagline: z.string().trim().min(1).max(180),
  }).strict(),
  contact: z.object({
    email: z.string().trim().toLowerCase().email(),
    phoneDisplay: z.string().trim().min(1).max(60),
    phoneE164: z.string().trim().regex(/^\d+$/),
    whatsappMessage: z.string().trim().min(1).max(500),
  }).strict(),
  social: z.object({
    instagramUrl: z.string().trim().url(),
    xUrl: z.string().trim().url(),
  }).strict(),
  homepageMedia: z.object({
    primary: HeroMediaInputSchema,
    secondary: HeroMediaInputSchema,
  }).strict(),
}).strict();

type HeroMediaReference = {
  campaignSlug?: string | null;
  imageUrl?: string | null;
  imagePublicId?: string | null;
  imageAsset?: z.infer<typeof SiteMediaAssetSchema> | null;
  imageAlt: string;
  label: string;
};

type CampaignImageLookup = {
  imageUrl: string | null;
  imagePublicId: string | null;
};

function errorResponse(message: string, status: number) {
  return NextResponse.json(
    { ok: false, error: message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

async function authorizeSettingsRequest(request: Request) {
  const session = await getAdminSession(request.headers);

  if (!session) {
    return {
      authorized: false as const,
      response: errorResponse("Authentication required.", 401),
    };
  }

  const roles = String(session.user.role ?? "")
    .split(",")
    .map((role) => role.trim());

  if (!roles.some((role) => role === "owner" || role === "admin")) {
    return {
      authorized: false as const,
      response: errorResponse(
        "Only owners and administrators can manage website settings.",
        403,
      ),
    };
  }

  return { authorized: true as const };
}

function validateSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return null;

  try {
    if (new URL(origin).origin !== new URL(request.url).origin) {
      return errorResponse("Cross-origin requests are not allowed.", 403);
    }
  } catch {
    return errorResponse("Invalid request origin.", 403);
  }

  return null;
}

async function getCampaignImageLookup(
  db: Awaited<ReturnType<typeof getDb>>,
  references: HeroMediaReference[],
) {
  const slugs = Array.from(new Set(
    references
      .map((reference) => reference.campaignSlug)
      .filter((slug): slug is string => Boolean(slug)),
  ));

  if (slugs.length === 0) return new Map<string, CampaignImageLookup>();

  const records = await db.collection("campaigns")
    .find(
      { slug: { $in: slugs }, status: "published" },
      { projection: { _id: 0, slug: 1, imageUrl: 1, imagePublicId: 1 } },
    )
    .toArray();

  return new Map<string, CampaignImageLookup>(
    records.map((record) => [
      String(record.slug),
      {
        imageUrl: typeof record.imageUrl === "string" ? record.imageUrl : null,
        imagePublicId: typeof record.imagePublicId === "string"
          ? record.imagePublicId
          : null,
      },
    ]),
  );
}

function presentHeroMedia(
  reference: HeroMediaReference,
  campaignImages: Map<string, CampaignImageLookup>,
) {
  const linkedCampaign = reference.campaignSlug
    ? campaignImages.get(reference.campaignSlug)
    : undefined;

  return {
    campaignSlug: reference.campaignSlug ?? null,
    imageUrl: reference.imageUrl ?? linkedCampaign?.imageUrl ?? null,
    imagePublicId: reference.imagePublicId ?? linkedCampaign?.imagePublicId ?? null,
    imageAsset: reference.imageAsset ?? null,
    imageAlt: reference.imageAlt,
    label: reference.label,
  };
}

async function persistHeroMedia(
  input: z.infer<typeof HeroMediaInputSchema>,
  current: HeroMediaReference,
  campaignImages: Map<string, CampaignImageLookup>,
) {
  if (!input.imageUrl) {
    if (input.imagePublicId || input.imageAsset) {
      throw new CloudinaryMediaVerificationError(
        "Image metadata is incomplete. Remove the image and save again, or upload a replacement.",
        400,
      );
    }

    return {
      campaignSlug: null,
      imageUrl: null,
      imagePublicId: null,
      imageAsset: null,
      imageAlt: input.imageAlt,
      label: input.label,
    };
  }

  if (input.imageAsset) {
    const verifiedAsset = await getVerifiedCloudinaryAsset(
      "site",
      input.imageAsset.publicId,
    );

    if (
      input.imageUrl !== verifiedAsset.secureUrl ||
      input.imagePublicId !== verifiedAsset.publicId
    ) {
      throw new CloudinaryMediaVerificationError(
        "The selected homepage image does not match its verified Cloudinary upload.",
        400,
      );
    }

    return {
      campaignSlug: null,
      imageUrl: verifiedAsset.secureUrl,
      imagePublicId: verifiedAsset.publicId,
      imageAsset: verifiedAsset,
      imageAlt: input.imageAlt,
      label: input.label,
    };
  }

  const currentLinkedCampaign = current.campaignSlug
    ? campaignImages.get(current.campaignSlug)
    : undefined;
  const currentImageUrl = current.imageUrl ?? currentLinkedCampaign?.imageUrl ?? null;
  const currentImagePublicId = current.imagePublicId
    ?? currentLinkedCampaign?.imagePublicId
    ?? null;

  const isUnchangedExistingImage =
    input.imageUrl === currentImageUrl &&
    input.imagePublicId === currentImagePublicId &&
    input.campaignSlug === (current.campaignSlug ?? null);

  if (isUnchangedExistingImage) {
    return {
      campaignSlug: current.campaignSlug ?? null,
      imageUrl: current.imageUrl ?? null,
      imagePublicId: current.imagePublicId ?? null,
      imageAsset: current.imageAsset ?? null,
      imageAlt: input.imageAlt,
      label: input.label,
    };
  }

  throw new CloudinaryMediaVerificationError(
    "Upload a replacement image with the image uploader. New image URLs cannot be entered manually.",
    400,
  );
}

export async function GET(request: Request) {
  try {
    const access = await authorizeSettingsRequest(request);
    if (!access.authorized) return access.response;

    const db = await getDb();
    const settingsRecord = await db.collection("site_settings").findOne(
      { key: "primary" },
      { projection: { _id: 0 } },
    );

    if (!settingsRecord) {
      return errorResponse("Primary website settings were not found.", 404);
    }

    const settings = StoredSiteSettingsSchema.parse(settingsRecord);
    if (!settings.content) {
      return errorResponse(
        "Website content has not been configured. Run the public-content migration first.",
        409,
      );
    }

    const media = settings.content.homepage.hero.media;
    const campaignImages = await getCampaignImageLookup(db, [
      media.primary,
      media.secondary,
    ]);

    return NextResponse.json({
      ok: true,
      data: {
        site: settings.site,
        contact: settings.contact,
        social: settings.social,
        homepageMedia: {
          primary: presentHeroMedia(media.primary, campaignImages),
          secondary: presentHeroMedia(media.secondary, campaignImages),
        },
      },
    }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error(
      "Website settings retrieval failed:",
      error instanceof Error ? error.message : error,
    );
    return errorResponse("Unable to retrieve website settings.", 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const originError = validateSameOrigin(request);
    if (originError) return originError;

    const access = await authorizeSettingsRequest(request);
    if (!access.authorized) return access.response;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return errorResponse("Request body must contain valid JSON.", 400);
    }

    const validation = SiteSettingsUpdateSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({
        ok: false,
        error: "Website settings are invalid.",
        issues: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }

    const db = await getDb();
    const collection = db.collection("site_settings");
    const settingsRecord = await collection.findOne(
      { key: "primary" },
      { projection: { _id: 0 } },
    );

    if (!settingsRecord) {
      return errorResponse("Primary website settings were not found.", 404);
    }

    const currentSettings = SiteSettingsSchema.parse(settingsRecord);
    if (!currentSettings.content) {
      return errorResponse("Website content has not been configured.", 409);
    }

    const currentMedia = currentSettings.content.homepage.hero.media;
    const input = validation.data;
    const campaignImages = await getCampaignImageLookup(db, [
      currentMedia.primary,
      currentMedia.secondary,
    ]);

    const savedPrimary = await persistHeroMedia(
      input.homepageMedia.primary,
      currentMedia.primary,
      campaignImages,
    );
    const savedSecondary = await persistHeroMedia(
      input.homepageMedia.secondary,
      currentMedia.secondary,
      campaignImages,
    );

    const updateResult = await collection.updateOne(
      { key: "primary" },
      {
        $set: {
          site: input.site,
          contact: input.contact,
          social: input.social,
          "content.homepage.hero.media.primary": savedPrimary,
          "content.homepage.hero.media.secondary": savedSecondary,
          updatedAt: new Date(),
        },
      },
    );

    if (updateResult.matchedCount !== 1) {
      return errorResponse("Primary website settings were not found.", 404);
    }

    invalidatePublicContent();

    return NextResponse.json({
      ok: true,
      data: {
        site: input.site,
        contact: input.contact,
        social: input.social,
        homepageMedia: {
          primary: {
            ...input.homepageMedia.primary,
            imageAsset: savedPrimary.imageAsset,
          },
          secondary: {
            ...input.homepageMedia.secondary,
            imageAsset: savedSecondary.imageAsset,
          },
        },
      },
      message: "Website settings were saved.",
    }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof CloudinaryMediaVerificationError) {
      return errorResponse(error.message, error.status);
    }

    console.error(
      "Website settings update failed:",
      error instanceof Error ? error.message : error,
    );
    return errorResponse("Unable to save website settings.", 500);
  }
}
