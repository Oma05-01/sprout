# Sprout PR brand logo research — 15 December 2026

This note records source verification for the client-directory update. A brand's official website is evidence of identity, not automatically evidence that an arbitrary banner, app screenshot, or third-party crop is an approved master logo. Only use a standalone asset when the source and visual match are reliable.

## Usable official source identified

| Brand | Official source | Asset | Status / next action |
|---|---|---|---|
| Monica.cash | [Official press page](https://monica.cash/press) | [Transparent dark wordmark PNG](https://monica.cash/images/brand/monica-logo-dark-h420.png?v=20261122) | Official press kit lists logo mark and wordmark PNG files. Download this variant and upload it through **Studio → Brands** after the brand/client asset approval is confirmed. |

## Identity verified; standalone master logo not yet confirmed

| Brand | Verified identity source | Why no logo is included yet |
|---|---|---|
| Trionlife | [Official website](https://trionlife.com/) | The official site confirms the current Nigerian wellness brand, but the page retrieval did not expose a clean standalone logo file. A third-party image result is cropped, so it is not suitable as a master logo. Request the SVG or transparent PNG master from the brand contact. |
| Furex | [Official website](https://myfurex.com.ng/) | The official site confirms the Furex brand. The accessible page and search results surfaced product/app promotional artwork, not a clean standalone logo file. Do not crop a small logo out of a campaign graphic; request its SVG or transparent PNG master. |
| Africa Blockchain, DeFi & Web3 Summit (ABDS) | [Official website](https://www.abds.com.ng/) | The current official site confirms the summit identity. Search surfaced event artwork rather than an isolated approved logo. Ask the organiser for its current media/brand kit. |
| Rejuve (spa) | [Official Rejuve website](https://rejuvenig.com/) | This matches the spa you identified: the official site describes spa/beauty services and lists its Lekki Phase 1 location. The page uses branded images, but the accessible image links did not expose a clearly downloadable standalone master logo. |

## Identity/source needs confirmation

| Brand | Finding | Next action |
|---|---|---|
| Sky Park & Gardens | Search results only surfaced a third-party business listing; no reliable official logo source or social profile was confirmed. | Confirm the correct business/official web or social profile before using an image. |
| Carriage.NG | Search results only surfaced a third-party business listing; no reliable official logo source or social profile was confirmed. | Confirm the correct business/official web or social profile before using an image. |

## Existing directory decisions retained

- The five previously configured logos (Medplus, Eazziride, Revive Active, LincRide and LAC Nutrition for Life) remain unchanged. Their existing provenance notes are in `brand-logo-sources.md` and `brand-logo-sources.json`.
- A betting-related client entry is excluded from the public client directory and the brand-logo manager. Its existing database record is not deleted or otherwise modified by this update.
- Brand records without a verified image remain as text wordmarks in the directory. No logo has been fabricated or approximated.

## Presentation rules

- Directory cards use the same fixed logo slot and `object-fit: contain`.
- Original aspect ratios are preserved; no forced stretching or cropping.
- The image slot can handle wide wordmarks, square marks and text fallbacks.
- Upload approved PNG, JPEG, WebP or AVIF assets through **Studio → Brands**. The current upload policy does not accept SVG.
- Brand logos are stored in the existing Cloudinary `sprout-pr/brands` folder and their verified metadata is saved on the brand record.
