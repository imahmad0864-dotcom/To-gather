import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';

let replSet = null;

/**
 * Start an in-memory **replica set** (single node) and connect Mongoose.
 * A replica set is required so multi-document transactions behave like the real
 * deployment. One instance per test file; files run sequentially.
 */
export async function startTestDb({ dbName = 'to_gather_test' } = {}) {
  if (replSet) {
    return replSet.getUri(dbName);
  }
  replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
  const uri = replSet.getUri(dbName);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 30_000 });
  return uri;
}

export async function stopTestDb() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (replSet) {
    await replSet.stop();
    replSet = null;
  }
}

/**
 * Remove every document from every collection (indexes are preserved).
 */
export async function clearTestDb() {
  const { db } = mongoose.connection;
  if (!db) return;
  const collections = await db.collections();
  await Promise.all(
    collections
      .filter((collection) => !collection.collectionName.startsWith('system.'))
      .map((collection) => collection.deleteMany({})),
  );
}
