const endpoint = '/api/applications';

async function request(method, job, values) {
  const headers = {};
  if (job) headers['If-Match'] = '"' + job.version + '"';
  if (values) headers['Content-Type'] = 'application/json';
  let response;
  try {
    response = await fetch(endpoint + (job ? '/' + job._id : ''), {
      method,
      headers,
      body: JSON.stringify(values),
    });
  } catch {
    throw new Error('Connection failed. Check your network and try again.');
  }
  if (response.status === 204) return;
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw Object.assign(new Error(data?.error || 'The server did not return application data.'), {
      status: response.status,
      fields: data?.fields,
    });
  }
  return data;
}

export const api = {
  list: () => request('GET'),
  create: (values) => request('POST', null, values),
  edit: (job, values) => request('PATCH', job, values),
  remove: (job) => request('DELETE', job),
};
