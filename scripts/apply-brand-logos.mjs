import { MongoClient } from "mongodb";
import { readFile } from "node:fs/promises";

const uri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB;
const dryRun = process.argv.includes("--dry-run");

if (!uri || !databaseName) {
  throw new Error("MONGODB_URI and MONGODB_DB must be configured in .env.local.");
}

if (databaseName !== "sprout_pr") {
  throw new Error(`Refusing to update unexpected database: ${databaseName}`);
}

const manifestUrl = new URL("../docs/brand-logo-sources.json", import.meta.url);
const manifest = JSON.parse(await readFile(manifestUrl, "utf8"));
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000 });

try {
  await client.connect();
  const db = client.db(databaseName);
  const brands = db.collection("brands");
  const report = { database: databaseName, dryRun, applied: [], skippedExisting: [], missing: [] };

  for (const asset of manifest.assets) {
    const existing = await brands.findOne(
      { slug: asset.slug },
      { projection: { _id: 0, slug: 1, name: 1, logoUrl: 1 } },
    );

    if (!existing) {
      report.missing.push({ slug: asset.slug, name: asset.name });
      continue;
    }

    if (typeof existing.logoUrl === "string" && existing.logoUrl.trim()) {
      report.skippedExisting.push({ slug: asset.slug, reason: "logoUrl already populated" });
      continue;
    }

    if (!dryRun) {
      const result = await brands.updateOne(
        {
          slug: asset.slug,
          $or: [
            { logoUrl: null },
            { logoUrl: { $exists: false } },
            { logoUrl: "" },
          ],
        },
        {
          $set: {
            logoUrl: asset.logoUrl,
            logoPublicId: null,
            updatedAt: new Date(),
          },
        },
      );

      if (result.modifiedCount !== 1) {
        report.skippedExisting.push({ slug: asset.slug, reason: "record changed during migration" });
        continue;
      }
    }

    report.applied.push({
      slug: asset.slug,
      name: asset.name,
      sourceType: asset.sourceType,
      confidence: asset.confidence,
    });
  }

  console.log(JSON.stringify(report, null, 2));
  if (dryRun) {
    console.log("\nDry run only: no MongoDB records were changed.");
  }
} catch (error) {
  console.error(
    "Brand logo update failed:",
    error instanceof Error ? `${error.name}: ${error.message}` : error,
  );
  process.exitCode = 1;
} finally {
  await client.close();
}
