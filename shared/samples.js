import { createJob, localDay } from './application.js';

// Illustrative applications only. These are not real vacancies or user data.
const examples = [
  [
    'Figma',
    'Product Designer',
    'Saved',
    'Bengaluru',
    'Hybrid',
    null,
    'Tailor portfolio to the design systems team.',
  ],
  ['Spotify', 'Frontend Engineer', 'Saved', 'Mumbai', 'Remote', null, '', 'Internship'],
  [
    'Linear',
    'Full Stack Engineer',
    'Saved',
    'India',
    'Remote',
    2,
    'Check the application requirements.',
  ],
  ['GitHub', 'Software Engineer', 'Saved', 'Hyderabad', 'Hybrid', null, ''],
  [
    'Stripe',
    'Backend Engineer',
    'Applied',
    'Bengaluru',
    'Hybrid',
    0,
    'Follow up with the recruiter about the API team.',
  ],
  [
    'Notion',
    'Product Engineer',
    'Applied',
    'India',
    'Remote',
    3,
    'Send a link to the collaboration demo.',
  ],
  ['Dropbox', 'Android Developer', 'Applied', 'Pune', 'On-site', null, '', 'Contract'],
  ['Vercel', 'Developer Advocate', 'Applied', 'India', 'Remote', 4, ''],
  [
    'Airbnb',
    'UX Designer',
    'Interview',
    'Gurugram',
    'Hybrid',
    1,
    'Portfolio review with the design lead.',
  ],
  [
    'Atlassian',
    'Software Engineer',
    'Interview',
    'Bengaluru',
    'Remote',
    0,
    'Review system design and caching trade-offs.',
  ],
  ['Framer', 'Design Engineer', 'Interview', 'Mumbai', 'Hybrid', 5, 'Prepare a prototype.'],
  [
    'Supabase',
    'Full Stack Developer',
    'Offer',
    'India',
    'Remote',
    2,
    'Review the offer and confirm the joining date.',
  ],
];

export function sampleJobs(now = new Date()) {
  return examples.map(
    ([company, role, stage, location, mode, offset, notes, type = 'Full-time'], i) => {
      const day = new Date(now);
      day.setDate(day.getDate() + offset);
      const date = new Date(now.getTime() - (i + 1) * 86400000);
      const fields = createJob.parse({
        company,
        role,
        stage,
        location,
        mode,
        notes,
        type,
        url: 'https://' + company.toLowerCase() + (company === 'Linear' ? '.app' : '.com'),
        followUp: offset === null ? '' : localDay(day),
      });
      return { ...fields, version: 1, createdAt: date, updatedAt: date };
    },
  );
}
