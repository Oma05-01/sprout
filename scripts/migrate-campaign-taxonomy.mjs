import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB;
const applyChanges = process.argv.includes("--apply");

if (!uri || !databaseName) {
  throw new Error("MONGODB_URI and MONGODB_DB must be configured.");
}

if (databaseName !== "sprout_pr") {
  throw new Error(`Refusing to migrate unexpected database: ${databaseName}`);
}

const categories = [
  { id: "all", label: "All Work" },
  { id: "billboards-campaigns", label: "Billboards Campaigns" },
  { id: "brt-campaign", label: "BRT Campaign" },
  { id: "flm-bus", label: "FLM Bus" },
  { id: "keke", label: "Keke" },
  { id: "lamp-post", label: "Lamp Post" },
  { id: "shuttles", label: "Shuttles" },
  { id: "unilag-electric-bus", label: "Unilag Electric Bus" },
];

const categoryLabels = Object.fromEntries(
  categories.filter((category) => category.id !== "all").map(({ id, label }) => [id, label]),
);

const currentToLegacy = {
  "billboards-campaigns": "billboards",
  "brt-campaign": "transit",
  "flm-bus": "transit",
  keke: "keke",
  "lamp-post": "billboards",
  shuttles: "transit",
  "unilag-electric-bus": "transit",
};

const validCategoryIds = new Set(Object.keys(categoryLabels));
const legacyCategoryIds = new Set(["billboards", "transit", "keke", "activations"]);

function uniqueStrings(values) {
  return [...new Set(values.map((value) => String(value ?? "").trim()).filter(Boolean))];
}

function getCategoryIds(campaign) {
  const existing = uniqueStrings(Array.isArray(campaign.categoryIds) ? campaign.categoryIds : [])
    .filter((id) => validCategoryIds.has(id));
  if (existing.length > 0) return existing;

  const identity = `${campaign.slug ?? ""} ${campaign.title ?? ""}`.toLowerCase();
  if (identity.includes("ile-iyan")) return ["brt-campaign", "keke"];

  const searchableText = [
    campaign.slug,
    campaign.title,
    campaign.category,
    campaign.categoryId,
    campaign.format,
    ...(Array.isArray(campaign.formats) ? campaign.formats : []),
    ...(Array.isArray(campaign.categoryIds) ? campaign.categoryIds : []),
  ].filter(Boolean).join(" ").toLowerCase();

  const inferred = [];
  if (/\bunilag\b/.test(searchableText) && /\b(electric|bus)\b/.test(searchableText)) inferred.push("unilag-electric-bus");
  if (/\bbrt\b/.test(searchableText)) inferred.push("brt-campaign");
  if (/\bflm\b/.test(searchableText)) inferred.push("flm-bus");
  if (/\bshuttle(s)?\b/.test(searchableText)) inferred.push("shuttles");
  if (/\bkeke\b|\btricycle(s)?\b/.test(searchableText)) inferred.push("keke");
  if (/lamp[\s_-]*post/.test(searchableText)) inferred.push("lamp-post");
  if (/\bbillboard(s)?\b|\boutdoor board(s)?\b/.test(searchableText)) inferred.push("billboards-campaigns");
  return [...new Set(inferred)];
}

function buildChanges(campaign) {
  const categoryIds = getCategoryIds(campaign);
  const formats = uniqueStrings(
    Array.isArray(campaign.formats) && campaign.formats.length > 0
      ? campaign.formats
      : [campaign.format],
  );
  const locationCandidates = uniqueStrings(
    Array.isArray(campaign.locations) && campaign.locations.length > 0
      ? campaign.locations
      : [campaign.location],
  );
  const locations = locationCandidates.filter((value) =>
    !["location to be confirmed", "outdoor advertising"].includes(value.toLowerCase()),
  );

  const originalLegacyId = legacyCategoryIds.has(campaign.categoryId)
    ? campaign.categoryId
    : "activations";

  return {
    categoryIds,
    categoryId: categoryIds[0] ? currentToLegacy[categoryIds[0]] : originalLegacyId,
    category: categoryIds.length > 0
      ? categoryIds.map((id) => categoryLabels[id]).join(" · ")
      : "Needs category",
    formats,
    format: formats[0] ?? "Advertising",
    locations,
    location: locations[0] ?? "Location to be confirmed",
  };
}

async function main() {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000 });

  try {
    await client.connect();
    const db = client.db(databaseName);
    const campaignCollection = db.collection("campaigns");
    const campaigns = await campaignCollection.find({}).toArray();

    let changedCampaigns = 0;
    const campaignUpdates = [];

    for (const campaign of campaigns) {
      const changes = buildChanges(campaign);
      const current = {
        categoryIds: campaign.categoryIds ?? null,
        categoryId: campaign.categoryId ?? null,
        category: campaign.category ?? null,
        formats: campaign.formats ?? null,
        format: campaign.format ?? null,
        locations: campaign.locations ?? null,
        location: campaign.location ?? null,
      };

      if (JSON.stringify(current) !== JSON.stringify(changes)) {
        changedCampaigns += 1;
        campaignUpdates.push({
          slug: campaign.slug,
          title: campaign.title,
          from: current,
          to: changes,
          needsManualCategory: changes.categoryIds.length === 0,
        });

        if (applyChanges) {
          await campaignCollection.updateOne(
            { _id: campaign._id },
            { $set: { ...changes, updatedAt: new Date() } },
          );
        }
      }
    }

    const settings = await db.collection("site_settings").findOne({ key: "primary" });
    let settingsChanged = false;

    if (settings?.content?.homepage?.portfolio) {
      const currentCategories = settings.content.homepage.portfolio.categories ?? [];
      settingsChanged = JSON.stringify(currentCategories) !== JSON.stringify(categories);

      if (settingsChanged && applyChanges) {
        await db.collection("site_settings").updateOne(
          { key: "primary" },
          {
            $set: {
              "content.homepage.portfolio.categories": categories,
              updatedAt: new Date(),
            },
          },
        );
      }
    }

    console.log(`Mode: ${applyChanges ? "APPLY" : "DRY RUN"}`);
    console.log(`Campaigns found: ${campaigns.length}`);
    console.log(`Campaigns needing taxonomy updates: ${changedCampaigns}`);
    console.log(`Campaigns needing manual category assignment: ${campaignUpdates.filter((update) => update.needsManualCategory).length}`);
    console.log(`Portfolio category settings need update: ${settingsChanged ? "yes" : "no"}`);

    for (const update of campaignUpdates) {
      console.log(JSON.stringify(update, null, 2));
    }

    if (!applyChanges) {
      console.log("No database changes were made. Re-run with --apply to write these updates.");
    } else {
      console.log("Campaign taxonomy migration completed.");
    }
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error("Campaign taxonomy migration failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
