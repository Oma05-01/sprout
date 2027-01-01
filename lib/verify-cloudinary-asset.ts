import "server-only";

import { CloudinaryMediaAssetSchema, type CloudinaryMediaAsset } from "./db/media-schema";
import { getCloudinaryConfig } from "./cloudinary";
import { MEDIA_POLICIES } from "./media-constants";

export type ManagedMediaPurpose = "campaign" | "brand" | "founder" | "site";
export type VerifiedCloudinaryMediaAsset<Purpose extends ManagedMediaPurpose> =
  Omit<CloudinaryMediaAsset, "purpose"> & { purpose: Purpose };

interface CloudinaryResource {
  public_id: string;
  asset_folder?: string;
  secure_url: string;
  format: string;
  bytes: number;
  width: number;
  height: number;
  resource_type: string;
  type: string;
  created_at: string;
  tags?: string[];
}

export class CloudinaryMediaVerificationError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "CloudinaryMediaVerificationError";
    this.status = status;
  }
}

export async function getVerifiedCloudinaryAsset<
  Purpose extends ManagedMediaPurpose,
>(
  purpose: Purpose,
  publicId: string,
  options: { requireRecent?: boolean } = {},
) {
  const policy = MEDIA_POLICIES[purpose];
  const { cloudinary, cloudName } = getCloudinaryConfig();

  let resource: CloudinaryResource;

  try {
    resource = await cloudinary.api.resource(
      publicId,
      { resource_type: "image" },
    ) as CloudinaryResource;
  } catch (error) {
    const status = (error as { http_code?: number } | null)?.http_code;

    if (status === 404) {
      throw new CloudinaryMediaVerificationError(
        "Uploaded image was not found.",
        404,
      );
    }

    throw new CloudinaryMediaVerificationError(
      "Cloudinary could not verify the uploaded image.",
      status && status >= 400 && status < 500 ? status : 502,
    );
  }

  if (resource.public_id !== publicId) {
    throw new CloudinaryMediaVerificationError(
      "Cloudinary returned a different asset identifier.",
      409,
    );
  }

  if (resource.asset_folder !== policy.assetFolder) {
    throw new CloudinaryMediaVerificationError(
      "The uploaded asset is outside its authorised folder.",
      403,
    );
  }

  const tags = resource.tags ?? [];

  if (!tags.includes("sprout-pr") || !tags.includes(purpose)) {
    throw new CloudinaryMediaVerificationError(
      "The asset does not match an authorised Sprout upload.",
      403,
    );
  }

  if (resource.resource_type !== "image" || resource.type !== "upload") {
    throw new CloudinaryMediaVerificationError(
      "Only public image assets are accepted.",
      415,
    );
  }

  const formatAllowed = policy.allowedFormats.some(
    (format) => format === resource.format,
  );
  const sizeAllowed =
    Number.isSafeInteger(resource.bytes) &&
    resource.bytes > 0 &&
    resource.bytes <= policy.maxBytes;

  if (!formatAllowed || !sizeAllowed) {
    // Delete only after confirming the asset belongs to this exact Sprout
    // media folder and purpose. Never destroy an unrelated Cloudinary asset.
    await cloudinary.uploader.destroy(publicId, {
      resource_type: "image",
      type: "upload",
      invalidate: true,
    });

    throw new CloudinaryMediaVerificationError(
      !formatAllowed
        ? "The uploaded image format is not permitted."
        : "The uploaded image exceeds the permitted file size.",
      !sizeAllowed ? 413 : 415,
    );
  }

  const createdAt = new Date(resource.created_at).getTime();

  if (!Number.isFinite(createdAt)) {
    throw new CloudinaryMediaVerificationError(
      "Cloudinary returned an invalid upload timestamp.",
      502,
    );
  }

  if (options.requireRecent) {
    const age = Date.now() - createdAt;

    if (age < -5 * 60 * 1000 || age > 60 * 60 * 1000) {
      throw new CloudinaryMediaVerificationError(
        "The upload is too old to verify. Please upload the image again.",
        410,
      );
    }
  }

  const expectedUrlPrefix =
    `https://res.cloudinary.com/${cloudName}/image/upload/`;

  if (
    typeof resource.secure_url !== "string" ||
    !resource.secure_url.startsWith(expectedUrlPrefix)
  ) {
    throw new CloudinaryMediaVerificationError(
      "Cloudinary returned an unexpected asset URL.",
      502,
    );
  }

  const parsed = CloudinaryMediaAssetSchema.safeParse({
    publicId: resource.public_id,
    secureUrl: resource.secure_url,
    assetFolder: resource.asset_folder,
    format: resource.format,
    bytes: resource.bytes,
    width: resource.width,
    height: resource.height,
    resourceType: resource.resource_type,
    createdAt: resource.created_at,
    purpose,
  });

  if (!parsed.success) {
    throw new CloudinaryMediaVerificationError(
      "Cloudinary returned incomplete image metadata.",
      502,
    );
  }

  return parsed.data as VerifiedCloudinaryMediaAsset<Purpose>;
}
