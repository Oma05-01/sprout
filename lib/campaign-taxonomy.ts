export const CAMPAIGN_CATEGORY_OPTIONS = [
  { id: "billboards-campaigns", label: "Billboards Campaigns", description: "Static and digital billboards, large-format outdoor boards and billboard placements." },
  { id: "brt-campaign", label: "BRT Campaign", description: "Advertising and branding placed on BRT buses." },
  { id: "flm-bus", label: "FLM Bus", description: "Advertising and branding on FLM buses." },
  { id: "keke", label: "Keke", description: "Branded keke and other tricycle advertising placements." },
  { id: "lamp-post", label: "Lamp Post", description: "Lamp-post banners and streetlight advertising placements." },
  { id: "shuttles", label: "Shuttles", description: "Branded shuttle buses and shuttle advertising placements." },
  { id: "unilag-electric-bus", label: "Unilag Electric Bus", description: "Branding and advertising on the University of Lagos electric bus." },
] as const;

export const CAMPAIGN_CATEGORY_IDS = [
  "billboards-campaigns", "brt-campaign", "flm-bus", "keke",
  "lamp-post", "shuttles", "unilag-electric-bus",
] as const;

export type CampaignCategoryId = (typeof CAMPAIGN_CATEGORY_IDS)[number];

export const CAMPAIGN_CATEGORY_LABELS: Record<CampaignCategoryId, string> = {
  "billboards-campaigns": "Billboards Campaigns",
  "brt-campaign": "BRT Campaign",
  "flm-bus": "FLM Bus",
  keke: "Keke",
  "lamp-post": "Lamp Post",
  shuttles: "Shuttles",
  "unilag-electric-bus": "Unilag Electric Bus",
};

export const LEGACY_CAMPAIGN_CATEGORY_IDS = [
  "billboards", "transit", "keke", "activations",
] as const;
export type LegacyCampaignCategoryId = (typeof LEGACY_CAMPAIGN_CATEGORY_IDS)[number];

// Retain the old IDs in stored-record validation so unmigrated MongoDB records
// remain readable while the CMS and public filters use the new categories.
export const STORED_CAMPAIGN_CATEGORY_IDS = [
  ...CAMPAIGN_CATEGORY_IDS,
  "outdoor-media", "transit-fleet", "street-level", "billboards", "transit", "activations",
] as const;

export const PUBLIC_PORTFOLIO_CATEGORIES = [
  { id: "all", label: "All Work" },
  ...CAMPAIGN_CATEGORY_OPTIONS.map(({ id, label }) => ({ id, label })),
] as const;

export type CampaignTaxonomySource = {
  slug?: string;
  title?: string;
  category?: string;
  categoryIds?: readonly string[] | null;
  categoryId?: string | null;
  format?: string | null;
  formats?: readonly string[] | null;
  location?: string | null;
  locations?: readonly string[] | null;
};

const currentCategorySet = new Set<string>(CAMPAIGN_CATEGORY_IDS);
const legacyCategorySet = new Set<string>(LEGACY_CAMPAIGN_CATEGORY_IDS);

const CURRENT_TO_LEGACY: Record<CampaignCategoryId, LegacyCampaignCategoryId> = {
  "billboards-campaigns": "billboards",
  "brt-campaign": "transit",
  "flm-bus": "transit",
  keke: "keke",
  "lamp-post": "billboards",
  shuttles: "transit",
  "unilag-electric-bus": "transit",
};

function inferCampaignCategoryIds(source: CampaignTaxonomySource): CampaignCategoryId[] {
  const identity = `${source.slug ?? ""} ${source.title ?? ""}`.toLowerCase();
  if (identity.includes("ile-iyan")) return ["brt-campaign", "keke"];

  const searchableText = [
    source.slug, source.title, source.category, source.categoryId, source.format,
    ...(source.formats ?? []), ...(source.categoryIds ?? []),
  ].filter(Boolean).join(" ").toLowerCase();

  const inferred: CampaignCategoryId[] = [];
  if (/\bunilag\b/.test(searchableText) && /\b(electric|bus)\b/.test(searchableText)) inferred.push("unilag-electric-bus");
  if (/\bbrt\b/.test(searchableText)) inferred.push("brt-campaign");
  if (/\bflm\b/.test(searchableText)) inferred.push("flm-bus");
  if (/\bshuttle(s)?\b/.test(searchableText)) inferred.push("shuttles");
  if (/\bkeke\b|\btricycle(s)?\b/.test(searchableText)) inferred.push("keke");
  if (/lamp[\s_-]*post/.test(searchableText)) inferred.push("lamp-post");
  if (/\bbillboard(s)?\b|\boutdoor board(s)?\b/.test(searchableText)) inferred.push("billboards-campaigns");
  return [...new Set(inferred)];
}

export function normalizeCampaignCategoryIds(source: CampaignTaxonomySource): CampaignCategoryId[] {
  const existing = (source.categoryIds ?? []).filter(
    (id): id is CampaignCategoryId => currentCategorySet.has(id),
  );
  if (existing.length > 0) return [...new Set(existing)];

  // Infer only when the record clearly identifies a placement type. Ambiguous
  // campaigns stay in All Work and can be classified from Sprout Studio.
  return inferCampaignCategoryIds(source);
}

export function normalizeCampaignTaxonomy(source: CampaignTaxonomySource) {
  const categoryIds = normalizeCampaignCategoryIds(source);
  const formats = [...new Set(
    (source.formats?.length ? source.formats : [source.format ?? ""])
      .map((value) => value.trim()).filter(Boolean),
  )];
  const locationValues = source.locations != null ? source.locations : [source.location ?? ""];
  const locations = [...new Set(
    locationValues.map((value) => value.trim())
      .filter((value) => value.length > 0)
      .filter((value) => !/^location to be confirmed$/i.test(value)),
  )];
  const categoryLabels = categoryIds.map((id) => CAMPAIGN_CATEGORY_LABELS[id]);
  const firstCategory = categoryIds[0];

  return {
    categoryIds,
    categoryId: firstCategory
      ? CURRENT_TO_LEGACY[firstCategory]
      : legacyCategorySet.has(source.categoryId ?? "")
        ? source.categoryId as LegacyCampaignCategoryId
        : "activations",
    category: categoryLabels.length > 0 ? categoryLabels.join(" · ") : "Needs category",
    formats,
    format: formats[0] ?? "Advertising",
    locations,
    location: locations[0] ?? "Location to be confirmed",
  };
}

export function getLegacyCampaignCategoryId(categoryId: CampaignCategoryId): LegacyCampaignCategoryId {
  return CURRENT_TO_LEGACY[categoryId];
}

export function parseMultilineValues(value: string): string[] {
  return [...new Set(value.split(/\r?\n/).map((entry) => entry.trim()).filter(Boolean))];
}
