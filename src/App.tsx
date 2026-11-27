import { useEffect, useMemo, useState } from 'react';
import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, CalendarDays, Check, ChevronDown, CircleHelp, ClipboardList, LayoutDashboard, Plus, SlidersHorizontal, TrendingDown, Wallet, X, Utensils, Menu as MenuIcon } from 'lucide-react';
import Chart from './components/Chart';
import DecisionModal from './components/DecisionModal';
import { branches, periods } from './data/mock';
import { api, ApiError } from './services/api';
import { formatCompactMoney, formatMoney, formatNumber, formatPercent, metricLabel, percentChange, summarize } from './lib/analytics';
import type { Decision, DecisionStatus, MetricKey } from './types';
import { TrendingUp } from 'lucide-react';

type Screen = 'overview' | 'details' | 'decisions';
type Metric = { key: MetricKey; label: string; value: number; previous: number; change: number | null };
function dateLabel(value: string) { return new Date(`${value}T12:00:00`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' }); }

export default function App() {
  const [screen, setScreen] = useState<Screen>('overview');
  const [branchId, setBranchId] = useState('all');
  const [days, setDays] = useState(30);
  const [metricKey, setMetricKey] = useState<MetricKey>('revenue');
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [currentRows, setCurrentRows] = useState<import('./types').DayMetric[]>([]);
  const [previousRows, setPreviousRows] = useState<import('./types').DayMetric[]>([]);
  const [branchRowsData, setBranchRowsData] = useState<{ branch: typeof branches[number]; revenue: number; orders: number; averageCheck: number; change: number | null }[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Decision | undefined>();
  const [mobileNav, setMobileNav] = useState(false);
  const [notice, setNotice] = useState('');
  async function loadData() {
    setLoading(true); setLoadError('');
    try {
      const [analytics, allBranchAnalytics, savedDecisions] = await Promise.all([
        api.getAnalytics({ branchId, days }),
        Promise.all(branches.map(async branch => ({ branch, data: await api.getAnalytics({ branchId: branch.id, days }) }))),
        api.getDecisions(),
      ]);
      setCurrentRows(analytics.current); setPreviousRows(analytics.previous); setDecisions(savedDecisions);
      setBranchRowsData(allBranchAnalytics.map(({ branch, data }) => { const a = summarize(data.current); const b = summarize(data.previous); return { branch, ...a, change: percentChange(a.revenue, b.revenue) }; }));
    } catch (error) { setLoadError(error instanceof ApiError ? error.message : 'Не удалось загрузить данные. Повторите попытку.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { void loadData(); }, [branchId, days]);
  const current = useMemo(() => summarize(currentRows), [currentRows]);
  const previous = useMemo(() => summarize(previousRows), [previousRows]);
  const metrics: Metric[] = [
    { key: 'revenue', label: 'Выручка', value: current.revenue, previous: previous.revenue, change: percentChange(current.revenue, previous.revenue) },
    { key: 'orders', label: 'Количество заказов', value: current.orders, previous: previous.orders, change: percentChange(current.orders, previous.orders) },
    { key: 'averageCheck', label: 'Средний чек', value: current.averageCheck, previous: previous.averageCheck, change: percentChange(current.averageCheck, previous.averageCheck) },
  ];
  const selectedMetric = metrics.find(m => m.key === metricKey)!;
  const branchRows = branchRowsData;
  const insights = metrics.filter(m => m.change !== null && Math.abs(m.change) >= 10).sort((a, b) => Math.abs(b.change!) - Math.abs(a.change!));
  const branchName = branchId === 'all' ? 'Все точки' : branches.find(b => b.id === branchId)?.name ?? 'Все точки';
  async function saveDecision(item: Decision) {
    try {
      if (editing) await api.updateDecision(item); else await api.createDecision(item);
      setDecisions(old => editing ? old.map(d => d.id === item.id ? item : d) : [item, ...old]);
      setModalOpen(false); setEditing(undefined); setNotice(editing ? 'Решение обновлено' : 'Решение добавлено в журнал');
      window.setTimeout(() => setNotice(''), 2600);
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Не удалось сохранить решение'); }
  }
  function openEdit(item: Decision) { setEditing(item); setModalOpen(true); }
  async function changeStatus(id: string, status: DecisionStatus) { const item = decisions.find(d => d.id === id); if (!item) return; try { const updated = { ...item, status }; await api.updateDecision(updated); setDecisions(old => old.map(d => d.id === id ? updated : d)); } catch (error) { setNotice(error instanceof Error ? error.message : 'Не удалось изменить статус'); } }
  function navigate(next: Screen) { setScreen(next); setMobileNav(false); }
  const pageTitle = screen === 'overview' ? 'Обзор бизнеса' : screen === 'details' ? metricLabel(metricKey) : 'Журнал решений';

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? 'open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Utensils size={21}/></div><div><strong>Голодный волк</strong><span>АНАЛИТИКА РЕСТОРАНА</span></div><button className="mobile-close icon-button" onClick={() => setMobileNav(false)}><X size={18}/></button></div>
      <div className="workspace-label">РАБОЧЕЕ ПРОСТРАНСТВО</div>
      <div className="workspace"><div className="workspace-avatar">В</div><div><strong>Сеть ресторанов</strong><span>5 заведений</span></div><ChevronDown size={16}/></div>
      <div className="nav-label">АНАЛИТИКА</div>
      <nav className="main-nav">
        <button className={screen === 'overview' ? 'active' : ''} onClick={() => navigate('overview')}><LayoutDashboard size={18}/>Обзор бизнеса</button>
        <button className={screen === 'details' ? 'active' : ''} onClick={() => navigate('details')}><Activity size={18}/>Детализация</button>
        <button className={screen === 'decisions' ? 'active' : ''} onClick={() => navigate('decisions')}><ClipboardList size={18}/>Журнал решений<span className="nav-count">{decisions.length}</span></button>
      </nav>
      <div className="sidebar-bottom"><div className="demo-note"><div className="demo-note-icon"><CircleHelp size={17}/></div><div><strong>Демо-версия</strong><p>Используются тестовые данные. Интеграция с Гуляш Тех не подключена.</p></div></div><div className="profile"><div className="profile-avatar">А</div><div><strong>Александр</strong><span>Собственник</span></div><ChevronDown size={16}/></div></div>
    </aside>
    {mobileNav && <button className="mobile-scrim" aria-label="Закрыть меню" onClick={() => setMobileNav(false)}/>}
    <main className="main-area">
      <header className="topbar"><button className="mobile-menu icon-button" onClick={() => setMobileNav(true)}><MenuIcon size={20}/></button><div className="breadcrumbs">Голодный волк <span>/</span> <strong>{pageTitle}</strong></div><div className="top-actions"><span className="data-badge"><i/>Демо-данные</span><button className="icon-button notification" aria-label="Уведомления"><Bell size={18}/><i/></button><div className="top-avatar">А</div></div></header>
      <div className="content">
        {loadError && <div className="error-banner" role="alert"><div><strong>Не удалось загрузить данные</strong><p>{loadError}</p></div><button className="button secondary" onClick={() => void loadData()}>Повторить</button></div>}
        {loading && <div className="loading-banner" role="status">Загружаем данные…</div>}
        <div className="page-heading"><div><div className="eyebrow">ПАНЕЛЬ УПРАВЛЕНИЯ</div><h1>{pageTitle}</h1><p>{screen === 'overview' ? 'Следите за показателями и замечайте важные изменения в работе сети.' : screen === 'details' ? 'Изучите динамику показателя и сравните результаты заведений.' : 'Фиксируйте управленческие действия и возвращайтесь к их результатам.'}</p></div>{screen === 'decisions' && <button className="button primary" onClick={() => { setEditing(undefined); setModalOpen(true); }}><Plus size={17}/>Новое решение</button>}</div>
        <div className="filters"><label className="filter-select"><Utensils size={16}/><select aria-label="Точка заведения" value={branchId} onChange={e => setBranchId(e.target.value)}><option value="all">Все точки</option>{branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select><ChevronDown size={15}/></label><label className="filter-select"><CalendarDays size={16}/><select aria-label="Период" value={days} onChange={e => setDays(Number(e.target.value))}>{periods.map(p => <option key={p.days} value={p.days}>{p.label}</option>)}</select><ChevronDown size={15}/></label><span className="period-caption">Сравнение с предыдущими {days} днями</span></div>
        {!loading && !loadError && screen === 'overview' && <>
          <section className="metric-grid">
            {metrics.map((m, i) => <button className={`metric-card ${metricKey === m.key ? 'metric-selected' : ''}`} key={m.key} onClick={() => { setMetricKey(m.key); setScreen('details'); }}><div className="metric-top"><span>{m.label}</span><span className={`metric-icon metric-icon-${i}`}><>{i === 0 ? <Wallet size={18}/> : i === 1 ? <Activity size={18}/> : <TrendingUp size={18}/>}</></span></div><div className="metric-value">{m.key === 'revenue' ? formatCompactMoney(m.value) : m.key === 'orders' ? formatNumber(m.value) : formatMoney(m.value)}</div><div className="metric-foot"><span className={`change ${m.change !== null && m.change >= 0 ? 'positive' : 'negative'}`}>{m.change !== null && m.change >= 0 ? <ArrowUpRight size={15}/> : <ArrowDownRight size={15}/>} {formatPercent(m.change)}</span><span>к прошлому периоду</span></div></button>)}
            <div className="metric-card insight-summary"><div className="metric-top"><span>Требуют внимания</span><span className="metric-icon metric-icon-warn"><SlidersHorizontal size={18}/></span></div><div className="metric-value">{insights.length}</div><div className="metric-foot"><span className="attention-label">Отклонения</span><span>порог ±10%</span></div></div>
          </section>
          <section className="overview-grid"><div className="panel chart-panel"><div className="panel-heading"><div><h2>Динамика выручки</h2><p>{branchName} · {days} дней</p></div><button className="text-button" onClick={() => { setMetricKey('revenue'); navigate('details'); }}>Подробнее <ArrowRight size={15}/></button></div><Chart current={currentRows} previous={previousRows}/></div>
            <div className="panel insights-panel"><div className="panel-heading"><div><h2>Требуют внимания</h2><p>Изменения относительно прошлого периода</p></div><span className="count-pill">{insights.length}</span></div>{insights.length ? <div className="insight-list">{insights.map(m => <button className="insight-item" key={m.key} onClick={() => { setMetricKey(m.key); navigate('details'); }}><span className="insight-alert"><TrendingDown size={17}/></span><span className="insight-copy"><strong>{m.label}</strong><small>Показатель изменился на {formatPercent(m.change)}</small></span><span className="insight-change">{formatPercent(m.change)}</span><ArrowRight className="insight-arrow" size={15}/></button>)}</div> : <div className="empty-inline"><Check size={19}/>Значимых отклонений не обнаружено</div>}<div className="insight-footnote">Отклонение — сигнал для проверки, а не установленная причина проблемы.</div></div></section>
          <section className="panel branch-panel"><div className="panel-heading"><div><h2>Показатели по точкам</h2><p>Сравнение выручки за выбранный период</p></div><span className="muted-tag">{branches.length} заведений</span></div><div className="table-scroll"><table><thead><tr><th>Заведение</th><th>Выручка</th><th>Заказы</th><th>Средний чек</th><th>Динамика</th><th/></tr></thead><tbody>{branchRows.map(row => <tr key={row.branch.id}><td><span className="branch-name"><span className="branch-dot"/>{row.branch.name}</span></td><td className="table-strong">{formatMoney(row.revenue)}</td><td>{formatNumber(row.orders)}</td><td>{formatMoney(row.averageCheck)}</td><td><span className={`change ${row.change !== null && row.change >= 0 ? 'positive' : 'negative'}`}>{row.change !== null && row.change >= 0 ? <ArrowUpRight size={14}/> : <ArrowDownRight size={14}/>} {formatPercent(row.change)}</span></td><td><button className="row-action" onClick={() => { setBranchId(row.branch.id); setMetricKey('revenue'); navigate('details'); }} aria-label={`Открыть ${row.branch.name}`}><ArrowRight size={16}/></button></td></tr>)}</tbody></table></div></section>
        </>}
        {!loading && !loadError && screen === 'details' && <>
          <div className="detail-summary-grid"><div className="panel detail-main-value"><span className="detail-label">{selectedMetric.label} · {branchName}</span><strong>{metricKey === 'revenue' ? formatMoney(selectedMetric.value) : metricKey === 'orders' ? formatNumber(selectedMetric.value) : formatMoney(selectedMetric.value)}</strong><span className={`change ${selectedMetric.change !== null && selectedMetric.change >= 0 ? 'positive' : 'negative'}`}>{selectedMetric.change !== null && selectedMetric.change >= 0 ? <ArrowUpRight size={15}/> : <ArrowDownRight size={15}/>} {formatPercent(selectedMetric.change)} к предыдущему периоду</span></div><div className="panel detail-previous"><span>Предыдущий период</span><strong>{metricKey === 'revenue' ? formatMoney(selectedMetric.previous) : metricKey === 'orders' ? formatNumber(selectedMetric.previous) : formatMoney(selectedMetric.previous)}</strong><small>Сопоставимый период · {days} дней</small></div><div className="panel detail-previous"><span>Абсолютное изменение</span><strong>{selectedMetric.change === null ? '—' : (selectedMetric.value - selectedMetric.previous > 0 ? '+' : '−') + (metricKey === 'orders' ? formatNumber(Math.abs(selectedMetric.value - selectedMetric.previous)) : formatMoney(Math.abs(selectedMetric.value - selectedMetric.previous)))}</strong><small>Относительно прошлого периода</small></div></div>
          <section className="panel chart-panel detail-chart"><div className="panel-heading"><div><h2>Динамика за период</h2><p>Текущий период и предыдущий сопоставимый период</p></div><span className="muted-tag">{days} дней</span></div><Chart current={currentRows} previous={previousRows}/></section>
          <section className="panel branch-panel"><div className="panel-heading"><div><h2>Сравнение заведений</h2><p>Выручка и изменение относительно прошлого периода</p></div></div><div className="table-scroll"><table><thead><tr><th>Заведение</th><th>Выручка</th><th>Заказы</th><th>Средний чек</th><th>Динамика</th></tr></thead><tbody>{branchRows.map(row => <tr key={row.branch.id}><td><span className="branch-name"><span className="branch-dot"/>{row.branch.name}</span></td><td className="table-strong">{formatMoney(row.revenue)}</td><td>{formatNumber(row.orders)}</td><td>{formatMoney(row.averageCheck)}</td><td><span className={`change ${row.change !== null && row.change >= 0 ? 'positive' : 'negative'}`}>{formatPercent(row.change)}</span></td></tr>)}</tbody></table></div></section>
          <div className="detail-action"><div><strong>Есть гипотеза, что нужно изменить?</strong><span>Зафиксируйте действие и вернитесь к показателям позже.</span></div><button className="button primary" onClick={() => { setEditing(undefined); setModalOpen(true); }}><Plus size={17}/>Зафиксировать решение</button></div>
        </>}
        {!loading && !loadError && screen === 'decisions' && <section className="panel decisions-panel"><div className="panel-heading"><div><h2>Все решения</h2><p>История управленческих действий по сети</p></div><span className="muted-tag">{decisions.length} записей</span></div>{decisions.length ? <div className="table-scroll"><table><thead><tr><th>Решение</th><th>Показатель</th><th>Точка</th><th>Создано</th><th>Повторная оценка</th><th>Статус</th><th/></tr></thead><tbody>{decisions.map(d => <tr key={d.id}><td><div className="decision-title">{d.title}</div><div className="decision-description">{d.description || 'Описание не добавлено'}</div></td><td>{metricLabel(d.metric)}</td><td>{d.branchId === 'all' ? 'Все точки' : branches.find(b => b.id === d.branchId)?.name}</td><td>{dateLabel(d.createdAt.slice(0, 10))}</td><td>{dateLabel(d.reviewDate)}</td><td><select className={`status-select status-${d.status}`} aria-label="Статус решения" value={d.status} onChange={e => changeStatus(d.id, e.target.value as DecisionStatus)}><option value="planned">Запланировано</option><option value="completed">Выполнено</option><option value="cancelled">Отменено</option></select></td><td><button className="row-action" onClick={() => openEdit(d)} aria-label="Редактировать решение">⋯</button></td></tr>)}</tbody></table></div> : <div className="empty-state"><div className="empty-icon"><ClipboardList size={25}/></div><h3>Пока нет решений</h3><p>Добавьте первое управленческое действие, чтобы отслеживать его результат.</p><button className="button primary" onClick={() => setModalOpen(true)}><Plus size={17}/>Новое решение</button></div>}</section>}
        <footer className="footer"><span>© 2026 Голодный волк · MVP-прототип</span><span>Показатели рассчитаны на демонстрационных данных</span></footer>
      </div>
    </main>
    {modalOpen && <DecisionModal initial={editing} defaultMetric={metricKey} defaultBranch={branchId} onClose={() => { setModalOpen(false); setEditing(undefined); }} onSave={saveDecision}/>}
    {notice && <div className="toast"><Check size={17}/>{notice}</div>}
  </div>;
}
