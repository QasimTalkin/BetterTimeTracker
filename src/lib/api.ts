export type LoginResponse = { token: string; user: { id: number; username: string; email: string } };

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:4000/api';

function getToken() {
  return localStorage.getItem('token');
}

async function request(path: string, options: RequestInit = {}) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as any) || {}),
  };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) throw new Error((await res.json()).error || 'Request failed');
  return res.json();
}

type CategoryDto = { id: number; name: string; user?: { id: number } | null };

export const api = {
  signup: (data: { username: string; email: string; password: string }) =>
    request('/auth/signup', { method: 'POST', body: JSON.stringify(data) }) as Promise<LoginResponse>,
  login: (data: { identifier: string; password: string }) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(data) }) as Promise<LoginResponse>,
  categories: () => request('/categories') as Promise<Array<CategoryDto>>,
  addCategory: (name: string) => request('/categories', { method: 'POST', body: JSON.stringify({ name }) }),
  deleteCategory: (id: number) => request(`/categories/${id}`, { method: 'DELETE' }),
  start: (categoryId: number, description?: string) => request('/timer/start', { method: 'POST', body: JSON.stringify({ categoryId, description }) }),
  pause: () => request('/timer/pause', { method: 'POST' }),
  resume: () => request('/timer/resume', { method: 'POST' }),
  stop: (categoryId?: number) => request('/timer/stop', { method: 'POST', body: JSON.stringify(categoryId ? { categoryId } : {}) }),
  summary: (period: 'daily'|'weekly'|'monthly') => request(`/summary?period=${period}`) as Promise<Record<string, number>>,
  logs: (params?: { from?: string; to?: string; categoryId?: number }) => {
    const q = new URLSearchParams();
    if (params?.from) q.append('from', params.from);
    if (params?.to) q.append('to', params.to);
    if (params?.categoryId) q.append('categoryId', String(params.categoryId));
    const qs = q.toString();
    return request(`/logs${qs ? `?${qs}` : ''}`) as Promise<any[]>;
  },
};
