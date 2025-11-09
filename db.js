import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';

dotenv.config();

const { MONGODB_URI, DB_NAME } = process.env;

if (!MONGODB_URI || !DB_NAME) {
  console.warn('[db] MONGODB_URI or DB_NAME missing. Please check .env');
}

const client = new MongoClient(MONGODB_URI || '', {
  serverSelectionTimeoutMS: 10000,
});

let db = null;

export async function connectDB() {
  if (!MONGODB_URI || !DB_NAME) {
    throw new Error('Missing MONGODB_URI or DB_NAME in environment');
  }
  if (db) return db;
  await client.connect();
  db = client.db(DB_NAME);
  console.log(`[db] connected to MongoDB: ${DB_NAME}`);
  return db;
}

export async function closeDB() {
  if (client) await client.close(true);
}

export { client };
