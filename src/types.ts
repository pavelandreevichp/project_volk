export type MetricKey = 'revenue' | 'orders' | 'averageCheck';
export type DecisionStatus = 'planned' | 'completed' | 'cancelled';
export interface Branch { id: string; name: string }
export interface DayMetric { date: string; revenue: number; orders: number }
export interface Decision {
  id: string; title: string; description: string; metric: MetricKey;
  branchId: string | 'all'; status: DecisionStatus; createdAt: string; reviewDate: string;
}
export interface Period { label: string; days: number }
