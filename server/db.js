// Database connection and repository manager
import { MongoClient } from 'mongodb';
import { MONGODB_URI, isTest } from './config.js';
import { memoryRepo } from './repos/memoryRepo.js';
import { MongoRepository } from './repos/mongoRepo.js';

let client = null;
let activeRepo = memoryRepo;
let dbStatus = 'memory';

export async function initDb() {
  const uri = process.env.MONGODB_URI_TEST || MONGODB_URI;
  if (!uri || uri.trim() === '') {
    console.log('[DB] No MONGODB_URI provided. Running with In-Memory Repository.');
    activeRepo = memoryRepo;
    dbStatus = 'memory';
    return { repo: activeRepo, status: dbStatus };
  }

  try {
    client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
    });
    await client.connect();
    const db = client.db();
    const mongoRepo = new MongoRepository(db);
    await mongoRepo.initIndexes();
    activeRepo = mongoRepo;
    dbStatus = 'connected';
    console.log(`[DB] Connected successfully to MongoDB Atlas database: "${db.databaseName}"`);
    return { repo: activeRepo, status: dbStatus };
  } catch (err) {
    console.warn('[DB] Failed to connect to MongoDB Atlas, falling back to In-Memory Repository:', err.message);
    activeRepo = memoryRepo;
    dbStatus = 'memory';
    return { repo: activeRepo, status: dbStatus };
  }
}

export function getRepo() {
  return activeRepo;
}

export function getDbStatus() {
  return dbStatus;
}

export async function closeDb() {
  if (client) {
    try {
      await client.close();
    } catch {}
    client = null;
  }
  dbStatus = 'memory';
  activeRepo = memoryRepo;
}
