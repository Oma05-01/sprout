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
  { id: "all", label: "All work" },
  { id: "outdoor-media", label: "Outdoor Media" },
  { id: "transit-fleet", label: "Transit & Fleet" },
  { id: "street-level", label: "Street-Level Advertising" },
  { id: "billboards", label: "Billboards" },
];

const categoryLabels = {
  "outdoor-media": "Outdoor Media",
  "transit-fleet": "Transit & Fleet",
  "street-level": "Street-Level Advertising",
  billboards: "Billboards",
};

const legacyToCurrent = {
  billboards: "billboards",
  transit: "transit-fleet",
  keke: "street-level",
  // There is no separate activation category in the new public taxonomy.
  // These records are placed under street-level provisionally and should be reviewed.
  activations: "street-level",
};

const currentToLegacy = {
  "outdoor-media": "billboards",
  "transit-fleet": "transit",
  "street-level": "keke",
  billboards: "billboards",
};

const validCategoryIds = new Set(Object.keys(categoryLabels));

const knownBillboardCampaignSlugs = new Set([
  "imo-is-nigerias-next-growth-story",
  "tribargain-outdoor-board-rollout",
  "symphony-of-praise-worship-spaw-2-0",
  "billboard-campaign",
]);

const knownOutdoorOnlySlugs = new Set(["lamp-post-campaign"]);

function uniqueStrings(values) {
  return [...new Set(values.map((value) => String(value ?? "").trim()).filter(Boolean))];
}

function getCategoryIds(campaign) {
  const identity = `${campaign.slug ?? ""} ${campaign.title ?? ""}`.toLowerCase();
  const existing = uniqueStrings(Array.isArray(campaign.categoryIds) ? campaign.categoryIds : [])
    .filter((id) => validCategoryIds.has(id));

  if (identity.includes("ile-iyan")) {
    return ["transit-fleet", "street-level"];
  }

  if (knownOutdoorOnlySlugs.has(campaign.slug)) {
    return ["outdoor-media"];
  }

  if (knownBillboardCampaignSlugs.has(campaign.slug)) {
    return [...new Set([...existing.filter((id) => id !== "billboards"), "outdoor-media", "billboards"])];
  }

  if (existing.length > 0) {
    return existing;
  }

  if (campaign.categoryId === "billboards") {
    return ["outdoor-media", "billboards"];
  }

  return [legacyToCurrent[campaign.categoryId] ?? "outdoor-media"];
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
  // Historical records sometimes used a format label ("Outdoor advertising")
  // as a location. Keep explicit unknowns out of the locations array.
  const locations = locationCandidates.filter((value) =>
    !["location to be confirmed", "outdoor advertising"].includes(value.toLowerCase()),
  );

  return {
    categoryIds,
    categoryId: currentToLegacy[categoryIds[0]],
    category: categoryIds.map((id) => categoryLabels[id]).join(" · "),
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
          provisionalReview: campaign.categoryId === "activations"
            ? "Legacy activation classification mapped to Street-Level Advertising; review this record."
            : undefined,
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
