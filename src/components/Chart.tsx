import type { DayMetric } from '../types';

export default function Chart({ current, previous }: { current: DayMetric[]; previous: DayMetric[] }) {
  const count = Math.min(30, current.length, previous.length);
  const a = current.slice(-count); const b = previous.slice(-count);
  const max = Math.max(1, ...a.map(x => x.revenue), ...b.map(x => x.revenue)) * 1.08;
  const points = (rows: DayMetric[]) => rows.map((r, i) => `${count <= 1 ? 0 : (i / (count - 1)) * 700},${190 - (r.revenue / max) * 165}`).join(' ');
  const labels = [a[0]?.date, a[Math.floor(count / 2)]?.date, a[count - 1]?.date].filter(Boolean);
  return <div className="chart-wrap">
    <div className="chart-legend"><span><i className="legend-dot blue"/>Текущий период</span><span><i className="legend-dot gray"/>Предыдущий период</span></div>
    <svg className="chart" viewBox="0 0 700 220" role="img" aria-label="Сравнение выручки по дням">
      {[35,85,135,185].map(y => <line key={y} x1="0" x2="700" y1={y} y2={y} className="gridline"/>)}
      <polyline points={points(b)} className="chart-line previous"/>
      <polyline points={points(a)} className="chart-line current"/>
    </svg>
    <div className="chart-labels">{labels.map((d, i) => <span key={`${d}-${i}`}>{new Date(`${d}T12:00:00`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}</span>)}</div>
  </div>;
}
