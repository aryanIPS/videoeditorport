import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  Film,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  PROJECT_CATEGORIES,
  VIDEO_SOURCE_LABELS,
  type Project,
  type PublishStatus,
  type VideoFormat,
  type VideoSourceType,
} from '../../types/portfolio';
import { deleteProject, reorderProjects, saveProject } from '../../lib/portfolioService';
import {
  getEmbedUrl,
  isEmbedSource,
  isValidMediaPath,
  normalizeMediaPathForStorage,
  resolveMediaUrl,
  validateVideoSourceUrl,
} from '../../lib/media';
import { getReadableFirebaseError } from '../../lib/firebase';
import {
  AdminNotice,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from './AdminUI';

interface ProjectsManagerProps {
  projects: Project[];
  onReload: () => Promise<void>;
}

interface DraftForm {
  id?: string;
  title: string;
  category: string;
  format: VideoFormat;
  duration: string;
  description: string;
  software: string[];
  techniques: string[];
  contribution: string;
  completionDate: string;
  sourceType: VideoSourceType;
  videoUrl: string;
  videoStoragePath?: string;
  previewUrl: string;
  previewStoragePath?: string;
  thumbnailUrl: string;
  thumbnailStoragePath?: string;
  featured: boolean;
  status: PublishStatus;
  order: number;
}

const SOURCE_OPTIONS: VideoSourceType[] = ['upload', 'youtube', 'vimeo', 'gdrive', 'direct'];

const EMPTY_FORM = (nextOrder: number): DraftForm => ({
  title: '',
  category: PROJECT_CATEGORIES[0],
  format: 'landscape',
  duration: '',
  description: '',
  software: [],
  techniques: [],
  contribution: '',
  completionDate: '',
  sourceType: 'upload',
  videoUrl: '',
  previewUrl: '',
  thumbnailUrl: '',
  featured: false,
  status: 'draft',
  order: nextOrder,
});

function TagInput({
  label,
  values,
  maxItems,
  placeholder,
  onChange,
}: {
  label: string;
  values: string[];
  maxItems: number;
  placeholder: string;
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const clean = draft.trim();
    if (!clean || values.includes(clean) || values.length >= maxItems) return;
    onChange([...values, clean]);
    setDraft('');
  };

  return (
    <div>
      <label className={labelClass}>
        {label} ({values.length}/{maxItems})
      </label>
      <div className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          className={inputClass}
        />
        <button
          type="button"
          onClick={add}
          className={secondaryBtnClass}
          disabled={!draft.trim() || values.length >= maxItems}
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add</span>
        </button>
      </div>
      {values.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#F1EFEA]/90">
          {values.map((val) => (
            <span key={val} className="inline-flex items-center gap-1.5 border-b border-[#F1EFEA]/25 pb-0.5">
              <span>{val}</span>
              <button
                type="button"
                onClick={() => onChange(values.filter((v) => v !== val))}
                className="text-[#91908B] hover:text-[#E03131] cursor-pointer"
                aria-label={`Remove ${val}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProjectsManager({ projects, onReload }: ProjectsManagerProps) {
  const [form, setForm] = useState<DraftForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const openCreate = () => {
    setNotice(null);
    setForm(EMPTY_FORM(projects.length));
  };

  const openEdit = (p: Project) => {
    setNotice(null);
    setForm({
      id: p.id,
      title: p.title,
      category: p.category,
      format: p.format,
      duration: p.duration || '',
      description: p.description || '',
      software: [...(p.software || [])],
      techniques: [...(p.techniques || [])],
      contribution: p.contribution || '',
      completionDate: p.completionDate || '',
      sourceType: p.sourceType,
      videoUrl: p.videoUrl || '',
      videoStoragePath: p.videoStoragePath || '',
      previewUrl: p.previewUrl || '',
      previewStoragePath: p.previewStoragePath || '',
      thumbnailUrl: p.thumbnailUrl || '',
      thumbnailStoragePath: p.thumbnailStoragePath || '',
      featured: Boolean(p.featured),
      status: p.status,
      order: p.order ?? 0,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    if (!form.title.trim()) {
      setNotice({ kind: 'error', message: 'Project title is required.' });
      return;
    }
    const validation = validateVideoSourceUrl(form.sourceType, form.videoUrl);
    if (!validation.valid) {
      setNotice({ kind: 'error', message: validation.message || 'Invalid video URL or path.' });
      return;
    }
    if (form.thumbnailUrl && !isValidMediaPath(form.thumbnailUrl)) {
      setNotice({ kind: 'error', message: 'Thumbnail must be a valid local path or HTTPS URL.' });
      return;
    }
    if (form.previewUrl && !isValidMediaPath(form.previewUrl)) {
      setNotice({ kind: 'error', message: 'Preview clip must be a valid local path or HTTPS URL.' });
      return;
    }

    setSaving(true);
    setNotice(null);
    try {
      await saveProject(
        {
          title: form.title,
          category: form.category,
          format: form.format,
          duration: form.duration,
          description: form.description,
          software: form.software,
          techniques: form.techniques,
          contribution: form.contribution,
          completionDate: form.completionDate,
          sourceType: form.sourceType,
          videoUrl:
            form.sourceType === 'upload' || form.sourceType === 'direct'
              ? normalizeMediaPathForStorage(form.videoUrl)
              : form.videoUrl.trim(),
          videoStoragePath: '',
          previewUrl: normalizeMediaPathForStorage(form.previewUrl),
          previewStoragePath: '',
          thumbnailUrl: normalizeMediaPathForStorage(form.thumbnailUrl),
          thumbnailStoragePath: '',
          featured: form.featured,
          status: form.status,
          order: form.order,
        },
        form.id
      );
      await onReload();
      setForm(null);
      setNotice({
        kind: 'success',
        message: form.status === 'published' ? 'Project published to THE CUT.' : 'Project saved as draft.',
      });
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (p: Project) => {
    setNotice(null);
    try {
      await saveProject({ ...p, status: p.status === 'published' ? 'draft' : 'published' }, p.id);
      await onReload();
      setNotice({
        kind: 'success',
        message: `"${p.title}" is now ${p.status === 'published' ? 'draft' : 'published'}.`,
      });
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    }
  };

  const handleDelete = async (p: Project) => {
    if (!window.confirm(`Delete "${p.title}" permanently?`)) return;
    setNotice(null);
    try {
      await deleteProject(p.id);
      await onReload();
      setNotice({ kind: 'success', message: `Deleted "${p.title}".` });
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    }
  };

  const handleMove = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= projects.length) return;
    const next = [...projects];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    try {
      await reorderProjects(next.map((item) => item.id));
      await onReload();
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    }
  };

  const embedPreview =
    form && isEmbedSource(form.sourceType) && form.videoUrl
      ? getEmbedUrl(form.sourceType, form.videoUrl)
      : null;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 mb-8 border-b border-[#F1EFEA]/12">
        <div>
          <h2 className="font-title uppercase text-4xl sm:text-5xl text-[#F1EFEA] tracking-[0.04em]">
            Projects &amp; 5 Video Sources
          </h2>
          <p className="text-sm text-[#91908B] mt-1">
            Use local video files placed in{' '}
            <code className="font-mono text-[#F1EFEA]/85">public/videos/</code> or link YouTube,
            Vimeo, Google Drive, or direct HTTPS video URLs.
          </p>
        </div>
        {!form && (
          <button type="button" onClick={openCreate} className={primaryBtnClass}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>New Project</span>
          </button>
        )}
      </div>

      <AdminNotice notice={notice} onDismiss={() => setNotice(null)} />

      {form ? (
        <form onSubmit={handleSave} className="space-y-8 border border-[#F1EFEA]/15 bg-[#0C0C0F] p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#F1EFEA]/10">
            <h3 className="font-display uppercase text-2xl text-[#F1EFEA]">
              {form.id ? 'Edit Project' : 'Create Project'}
            </h3>
            <button type="button" onClick={() => setForm(null)} className={secondaryBtnClass}>
              Cancel
            </button>
          </div>

          {/* 5 Video Source Selector */}
          <div className="space-y-4">
            <span className={labelClass}>Video Source Method (5 Supported)</span>
            <div className="flex flex-wrap gap-2">
              {SOURCE_OPTIONS.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setForm({ ...form, sourceType: mode })}
                  className={`px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] border transition-colors cursor-pointer ${
                    form.sourceType === mode
                      ? 'border-[#F1EFEA] bg-[#F1EFEA] text-[#040404]'
                      : 'border-[#F1EFEA]/18 text-[#91908B] hover:text-[#F1EFEA]'
                  }`}
                >
                  {VIDEO_SOURCE_LABELS[mode]}
                </button>
              ))}
            </div>

            {form.sourceType === 'upload' ? (
              <div className="space-y-3">
                <div>
                  <label className={labelClass}>Local Video Path (or HTTPS URL)</label>
                  <input
                    type="text"
                    value={form.videoUrl}
                    onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
                    placeholder="/videos/my-edit.mp4"
                    className={inputClass}
                  />
                  <p className="mt-1.5 text-xs text-[#91908B]">
                    Add the MP4/WebM file to{' '}
                    <code className="font-mono text-[#F1EFEA]/80">public/videos/</code> and enter
                    its path here. It resolves automatically under the GitHub Pages base path.
                  </p>
                </div>
                {form.videoUrl && (
                  <video
                    src={resolveMediaUrl(form.videoUrl)}
                    controls
                    playsInline
                    className="w-full max-h-[320px] bg-black border border-[#F1EFEA]/12"
                  />
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className={labelClass}>
                    {VIDEO_SOURCE_LABELS[form.sourceType]}{' '}
                    {form.sourceType === 'direct' ? 'Path or URL' : 'URL'}
                  </label>
                  <input
                    type="text"
                    value={form.videoUrl}
                    onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
                    placeholder={
                      form.sourceType === 'youtube'
                        ? 'https://www.youtube.com/watch?v=... (public or unlisted)'
                        : form.sourceType === 'vimeo'
                        ? 'https://vimeo.com/...'
                        : form.sourceType === 'gdrive'
                        ? 'https://drive.google.com/file/d/.../view?usp=sharing'
                        : '/videos/reel.mp4 or https://example.com/reel.mp4'
                    }
                    className={inputClass}
                  />
                  {form.sourceType === 'gdrive' && (
                    <p className="mt-1.5 text-xs text-[#91908B]">
                      Ensure Drive sharing is set to &ldquo;Anyone with the link can view&rdquo;.
                      The public modal includes a fallback external viewing link automatically.
                    </p>
                  )}
                </div>

                {form.sourceType === 'direct' && form.videoUrl && (
                  <video
                    src={resolveMediaUrl(form.videoUrl)}
                    controls
                    playsInline
                    className="w-full max-w-xl aspect-video bg-black border border-[#F1EFEA]/12"
                  />
                )}
                {embedPreview && (
                  <div className="w-full max-w-xl aspect-video bg-black border border-[#F1EFEA]/12">
                    <iframe
                      src={embedPreview}
                      title="Video embed preview"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Thumbnail & Optional Short Preview Clip */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-[#F1EFEA]/10">
            <div className="space-y-3">
              <label className={labelClass}>Custom Thumbnail Path or HTTPS URL</label>
              <input
                type="text"
                value={form.thumbnailUrl}
                onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
                placeholder="/thumbnails/project-cover.jpg"
                className={inputClass}
              />
              <p className="text-xs text-[#91908B]">
                Place poster images inside{' '}
                <code className="font-mono text-[#F1EFEA]/80">public/thumbnails/</code>.
              </p>
              {form.thumbnailUrl && (
                <img
                  src={resolveMediaUrl(form.thumbnailUrl)}
                  alt="Thumbnail preview"
                  referrerPolicy="no-referrer"
                  className="w-full max-w-xs aspect-video object-cover border border-[#F1EFEA]/12"
                />
              )}
            </div>

            <div className="space-y-3">
              <label className={labelClass}>Optional Hover Preview Clip Path or URL</label>
              <input
                type="text"
                value={form.previewUrl}
                onChange={(e) => setForm({ ...form, previewUrl: e.target.value })}
                placeholder="/videos/project-preview.mp4"
                className={inputClass}
              />
              <p className="text-xs text-[#91908B]">
                Short 3–6s muted MP4/WebM loop inside{' '}
                <code className="font-mono text-[#F1EFEA]/80">public/videos/</code>.
              </p>
              {form.previewUrl && (
                <video
                  src={resolveMediaUrl(form.previewUrl)}
                  muted
                  loop
                  playsInline
                  controls
                  className="w-full max-w-xs aspect-video bg-black border border-[#F1EFEA]/12"
                />
              )}
            </div>
          </div>

          {/* Core Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-[#F1EFEA]/10">
            <div>
              <label className={labelClass}>Project Title *</label>
              <input
                type="text"
                required
                maxLength={120}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={inputClass}
              >
                {PROJECT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Format</label>
              <select
                value={form.format}
                onChange={(e) => setForm({ ...form, format: e.target.value as VideoFormat })}
                className={inputClass}
              >
                <option value="landscape">Landscape (16:9)</option>
                <option value="portrait">Portrait (9:16)</option>
                <option value="square">Square (1:1)</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Duration</label>
              <input
                type="text"
                maxLength={20}
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                placeholder="e.g. 01:45"
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label className={labelClass}>Completion Date</label>
              <input
                type="text"
                maxLength={40}
                value={form.completionDate}
                onChange={(e) => setForm({ ...form, completionDate: e.target.value })}
                placeholder="e.g. March 2026"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as PublishStatus })}
                className={inputClass}
              >
                <option value="draft">Draft (private)</option>
                <option value="published">Published (live on THE CUT)</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>Project Description</label>
            <textarea
              rows={4}
              maxLength={2000}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>My Contribution</label>
            <textarea
              rows={2}
              maxLength={600}
              value={form.contribution}
              onChange={(e) => setForm({ ...form, contribution: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <TagInput
              label="Software Used"
              values={form.software}
              maxItems={12}
              placeholder="e.g. DaVinci Resolve"
              onChange={(next) => setForm({ ...form, software: next })}
            />
            <TagInput
              label="Editing Techniques"
              values={form.techniques}
              maxItems={16}
              placeholder="e.g. Match Cuts"
              onChange={(next) => setForm({ ...form, techniques: next })}
            />
          </div>

          <label className="inline-flex items-center gap-3 cursor-pointer text-sm text-[#F1EFEA]">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm({ ...form, featured: e.target.checked })}
              className="accent-[#E03131] w-4 h-4"
            />
            <span>Feature full-width at top of THE CUT</span>
          </label>

          <div className="pt-4 border-t border-[#F1EFEA]/10 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className={primaryBtnClass}
            >
              {saving ? 'Saving...' : form.id ? 'Save Project' : 'Create Project'}
            </button>
            <button type="button" onClick={() => setForm(null)} className={secondaryBtnClass}>
              Cancel
            </button>
          </div>
        </form>
      ) : projects.length === 0 ? (
        <div className="py-16 px-6 border border-[#F1EFEA]/12 bg-[#0A0A0D] text-center">
          <Film className="w-8 h-8 text-[#91908B] mx-auto mb-3" aria-hidden="true" />
          <p className="font-title uppercase text-3xl text-[#F1EFEA] mb-2">No Projects Yet</p>
          <p className="text-sm text-[#91908B] mb-6">
            Add your first project using any of the 5 video source methods.
          </p>
          <button type="button" onClick={openCreate} className={primaryBtnClass}>
            <Plus className="w-4 h-4" />
            <span>Add First Project</span>
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[#F1EFEA]/10 border-t border-b border-[#F1EFEA]/10">
          {projects.map((p, idx) => (
            <div key={p.id} className="py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-24 aspect-video bg-[#111115] border border-[#F1EFEA]/10 shrink-0 overflow-hidden flex items-center justify-center">
                  {p.thumbnailUrl ? (
                    <img
                      src={resolveMediaUrl(p.thumbnailUrl)}
                      alt={p.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Film className="w-4 h-4 text-[#91908B]" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display uppercase text-xl text-[#F1EFEA] truncate">
                      {p.title}
                    </h3>
                    {p.featured && <Star className="w-3.5 h-3.5 text-[#E03131] fill-[#E03131] shrink-0" />}
                  </div>
                  <p className="font-mono text-[11px] text-[#91908B] mt-0.5 flex flex-wrap items-center gap-x-2">
                    <span className={p.status === 'published' ? 'text-[#E03131]' : 'text-[#91908B]'}>
                      {p.status}
                    </span>
                    <span>·</span>
                    <span>{VIDEO_SOURCE_LABELS[p.sourceType]}</span>
                    <span>·</span>
                    <span>{p.category}</span>
                    {p.duration && (
                      <>
                        <span>·</span>
                        <span className="tabular-nums">{p.duration}</span>
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleMove(idx, -1)}
                  disabled={idx === 0}
                  className="p-2 border border-[#F1EFEA]/15 text-[#91908B] hover:text-[#F1EFEA] disabled:opacity-30 cursor-pointer"
                  aria-label="Move up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMove(idx, 1)}
                  disabled={idx === projects.length - 1}
                  className="p-2 border border-[#F1EFEA]/15 text-[#91908B] hover:text-[#F1EFEA] disabled:opacity-30 cursor-pointer"
                  aria-label="Move down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleStatus(p)}
                  className="p-2 border border-[#F1EFEA]/15 text-[#91908B] hover:text-[#F1EFEA] cursor-pointer"
                  aria-label={p.status === 'published' ? 'Unpublish' : 'Publish'}
                >
                  {p.status === 'published' ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="p-2 border border-[#F1EFEA]/15 text-[#F1EFEA] hover:border-[#F1EFEA] cursor-pointer"
                  aria-label="Edit project"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p)}
                  className="p-2 border border-[#F1EFEA]/15 text-[#91908B] hover:border-[#E03131] hover:text-[#E03131] cursor-pointer"
                  aria-label="Delete project"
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
