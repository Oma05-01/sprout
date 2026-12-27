import { z } from "zod";
import { NextResponse } from "next/server";

import { getAdminSession } from "../../../../lib/admin-session";
import { invalidatePublicContent } from "../../../../lib/invalidate-public-content";
import { getDb } from "../../../../lib/mongodb";
import { SiteSettingsSchema } from "../../../../lib/db/schemas";
import { FounderMediaAssetSchema } from "../../../../lib/db/media-schema";
import {
  CloudinaryMediaVerificationError,
  getVerifiedCloudinaryAsset,
} from "../../../../lib/verify-cloudinary-asset";

const FounderPortraitImageUpdateSchema = z.object({
  imageUrl: z.string().trim().min(1),
  imagePublicId: z.string().trim().min(1).max(255).nullable(),
  imageAsset: FounderMediaAssetSchema.nullable(),
  imageAlt: z.string().trim().min(1).max(240),
}).strict();

const FounderPortraitUpdateSchema = z.object({
  images: z.array(FounderPortraitImageUpdateSchema).max(12),
}).strict();

const LEGACY_FOUNDER_ALT = "Portrait of the Sprout PR founder";

function errorResponse(message: string, status: number) {
  return NextResponse.json(
    { ok: false, error: message },
    { status },
  );
}

async function authorizeFounderManager(request: Request) {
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
        "Only owners and administrators can manage the founder portrait.",
        403,
      ),
    };
  }

  return { authorized: true as const };
}

type FounderPortraitImageRecord = {
  imageUrl: string;
  imagePublicId: string | null;
  imageAsset?: z.infer<typeof FounderMediaAssetSchema> | null;
  imageAlt: string;
};

function getCurrentPortraitImages(portrait: {
  imageUrl: string | null;
  imagePublicId: string | null;
  imageAsset?: z.infer<typeof FounderMediaAssetSchema> | null;
  imageAlt: string;
  images?: FounderPortraitImageRecord[];
}): FounderPortraitImageRecord[] {
  if (portrait.images) return portrait.images;

  if (!portrait.imageUrl) return [];

  return [{
    imageUrl: portrait.imageUrl,
    imagePublicId: portrait.imagePublicId,
    imageAsset: portrait.imageAsset ?? null,
    imageAlt: portrait.imageAlt,
  }];
}

export async function GET(request: Request) {
  try {
    const access = await authorizeFounderManager(request);

    if (!access.authorized) return access.response;

    const db = await getDb();
    const settingsRecord = await db.collection("site_settings").findOne(
      { key: "primary" },
      { projection: { _id: 0 } },
    );

    if (!settingsRecord) {
      return errorResponse("Primary site settings were not found.", 404);
    }

    const settings = SiteSettingsSchema.parse(settingsRecord);
    const portrait = settings.content?.about.founder.portrait;

    if (!portrait) {
      return errorResponse(
        "Founder portrait settings are not available. Run the public-content migration first.",
        409,
      );
    }

    const images = getCurrentPortraitImages(portrait);

    return NextResponse.json({
      ok: true,
      data: {
        images: images.map((image) => ({
          imageUrl: image.imageUrl,
          imagePublicId: image.imagePublicId,
          imageAsset: image.imageAsset ?? null,
          imageAlt: image.imageAlt,
        })),
      },
    }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error(
      "Founder portrait retrieval failed:",
      error instanceof Error ? error.name : "Unknown error",
    );

    return errorResponse("Unable to retrieve founder portrait settings.", 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const origin = request.headers.get("origin");

    if (origin) {
      try {
        if (new URL(origin).origin !== new URL(request.url).origin) {
          return errorResponse("Cross-origin requests are not allowed.", 403);
        }
      } catch {
        return errorResponse("Invalid request origin.", 403);
      }
    }

    const access = await authorizeFounderManager(request);

    if (!access.authorized) return access.response;

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return errorResponse("Request body must contain valid JSON.", 400);
    }

    const validation = FounderPortraitUpdateSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({
        ok: false,
        error: "Founder portrait details are invalid.",
        issues: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      }, { status: 400 });
    }

    const db = await getDb();
    const settingsRecord = await db.collection("site_settings").findOne(
      { key: "primary" },
      { projection: { _id: 0 } },
    );

    if (!settingsRecord) {
      return errorResponse("Primary site settings were not found.", 404);
    }

    const settings = SiteSettingsSchema.parse(settingsRecord);
    const currentPortrait = settings.content?.about.founder.portrait;

    if (!currentPortrait) {
      return errorResponse("Founder portrait settings are not available.", 409);
    }

    const currentImages = getCurrentPortraitImages(currentPortrait);
    const verifiedImages: Array<z.infer<typeof FounderPortraitImageUpdateSchema>> = [];

    for (const [index, image] of validation.data.images.entries()) {
      if (image.imageAsset) {
        const serverAsset = await getVerifiedCloudinaryAsset(
          "founder",
          image.imageAsset.publicId,
        );

        if (
          image.imageUrl !== serverAsset.secureUrl ||
          image.imagePublicId !== serverAsset.publicId
        ) {
          return errorResponse(
            `Founder photo ${index + 1} does not match its verified Cloudinary asset.`,
            400,
          );
        }

        verifiedImages.push({
          ...image,
          imageAsset: serverAsset,
        });
        continue;
      }

      const isUnchangedExistingImage = currentImages.some(
        (current) =>
          image.imageUrl === current.imageUrl &&
          image.imagePublicId === current.imagePublicId,
      );

      if (!isUnchangedExistingImage) {
        return errorResponse(
          `Founder photo ${index + 1} must be uploaded and verified with Cloudinary.`,
          400,
        );
      }

      const existingImage = currentImages.find(
        (current) =>
          image.imageUrl === current.imageUrl &&
          image.imagePublicId === current.imagePublicId,
      );

      verifiedImages.push({
        ...image,
        imageAsset: existingImage?.imageAsset ?? null,
      });
    }

    const firstImage = verifiedImages[0] ?? null;
    const savedImages = verifiedImages.map((image) => ({
      ...image,
      imageAsset: image.imageAsset ?? null,
    }));

    const result = await db.collection("site_settings").updateOne(
      { key: "primary" },
      {
        $set: {
          "content.about.founder.portrait.images": savedImages,
          "content.about.founder.portrait.imageUrl": firstImage?.imageUrl ?? null,
          "content.about.founder.portrait.imagePublicId": firstImage?.imagePublicId ?? null,
          "content.about.founder.portrait.imageAsset": firstImage?.imageAsset ?? null,
          "content.about.founder.portrait.imageAlt":
            firstImage?.imageAlt ?? currentPortrait.imageAlt ?? LEGACY_FOUNDER_ALT,
          updatedAt: new Date(),
        },
      },
    );

    if (result.matchedCount !== 1) {
      return errorResponse("Primary site settings were not found.", 404);
    }

    invalidatePublicContent();

    return NextResponse.json({
      ok: true,
      data: {
        images: savedImages,
      },
      message: "Founder portrait settings were saved.",
    }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof CloudinaryMediaVerificationError) {
      return errorResponse(error.message, error.status);
    }

    console.error(
      "Founder portrait update failed:",
      error instanceof Error ? error.name : "Unknown error",
    );

    return errorResponse("Unable to save founder portrait settings.", 500);
  }
}
