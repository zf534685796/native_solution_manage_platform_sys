const base = '/api';

async function getJson<T>(path: string): Promise<T> {
  const r = await fetch(base + path);
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return r.json();
}

async function postJson<T>(path: string, body?: any): Promise<T> {
  const r = await fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return r.json();
}

async function putJson<T>(path: string, body: any): Promise<T> {
  const r = await fetch(base + path, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return r.json();
}

async function patchJson<T>(path: string, body: any): Promise<T> {
  const r = await fetch(base + path, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return r.json();
}

async function del<T>(path: string): Promise<T> {
  const r = await fetch(base + path, { method: 'DELETE' });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return r.json();
}

export const api = {
  meta: () => getJson<any>('/meta'),
  opportunities: (params: { search?: string; status?: string; owner?: string } = {}) => {
    const q = new URLSearchParams();
    if (params.search) q.set('search', params.search);
    if (params.status) q.set('status', params.status);
    if (params.owner) q.set('owner', params.owner);
    return getJson<{ items: any[] }>(`/opportunities?${q}`);
  },
  createOpportunity: (o: any) => postJson('/opportunities', o),
  updateOpportunity: (id: number, o: any) => putJson(`/opportunities/${id}`, o),
  updateRisk: (id: number, risk_note: string) => patchJson(`/opportunities/${id}/risk`, { risk_note }),
  deleteOpportunity: (id: number) => del(`/opportunities/${id}`),
  stages: () => getJson<any>('/stats/stages'),
  scenarios: () => getJson<{ items: any[] }>('/stats/scenarios'),
  weekly: (week?: string) => getJson<any>(`/weekly${week ? `?week=${week}` : ''}`),
  weeklyWeeks: () => getJson<any>('/weekly/weeks'),
  agentSync: (kind: 'opportunities' | 'weekly') => postJson('/agent/sync', { kind }),
  agentPreview: () => getJson<any>('/agent/preview'),
};
