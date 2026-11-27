import type { Branch, DayMetric, Decision, Period } from '../types';

export const branches: Branch[] = [
  { id: 'lenina', name: 'Ленина' },
  { id: '8-marta', name: '8 марта' },
  { id: 'novgorodtsevoy', name: 'Новгородцевой' },
  { id: 'pshamanova', name: 'ПШаманова' },
  { id: 'krestinskogo', name: 'Крестинского' },
];
export const periods: Period[] = [
  { label: '7 дней', days: 7 }, { label: '30 дней', days: 30 }, { label: '90 дней', days: 90 },
];

// Детерминированная генерация mock-истории: все метрики считаются из дневных заказов.
const profiles = [
  { revenue: 56500, orders: 49, drift: -0.004 },
  { revenue: 42800, orders: 39, drift: -0.002 },
  { revenue: 39100, orders: 36, drift: 0.001 },
  { revenue: 47200, orders: 42, drift: -0.006 },
  { revenue: 51600, orders: 46, drift: 0.002 },
];
export const history: Record<string, DayMetric[]> = Object.fromEntries(branches.map((branch, index) => {
  const p = profiles[index];
  const rows = Array.from({ length: 180 }, (_, day) => {
    const date = new Date(); date.setDate(date.getDate() - (179 - day));
    const wave = Math.sin(day * 0.43 + index) * 0.11 + Math.cos(day * 0.17 + index) * 0.055;
    const weekend = [0, 6].includes(date.getDay()) ? 1.13 : 1;
    const recentDip = day > 145 && index === 0 ? 0.91 : day > 155 && index === 3 ? 0.92 : 1;
    const orders = Math.max(8, Math.round(p.orders * (1 + wave) * weekend * (1 + p.drift * day) * recentDip));
    const average = 1110 + index * 24 + Math.sin(day * 0.19 + index) * 58;
    return { date: date.toISOString().slice(0, 10), orders, revenue: Math.round(orders * average) };
  });
  return [branch.id, rows];
}));

export const initialDecisions: Decision[] = [
  { id: 'd-101', title: 'Проверить снижение среднего чека', description: 'Изучить состав заказов и изменения в ассортименте.', metric: 'averageCheck', branchId: 'lenina', status: 'planned', createdAt: new Date(Date.now() - 86400000 * 2).toISOString(), reviewDate: new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10) },
  { id: 'd-102', title: 'Сравнить динамику заказов по точкам', description: 'Проверить, связано ли снижение с отдельной точкой.', metric: 'orders', branchId: 'all', status: 'completed', createdAt: new Date(Date.now() - 86400000 * 6).toISOString(), reviewDate: new Date(Date.now() - 86400000).toISOString().slice(0, 10) },
];
