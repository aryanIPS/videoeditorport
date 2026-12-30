import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { VIDEO_SOURCE_LABELS, type ShowreelData, type VideoSourceType } from '../../types/portfolio';
import { saveShowreelData } from '../../lib/portfolioService';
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

interface ShowreelManagerProps {
  initial: ShowreelData;
  onSaved: () => Promise<void>;
}

export function ShowreelManager({ initial, onSaved }: ShowreelManagerProps) {
  const [form, setForm] = useState<ShowreelData>(initial);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.sourceType !== 'none') {
      const validation = validateVideoSourceUrl(form.sourceType as VideoSourceType, form.videoUrl);
      if (!validation.valid) {
        setNotice({ kind: 'error', message: validation.message || 'Invalid URL or path.' });
        return;
      }
    }
    if (form.posterUrl && !isValidMediaPath(form.posterUrl)) {
      setNotice({ kind: 'error', message: 'Poster must be a valid local path or HTTPS URL.' });
      return;
    }

    const payload: ShowreelData = {
      ...form,
      videoUrl:
        form.sourceType === 'upload' || form.sourceType === 'direct'
          ? normalizeMediaPathForStorage(form.videoUrl)
          : form.videoUrl.trim(),
      videoStoragePath: '',
      posterUrl: normalizeMediaPathForStorage(form.posterUrl),
      posterStoragePath: '',
    };

    setSaving(true);
    setNotice(null);
    try {
      await saveShowreelData(payload);
      setForm(payload);
      await onSaved();
      setNotice({ kind: 'success', message: 'Showreel updated live.' });
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setSaving(false);
    }
  };

  const resolvedVideoPreview =
    form.sourceType === 'upload' || form.sourceType === 'direct'
      ? resolveMediaUrl(form.videoUrl)
      : '';
  const resolvedPosterPreview = resolveMediaUrl(form.posterUrl);
  const embedPreview =
    form.sourceType !== 'none' && isEmbedSource(form.sourceType) && form.videoUrl
      ? getEmbedUrl(form.sourceType, form.videoUrl)
      : null;

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="pb-6 border-b border-[#F1EFEA]/12">
        <h2 className="font-title uppercase text-4xl sm:text-5xl text-[#F1EFEA] tracking-[0.04em]">
          Hero Showreel
        </h2>
        <p className="text-sm text-[#91908B] mt-1">
          Configure the looping background video and fullscreen Play Showreel source using local
          files in <code className="font-mono text-[#F1EFEA]/85">public/videos/</code> or external
          links (YouTube, Vimeo, Google Drive, or direct HTTPS).
        </p>
      </div>

      <AdminNotice notice={notice} onDismiss={() => setNotice(null)} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div>
          <label className={labelClass}>Showreel Title</label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Source Method</label>
          <select
            value={form.sourceType}
            onChange={(e) => setForm({ ...form, sourceType: e.target.value as ShowreelData['sourceType'] })}
            className={inputClass}
          >
            <option value="none">Poster Image Only</option>
            {(['upload', 'youtube', 'vimeo', 'gdrive', 'direct'] as VideoSourceType[]).map((s) => (
              <option key={s} value={s}>
                {VIDEO_SOURCE_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {form.sourceType === 'upload' && (
        <div className="space-y-3">
          <div>
            <label className={labelClass}>Local Video Path (or HTTPS URL)</label>
            <input
              type="text"
              value={form.videoUrl}
              onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
              placeholder="/videos/showreel.mp4"
              className={inputClass}
            />
            <p className="mt-1.5 text-xs text-[#91908B]">
              Place your compressed MP4/WebM loop inside{' '}
              <code className="font-mono text-[#F1EFEA]/80">public/videos/</code> and enter its
              path here (e.g. <code className="font-mono text-[#F1EFEA]/80">/videos/showreel.mp4</code>).
            </p>
          </div>
          {resolvedVideoPreview && (
            <div className="space-y-3">
              <video
                src={resolvedVideoPreview}
                controls
                muted
                loop
                playsInline
                className="w-full max-w-xl aspect-video bg-black border border-[#F1EFEA]/12"
              />
              <button
                type="button"
                onClick={() => setForm({ ...form, sourceType: 'none', videoUrl: '', videoStoragePath: '' })}
                className={secondaryBtnClass}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Video</span>
              </button>
            </div>
          )}
        </div>
      )}

      {form.sourceType !== 'none' && form.sourceType !== 'upload' && (
        <div className="space-y-3">
          <label className={labelClass}>
            {VIDEO_SOURCE_LABELS[form.sourceType]} {form.sourceType === 'direct' ? 'Path or URL' : 'URL'}
          </label>
          <input
            type="text"
            value={form.videoUrl}
            onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
            placeholder={
              form.sourceType === 'direct'
                ? '/videos/showreel.mp4 or https://example.com/reel.mp4'
                : 'Paste video URL'
            }
            className={inputClass}
          />
          {form.sourceType === 'direct' && resolvedVideoPreview && (
            <video
              src={resolvedVideoPreview}
              controls
              muted
              loop
              playsInline
              className="w-full max-w-xl aspect-video bg-black border border-[#F1EFEA]/12"
            />
          )}
          {embedPreview && (
            <div className="w-full max-w-xl aspect-video bg-black border border-[#F1EFEA]/12">
              <iframe src={embedPreview} title="Showreel preview" allowFullScreen className="w-full h-full border-0" />
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-[#F1EFEA]/10 items-start">
        <div className="space-y-2">
          <label className={labelClass}>Poster Frame Path or HTTPS URL (16:9)</label>
          <input
            type="text"
            value={form.posterUrl}
            onChange={(e) => setForm({ ...form, posterUrl: e.target.value })}
            placeholder="/thumbnails/showreel-poster.jpg"
            className={inputClass}
          />
          <p className="text-xs text-[#91908B]">
            Place the image inside{' '}
            <code className="font-mono text-[#F1EFEA]/80">public/thumbnails/</code>. Displayed
            during the opening sequence and while video loads.
          </p>
        </div>
        {resolvedPosterPreview && (
          <img
            src={resolvedPosterPreview}
            alt="Poster preview"
            referrerPolicy="no-referrer"
            className="w-full aspect-video object-cover border border-[#F1EFEA]/12"
          />
        )}
      </div>

      <button type="submit" disabled={saving} className={primaryBtnClass}>
        {saving ? 'Saving...' : 'Save Showreel'}
      </button>
    </form>
  );
}
