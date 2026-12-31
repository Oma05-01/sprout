import { NextResponse } from "next/server";
import { z } from "zod";

import { getDb } from "../../../../../lib/mongodb";
import { CampaignSchema, campaignCategories } from "../../../../../lib/db/schemas";
import { invalidatePublicContent } from "../../../../../lib/invalidate-public-content";
import {
  authorizeCampaignRequest,
  hasCampaignPermission,
} from "../../../../../lib/admin-api";
import {
  CloudinaryMediaVerificationError,
  getVerifiedCloudinaryAsset,
} from "../../../../../lib/verify-cloudinary-asset";
import { verifyCampaignGalleryAssets } from "../../../../../lib/verify-campaign-gallery";
import { normalizeCampaignTaxonomy } from "../../../../../lib/campaign-taxonomy";

const CampaignUpdateSchema = CampaignSchema.omit({
  slug: true,
  createdAt: true,
  updatedAt: true,
}).partial().extend({
  categoryIds: z.array(z.enum(campaignCategories)).min(1).max(7).optional(),
}).strict();

type RouteContext = {
  params: Promise<{ slug: string }>;
};

function errorResponse(message: string, status: number) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const access = await authorizeCampaignRequest(request, "update");

    if (!access.authorized) {
      return access.response;
    }

    const { slug } = await context.params;

    if (!slug) {
      return errorResponse("Campaign slug is required.", 400);
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return errorResponse("Request body must contain valid JSON.", 400);
    }

    const validation = CampaignUpdateSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          ok: false,
          error: "Campaign details are invalid.",
          issues: validation.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 },
      );
    }

    const changes = validation.data;

    if (Object.keys(changes).length === 0) {
      return errorResponse("No campaign changes were provided.", 400);
    }

    const db = await getDb();
    const collection = db.collection("campaigns");

    const existing = await collection.findOne(
      { slug },
      { projection: { _id: 0 } },
    );

    if (!existing) {
      return errorResponse("Campaign not found.", 404);
    }

    const nextImageUrl = changes.imageUrl ?? String(existing.imageUrl ?? "");
    const nextImagePublicId =
      changes.imagePublicId === undefined
        ? (existing.imagePublicId as string | null)
        : changes.imagePublicId;
    const imageReferenceChanged =
      nextImageUrl !== existing.imageUrl ||
      nextImagePublicId !== (existing.imagePublicId ?? null);

    if (changes.imageAsset) {
      const verifiedAsset = await getVerifiedCloudinaryAsset(
        "campaign",
        changes.imageAsset.publicId,
      );

      if (
        nextImageUrl !== verifiedAsset.secureUrl ||
        nextImagePublicId !== verifiedAsset.publicId
      ) {
        return errorResponse(
          "Campaign image details do not match the verified Cloudinary asset.",
          400,
        );
      }

      changes.imageAsset = verifiedAsset;
    } else if (imageReferenceChanged) {
      return errorResponse(
        "Campaign image changes must use an image uploaded and verified through Sprout Studio.",
        400,
      );
    } else if (changes.imageAsset === null && existing.imageAsset) {
      // Preserve verified metadata when an older client omits it while
      // leaving the actual image reference unchanged.
      delete changes.imageAsset;
    }

    if (changes.gallery !== undefined) {
      changes.gallery = await verifyCampaignGalleryAssets(changes.gallery);
    }

    if (changes.category !== undefined && changes.categoryIds === undefined) {
      return errorResponse(
        "Update campaign categories using categoryIds.",
        400,
      );
    }

    if (changes.categoryIds !== undefined) {
      const taxonomy = normalizeCampaignTaxonomy({
        slug,
        title: changes.title ?? String(existing.title ?? ""),
        categoryIds: changes.categoryIds,
        format: changes.format ?? String(existing.format ?? ""),
        formats: changes.formats ?? (Array.isArray(existing.formats) ? existing.formats as string[] : undefined),
        location: changes.location ?? String(existing.location ?? ""),
        locations: changes.locations ?? (Array.isArray(existing.locations) ? existing.locations as string[] : undefined),
      });
      changes.categoryIds = taxonomy.categoryIds;
      changes.categoryId = taxonomy.categoryId;
      changes.category = taxonomy.category;
    }

    if (changes.formats !== undefined) {
      const taxonomy = normalizeCampaignTaxonomy({
        format: changes.format ?? String(existing.format ?? ""),
        formats: changes.formats,
      });
      changes.formats = taxonomy.formats;
      changes.format = taxonomy.format;
    }

    if (changes.locations !== undefined) {
      const taxonomy = normalizeCampaignTaxonomy({
        location: changes.location ?? String(existing.location ?? ""),
        locations: changes.locations,
      });
      changes.locations = taxonomy.locations;
      changes.location = taxonomy.location;
    }

    if (
      changes.status !== undefined &&
      changes.status !== existing.status &&
      !hasCampaignPermission(access.session.user.role, "publish")
    ) {
      return errorResponse(
        "You do not have permission to change campaign publication status.",
        403,
      );
    }

    const result = await collection.updateOne(
      { slug },
      { $set: { ...changes, updatedAt: new Date() } },
    );

    if (result.matchedCount !== 1) {
      return errorResponse("Campaign no longer exists.", 404);
    }

    // Details and publication status both affect public output or ordering.
    invalidatePublicContent();

    const updated = await collection.findOne(
      { slug },
      { projection: { _id: 0 } },
    );

    const campaign = CampaignSchema.parse(updated);
    const normalizedCampaign = {
      ...campaign,
      ...normalizeCampaignTaxonomy(campaign),
    };

    return NextResponse.json({ ok: true, data: normalizedCampaign });
  } catch (error) {
    if (error instanceof CloudinaryMediaVerificationError) {
      return errorResponse(error.message, error.status);
    }

    console.error(
      "Campaign update failed:",
      error instanceof Error ? error.name : "Unknown error",
    );

    return errorResponse("Unable to update campaign.", 500);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const access = await authorizeCampaignRequest(request, "delete");

    if (!access.authorized) {
      return access.response;
    }

    const { slug } = await context.params;

    if (!slug) {
      return errorResponse("Campaign slug is required.", 400);
    }

    const db = await getDb();
    const collection = db.collection("campaigns");

    // Permanent deletion is deliberately restricted to archived campaigns.
    const result = await collection.deleteOne({
      slug,
      status: "archived",
    });

    if (result.deletedCount === 0) {
      const exists = await collection.findOne(
        { slug },
        { projection: { _id: 0, status: 1 } },
      );

      if (!exists) {
        return errorResponse("Campaign not found.", 404);
      }

      return errorResponse(
        "Archive this campaign before permanently deleting it.",
        409,
      );
    }

    invalidatePublicContent();

    return NextResponse.json({
      ok: true,
      message: "Campaign permanently deleted.",
      slug,
    });
  } catch (error) {
    console.error(
      "Campaign deletion failed:",
      error instanceof Error ? error.name : "Unknown error",
    );

    return errorResponse("Unable to delete campaign.", 500);
  }
}
