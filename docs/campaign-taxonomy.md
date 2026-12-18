# Campaign taxonomy update

## Public categories

- **Outdoor Media**: billboards, static boards, wall mounts, digital out-of-home and lamp-post media.
- **Transit & Fleet**: BRT buses, shuttles, campus/electric buses and vehicle branding.
- **Street-Level Advertising**: Keke/tricycle and other street-facing mobile placements.

A campaign can belong to more than one category while remaining one campaign record. Formats and locations are stored independently as arrays. The existing singular `categoryId`, `format` and `location` fields remain as compatibility fields for older integrations and search.

## Database migration

The migration is deliberately dry-run by default:

```powershell
npm run db:migrate:campaign-taxonomy
```

Review the campaign-by-campaign output. It does not write anything in dry-run mode.

Apply only after reviewing the proposed assignments:

```powershell
npm run db:migrate:campaign-taxonomy -- --apply
```

The script refuses to run unless `MONGODB_DB=sprout_pr`. It updates campaign classification fields and the public portfolio category list in `site_settings`. It does not delete campaigns, alter publication status, or touch image/gallery assets.

The existing `ile-iyan` campaign is assigned to both Transit & Fleet and Street-Level Advertising because the supplied archive confirms BRT and Keke placements. Legacy `activations` records are provisionally mapped to Street-Level Advertising and are flagged in the migration output for review.

## Campaign editor

- Select one or more public categories.
- Enter one advertising format per line.
- Enter one location per line; keep city, state and country together.
- The first selected category/format/location is retained in the legacy compatibility fields.

## Public portfolio behaviour

The filter matches campaigns whose `categoryIds` contain the selected category. A multi-category campaign appears once in the filtered result and once in the overall project count. Existing cover images and supporting galleries are unchanged.

## About page

The decorative `01` and `02` numerals are removed from the Mission and Vision cards. Their content and headings remain unchanged.


### Unconfirmed locations

Campaign locations are optional. When a location is not confirmed, keep `locations` as an empty array and use `Location to be confirmed` only in the legacy single-value `location` field for backward compatibility. The public portfolio omits the location label rather than displaying a placeholder as if it were a real place.
