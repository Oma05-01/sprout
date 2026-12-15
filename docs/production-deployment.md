# Sprout PR production deployment

Production domain: `https://sproutpragency.com`

## Runtime and build

- Node.js: 24.x (also recorded in `.nvmrc` and `package.json`).
- Vercel framework preset: Next.js.
- Build command: `npm run build` (or let Vercel use the detected Next.js build command).
- Install command: `npm ci`.
- Output directory: leave the Vercel default; do not use a static export.

The application uses server-side MongoDB access, Better Auth, Cloudinary signing and Next.js Cache Components. It must run as a Next.js server deployment, not as a static export.

## Required Vercel Production environment variables

| Variable | Value / purpose |
| --- | --- |
| `MONGODB_URI` | Production MongoDB connection string. Keep it private. |
| `MONGODB_DB` | `sprout_pr` |
| `BETTER_AUTH_URL` | `https://sproutpragency.com` |
| `BETTER_AUTH_SECRET` | A high-entropy secret of at least 32 characters. Keep stable for the production installation. |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name. |
| `CLOUDINARY_API_KEY` | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret. Never expose it to the browser. |
| `CLOUDINARY_UPLOAD_PRESET` | `sprout_admin_signed` |

Set these for the **Production** environment. Do not paste secret values into Git, source files, screenshots, chat or issue trackers. The `.env.example` file contains names and placeholders only.

If a Preview deployment is needed, use a separate Preview database and a Preview-specific `BETTER_AUTH_URL`. Avoid pointing Preview CMS writes at the live production database. Vercel applies changed environment variables only to new deployments, so redeploy after saving changes.

## MongoDB Atlas

- Use a dedicated application database user with only `readWrite` access to `sprout_pr`; do not use an Atlas project-owner account as the app credential.
- Vercel deployments use dynamic egress IPs. MongoDB's Vercel integration guidance says Atlas access lists need `0.0.0.0/0` for that connection model. This permits connection attempts from any IP, so compensate with a strong database password, least-privilege database role, TLS, and credential rotation. Do not assume that adding a Vercel build machine's IP is sufficient.
- Confirm the Atlas cluster is running and the database user can access the `sprout_pr` database.
- Set the Vercel Function region as close as practical to the Atlas cluster region. The right region depends on where the cluster is hosted; do not choose it based only on where site visitors live.

## Vercel domain configuration

- Keep `sproutpragency.com` as the primary Production domain.
- Add `www.sproutpragency.com` to the same Vercel project and configure it to redirect to the primary domain, if the `www` hostname is intended to be used.
- Follow the exact DNS records Vercel shows for the project; do not substitute generic records.
- Confirm both the primary domain and any redirect hostname have valid HTTPS certificates before launch.

## Release sequence

1. Run `npm ci`.
2. Run `npm run lint`.
3. Run `npx tsc --noEmit`.
4. Run `npm run build`.
5. Review the Git diff and confirm `.env.local` and other secret files are not staged.
6. Commit the approved source and push to the Vercel Production Branch, or deploy a Preview first if Preview has its own database and auth configuration.
7. Confirm the deployment uses Node.js 24.x and the intended environment variables.
8. After deployment, check `/`, `/about`, `/robots.txt`, `/sitemap.xml`, `/api/content`, and `/api/health/db`.
9. Sign in at `/admin/login`; check the campaigns page and founder portrait page; upload and save one small test image, then confirm it renders on the public page.
10. Confirm the site's WhatsApp/email/phone links and all business details are accurate.

## Before the production deployment

- Replace temporary campaign placeholders with approved original campaign photographs when available.
- Confirm the founder portrait and its alt text are approved for public display.
- Confirm all contact information and social handles are current.
- Add an approved 1200×630 social sharing image when one is available; the current metadata intentionally does not invent one.
- Keep the old production deployment available for rollback until the new deployment has passed the smoke checks.

## Operational notes

- The public sitemap lists only the homepage and About page because those are the public page routes in this source snapshot.
- `robots.txt` allows indexing only on Vercel Production and disallows admin/API paths. Local and Preview deployments disallow crawling.
- The database health endpoint reports connectivity without disclosing the database name or connection details.
- The Cloudinary upload verification limits are app-level checks performed after the file reaches Cloudinary. Consider account-level quotas and usage alerts as an additional operational safeguard.


The admin Studio includes `/admin/brands` for uploading approved client logos. See `docs/brand-directory-update.md` for the logo workflow and section-heading update.
