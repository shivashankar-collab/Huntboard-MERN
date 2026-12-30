export const defaults = { mode: '', type: '', stage: '', order: 'updated' };
export const isDue = (job, today) => !job.archived && !!job.followUp && job.followUp <= today;

const byDate = (a, b) => (a.followUp || '9999-99-99').localeCompare(b.followUp || '9999-99-99');
const byCompany = (a, b) => a.company.localeCompare(b.company);
export function selectJobs(jobs, tab, search, filters) {
  const term = search.trim().toLowerCase();
  const result = jobs.filter((j) => {
    if (j.archived !== (tab === 'Archive')) return false;
    if (tab === 'Follow-ups' && !j.followUp) return false;
    if (['type', 'mode', 'stage'].some((key) => filters[key] && j[key] !== filters[key]))
      return false;
    return [j.company, j.role, j.location, j.notes].some((value) =>
      value.toLowerCase().includes(term),
    );
  });
  if (filters.order === 'company') return result.sort(byCompany);
  if (filters.order === 'date' || (tab === 'Follow-ups' && filters.order === 'updated'))
    return result.sort(byDate);
  return result.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function dayLabel(day, today) {
  if (day === today) return 'Today';
  if (Date.parse(day) - Date.parse(today) === 86400000) return 'Tomorrow';
  return new Date(day + 'T12:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: day.slice(0, 4) !== today.slice(0, 4) ? 'numeric' : undefined,
  });
}

export function toCsv(jobs) {
  const fields = [
    'company',
    'role',
    'stage',
    'location',
    'mode',
    'type',
    'salary',
    'followUp',
    'url',
    'notes',
    'archived',
    'createdAt',
    'updatedAt',
  ];
  const escape = (value) => {
    const s = String(value);
    const safe = /^\s*[=+@-]/.test(s) ? "'" + s : s;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  return [
    fields.join(','),
    ...jobs.map((job) => fields.map((key) => escape(job[key])).join(',')),
  ].join('\r\n');
}

export function exportJobs(jobs) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob(['\uFEFF' + toCsv(jobs)], { type: 'text/csv;charset=utf-8' }),
  );
  link.download = 'huntboard.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
