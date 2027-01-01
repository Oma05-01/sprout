
import { z } from "zod";
import { NextResponse } from "next/server";

import { getAdminSession } from "../../../../../lib/admin-session";
import { getCloudinaryConfig } from "../../../../../lib/cloudinary";
import { MEDIA_POLICIES } from "../../../../../lib/media-constants";

const SignatureRequestSchema = z.object({
  purpose: z.enum(["campaign", "brand", "founder", "site"]),
  contentType: z.string().min(1).max(100),
  sizeBytes: z.number().int().positive(),
}).strict();

function errorResponse(message: string, status: number) {
  return NextResponse.json(
    { ok: false, error: message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function canUploadForPurpose(roleValue: unknown, purpose: string) {
  const roles = String(roleValue ?? "")
    .split(",")
    .map((role) => role.trim());

  const isOwnerOrAdmin = roles.some(
    (role) => role === "owner" || role === "admin",
  );

  if (purpose === "founder" || purpose === "site") {
    return isOwnerOrAdmin;
  }

  return roles.some(
    (role) =>
      role === "owner" ||
      role === "admin" ||
      role === "editor",
  );
}

export async function POST(request: Request) {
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

    const session = await getAdminSession(request.headers);

    if (!session) {
      return errorResponse("Authentication required.", 401);
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return errorResponse("Request body must contain valid JSON.", 400);
    }

    const validation = SignatureRequestSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          ok: false,
          error: "Invalid upload request.",
          issues: validation.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 },
      );
    }

    const input = validation.data;
    const policy = MEDIA_POLICIES[input.purpose];

    if (!canUploadForPurpose(session.user.role, input.purpose)) {
      return errorResponse(
        "Your account cannot upload media for this section.",
        403,
      );
    }

    if (
      !policy.allowedMimeTypes.some(
        (mimeType) => mimeType === input.contentType,
      )
    ) {
      return errorResponse(
        "This image format is not supported for this upload.",
        415,
      );
    }

    if (input.sizeBytes > policy.maxBytes) {
      return errorResponse(
        `Image exceeds the ${Math.round(policy.maxBytes / 1024 / 1024)} MB limit.`,
        413,
      );
    }

    const {
      cloudinary,
      cloudName,
      apiKey,
      apiSecret,
      uploadPreset,
    } = getCloudinaryConfig();

    const timestamp = Math.floor(Date.now() / 1000);

    // Only server-controlled, explicitly permitted parameters are signed.
    const paramsToSign = {
      asset_folder: policy.assetFolder,
      allowed_formats: policy.allowedFormats.join(","),
      tags: `sprout-pr,${input.purpose}`,
      timestamp,
      upload_preset: uploadPreset,
      overwrite: "false",
    };

    const signature = cloudinary.utils.api_sign_request(
      paramsToSign,
      apiSecret,
    );

    return NextResponse.json({
      ok: true,
      data: {
        cloudName,
        apiKey,
        timestamp,
        signature,
        uploadPreset,
        assetFolder: policy.assetFolder,
        allowedFormats: policy.allowedFormats,
        allowedMimeTypes: policy.allowedMimeTypes,
        maxBytes: policy.maxBytes,
        tags: paramsToSign.tags,
        overwrite: paramsToSign.overwrite,
        uploadUrl:
          `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      },
    }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error(
      "Cloudinary signature generation failed:",
      error instanceof Error ? error.name : "Unknown error",
    );

    return errorResponse(
      "Unable to authorise this image upload.",
      503,
    );
  }
}
