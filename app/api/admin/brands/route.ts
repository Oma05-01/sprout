import { z } from "zod";
import { NextResponse } from "next/server";

import { getAdminSession } from "../../../../lib/admin-session";
import { invalidatePublicContent } from "../../../../lib/invalidate-public-content";
import { getDb } from "../../../../lib/mongodb";
import { BrandSchema } from "../../../../lib/db/schemas";
import { BrandMediaAssetSchema } from "../../../../lib/db/media-schema";
import {
  CloudinaryMediaVerificationError,
  getVerifiedCloudinaryAsset,
} from "../../../../lib/verify-cloudinary-asset";

const BrandLogoUpdateSchema = z.object({
  slug: z.string().trim().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  logoUrl: z.string().trim().url().nullable(),
  logoPublicId: z.string().trim().min(1).max(255).nullable(),
  logoAsset: BrandMediaAssetSchema.nullable(),
}).strict().superRefine((data, context) => {
  if ((data.logoUrl === null) !== (data.logoPublicId === null)) {
    context.addIssue({
      code: "custom",
      path: ["logoPublicId"],
      message: "The logo URL and public ID must both be set or both be empty.",
    });
  }

  if (
    data.logoAsset &&
    (data.logoUrl !== data.logoAsset.secureUrl ||
      data.logoPublicId !== data.logoAsset.publicId)
  ) {
    context.addIssue({
      code: "custom",
      path: ["logoAsset"],
      message: "The logo URL and public ID must match the uploaded asset.",
    });
  }
});

function errorResponse(message: string, status: number) {
  return NextResponse.json(
    { ok: false, error: message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

async function authorizeBrandManager(request: Request) {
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

  if (!roles.some((role) => ["owner", "admin", "editor"].includes(role))) {
    return {
      authorized: false as const,
      response: errorResponse("You cannot manage brand logos.", 403),
    };
  }

  return { authorized: true as const };
}

export async function GET(request: Request) {
  try {
    const access = await authorizeBrandManager(request);
    if (!access.authorized) return access.response;

    const db = await getDb();
    const records = await db.collection("brands")
      .find({}, { projection: { _id: 0 } })
      .sort({ displayOrder: 1, name: 1 })
      .toArray();

    const brands = BrandSchema.array()
      .parse(records)
      .filter((brand) => brand.slug !== "betpawa")
      .map((brand) => ({
      slug: brand.slug,
      name: brand.name,
      logoUrl: brand.logoUrl,
      logoPublicId: brand.logoPublicId,
      logoAsset: brand.logoAsset ?? null,
      websiteUrl: brand.websiteUrl,
      status: brand.status,
      displayOrder: brand.displayOrder,
    }));

    return NextResponse.json({ ok: true, data: brands }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error(
      "Brand list retrieval failed:",
      error instanceof Error ? error.name : "Unknown error",
    );

    return errorResponse("Unable to retrieve brand records.", 500);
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

    const access = await authorizeBrandManager(request);
    if (!access.authorized) return access.response;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return errorResponse("Request body must contain valid JSON.", 400);
    }

    const validation = BrandLogoUpdateSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({
        ok: false,
        error: "Brand logo details are invalid.",
        issues: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      }, { status: 400 });
    }

    const input = validation.data;

    // This portfolio entry is intentionally represented as plain text.
    if (input.slug === "betpawa") {
      return errorResponse("This brand entry is maintained as a text-only wordmark.", 403);
    }

    const db = await getDb();
    const brands = db.collection("brands");
    const record = await brands.findOne(
      { slug: input.slug },
      { projection: { _id: 0 } },
    );

    if (!record) {
      return errorResponse("Brand record was not found.", 404);
    }

    const current = BrandSchema.parse(record);
    let verifiedAsset = current.logoAsset ?? null;
    const sameLogoReference =
      input.logoUrl === current.logoUrl &&
      input.logoPublicId === current.logoPublicId;

    if (input.logoAsset) {
      const serverAsset = await getVerifiedCloudinaryAsset(
        "brand",
        input.logoAsset.publicId,
      );

      if (
        input.logoUrl !== serverAsset.secureUrl ||
        input.logoPublicId !== serverAsset.publicId
      ) {
        return errorResponse(
          "Brand logo details do not match the verified Cloudinary asset.",
          400,
        );
      }

      verifiedAsset = serverAsset;
    } else if (input.logoUrl === null && input.logoPublicId === null) {
      verifiedAsset = null;
    } else if (!sameLogoReference) {
      return errorResponse(
        "Changing a brand logo requires a verified Cloudinary upload.",
        400,
      );
    }

    const update = await brands.updateOne(
      { slug: input.slug },
      {
        $set: {
          logoUrl: input.logoUrl,
          logoPublicId: input.logoPublicId,
          logoAsset: verifiedAsset,
          updatedAt: new Date(),
        },
      },
    );

    if (update.matchedCount !== 1) {
      return errorResponse("Brand record was not found.", 404);
    }

    invalidatePublicContent();

    return NextResponse.json({
      ok: true,
      data: {
        slug: input.slug,
        logoUrl: input.logoUrl,
        logoPublicId: input.logoPublicId,
        logoAsset: verifiedAsset,
      },
      message: "Brand logo was saved.",
    }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof CloudinaryMediaVerificationError) {
      return errorResponse(error.message, error.status);
    }

    console.error(
      "Brand logo update failed:",
      error instanceof Error ? error.name : "Unknown error",
    );

    return errorResponse("Unable to save brand logo.", 500);
  }
}
