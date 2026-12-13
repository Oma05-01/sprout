# Cloudinary media uploads

Sprout Studio uploads images directly from the browser to Cloudinary. The browser never receives the API secret.

## Upload sequence

1. `MediaUploader` checks the selected file's MIME type and local size.
2. `/api/admin/media/signature` authenticates the studio user, checks the user's role and upload purpose, then signs a fixed set of server-controlled Cloudinary parameters.
3. The browser uploads the file directly to Cloudinary using the returned signature and upload parameters.
4. `/api/admin/media/verify` reads the stored asset through Cloudinary's Admin API and checks its folder, tags, resource type, age, format, actual stored size and delivery URL.
5. The verified asset metadata is kept in the editor's draft. The corresponding CMS record is updated only when the user saves the form.
6. On save, the server queries Cloudinary again and stores canonical metadata from the Admin API. It does not trust a URL or metadata object supplied by the browser.

The API secret is used only in server code through `CLOUDINARY_API_SECRET`.

## Connected CMS fields

- Campaign records store `imageUrl`, `imagePublicId` and `imageAsset`.
- Founder settings store `content.about.founder.portrait.imageUrl`, `imagePublicId`, `imageAsset` and `imageAlt` in the primary `site_settings` document.

The public content cache is invalidated after the founder settings or a campaign record is saved. Campaigns still preserve existing local/static image URLs until a new Cloudinary image is uploaded.

## Upload rules

| Purpose | Folder | App-level file-size limit | Formats |
| --- | --- | ---: | --- |
| Campaign | `sprout-pr/campaigns` | 12 MB | JPG, JPEG, PNG, WebP, AVIF |
| Founder | `sprout-pr/founder` | 8 MB | JPG, JPEG, PNG, WebP, AVIF |

Campaign uploads are available to owner, admin and editor roles. Founder portrait uploads and updates are restricted to owner and admin roles.

The campaign and founder uploaders share the same component and upload helper. Only the campaign and founder purposes are enabled by the signature and verification endpoints in this build. Other folder policies remain reserved for later CMS screens and cannot be requested through these endpoints yet.

## Important behaviour

- Uploading a file does not immediately publish it. Save the campaign or founder settings after the upload is verified.
- Replacing or removing an image from a draft does not automatically delete the old Cloudinary asset. It may still be referenced by another record, so automatic destruction is intentionally avoided.
- The size limit is checked in the browser and against the actual asset after Cloudinary receives it. Verification rejects and destroys an uploaded asset that exceeds its purpose limit; this post-upload check does not prevent the transfer itself. Cloudinary account-level upload limits and rate limiting should be considered before public production launch.
- `res.cloudinary.com` is explicitly allowed in Next.js image remote patterns so public campaign and founder images can render through `next/image`.
- `overwrite=false` is signed and sent with each upload so the upload preset's overwrite setting does not permit replacing an existing public ID.
