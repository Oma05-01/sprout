
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB;

if (!uri || !databaseName) {
  throw new Error("MONGODB_URI and MONGODB_DB must be configured.");
}

const client = new MongoClient(uri, {
  serverSelectionTimeoutMS: 10_000,
});

async function createIndexes() {
  await client.connect();

  const db = client.db(databaseName);

  const indexes = [
    {
      collection: "campaigns",
      operations: [
        {
          key: { slug: 1 },
          options: { unique: true, name: "uniq_campaign_slug" },
        },
        {
          key: { status: 1, categoryId: 1, displayOrder: 1 },
          options: { name: "campaign_public_listing" },
        },
        {
          key: { status: 1, categoryIds: 1, displayOrder: 1 },
          options: { name: "campaign_public_categories_listing" },
        },
        {
          key: { status: 1, displayOrder: 1 },
          options: { name: "campaign_status_order" },
        },
      ],
    },
    {
      collection: "brands",
      operations: [
        {
          key: { slug: 1 },
          options: { unique: true, name: "uniq_brand_slug" },
        },
        {
          key: { status: 1, displayOrder: 1 },
          options: { name: "brand_public_listing" },
        },
      ],
    },
    {
      collection: "applications",
      operations: [
        {
          key: { status: 1, submittedAt: -1 },
          options: { name: "application_status_date" },
        },
        {
          key: { email: 1, submittedAt: -1 },
          options: { name: "application_email_date" },
        },
      ],
    },
    {
      collection: "admins",
      operations: [
        {
          key: { email: 1 },
          options: { unique: true, name: "uniq_admin_email" },
        },
      ],
    },
    {
      collection: "site_settings",
      operations: [
        {
          key: { key: 1 },
          options: { unique: true, name: "uniq_settings_key" },
        },
      ],
    },
  ];

  const created = [];

  for (const group of indexes) {
    const collection = db.collection(group.collection);

    for (const index of group.operations) {
      await collection.createIndex(index.key, index.options);

      created.push({
        collection: group.collection,
        index: index.options.name,
      });
    }
  }

  return created;
}

try {
  const created = await createIndexes();

  console.log(
    JSON.stringify(
      {
        database: databaseName,
        indexesEnsured: created.length,
        indexes: created,
      },
      null,
      2,
    ),
  );
} catch (error) {
  console.error(
    "Database index setup failed:",
    error instanceof Error ? `${error.name}: ${error.message}` : error,
  );

  process.exitCode = 1;
} finally {
  await client.close();
}
