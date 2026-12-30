import { MongoMemoryServer } from 'mongodb-memory-server-core';
import { connect } from '../server/database.js';

// Always start an isolated, real mongod. The test database never uses MONGODB_URI.
export async function testDatabase() {
  const mongo = await MongoMemoryServer.create({
    binary: { version: '7.0.14' },
    instance: { args: process.platform === 'win32' ? [] : ['--nounixsocket'] },
  });
  try {
    const { client, jobs } = await connect(mongo.getUri('huntboard_test'));
    return {
      jobs,
      async close() {
        await client.close();
        await mongo.stop();
      },
    };
  } catch (error) {
    await mongo.stop();
    throw error;
  }
}
