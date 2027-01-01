# Campaign photo galleries

## What changed

Campaigns support one cover image plus up to 100 supporting images. The cover remains the image used on the homepage portfolio card. Supporting images appear in the campaign preview modal with next/previous controls, a photo counter, thumbnails, and optional captions.

## Adding photos

1. Open Sprout Studio → Campaigns and edit an existing campaign or create a draft.
2. Under **Supporting images**, choose **Upload folder** to select a complete folder, or choose multiple photos as a fallback.
3. Sprout sorts the selected images by their folder path and filename, then uploads them one at a time to Cloudinary. A progress bar shows the current file and overall progress.
4. If the campaign does not have a cover image yet, the first photo in the sorted order becomes the cover. All remaining photos are added as supporting images. If a cover already exists, all selected photos are added as supporting images.
5. Files that are not JPEG, PNG, WebP or AVIF, or exceed the campaign image-size limit, are skipped and reported. Upload failures are reported by filename; successfully uploaded photos remain in the draft.
6. Review and edit the generated alt text, add captions where helpful, and use the up/down controls to change the supporting-image order.
7. Save the campaign. Publish it when the content is ready to appear publicly.

All photos use the existing signed Cloudinary campaign upload flow. Each file is uploaded and verified individually. The campaign API verifies the gallery assets again in small batches before saving their canonical URLs and metadata. The browser cannot persist an arbitrary image URL as a verified gallery item.

## Compatibility

The gallery field is optional in the database schema. Existing campaign documents without a `gallery` field continue to work and are displayed as single-image campaigns. No MongoDB migration is required.

## Limits and asset handling

- One cover image and up to 100 supporting images per campaign.
- Each image follows the existing Cloudinary campaign media policy (JPEG, PNG, WebP or AVIF; maximum 12 MB per image).
- The folder picker requires a browser that supports directory selection. The multiple-photo picker is available as a fallback.
- Removing a supporting image from a campaign removes its reference from that campaign only. It does **not** delete the Cloudinary asset. This is deliberate to avoid deleting an asset that may be reused elsewhere. Unused Cloudinary assets can be reviewed and cleaned up separately.
- Reordering the supporting photos changes their public display sequence. The cover remains first.
- Images are not copied into the Next.js deployment; they remain hosted by Cloudinary.
