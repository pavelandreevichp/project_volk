import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Decision, MetricKey } from '../types';
import { branches } from '../data/mock';

export default function DecisionModal({ initial, onClose, onSave, defaultMetric = 'revenue', defaultBranch = 'all' }: {
  initial?: Decision; onClose: () => void; onSave: (decision: Decision) => void;
  defaultMetric?: MetricKey; defaultBranch?: string;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [metric, setMetric] = useState<MetricKey>(initial?.metric ?? defaultMetric);
  const [branchId, setBranchId] = useState(initial?.branchId ?? defaultBranch);
  const [reviewDate, setReviewDate] = useState(initial?.reviewDate ?? new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  const [error, setError] = useState('');
  useEffect(() => { const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey); }, [onClose]);
  function submit(e: FormEvent) {
    e.preventDefault(); if (!title.trim()) { setError('Укажите название решения'); return; }
    onSave({ id: initial?.id ?? `d-${Date.now()}`, title: title.trim(), description: description.trim(), metric, branchId, reviewDate, status: initial?.status ?? 'planned', createdAt: initial?.createdAt ?? new Date().toISOString() });
  }
  return <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <form className="modal" onSubmit={submit}>
      <div className="modal-head"><div><div className="eyebrow">ЖУРНАЛ РЕШЕНИЙ</div><h2>{initial ? 'Редактировать решение' : 'Новое решение'}</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Закрыть"><X size={19}/></button></div>
      <label>Название решения<input autoFocus value={title} onChange={e => { setTitle(e.target.value); setError(''); }} placeholder="Например, проверить снижение среднего чека"/></label>
      {error && <div className="field-error">{error}</div>}
      <label>Что планируется сделать?<textarea rows={3} value={description} onChange={e => setDescription(e.target.value)} placeholder="Опишите действие и ожидаемый результат"/></label>
      <div className="form-grid"><label>Показатель<select value={metric} onChange={e => setMetric(e.target.value as MetricKey)}><option value="revenue">Выручка</option><option value="orders">Количество заказов</option><option value="averageCheck">Средний чек</option></select></label>
      <label>Точка<select value={branchId} onChange={e => setBranchId(e.target.value)}><option value="all">Все точки</option>{branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label></div>
      <label>Дата повторной оценки<input type="date" value={reviewDate} onChange={e => setReviewDate(e.target.value)}/></label>
      <div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Отмена</button><button className="button primary" type="submit">{initial ? 'Сохранить' : 'Добавить решение'}</button></div>
    </form>
  </div>;
}
