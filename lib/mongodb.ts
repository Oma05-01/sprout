
import { MongoClient, type Db } from "mongodb";

const uri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB;

if (!uri) {
  throw new Error("Missing MONGODB_URI environment variable.");
}

if (!databaseName) {
  throw new Error("Missing MONGODB_DB environment variable.");
}

const globalForMongo = globalThis as typeof globalThis & {
  _sproutMongoClient?: MongoClient;
};

const options = {
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 10_000,
};

export const mongoClient =
  process.env.NODE_ENV === "development"
    ? (globalForMongo._sproutMongoClient ??=
        new MongoClient(uri, options))
    : new MongoClient(uri, options);

export const mongoDb: Db = mongoClient.db(databaseName);

export async function getDb(): Promise<Db> {
  await mongoClient.connect();
  return mongoDb;
}
