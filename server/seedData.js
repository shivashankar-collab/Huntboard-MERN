import { sampleJobs } from '../shared/samples.js';

export async function seedIfEmpty(jobs) {
  if (await jobs.findOne({}, { projection: { _id: 1 } })) return 0;
  const { insertedCount } = await jobs.insertMany(sampleJobs());
  return insertedCount;
}
