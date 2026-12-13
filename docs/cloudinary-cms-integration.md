# Cloudinary CMS integration

## What is connected

- **Campaigns:** the existing campaign editor uses the shared uploader for create and edit. A campaign cannot be created with a hand-entered image URL; it needs an upload completed through the signed and verified flow. Existing campaign images remain editable as legacy records, and changing their image requires a verified new upload.
- **Founder portrait:** `/admin/founder` is an owner/admin-only editor for the existing `content.about.founder.portrait` settings. It supports upload, replacement, removal, alt text and save. The public About page reads the saved value through the existing public-content pipeline.
- **Shared uploader:** drag-and-drop or file picker, MIME and file-size checks, preview, replacement, upload progress, server verification, status/error feedback and upload-state protection on the save actions.
- **Server integrity:** the signature endpoint signs a fixed allowlist of server-controlled upload parameters. After upload, the verification endpoint checks Cloudinary. Campaign and founder save endpoints query Cloudinary again and store canonical metadata returned by Cloudinary, rather than trusting browser-submitted metadata.
- **Public delivery:** `res.cloudinary.com` is permitted in the Next.js image remote patterns. The public content response omits the private upload metadata and only exposes fields needed to render the website.

## Roles

| Capability | Owner | Admin | Editor |
| --- | --- | --- | --- |
| Upload campaign image | Yes | Yes | Yes |
| Create/edit campaign | Yes | Yes | Yes, subject to existing campaign permissions |
| Change publication status | Yes | Yes | No |
| Permanently delete archived campaign | Yes | Yes | No |
| Manage founder portrait | Yes | Yes | No |

## Not connected in this pass

The source snapshot contains a public brands collection and general site-content data, but it does not contain a brand-editing screen/API or a general site-settings media editor. The shared uploader is reusable, but this implementation deliberately connects only the existing campaign editor and the founder portrait field that already exists in the content schema. A future brand/site editor should define its own CRUD permissions and data validation before enabling those upload purposes.

## Local verification sequence

1. Sign in to Sprout Studio as an owner or admin.
2. Open `/admin/campaigns`, create a draft, upload a campaign image, complete the text and alt text fields, then save. Edit that draft and replace its image to exercise the replacement path.
3. Open `/admin/founder`, upload a founder portrait, enter useful alt text and save. Open the public About page and confirm it displays the saved portrait. Remove the image and save only when you intend to restore the existing placeholder.
4. Sign in with an editor account and confirm campaign upload is available while the founder page/API remains restricted.
5. Run `npm run lint` and `npm run build` before committing.

## Operational notes

- Keep `CLOUDINARY_API_SECRET` in server-only environment variables. Never prefix it with `NEXT_PUBLIC_` or send it to the browser.
- The app's size check is repeated against Cloudinary's actual stored bytes after upload. Because that happens after Cloudinary receives the file, it does not stop an oversized transfer. Consider account-level Cloudinary limits and rate limiting before production launch.
- Replaced or removed assets are not automatically destroyed. An asset could still be referenced elsewhere, so cleanup should be a separate, reference-aware process.
- Actual campaign photographs still need to be uploaded through the CMS when the approved originals are ready. This integration does not turn temporary portfolio placeholders into original campaign photography.
