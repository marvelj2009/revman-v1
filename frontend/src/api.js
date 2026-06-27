const BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000/v1';

async function req(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.detail || body.title || `HTTP ${res.status}`);
  return body;
}

export const api = {
  listStructures: () => req('/structures'),
  registerStructure: (s) => req('/structures', { method: 'POST', body: JSON.stringify(s) }),
  pay: (payment, idempotencyKey) =>
    req('/payments', {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(payment),
    }),
  health: () => req('/health'),
};
