import 'dotenv/config';
import { MongoClient } from 'mongodb';

export async function connect(
  uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/huntboard',
) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
    const jobs = client.db().collection('applications');
    await jobs.createIndex({ updatedAt: -1, _id: -1 });
    return { client, jobs };
  } catch (error) {
    await client.close();
    throw error;
  }
}
