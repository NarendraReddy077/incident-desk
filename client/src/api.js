async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Cannot reach the server');
  return data;
}

export const api = {
  list: (status) => request(`/incidents${status ? `?status=${status}` : ''}`),
  stats: () => request('/stats'),
  create: (body) => request('/incidents', { method: 'POST', body: JSON.stringify(body) }),
  move: (id, status) => request(`/incidents/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  remove: (id) => request(`/incidents/${id}`, { method: 'DELETE' }),
};
