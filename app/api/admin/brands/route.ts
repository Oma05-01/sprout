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

const slugSchema = z
  .string()
  .trim()
  .min(1, "Enter a brand slug.")
  .max(100, "The slug must be 100 characters or fewer.")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens only.");

const websiteUrlSchema = z
  .string()
  .trim()
  .url("Enter a valid website URL, including https://.")
  .max(2048)
  .nullable()
  .refine((value) => {
    if (value === null) return true;
    try {
      return ["http:", "https:"].includes(new URL(value).protocol);
    } catch {
      return false;
    }
  }, "Website URLs must use HTTP or HTTPS.");

const BrandCreateSchema = z.object({
  name: z.string().trim().min(1, "Enter a brand name.").max(120),
  slug: slugSchema,
  websiteUrl: websiteUrlSchema,
}).strict();

const BrandDetailsUpdateSchema = z.object({
  currentSlug: slugSchema,
  name: z.string().trim().min(1, "Enter a brand name.").max(120),
  slug: slugSchema,
  websiteUrl: websiteUrlSchema,
  status: z.enum(["draft", "published", "archived"]),
}).strict();

const BrandLogoUpdateSchema = z.object({
  slug: slugSchema,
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

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error &&
    (error as { code?: unknown }).code === 11000;
}

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;

  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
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
      response: errorResponse("You cannot manage brand records.", 403),
    };
  }

  return { authorized: true as const };
}

async function readJson(request: Request): Promise<unknown | Response> {
  try {
    return await request.json();
  } catch {
    return errorResponse("Request body must contain valid JSON.", 400);
  }
}

function validationError(message: string, issues: z.ZodIssue[]) {
  return NextResponse.json({
    ok: false,
    error: message,
    issues: issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })),
  }, { status: 400, headers: { "Cache-Control": "no-store" } });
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

/** Create a new brand record. New records are deliberately private drafts. */
export async function POST(request: Request) {
  try {
    if (!isSameOrigin(request)) {
      return errorResponse("Cross-origin requests are not allowed.", 403);
    }

    const access = await authorizeBrandManager(request);
    if (!access.authorized) return access.response;

    const body = await readJson(request);
    if (body instanceof Response) return body;

    const validation = BrandCreateSchema.safeParse(body);
    if (!validation.success) {
      return validationError("Brand details are invalid.", validation.error.issues);
    }

    const input = validation.data;
    if (input.slug === "betpawa") {
      return errorResponse("This slug is reserved for the text-only betPawa entry.", 409);
    }

    const db = await getDb();
    const brands = db.collection("brands");
    const existing = await brands.findOne({ slug: input.slug }, {
      projection: { _id: 1 },
    });

    if (existing) {
      return errorResponse("That brand slug is already in use. Choose another one.", 409);
    }

    const lastBrand = await brands.findOne({}, {
      projection: { _id: 0, displayOrder: 1 },
      sort: { displayOrder: -1 },
    });
    const displayOrder = typeof lastBrand?.displayOrder === "number"
      ? lastBrand.displayOrder + 1
      : 0;
    const now = new Date();

    const record = BrandSchema.parse({
      slug: input.slug,
      name: input.name,
      logoUrl: null,
      logoPublicId: null,
      logoAsset: null,
      websiteUrl: input.websiteUrl,
      status: "draft",
      displayOrder,
      createdAt: now,
      updatedAt: now,
    });

    await brands.insertOne(record);
    invalidatePublicContent();

    return NextResponse.json({
      ok: true,
      data: {
        slug: record.slug,
        name: record.name,
        logoUrl: record.logoUrl,
        logoPublicId: record.logoPublicId,
        logoAsset: record.logoAsset ?? null,
        websiteUrl: record.websiteUrl,
        status: record.status,
        displayOrder: record.displayOrder,
      },
      message: "Brand created as a draft. Add its logo and review it before publishing.",
    }, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return errorResponse("That brand slug is already in use. Choose another one.", 409);
    }

    console.error(
      "Brand creation failed:",
      error instanceof Error ? error.name : "Unknown error",
    );

    return errorResponse("Unable to create this brand.", 500);
  }
}

/** Update a brand's editable identity fields without changing its logo. */
export async function PUT(request: Request) {
  try {
    if (!isSameOrigin(request)) {
      return errorResponse("Cross-origin requests are not allowed.", 403);
    }

    const access = await authorizeBrandManager(request);
    if (!access.authorized) return access.response;

    const body = await readJson(request);
    if (body instanceof Response) return body;

    const validation = BrandDetailsUpdateSchema.safeParse(body);
    if (!validation.success) {
      return validationError("Brand details are invalid.", validation.error.issues);
    }

    const input = validation.data;
    if (input.currentSlug === "betpawa" || input.slug === "betpawa") {
      return errorResponse("The betPawa text-only entry cannot be edited here.", 403);
    }

    const db = await getDb();
    const brands = db.collection("brands");
    const current = await brands.findOne({ slug: input.currentSlug }, {
      projection: { _id: 0, slug: 1 },
    });

    if (!current) {
      return errorResponse("Brand record was not found.", 404);
    }

    if (input.slug !== input.currentSlug) {
      const duplicate = await brands.findOne({ slug: input.slug }, {
        projection: { _id: 1 },
      });
      if (duplicate) {
        return errorResponse("That brand slug is already in use. Choose another one.", 409);
      }
    }

    const update = await brands.updateOne(
      { slug: input.currentSlug },
      {
        $set: {
          name: input.name,
          slug: input.slug,
          websiteUrl: input.websiteUrl,
          status: input.status,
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
        currentSlug: input.currentSlug,
        slug: input.slug,
        name: input.name,
        websiteUrl: input.websiteUrl,
        status: input.status,
      },
      message: "Brand details saved.",
    }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return errorResponse("That brand slug is already in use. Choose another one.", 409);
    }

    console.error(
      "Brand details update failed:",
      error instanceof Error ? error.name : "Unknown error",
    );

    return errorResponse("Unable to save brand details.", 500);
  }
}

/** Save a verified Cloudinary logo on an existing brand. */
export async function PATCH(request: Request) {
  try {
    if (!isSameOrigin(request)) {
      return errorResponse("Cross-origin requests are not allowed.", 403);
    }

    const access = await authorizeBrandManager(request);
    if (!access.authorized) return access.response;

    const body = await readJson(request);
    if (body instanceof Response) return body;

    const validation = BrandLogoUpdateSchema.safeParse(body);
    if (!validation.success) {
      return validationError("Brand logo details are invalid.", validation.error.issues);
    }

    const input = validation.data;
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
