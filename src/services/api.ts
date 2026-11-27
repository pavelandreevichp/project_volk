import { branches, history, initialDecisions } from '../data/mock';
import type { Branch, DayMetric, Decision } from '../types';

/** Transport boundary. Replace this adapter when the real Gulyash API contract is confirmed. */
const MODE = import.meta.env.VITE_DATA_MODE ?? 'mock';
const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '/api/v1').replace(/\/$/, '');
const STORAGE_KEY = 'golodny-volk-decisions-v1';

export interface AnalyticsQuery { branchId: string; days: number; offset?: number }
export interface AnalyticsPayload { current: DayMetric[]; previous: DayMetric[] }
export class ApiError extends Error {
  constructor(message: string, public status?: number, public code = 'UNKNOWN') { super(message); this.name = 'ApiError'; }
}

function readStoredDecisions(): Decision[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialDecisions;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error('Invalid decisions payload');
    return parsed as Decision[];
  } catch { return initialDecisions; }
}
function writeStoredDecisions(items: Decision[]) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }
  catch { throw new ApiError('Не удалось сохранить данные в браузере. Проверьте доступное место и настройки приватности.', 507, 'LOCAL_STORAGE_FAILED'); }
}
function mockRows(branchId: string, days: number, offset = 0): DayMetric[] {
  const selected = branchId === 'all' ? branches : branches.filter(b => b.id === branchId);
  const end = Math.max(0, 180 - offset * days);
  const start = Math.max(0, end - days);
  const slices = selected.map(b => history[b.id] ?? []);
  return Array.from({ length: Math.max(0, end - start) }, (_, i) => ({
    date: slices[0]?.[start + i]?.date ?? '',
    revenue: slices.reduce((sum, rows) => sum + (rows[start + i]?.revenue ?? 0), 0),
    orders: slices.reduce((sum, rows) => sum + (rows[start + i]?.orders ?? 0), 0),
  }));
}
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try { response = await fetch(`${BASE_URL}${path}`, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } }); }
  catch { throw new ApiError('Сервис временно недоступен. Проверьте подключение и повторите попытку.', undefined, 'NETWORK_ERROR'); }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const messages: Record<number, string> = { 401: 'Требуется авторизация.', 403: 'Недостаточно прав для просмотра этих данных.', 404: 'Запрашиваемые данные не найдены.', 429: 'Слишком много запросов. Попробуйте позже.', 500: 'На стороне сервиса произошла ошибка.' };
    throw new ApiError(body.message ?? messages[response.status] ?? `Ошибка запроса (${response.status}).`, response.status, body.code ?? 'HTTP_ERROR');
  }
  return response.status === 204 ? undefined as T : response.json() as Promise<T>;
}

export const api = {
  mode: MODE,
  async getBranches(): Promise<Branch[]> {
    if (MODE === 'mock') return branches;
    return request<Branch[]>('/locations');
  },
  async getAnalytics(query: AnalyticsQuery): Promise<AnalyticsPayload> {
    if (MODE === 'mock') return { current: mockRows(query.branchId, query.days, 0), previous: mockRows(query.branchId, query.days, 1) };
    const params = new URLSearchParams({ location_id: query.branchId, period_days: String(query.days) });
    return request<AnalyticsPayload>(`/analytics/summary?${params}`);
  },
  async getDecisions(): Promise<Decision[]> {
    if (MODE === 'mock') return readStoredDecisions();
    return request<Decision[]>('/decisions');
  },
  async createDecision(item: Decision): Promise<Decision> {
    if (MODE === 'mock') { const next = [item, ...readStoredDecisions()]; writeStoredDecisions(next); return item; }
    return request<Decision>('/decisions', { method: 'POST', body: JSON.stringify(item) });
  },
  async updateDecision(item: Decision): Promise<Decision> {
    if (MODE === 'mock') { writeStoredDecisions(readStoredDecisions().map(d => d.id === item.id ? item : d)); return item; }
    return request<Decision>(`/decisions/${encodeURIComponent(item.id)}`, { method: 'PATCH', body: JSON.stringify(item) });
  },
};
