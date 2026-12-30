import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults, dayLabel, isDue, selectJobs, toCsv } from '../client/src/jobs.js';
import { application, blankJob, createJob, localDay } from '../shared/application.js';
import { sampleJobs } from '../shared/samples.js';

const now = new Date(2026, 11, 31, 23, 58);
const today = localDay(now);
const jobs = JSON.parse(JSON.stringify(sampleJobs(now)));
test('form and API validate the same calendar days, links and whitespace', () => {
  const values = {
    company: ' Example  ',
    role: '  Developer',
    url: 'https://example.org/jobs',
    followUp: '2028-02-29',
  };
  assert.deepEqual(application.parse({ ...blankJob, ...values }), createJob.parse(values));
  for (const change of [
    { url: 'data:text/html,abc' },
    { followUp: '2027-02-29' },
    { company: '  ' },
  ]) {
    for (const schema of [application, createJob]) {
      assert.equal(schema.safeParse({ ...blankJob, ...values, ...change }).success, false);
    }
  }
});
test('reminders use local days and cross a year boundary correctly', () => {
  assert.equal(today, '2026-12-31');
  assert.equal(dayLabel('2027-01-01', today), 'Tomorrow');
  assert.equal(dayLabel(today, today), 'Today');
  assert.equal(isDue({ followUp: '2026-12-30' }, today), true);
  assert.equal(isDue({ followUp: '2026-12-31', archived: true }, today), false);
  assert.equal(isDue({ followUp: '' }, today), false);
  const list = selectJobs(jobs, 'Follow-ups', '', defaults);
  assert.equal(list.filter((job) => isDue(job, today)).length, 2);
  assert.ok(list.every((j, i) => j.followUp && (!i || j.followUp >= list[i - 1].followUp)));
});
test('combined search and filters, sorting and archive isolation', () => {
  const source = [...jobs, { ...jobs[0], archived: true }];
  assert.equal(selectJobs(source, 'Applications', '', defaults).length, 12);
  assert.equal(selectJobs(source, 'Archive', '', defaults).length, 1);
  const list = selectJobs(source, 'Applications', ' PORTFOLIO ', {
    ...defaults,
    stage: 'Interview',
    mode: 'Hybrid',
  });
  assert.deepEqual(
    list.map((j) => j.company),
    ['Airbnb'],
  );
  const sorted = selectJobs(jobs, 'Applications', '', { ...defaults, order: 'company' });
  assert.equal(sorted[0].company, 'Airbnb');
  assert.equal(jobs[0].company, 'Figma');
});
test('CSV protects formula-like cells and preserves commas, quotes and newlines', () => {
  const csv = toCsv([{ ...jobs[0], company: '=1+1', notes: 'A, "B"\nC' }]);
  assert.ok(csv.includes('"\'=1+1"'));
  assert.ok(csv.includes('"A, ""B""\nC"'));
});
