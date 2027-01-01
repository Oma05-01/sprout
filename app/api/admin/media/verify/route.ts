import { z } from "zod";
import { NextResponse } from "next/server";

import { getAdminSession } from "../../../../../lib/admin-session";
import { getVerifiedCloudinaryAsset, CloudinaryMediaVerificationError } from "../../../../../lib/verify-cloudinary-asset";

const VerifyRequestSchema = z.object({
  purpose: z.enum(["campaign", "brand", "founder", "site"]),
  publicId: z
    .string()
    .min(1)
    .max(255)
    .regex(/^[A-Za-z0-9/_-]+$/),
}).strict();

function errorResponse(message: string, status: number) {
  return NextResponse.json(
    { ok: false, error: message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function canManagePurpose(roleValue: unknown, purpose: string) {
  const roles = String(roleValue ?? "")
    .split(",")
    .map((role) => role.trim());

  const privileged = roles.some(
    (role) => role === "owner" || role === "admin",
  );

  if (purpose === "founder" || purpose === "site") return privileged;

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

    const validation = VerifyRequestSchema.safeParse(body);

    if (!validation.success) {
      return errorResponse("Invalid asset verification request.", 400);
    }

    const { purpose, publicId } = validation.data;

    if (!canManagePurpose(session.user.role, purpose)) {
      return errorResponse("You cannot manage this media category.", 403);
    }

    const asset = await getVerifiedCloudinaryAsset(
      purpose,
      publicId,
      { requireRecent: true },
    );

    return NextResponse.json({
      ok: true,
      data: asset,
    }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof CloudinaryMediaVerificationError) {
      return errorResponse(error.message, error.status);
    }

    console.error(
      "Cloudinary asset verification failed:",
      error instanceof Error ? error.name : "Unknown error",
    );

    return errorResponse(
      "Unable to verify the uploaded image.",
      502,
    );
  }
}
