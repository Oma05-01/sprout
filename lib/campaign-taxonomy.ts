export const CAMPAIGN_CATEGORY_OPTIONS = [
  {
    id: "outdoor-media",
    label: "Outdoor Media",
    description: "Outdoor advertising placements including billboards, static boards, wall mounts, digital OOH and lamp-post media.",
  },
  {
    id: "transit-fleet",
    label: "Transit & Fleet",
    description: "BRT buses, shuttles, campus buses and vehicle branding.",
  },
  {
    id: "street-level",
    label: "Street-Level Advertising",
    description: "Keke and other street-facing mobile advertising placements.",
  },
  {
    id: "billboards",
    label: "Billboards",
    description: "Static and digital billboard campaigns and large-format outdoor boards.",
  },
] as const;

export const CAMPAIGN_CATEGORY_IDS = CAMPAIGN_CATEGORY_OPTIONS.map(
  (category) => category.id,
) as ["outdoor-media", "transit-fleet", "street-level", "billboards"];

export type CampaignCategoryId =
  (typeof CAMPAIGN_CATEGORY_OPTIONS)[number]["id"];

export const CAMPAIGN_CATEGORY_LABELS: Record<CampaignCategoryId, string> = {
  "outdoor-media": "Outdoor Media",
  "transit-fleet": "Transit & Fleet",
  "street-level": "Street-Level Advertising",
  billboards: "Billboards",
};

export const LEGACY_CAMPAIGN_CATEGORY_IDS = [
  "billboards",
  "transit",
  "keke",
  "activations",
] as const;

export type LegacyCampaignCategoryId =
  (typeof LEGACY_CAMPAIGN_CATEGORY_IDS)[number];

const LEGACY_TO_CURRENT: Record<LegacyCampaignCategoryId, CampaignCategoryId> = {
  billboards: "billboards",
  transit: "transit-fleet",
  keke: "street-level",
  // The old category did not distinguish activations by placement. Keep these
  // discoverable under the closest current family and review individual records.
  activations: "street-level",
};

const CURRENT_TO_LEGACY: Record<CampaignCategoryId, LegacyCampaignCategoryId> = {
  "outdoor-media": "billboards",
  "transit-fleet": "transit",
  "street-level": "keke",
  billboards: "billboards",
};

export const PUBLIC_PORTFOLIO_CATEGORIES = [
  { id: "all", label: "All work" },
  ...CAMPAIGN_CATEGORY_OPTIONS.map(({ id, label }) => ({ id, label })),
] as const;

export type CampaignTaxonomySource = {
  slug?: string;
  title?: string;
  categoryIds?: readonly string[] | null;
  categoryId?: string | null;
  format?: string | null;
  formats?: readonly string[] | null;
  location?: string | null;
  locations?: readonly string[] | null;
};

const currentCategorySet = new Set<string>(CAMPAIGN_CATEGORY_IDS);

export function normalizeCampaignCategoryIds(
  source: CampaignTaxonomySource,
): CampaignCategoryId[] {
  const existing = (source.categoryIds ?? []).filter(
    (id): id is CampaignCategoryId => currentCategorySet.has(id),
  );

  if (existing.length > 0) {
    return [...new Set(existing)];
  }

  const legacyId = source.categoryId as LegacyCampaignCategoryId | undefined;
  const primary = legacyId && legacyId in LEGACY_TO_CURRENT
    ? LEGACY_TO_CURRENT[legacyId]
    : "outdoor-media";

  // The supplied campaign audit confirms that the existing Ile-Iyan project
  // has both BRT and Keke placements. Keep one record discoverable in both.
  const identity = `${source.slug ?? ""} ${source.title ?? ""}`.toLowerCase();
  if (identity.includes("ile-iyan")) {
    return ["transit-fleet", "street-level"];
  }

  return [primary];
}

export function normalizeCampaignTaxonomy(source: CampaignTaxonomySource) {
  const categoryIds = normalizeCampaignCategoryIds(source);
  const formats = [...new Set(
    (source.formats?.length ? source.formats : [source.format ?? ""])
      .map((value) => value.trim())
      .filter(Boolean),
  )];
  // An explicitly empty locations array means the location is not confirmed.
  // Only fall back to the legacy single location when the new field is absent.
  const locationValues = source.locations != null
    ? source.locations
    : [source.location ?? ""];
  const locations = [...new Set(
    locationValues
      .map((value) => value.trim())
      .filter((value) => value.length > 0)
      .filter((value) => !/^location to be confirmed$/i.test(value)),
  )];
  const categoryLabels = categoryIds.map((id) => CAMPAIGN_CATEGORY_LABELS[id]);

  return {
    categoryIds,
    categoryId: CURRENT_TO_LEGACY[categoryIds[0]],
    category: categoryLabels.join(" · "),
    formats,
    format: formats[0] ?? "Advertising",
    locations,
    location: locations[0] ?? "Location to be confirmed",
  };
}


export function getLegacyCampaignCategoryId(
  categoryId: CampaignCategoryId,
): LegacyCampaignCategoryId {
  return CURRENT_TO_LEGACY[categoryId];
}

export function parseMultilineValues(value: string): string[] {
  return [...new Set(
    value
      .split(/\r?\n/)
      .map((entry) => entry.trim())
      .filter(Boolean),
  )];
}
