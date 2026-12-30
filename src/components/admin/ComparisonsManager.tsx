import { useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import type { BreakdownType, Comparison, PublishStatus } from '../../types/portfolio';
import { deleteComparison, saveComparison } from '../../lib/portfolioService';
import { isValidMediaPath, normalizeMediaPathForStorage, resolveMediaUrl } from '../../lib/media';
import { getReadableFirebaseError } from '../../lib/firebase';
import {
  AdminNotice,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from './AdminUI';

interface ComparisonsManagerProps {
  comparisons: Comparison[];
  onReload: () => Promise<void>;
}

const BREAKDOWN_TYPES: BreakdownType[] = [
  'Colour Grading',
  'Motion Graphics',
  'Visual Effects',
  'Editing',
];

interface DraftComparison {
  id?: string;
  title: string;
  breakdownType: BreakdownType;
  mediaType: 'image' | 'video';
  beforeUrl: string;
  afterUrl: string;
  timelineImageUrl: string;
  nodeGraphImageUrl: string;
  explanation: string;
  softwareText: string;
  status: PublishStatus;
  order: number;
}

export function ComparisonsManager({ comparisons, onReload }: ComparisonsManagerProps) {
  const [form, setForm] = useState<DraftComparison | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || !form.title.trim()) {
      setNotice({ kind: 'error', message: 'Title is required.' });
      return;
    }
    const paths = [
      { label: 'Raw asset', value: form.beforeUrl },
      { label: 'Final asset', value: form.afterUrl },
      { label: 'Timeline screenshot', value: form.timelineImageUrl },
      { label: 'Node graph screenshot', value: form.nodeGraphImageUrl },
    ];
    for (const p of paths) {
      if (p.value && !isValidMediaPath(p.value)) {
        setNotice({
          kind: 'error',
          message: `${p.label} must be a valid local path or HTTPS URL.`,
        });
        return;
      }
    }

    setSaving(true);
    setNotice(null);
    try {
      await saveComparison(
        {
          title: form.title,
          breakdownType: form.breakdownType,
          mediaType: form.mediaType,
          beforeUrl: normalizeMediaPathForStorage(form.beforeUrl),
          beforeStoragePath: '',
          afterUrl: normalizeMediaPathForStorage(form.afterUrl),
          afterStoragePath: '',
          timelineImageUrl: normalizeMediaPathForStorage(form.timelineImageUrl),
          timelineStoragePath: '',
          nodeGraphImageUrl: normalizeMediaPathForStorage(form.nodeGraphImageUrl),
          nodeGraphStoragePath: '',
          explanation: form.explanation,
          software: form.softwareText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          status: form.status,
          order: form.order,
        },
        form.id
      );
      await onReload();
      setForm(null);
      setNotice({ kind: 'success', message: 'Breakdown saved.' });
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cmp: Comparison) => {
    if (!window.confirm(`Delete breakdown "${cmp.title}"?`)) return;
    try {
      await deleteComparison(cmp.id);
      await onReload();
      setNotice({ kind: 'success', message: 'Breakdown deleted.' });
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#F1EFEA]/12">
        <div>
          <h2 className="font-title uppercase text-4xl sm:text-5xl text-[#F1EFEA] tracking-[0.04em]">
            Before &amp; After Breakdowns
          </h2>
          <p className="text-sm text-[#91908B] mt-1">
            Powers &ldquo;BEHIND THE EDIT&rdquo;. Section stays hidden until at least one
            breakdown is published.
          </p>
        </div>
        {!form && (
          <button
            type="button"
            onClick={() =>
              setForm({
                title: '',
                breakdownType: 'Colour Grading',
                mediaType: 'image',
                beforeUrl: '',
                afterUrl: '',
                timelineImageUrl: '',
                nodeGraphImageUrl: '',
                explanation: '',
                softwareText: '',
                status: 'draft',
                order: comparisons.length,
              })
            }
            className={primaryBtnClass}
          >
            <Plus className="w-4 h-4" />
            <span>New Breakdown</span>
          </button>
        )}
      </div>

      <AdminNotice notice={notice} onDismiss={() => setNotice(null)} />

      {form ? (
        <form onSubmit={handleSave} className="space-y-6 border border-[#F1EFEA]/15 bg-[#0C0C0F] p-6 sm:p-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className={labelClass}>Breakdown Title *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Breakdown Type</label>
              <select
                value={form.breakdownType}
                onChange={(e) => setForm({ ...form, breakdownType: e.target.value as BreakdownType })}
                className={inputClass}
              >
                {BREAKDOWN_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Comparison Media Type</label>
              <select
                value={form.mediaType}
                onChange={(e) => setForm({ ...form, mediaType: e.target.value as 'image' | 'video' })}
                className={inputClass}
              >
                <option value="image">Interactive Image Slider</option>
                <option value="video">Synchronised Video Split</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as PublishStatus })}
                className={inputClass}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className={labelClass}>Raw Footage Path or URL ({form.mediaType})</label>
              <input
                type="text"
                value={form.beforeUrl}
                onChange={(e) => setForm({ ...form, beforeUrl: e.target.value })}
                placeholder={
                  form.mediaType === 'video' ? '/videos/raw-clip.mp4' : '/thumbnails/raw-frame.jpg'
                }
                className={inputClass}
              />
              {form.beforeUrl &&
                (form.mediaType === 'video' ? (
                  <video
                    src={resolveMediaUrl(form.beforeUrl)}
                    controls
                    muted
                    playsInline
                    className="w-full max-w-sm aspect-video bg-black border border-[#F1EFEA]/12"
                  />
                ) : (
                  <img
                    src={resolveMediaUrl(form.beforeUrl)}
                    alt="Raw preview"
                    referrerPolicy="no-referrer"
                    className="w-full max-w-sm aspect-video object-cover border border-[#F1EFEA]/12"
                  />
                ))}
            </div>

            <div className="space-y-2">
              <label className={labelClass}>Final Edited Path or URL ({form.mediaType})</label>
              <input
                type="text"
                value={form.afterUrl}
                onChange={(e) => setForm({ ...form, afterUrl: e.target.value })}
                placeholder={
                  form.mediaType === 'video' ? '/videos/final-clip.mp4' : '/thumbnails/final-frame.jpg'
                }
                className={inputClass}
              />
              {form.afterUrl &&
                (form.mediaType === 'video' ? (
                  <video
                    src={resolveMediaUrl(form.afterUrl)}
                    controls
                    muted
                    playsInline
                    className="w-full max-w-sm aspect-video bg-black border border-[#F1EFEA]/12"
                  />
                ) : (
                  <img
                    src={resolveMediaUrl(form.afterUrl)}
                    alt="Final preview"
                    referrerPolicy="no-referrer"
                    className="w-full max-w-sm aspect-video object-cover border border-[#F1EFEA]/12"
                  />
                ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-[#F1EFEA]/10">
            <div className="space-y-2">
              <label className={labelClass}>Optional Timeline Screenshot Path or URL</label>
              <input
                type="text"
                value={form.timelineImageUrl}
                onChange={(e) => setForm({ ...form, timelineImageUrl: e.target.value })}
                placeholder="/thumbnails/timeline.png"
                className={inputClass}
              />
              {form.timelineImageUrl && (
                <img
                  src={resolveMediaUrl(form.timelineImageUrl)}
                  alt="Timeline preview"
                  referrerPolicy="no-referrer"
                  className="w-full max-w-sm aspect-video object-cover border border-[#F1EFEA]/12"
                />
              )}
            </div>

            <div className="space-y-2">
              <label className={labelClass}>Optional Node Graph Screenshot Path or URL</label>
              <input
                type="text"
                value={form.nodeGraphImageUrl}
                onChange={(e) => setForm({ ...form, nodeGraphImageUrl: e.target.value })}
                placeholder="/thumbnails/node-graph.png"
                className={inputClass}
              />
              {form.nodeGraphImageUrl && (
                <img
                  src={resolveMediaUrl(form.nodeGraphImageUrl)}
                  alt="Node graph preview"
                  referrerPolicy="no-referrer"
                  className="w-full max-w-sm aspect-video object-cover border border-[#F1EFEA]/12"
                />
              )}
            </div>
          </div>

          <div>
            <label className={labelClass}>Software (comma-separated)</label>
            <input
              type="text"
              value={form.softwareText}
              onChange={(e) => setForm({ ...form, softwareText: e.target.value })}
              placeholder="DaVinci Resolve, Premiere Pro"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Behind-the-Scenes Explanation</label>
            <textarea
              rows={4}
              value={form.explanation}
              onChange={(e) => setForm({ ...form, explanation: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="flex gap-3">
            <button type="submit" disabled={saving} className={primaryBtnClass}>
              {saving ? 'Saving...' : 'Save Breakdown'}
            </button>
            <button type="button" onClick={() => setForm(null)} className={secondaryBtnClass}>
              Cancel
            </button>
          </div>
        </form>
      ) : comparisons.length === 0 ? (
        <div className="py-14 px-6 border border-[#F1EFEA]/12 bg-[#0A0A0D] text-center">
          <p className="font-title uppercase text-3xl text-[#F1EFEA] mb-2">No Breakdowns Yet</p>
          <p className="text-sm text-[#91908B]">
            The public &ldquo;BEHIND THE EDIT&rdquo; section remains hidden until you publish at
            least one comparison.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#F1EFEA]/10 border-t border-b border-[#F1EFEA]/10">
          {comparisons.map((cmp) => (
            <div key={cmp.id} className="py-5 flex items-center justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#91908B] mb-1">
                  <span className={cmp.status === 'published' ? 'text-[#E03131]' : ''}>
                    {cmp.status}
                  </span>{' '}
                  · {cmp.breakdownType} · {cmp.mediaType}
                </p>
                <h3 className="font-display uppercase text-2xl text-[#F1EFEA]">{cmp.title}</h3>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      id: cmp.id,
                      title: cmp.title,
                      breakdownType: cmp.breakdownType,
                      mediaType: cmp.mediaType,
                      beforeUrl: cmp.beforeUrl,
                      afterUrl: cmp.afterUrl,
                      timelineImageUrl: cmp.timelineImageUrl || '',
                      nodeGraphImageUrl: cmp.nodeGraphImageUrl || '',
                      explanation: cmp.explanation,
                      softwareText: (cmp.software || []).join(', '),
                      status: cmp.status,
                      order: cmp.order ?? 0,
                    })
                  }
                  className="p-2 border border-[#F1EFEA]/15 text-[#F1EFEA] hover:border-[#F1EFEA] cursor-pointer"
                  aria-label="Edit breakdown"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cmp)}
                  className="p-2 border border-[#F1EFEA]/15 text-[#91908B] hover:border-[#E03131] hover:text-[#E03131] cursor-pointer"
                  aria-label="Delete breakdown"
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
