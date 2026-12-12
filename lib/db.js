import { MongoClient } from 'mongodb';

const DB_NAME = 'Monark';

// Reuse one client across hot reloads (dev) and warm invocations (prod).
const g = globalThis;

function getClient() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set');
  if (!g._monarkMongo) {
    g._monarkMongo = new MongoClient(process.env.MONGODB_URI).connect().catch(err => {
      g._monarkMongo = undefined;
      throw err;
    });
  }
  return g._monarkMongo;
}

export async function getFeedback() {
  const client = await getClient();
  const col = client.db(DB_NAME).collection('feedback');
  if (!g._monarkIndexes) {
    g._monarkIndexes = Promise.all([
      col.createIndex({ sessionId: 1 }, { unique: true }),
      col.createIndex({ createdAt: -1 }),
    ]).catch(err => {
      g._monarkIndexes = undefined;
      throw err;
    });
  }
  await g._monarkIndexes;
  return col;
}