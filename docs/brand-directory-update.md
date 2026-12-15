# Brand directory and heading update

This patch replaces the homepage logo marquee with a compact, animated trigger that opens an accessible client-directory modal. The heading stays on one line at desktop widths and wraps naturally on smaller screens. The description and trigger are grouped more tightly, and the section footer now pairs the existing collaboration message with a direct WhatsApp project enquiry call to action.

Inside the modal, each brand displays its logo mark **beside its readable name**. This keeps the text label visible even when a logo is unfamiliar, low-contrast or not available. Logo artwork uses a fixed frame with `object-fit: contain`; brands without an approved image receive a simple initials marker alongside the full brand name. The trigger has a restrained entrance, arrow nudge and occasional light sweep, with continuous motion disabled for reduced-motion preferences.

It also adds **Studio → Brands** at `/admin/brands`, reusing the existing signed Cloudinary uploader and saving verified logo metadata to the corresponding MongoDB brand record. Approved logo files should be transparent PNG, JPEG, WebP or AVIF; SVG is not accepted by the current upload policy.

## Remove existing section-heading prefixes

The public content loader strips legacy numeric prefixes while rendering. To update the stored primary site-settings document once, run from the project root with Node.js 24:

```powershell
node --env-file=.env.local scripts/remove-section-heading-numbers.mjs
```

The script only updates the seven public section-kicker fields in `site_settings` where a numeric prefix exists. It is safe to run again. It refuses to run if `MONGODB_DB` is not `sprout_pr`.

## Apply and verify

1. Extract the patch ZIP into the existing project root and replace matching files.
2. Run the database script above.
3. Run `npm run lint`, `npx tsc --noEmit`, and `npm run build`.
4. Visit the homepage and open **Explore our client directory**.
5. Visit `/admin/brands`, upload an approved logo, save it, then refresh the homepage to confirm cache invalidation.

No existing brand records are created, deleted or renamed by this patch. The only database changes from the heading script are the seven specified section labels; brand-logo API changes occur only when an admin/editor explicitly saves a logo.


## Hero clean-up included in this update

The homepage hero no longer renders the decorative `01 / 03` artwork counter or the `SCROLL TO EXPLORE` cue. Their JSX and now-unused CSS/keyframes have been removed. The section navigation remains available through the main navigation and homepage calls to action.
