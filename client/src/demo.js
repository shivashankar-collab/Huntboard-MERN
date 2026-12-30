// Only bundled by the standalone demo build. The regular app always calls Express.
import { sampleJobs } from '../../shared/samples.js';
let id = 0;
let rows = JSON.parse(JSON.stringify(sampleJobs())).map((job) => ({ ...job, _id: String(++id) }));

export const api = {
  list: async () => rows,
  create: async (values) => {
    const now = new Date().toISOString();
    const job = { ...values, _id: String(++id), version: 1, createdAt: now, updatedAt: now };
    rows = [job, ...rows];
    return job;
  },
  edit: async (job, values) => {
    const result = {
      ...job,
      ...values,
      version: job.version + 1,
      updatedAt: new Date().toISOString(),
    };
    rows = rows.map((j) => (j._id === job._id ? result : j));
    return result;
  },
  remove: async (job) => {
    rows = rows.filter((j) => j._id !== job._id);
  },
};
