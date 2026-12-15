import "server-only";

import type { CampaignGalleryImage } from "./db/schemas";
import {
  CloudinaryMediaVerificationError,
  getVerifiedCloudinaryAsset,
} from "./verify-cloudinary-asset";

/**
 * Re-fetches every gallery item from Cloudinary before it is persisted.
 * Public URLs and IDs submitted by the browser are never trusted on their own.
 */
export async function verifyCampaignGalleryAssets(
  gallery: CampaignGalleryImage[] | undefined,
): Promise<CampaignGalleryImage[]> {
  if (!gallery?.length) return [];

  const seenPublicIds = new Set<string>();

  for (const image of gallery) {
    if (seenPublicIds.has(image.imagePublicId)) {
      throw new CloudinaryMediaVerificationError(
        "A supporting image has been added more than once.",
        409,
      );
    }
    seenPublicIds.add(image.imagePublicId);
  }

  return Promise.all(
    gallery.map(async (image) => {
      const verifiedAsset = await getVerifiedCloudinaryAsset(
        "campaign",
        image.imagePublicId,
      );

      if (
        image.imageUrl !== verifiedAsset.secureUrl ||
        image.imagePublicId !== verifiedAsset.publicId
      ) {
        throw new CloudinaryMediaVerificationError(
          "A supporting image does not match its verified Cloudinary asset.",
          400,
        );
      }

      return {
        ...image,
        imageUrl: verifiedAsset.secureUrl,
        imagePublicId: verifiedAsset.publicId,
        imageAsset: verifiedAsset,
      };
    }),
  );
}
