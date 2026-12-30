import { createApp } from '../server/app.js';
import { sampleJobs } from '../shared/samples.js';
import { testDatabase } from './mongo.js';

const db = await testDatabase();
await db.jobs.insertMany(sampleJobs());
const server = createApp(db.jobs).listen(4183, '127.0.0.1', () => console.log('Test app ready'));
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    server.close();
    db.close().then(() => process.exit(0));
  });
}
