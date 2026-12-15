# Brand logo source notes

| Brand | Asset source | Use status |
|---|---|---|
| Medplus | Glovo Lagos merchant listing image | Provisional third-party asset; prefer a current Medplus-supplied file for final production. |
| Eazziride | Apple App Store listing icon | App icon, not a transparent corporate wordmark. |
| Revive Active | Revive Active official site image hosted on Shopify CDN | Official source; image includes a green background. |
| LincRide | LincRide official press page asset | Official press-page mark on a blue background; confirm with the brand before treating as master logo. |
| LAC Nutrition for Life | Wikimedia Commons file by Baffebake | CC BY 4.0; attribution required: “LAC Nutrition for Life logo image by Baffebake, licensed CC BY 4.0, via Wikimedia Commons.” |
| Monica.cash | Monica.cash official press kit | Official transparent wordmark PNG is downloadable from its [press page](https://monica.cash/press). The site links a 2048 × 468 transparent PNG: [dark wordmark](https://monica.cash/images/brand/monica-logo-dark-h420.png?v=20261122). Confirm the agreed portfolio usage with the client before publishing. |

## Still needs a clean approved asset

| Brand | Identity source | Current finding / next action |
|---|---|---|
| Trionlife | [Official website](https://trionlife.com/) | The website confirms the brand, but no clean standalone master file was exposed. Request SVG or transparent PNG from the brand. A cropped third-party image-search result was not used. |
| Furex | [Official website](https://myfurex.com.ng/) | The website confirms the identity, but the retrievable images are product/app artwork rather than a standalone master logo. Request the approved SVG or transparent PNG. |
| Africa Blockchain, DeFi & Web3 Summit (ABDS) | [Official website](https://www.abds.com.ng/) | The current site confirms the summit. The surfaced event banner is from an earlier event edition and is not suitable as the current master mark. Request the 2027 media kit. |
| Sky Park & Gardens | Public social/video imagery and third-party venue listing | A logo/emblem is visible in venue photographs, but that is not a clean asset. Ask the business for its current master logo before using it. |
| Rejuve (spa) | [Official Rejuve website](https://rejuvenig.com/) | This is the spa confirmed by the user. The site has branded artwork, but the retrieved assets did not let us validate a clean standalone master file. Request its transparent PNG or SVG. |
| Carriage.NG | Not yet confirmed | Search did not establish a reliable official company profile or master logo. The exact official website or social profile is needed to disambiguate this client. |

## Presentation and upload rules

- The homepage uses a compact **Explore our client directory** trigger; the logo grid opens in a modal rather than occupying permanent page space.
- The directory uses identical logo containers and `object-fit: contain`. Original aspect ratios are preserved; images are never stretched or cropped.
- Records without a verified image display a typographic fallback until an approved logo is uploaded.
- Upload approved PNG, JPEG, WebP or AVIF assets through **Studio → Brands** (`/admin/brands`). SVG is not accepted by the current upload policy.
- Brand assets are stored in the Cloudinary `sprout-pr/brands` folder and verified metadata is saved on the corresponding MongoDB record.
- One existing record has been intentionally omitted from the public directory and brand-logo manager. No underlying database record is deleted or altered by this visual update.
