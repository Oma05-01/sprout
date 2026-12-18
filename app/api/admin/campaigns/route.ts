import { MongoServerError, type Document, type Filter } from "mongodb";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getDb } from "../../../../lib/mongodb";
import { invalidatePublicContent } from "../../../../lib/invalidate-public-content";
import {
  CampaignSchema,
  campaignCategories,
  campaignStatuses,
} from "../../../../lib/db/schemas";
import {
  authorizeCampaignRequest,
  hasCampaignPermission,
} from "../../../../lib/admin-api";
import {
  CloudinaryMediaVerificationError,
  getVerifiedCloudinaryAsset,
} from "../../../../lib/verify-cloudinary-asset";
import { verifyCampaignGalleryAssets } from "../../../../lib/verify-campaign-gallery";
import { normalizeCampaignTaxonomy } from "../../../../lib/campaign-taxonomy";

const CampaignWriteSchema = CampaignSchema.omit({
  createdAt: true,
  updatedAt: true,
}).extend({
  categoryIds: z.array(z.enum(campaignCategories)).min(1).max(3),
}).strict();

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function jsonError(message: string, status: number) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

export async function GET(request: Request) {
  try {
    const access = await authorizeCampaignRequest(request, "read");

    if (!access.authorized) {
      return access.response;
    }

    const url = new URL(request.url);
    const status = url.searchParams.get("status") ?? "all";
    const search = (url.searchParams.get("search") ?? "").trim();

    if (
      status !== "all" &&
      !campaignStatuses.includes(status as (typeof campaignStatuses)[number])
    ) {
      return jsonError("Invalid campaign status.", 400);
    }

    if (search.length > 100) {
      return jsonError("Search query is too long.", 400);
    }

    const requestedPage = Number(url.searchParams.get("page") ?? 1);
    const requestedLimit = Number(url.searchParams.get("limit") ?? 20);

    const page =
      Number.isInteger(requestedPage) && requestedPage > 0
        ? Math.min(requestedPage, 10_000)
        : 1;

    const limit =
      Number.isInteger(requestedLimit) && requestedLimit > 0
        ? Math.min(requestedLimit, 100)
        : 20;

    const filter: Filter<Document> = {};

    if (status !== "all") {
      filter.status = status;
    }

    if (search) {
      const expression = new RegExp(escapeRegex(search), "i");

      filter.$or = [
        { title: expression },
        { category: expression },
        { categoryIds: expression },
        { format: expression },
        { formats: expression },
        { location: expression },
        { locations: expression },
      ];
    }

    const db = await getDb();
    const collection = db.collection("campaigns");

    const [records, total] = await Promise.all([
      collection
        .find(filter, { projection: { _id: 0 } })
        .sort({ displayOrder: 1, updatedAt: -1, slug: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),
      collection.countDocuments(filter),
    ]);

    const campaigns = CampaignSchema.array().parse(records).map((campaign) => ({
      ...campaign,
      ...normalizeCampaignTaxonomy(campaign),
    }));

    return NextResponse.json({
      ok: true,
      data: {
        campaigns,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error(
      "Campaign listing failed:",
      error instanceof Error ? error.name : "Unknown error",
    );

    return jsonError("Unable to retrieve campaigns.", 500);
  }
}

export async function POST(request: Request) {
  try {
    const access = await authorizeCampaignRequest(request, "create");

    if (!access.authorized) {
      return access.response;
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return jsonError("Request body must contain valid JSON.", 400);
    }

    const validation = CampaignWriteSchema.safeParse(body);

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

    const campaign = validation.data;

    if (!campaign.imageAsset) {
      return jsonError(
        "New campaigns must use an image uploaded and verified through Sprout Studio.",
        400,
      );
    }

    const verifiedAsset = await getVerifiedCloudinaryAsset(
      "campaign",
      campaign.imageAsset.publicId,
    );

    if (
      campaign.imageUrl !== verifiedAsset.secureUrl ||
      campaign.imagePublicId !== verifiedAsset.publicId
    ) {
      return jsonError(
        "Campaign image details do not match the verified Cloudinary asset.",
        400,
      );
    }

    const verifiedGallery = await verifyCampaignGalleryAssets(
      campaign.gallery,
    );

    if (
      campaign.status !== "draft" &&
      !hasCampaignPermission(access.session.user.role, "publish")
    ) {
      return jsonError(
        "You can create drafts, but you cannot publish campaigns.",
        403,
      );
    }

    const now = new Date();
    const taxonomy = normalizeCampaignTaxonomy(campaign);
    const document = {
      ...campaign,
      ...taxonomy,
      imageAsset: verifiedAsset,
      gallery: verifiedGallery,
      createdAt: now,
      updatedAt: now,
    };

    const db = await getDb();
    await db.collection("campaigns").insertOne(document);

    // Any successful campaign creation invalidates the public content cache.
    invalidatePublicContent();

    return NextResponse.json(
      { ok: true, data: document },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof CloudinaryMediaVerificationError) {
      return jsonError(error.message, error.status);
    }

    if (error instanceof MongoServerError && error.code === 11000) {
      return jsonError("A campaign with this slug already exists.", 409);
    }

    console.error(
      "Campaign creation failed:",
      error instanceof Error ? error.name : "Unknown error",
    );

    return jsonError("Unable to create campaign.", 500);
  }
}
