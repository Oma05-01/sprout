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

const FounderPortraitUpdateSchema = z.object({
  imageUrl: z.string().trim().min(1).nullable(),
  imagePublicId: z.string().trim().min(1).max(255).nullable(),
  imageAsset: FounderMediaAssetSchema.nullable(),
  imageAlt: z.string().trim().min(1).max(240),
}).strict().superRefine((data, context) => {
  if ((data.imageUrl === null) !== (data.imagePublicId === null)) {
    context.addIssue({
      code: "custom",
      path: ["imagePublicId"],
      message: "The image URL and public ID must both be set or both be empty.",
    });
  }

  if (
    data.imageAsset &&
    (data.imageUrl !== data.imageAsset.secureUrl ||
      data.imagePublicId !== data.imageAsset.publicId)
  ) {
    context.addIssue({
      code: "custom",
      path: ["imageAsset"],
      message: "The image URL and public ID must match the uploaded asset.",
    });
  }
});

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

    return NextResponse.json({
      ok: true,
      data: {
        imageUrl: portrait.imageUrl,
        imagePublicId: portrait.imagePublicId,
        imageAsset: portrait.imageAsset ?? null,
        imageAlt: portrait.imageAlt,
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

    const portrait = validation.data;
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

    let verifiedAsset = currentPortrait.imageAsset ?? null;
    const sameImageReference =
      portrait.imageUrl === currentPortrait.imageUrl &&
      portrait.imagePublicId === currentPortrait.imagePublicId;

    if (portrait.imageAsset) {
      const serverAsset = await getVerifiedCloudinaryAsset(
        "founder",
        portrait.imageAsset.publicId,
      );

      if (
        portrait.imageUrl !== serverAsset.secureUrl ||
        portrait.imagePublicId !== serverAsset.publicId
      ) {
        return errorResponse(
          "Founder image details do not match the verified Cloudinary asset.",
          400,
        );
      }

      verifiedAsset = serverAsset;
    } else if (portrait.imageUrl === null && portrait.imagePublicId === null) {
      verifiedAsset = null;
    } else if (!sameImageReference) {
      return errorResponse(
        "Changing the founder image requires a verified Cloudinary upload.",
        400,
      );
    }

    const savedPortrait = {
      ...portrait,
      imageAsset: verifiedAsset,
    };

    const result = await db.collection("site_settings").updateOne(
      { key: "primary" },
      {
        $set: {
          "content.about.founder.portrait.imageUrl": savedPortrait.imageUrl,
          "content.about.founder.portrait.imagePublicId": savedPortrait.imagePublicId,
          "content.about.founder.portrait.imageAsset": savedPortrait.imageAsset,
          "content.about.founder.portrait.imageAlt": savedPortrait.imageAlt,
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
      data: savedPortrait,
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
