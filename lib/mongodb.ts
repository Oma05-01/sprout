
import { setServers } from "node:dns";
import { MongoClient, type Db } from "mongodb";

// Local development DNS workaround.
// Node's default resolver is refusing Atlas SRV lookups on this machine.
if (process.env.NODE_ENV === "development") {
  setServers(["1.1.1.1"]);
}

const globalForMongo = globalThis as typeof globalThis & {
  _sproutMongoClientPromise?: Promise<MongoClient>;
};

let localClientPromise: Promise<MongoClient> | undefined;

function getClientPromise(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("Missing MONGODB_URI environment variable.");
  }

  const options = {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10_000,
  };

  if (process.env.NODE_ENV === "development") {
    if (!globalForMongo._sproutMongoClientPromise) {
      globalForMongo._sproutMongoClientPromise =
        new MongoClient(uri, options).connect();
    }

    return globalForMongo._sproutMongoClientPromise;
  }

  if (!localClientPromise) {
    localClientPromise = new MongoClient(uri, options).connect();
  }

  return localClientPromise;
}

export async function getDb(): Promise<Db> {
  const databaseName = process.env.MONGODB_DB;

  if (!databaseName) {
    throw new Error("Missing MONGODB_DB environment variable.");
  }

  const client = await getClientPromise();

  return client.db(databaseName);
}
