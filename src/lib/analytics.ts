import { branches, history } from '../data/mock';
import type { DayMetric, MetricKey } from '../types';

export function getRows(branchId: string, days: number, offset = 0): DayMetric[] {
  const selected = branchId === 'all' ? branches : branches.filter(b => b.id === branchId);
  const end = Math.max(0, 180 - offset * days);
  const start = Math.max(0, end - days);
  const slices = selected.map(b => history[b.id].slice(start, end));
  const length = Math.max(0, end - start);
  return Array.from({ length }, (_, i) => ({
    date: slices[0]?.[i]?.date ?? '',
    revenue: slices.reduce((sum, rows) => sum + (rows[i]?.revenue ?? 0), 0),
    orders: slices.reduce((sum, rows) => sum + (rows[i]?.orders ?? 0), 0),
  }));
}
export function summarize(rows: DayMetric[]) {
  const revenue = rows.reduce((s, r) => s + r.revenue, 0);
  const orders = rows.reduce((s, r) => s + r.orders, 0);
  return { revenue, orders, averageCheck: orders ? revenue / orders : 0 };
}
export function percentChange(current: number, previous: number) {
  return previous === 0 ? null : ((current - previous) / previous) * 100;
}
export function formatMoney(value: number) {
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(value) + ' ₽';
}
export function formatCompactMoney(value: number) {
  return new Intl.NumberFormat('ru-RU', { notation: 'compact', maximumFractionDigits: 1 }).format(value) + ' ₽';
}
export function formatNumber(value: number) { return new Intl.NumberFormat('ru-RU').format(value); }
export function formatPercent(value: number | null) {
  if (value === null) return 'Нет сравнения';
  return `${value > 0 ? '+' : ''}${value.toFixed(1).replace('.', ',')}%`;
}
export function metricLabel(key: MetricKey) {
  return key === 'revenue' ? 'Выручка' : key === 'orders' ? 'Количество заказов' : 'Средний чек';
}
