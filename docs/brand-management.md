# Brand management in Sprout Studio

The `/admin/brands` workspace supports creating a brand record, editing its name/slug/website URL, and uploading or replacing its logo through the existing signed Cloudinary workflow.

## Adding a brand

1. Open **Studio → Brands** (`/admin/brands`).
2. In **Add a brand**, enter the brand name. A URL-safe slug is suggested automatically; edit it when needed.
3. Optionally enter the brand website. A protocol is added automatically when the value is entered without one.
4. Create the brand. It is saved with `status: "draft"`, no logo, and the next available `displayOrder`.
5. Upload its approved logo in the new brand card and select **Save logo**.
6. Review the brand before publishing it. Draft records do not appear in the public directory, which reads only published brands.

## Editing an existing brand

Each brand card has editable fields for name, slug and website URL. Save these separately from the logo. The slug is the unique record identifier; change it only when you intend to change that identifier. The API rejects duplicate slugs and keeps the existing logo metadata attached when a slug changes.

Logo changes continue to use `PATCH` and are verified against Cloudinary on the server. Brand creation uses `POST`, and identity-field updates use `PUT`. All operations require an authenticated Studio role and same-origin mutation requests. `betpawa` remains excluded from this manager because its directory entry is intentionally text-only.

## Database and publication notes

- No database migration is required.
- The existing unique `brands.slug` index protects against duplicate identifiers; the API also checks for conflicts and returns HTTP 409.
- New brands start as drafts. This UI does not change publication status; draft records must be published through the existing content-management process when ready.
- Every create or update invalidates the tagged public-content cache. A draft is not exposed publicly because the public content query only selects `status: "published"`.
- The public directory continues to use the existing `brands` collection and fields; no public component change is required.
