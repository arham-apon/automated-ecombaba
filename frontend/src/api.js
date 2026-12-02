// Small wrapper around the local control server (backend/server/server.mjs).

async function call(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Something went wrong (${res.status}).`);
  return data;
}

export const api = {
  status: () => call('GET', '/api/status'),
  sections: () => call('GET', '/api/sections'),
  results: (id) => call('GET', `/api/results/${id}`),
  run: (opts) => call('POST', '/api/run', opts),
  stop: () => call('POST', '/api/stop'),
  cleanup: (runId) => call('POST', '/api/cleanup', { runId }),
  signIn: (role) => call('POST', `/api/signin/${role}`),
};

/** Live stream of the current run. Calls back with every line and when a run starts or ends. */
export function listen({ onHello, onLine, onStart, onEnd }) {
  const es = new EventSource('/api/events');
  es.addEventListener('hello', (e) => onHello?.(JSON.parse(e.data)));
  es.addEventListener('line', (e) => onLine?.(JSON.parse(e.data)));
  es.addEventListener('start', (e) => onStart?.(JSON.parse(e.data)));
  es.addEventListener('end', (e) => onEnd?.(JSON.parse(e.data)));
  return () => es.close();
}

export const fileUrl = (p) => `/files/${p.split('/').map(encodeURIComponent).join('/')}`;
