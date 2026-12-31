# Portfolio category structure

The public portfolio is organised around seven advertising placement groups:

- **Billboards Campaigns** — static and digital billboards and other large-format billboard placements.
- **BRT Campaign** — BRT bus branding and advertising.
- **FLM Bus** — FLM bus branding and advertising.
- **Keke** — branded keke and tricycle placements.
- **Lamp Post** — lamp-post banners and streetlight advertising.
- **Shuttles** — branded shuttle buses and shuttle advertising.
- **Unilag Electric Bus** — University of Lagos electric bus branding and advertising.

**All Work** is the unfiltered view and is not stored as a campaign category.

A campaign can be assigned to more than one placement group when its images genuinely cover multiple media types. It remains one campaign record and appears once in All Work and once in each matching filtered view.

## Existing campaign records

The CMS and public page continue to read the previous category IDs during the transition. Existing records are automatically classified only where their title, format or existing information clearly identifies one of the seven placement types. Ambiguous records remain visible under All Work with a **Needs category** label until someone assigns a category in Sprout Studio. This avoids silently putting a campaign in the wrong filter.

## Campaign editor

- Select one or more of the seven portfolio categories.
- Enter one advertising format per line.
- Enter one location per line; keep city, state and country together.
- Upload one cover image and supporting gallery images.
- The first selected category is retained in the legacy compatibility field for older integrations.

## Database migration

The optional migration remains dry-run by default:

```powershell
npm run db:migrate:campaign-taxonomy
```

Review the proposed campaign-by-campaign assignments, especially any records flagged as needing a manual category. Only apply after confirming the output:

```powershell
npm run db:migrate:campaign-taxonomy -- --apply
```

The script refuses to run unless `MONGODB_DB=sprout_pr`. It updates campaign classification fields and the public portfolio category list in `site_settings`. It does not delete campaigns, alter publication status, or touch image/gallery assets.

## Public portfolio behaviour

All seven filters remain visible even when a group has no published campaigns yet. Selecting a filter shows campaigns assigned to that placement type. The All Work view includes every published campaign.
