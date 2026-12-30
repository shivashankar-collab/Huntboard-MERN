import { connect } from './database.js';
import { seedIfEmpty } from './seedData.js';

const { client, jobs } = await connect();
try {
  const count = await seedIfEmpty(jobs);
  console.log(
    count
      ? 'Added ' + count + ' fictional applications.'
      : 'Applications already exist. No sample data inserted.',
  );
} finally {
  await client.close();
}
