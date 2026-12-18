
import { MongoClient } from "mongodb";

import {
  brands,
  campaigns,
  siteConfig,
  instagramUrl,
  xUrl,
  whatsappUrl,
} from "../app/data/site-content.ts";

import {
  CampaignSchema,
  BrandSchema,
  SiteSettingsSchema,
} from "../lib/db/schemas.ts";

const uri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB;

if (!uri || !databaseName) {
  throw new Error("MONGODB_URI and MONGODB_DB must be configured.");
}

if (databaseName !== "sprout_pr") {
  throw new Error(
    `Refusing to seed unexpected database: ${databaseName}`,
  );
}

const now = new Date();

const campaignDocuments = campaigns.map((campaign, index) =>
  CampaignSchema.parse({
    slug: campaign.id,
    title: campaign.title,
    categoryIds: campaign.categoryIds,
    categoryId: campaign.categoryId,
    category: campaign.category,
    format: campaign.format,
    formats: campaign.formats,
    location: campaign.location,
    locations: campaign.locations,
    imageUrl: campaign.image,
    imagePublicId: null,
    imageAlt: `${campaign.title} — ${campaign.format}`,
    layout:
      campaign.className === "campaign-card--wide"
        ? "wide"
        : "standard",
    displayOrder: index,
    status: "published",
    createdAt: now,
    updatedAt: now,
  }),
);

const brandDocuments = brands.map((brand, index) =>
  BrandSchema.parse({
    slug: brand.id,
    name: brand.name,
    logoUrl: null,
    logoPublicId: null,
    websiteUrl: null,
    status: "published",
    displayOrder: index,
    createdAt: now,
    updatedAt: now,
  }),
);

const whatsappMessage =
  new URL(whatsappUrl).searchParams.get("text") ??
  "Hello Sprout PR, I'd like to make an enquiry.";

const settingsDocument = SiteSettingsSchema.parse({
  key: "primary",
  site: {
    name: siteConfig.name,
    displayName: siteConfig.displayName,
    descriptor: siteConfig.descriptor,
    tagline: siteConfig.tagline,
  },
  contact: {
    email: siteConfig.email,
    phoneDisplay: siteConfig.phoneDisplay,
    phoneE164: siteConfig.phoneE164,
    whatsappMessage,
  },
  social: {
    instagramUrl,
    xUrl,
  },
  createdAt: now,
  updatedAt: now,
});

async function insertMissing(db, collectionName, documents, keyField) {
  const collection = db.collection(collectionName);

  let inserted = 0;
  let alreadyPresent = 0;

  for (const document of documents) {
    const result = await collection.updateOne(
      { [keyField]: document[keyField] },
      { $setOnInsert: document },
      { upsert: true },
    );

    if (result.upsertedCount === 1) {
      inserted += 1;
    } else {
      alreadyPresent += 1;
    }
  }

  return {
    inserted,
    alreadyPresent,
  };
}

const client = new MongoClient(uri, {
  serverSelectionTimeoutMS: 10_000,
});

try {
  await client.connect();

  const db = client.db(databaseName);

  const campaignResult = await insertMissing(
    db,
    "campaigns",
    campaignDocuments,
    "slug",
  );

  const brandResult = await insertMissing(
    db,
    "brands",
    brandDocuments,
    "slug",
  );

  const settingsResult = await insertMissing(
    db,
    "site_settings",
    [settingsDocument],
    "key",
  );

  console.log(
    JSON.stringify(
      {
        database: db.databaseName,
        campaigns: {
          source: campaignDocuments.length,
          ...campaignResult,
        },
        brands: {
          source: brandDocuments.length,
          ...brandResult,
        },
        siteSettings: settingsResult,
        untouchedCollections: ["admins", "applications"],
      },
      null,
      2,
    ),
  );
} catch (error) {
  console.error(
    "Database seeding failed:",
    error instanceof Error ? `${error.name}: ${error.message}` : error,
  );

  process.exitCode = 1;
} finally {
  await client.close();
}
