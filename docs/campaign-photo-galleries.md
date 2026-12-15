# Campaign photo galleries

## What changed

Campaigns now support a cover image plus up to 12 supporting images. The cover remains the image used on the homepage portfolio card. Supporting images appear in the campaign preview modal with next/previous controls, a photo counter, thumbnails, and optional captions.

## Adding photos

1. Open Sprout Studio → Campaigns and edit an existing campaign or create a draft.
2. Upload the **Cover image**. This is the card image and the first image in the public preview.
3. Under **Supporting images**, upload additional photographs one at a time.
4. Add useful alt text for every image. Add a caption when context helps explain the photograph.
5. Use the up/down controls to change the supporting-image order.
6. Save the campaign. Publish it when the content is ready to appear publicly.

All supporting photos use the existing signed Cloudinary campaign upload flow. The campaign API fetches each uploaded asset from Cloudinary again before saving its canonical URL and metadata. The browser cannot persist an arbitrary image URL as a verified gallery item.

## Compatibility

The gallery field is optional in the database schema. Existing campaign documents without a `gallery` field continue to work and are displayed as single-image campaigns. No MongoDB migration is required.

## Limits and asset handling

- One cover image and up to 12 supporting images per campaign.
- Each image follows the existing Cloudinary campaign media policy (format and file-size limits).
- Removing a supporting image from a campaign removes its reference from that campaign only. It does **not** delete the Cloudinary asset. This is deliberate to avoid deleting an asset that may be reused elsewhere. Unused Cloudinary assets can be reviewed and cleaned up separately.
- Reordering the supporting photos changes their public display sequence. The cover remains first.
- Images are not copied into the Next.js deployment; they remain hosted by Cloudinary.
