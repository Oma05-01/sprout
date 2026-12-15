import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB;

if (!uri || !databaseName) {
  throw new Error("MONGODB_URI and MONGODB_DB must be configured.");
}

if (databaseName !== "sprout_pr") {
  throw new Error(`Refusing to update unexpected database: ${databaseName}`);
}

const fields = [
  "content.homepage.services.kicker",
  "content.homepage.portfolio.kicker",
  "content.homepage.brands.kicker",
  "content.about.founder.kicker",
  "content.about.purpose.kicker",
  "content.about.services.kicker",
  "content.about.difference.kicker",
];

function readPath(source, path) {
  return path.split(".").reduce((value, key) => value?.[key], source);
}

function removeSectionPrefix(value) {
  return value.replace(/^\s*\d{1,3}\s*\/\s*/, "").trim();
}

const client = new MongoClient(uri, {
  serverSelectionTimeoutMS: 10_000,
});

try {
  await client.connect();

  const db = client.db(databaseName);
  const settings = db.collection("site_settings");
  const existing = await settings.findOne({ key: "primary" });

  if (!existing?.content) {
    throw new Error(
      "The primary site settings document does not contain migrated public content.",
    );
  }

  const updates = {};

  for (const path of fields) {
    const current = readPath(existing, path);

    if (typeof current !== "string") {
      throw new Error(`Expected a text section label at ${path}.`);
    }

    const next = removeSectionPrefix(current);

    if (next !== current) updates[path] = next;
  }

  if (Object.keys(updates).length === 0) {
    console.log(
      JSON.stringify(
        {
          database: databaseName,
          result: "already-clean",
          fieldsChecked: fields.length,
          fieldsChanged: 0,
        },
        null,
        2,
      ),
    );
  } else {
    const result = await settings.updateOne(
      { key: "primary" },
      {
        $set: {
          ...updates,
          updatedAt: new Date(),
        },
      },
    );

    if (result.matchedCount !== 1 || result.modifiedCount !== 1) {
      throw new Error("The section-label update did not modify the expected document.");
    }

    console.log(
      JSON.stringify(
        {
          database: databaseName,
          result: "updated",
          fieldsChanged: Object.keys(updates),
          fieldsChecked: fields.length,
        },
        null,
        2,
      ),
    );
  }
} catch (error) {
  console.error(
    "Section heading update failed:",
    error instanceof Error ? `${error.name}: ${error.message}` : error,
  );
  process.exitCode = 1;
} finally {
  await client.close();
}
