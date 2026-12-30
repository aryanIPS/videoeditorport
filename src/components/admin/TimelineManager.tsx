import { useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import {
  TIMELINE_LABELS,
  type PublishStatus,
  type TimelineEntry,
  type TimelineType,
} from '../../types/portfolio';
import { deleteTimelineEntry, saveTimelineEntry } from '../../lib/portfolioService';
import { getReadableFirebaseError } from '../../lib/firebase';
import {
  AdminNotice,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from './AdminUI';

interface TimelineManagerProps {
  entries: TimelineEntry[];
  onReload: () => Promise<void>;
}

const TYPES: TimelineType[] = [
  'experience',
  'internship',
  'education',
  'project',
  'certification',
  'achievement',
];

interface FormState {
  id?: string;
  type: TimelineType;
  title: string;
  organization: string;
  location: string;
  period: string;
  description: string;
  order: number;
  status: PublishStatus;
}

export function TimelineManager({ entries, onReload }: TimelineManagerProps) {
  const [filterType, setFilterType] = useState<'all' | TimelineType>('all');
  const [form, setForm] = useState<FormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(
    null
  );

  const visible =
    filterType === 'all' ? entries : entries.filter((e) => e.type === filterType);

  const startNew = (defaultType: TimelineType = 'experience') => {
    setNotice(null);
    setForm({
      type: filterType === 'all' ? defaultType : filterType,
      title: '',
      organization: '',
      location: '',
      period: '',
      description: '',
      order: entries.length,
      status: 'published',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || !form.title.trim()) {
      setNotice({ kind: 'error', message: 'Title is required.' });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      await saveTimelineEntry(
        {
          type: form.type,
          title: form.title,
          organization: form.organization,
          location: form.location,
          period: form.period,
          description: form.description,
          order: form.order,
          status: form.status,
        },
        form.id
      );
      await onReload();
      setForm(null);
      setNotice({ kind: 'success', message: 'Timeline entry saved.' });
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (entry: TimelineEntry) => {
    if (!window.confirm(`Delete "${entry.title}"?`)) return;
    setNotice(null);
    try {
      await deleteTimelineEntry(entry.id);
      await onReload();
      setNotice({ kind: 'success', message: 'Entry deleted.' });
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#F4F1EA]/12">
        <div>
          <h2 className="font-title uppercase text-4xl sm:text-5xl text-[#F1EFEA] tracking-[0.04em]">
            Experience, Education &amp; Certifications
          </h2>
          <p className="text-sm text-[#9E9A92] mt-1">
            Any category with zero published items stays automatically hidden on the public site.
          </p>
        </div>
        {!form && (
          <button type="button" onClick={() => startNew()} className={primaryBtnClass}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Entry</span>
          </button>
        )}
      </div>

      <AdminNotice notice={notice} onDismiss={() => setNotice(null)} />

      {/* Type filter */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilterType('all')}
          className={`px-3.5 py-2 text-xs uppercase tracking-wider border cursor-pointer ${
            filterType === 'all'
              ? 'border-[#F1EFEA] text-[#040404] bg-[#F1EFEA]'
              : 'border-[#F4F1EA]/12 text-[#9E9A92] hover:text-[#F4F1EA]'
          }`}
        >
          All ({entries.length})
        </button>
        {TYPES.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilterType(t)}
            className={`px-3.5 py-2 text-xs uppercase tracking-wider border cursor-pointer ${
              filterType === t
                ? 'border-[#F1EFEA] text-[#040404] bg-[#F1EFEA]'
                : 'border-[#F4F1EA]/12 text-[#9E9A92] hover:text-[#F4F1EA]'
            }`}
          >
            {TIMELINE_LABELS[t]}
          </button>
        ))}
      </div>

      {form ? (
        <form
          onSubmit={handleSave}
          className="space-y-6 border border-[#F4F1EA]/12 bg-[#0E0E12] p-6 sm:p-8"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className={labelClass}>Entry Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as TimelineType })}
                className={inputClass}
              >
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {TIMELINE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Publication Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as PublishStatus })}
                className={inputClass}
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Title / Role / Degree *</label>
              <input
                type="text"
                required
                maxLength={140}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Organization / Institution</label>
              <input
                type="text"
                maxLength={140}
                value={form.organization}
                onChange={(e) => setForm({ ...form, organization: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Location</label>
              <input
                type="text"
                maxLength={100}
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Period / Date</label>
              <input
                type="text"
                maxLength={60}
                value={form.period}
                onChange={(e) => setForm({ ...form, period: e.target.value })}
                placeholder="e.g. 2024 – Present"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Description</label>
            <textarea
              rows={3}
              maxLength={1000}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={saving} className={primaryBtnClass}>
              {saving ? 'Saving...' : 'Save Entry'}
            </button>
            <button type="button" onClick={() => setForm(null)} className={secondaryBtnClass}>
              Cancel
            </button>
          </div>
        </form>
      ) : visible.length === 0 ? (
        <div className="py-14 px-6 border border-[#F4F1EA]/10 bg-[#0C0C0F] text-center">
          <p className="font-title uppercase text-3xl text-[#F1EFEA] mb-2">No entries yet</p>
          <p className="text-sm text-[#91908B]">
            This section remains hidden on the public portfolio until you publish real entries.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#F1EFEA]/10 border-t border-b border-[#F1EFEA]/10">
          {visible.map((entry) => (
            <div
              key={entry.id}
              className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#91908B] mb-1">
                  <span className={entry.status === 'published' ? 'text-[#E03131]' : ''}>
                    {entry.status}
                  </span>{' '}
                  · {TIMELINE_LABELS[entry.type]}
                  {entry.period ? ` · ${entry.period}` : ''}
                </p>
                <h3 className="font-display uppercase text-2xl text-[#F1EFEA]">{entry.title}</h3>
                {(entry.organization || entry.location) && (
                  <p className="text-xs text-[#9E9A92] mt-0.5">
                    {entry.organization}
                    {entry.organization && entry.location ? ' · ' : ''}
                    {entry.location}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      id: entry.id,
                      type: entry.type,
                      title: entry.title,
                      organization: entry.organization || '',
                      location: entry.location || '',
                      period: entry.period || '',
                      description: entry.description || '',
                      order: entry.order ?? 0,
                      status: entry.status,
                    })
                  }
                  className="p-2 border border-[#F1EFEA]/15 text-[#F1EFEA] hover:border-[#F1EFEA] cursor-pointer"
                  aria-label="Edit entry"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(entry)}
                  className="p-2 border border-[#F4F1EA]/15 text-[#9E9A92] hover:border-red-400/50 hover:text-red-300 cursor-pointer"
                  aria-label="Delete entry"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
