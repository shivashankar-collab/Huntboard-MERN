import { z } from 'zod';

export const stages = ['Saved', 'Applied', 'Interview', 'Offer'];
export const modes = ['Remote', 'Hybrid', 'On-site'];
export const types = ['Full-time', 'Internship', 'Part-time', 'Contract'];
export const blankJob = {
  company: '',
  role: '',
  stage: stages[0],
  location: '',
  mode: modes[0],
  type: types[0],
  url: '',
  salary: '',
  followUp: '',
  notes: '',
  archived: false,
};

const required = (label) =>
  z
    .string()
    .trim()
    .min(1, label + ' is required')
    .max(90);
const webLink = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => {
    if (!value) return true;
    try {
      const url = new URL(value);
      return /^https?:\/\//i.test(value) && !url.username && !url.password && !!url.hostname;
    } catch {
      return false;
    }
  }, 'Enter an HTTP or HTTPS link without credentials');

// Calendar reminders represent a local day. Timestamps for writes are separate UTC instants.
export const application = z.strictObject({
  company: required('Company'),
  role: required('Job title'),
  stage: z.enum(stages),
  location: z.string().trim().max(90),
  mode: z.enum(modes),
  type: z.enum(types),
  salary: z.string().trim().max(50),
  url: webLink,
  followUp: z.union([z.literal(''), z.iso.date()], { error: 'Choose a valid calendar date' }),
  notes: z.string().trim().max(3000),
  archived: z.boolean(),
});

export const createJob = z.preprocess(
  (body) =>
    body && typeof body === 'object' && !Array.isArray(body) ? { ...blankJob, ...body } : body,
  application,
);
export const changeJob = application
  .partial()
  .refine((body) => Object.keys(body).length > 0, 'Supply at least one field');

export function localDay(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}
