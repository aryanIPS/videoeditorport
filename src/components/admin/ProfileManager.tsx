import { useState } from 'react';
import type { ProfileData } from '../../types/portfolio';
import { saveProfileData } from '../../lib/portfolioService';
import {
  isValidMediaPath,
  normalizeMediaPathForStorage,
  resolveMediaUrl,
} from '../../lib/media';
import { getReadableFirebaseError } from '../../lib/firebase';
import { DEFAULT_PORTRAIT_IMAGE, LEGACY_PORTRAIT_IMAGES } from '../../lib/defaults';
import { AdminNotice, inputClass, labelClass, primaryBtnClass } from './AdminUI';

interface ProfileManagerProps {
  initial: ProfileData;
  onSaved: () => Promise<void>;
}

export function ProfileManager({ initial, onSaved }: ProfileManagerProps) {
  const [form, setForm] = useState<ProfileData>(() => ({
    ...initial,
    photoUrl: LEGACY_PORTRAIT_IMAGES.includes(initial.photoUrl)
      ? DEFAULT_PORTRAIT_IMAGE
      : initial.photoUrl,
  }));
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(
    null
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.photoUrl && !isValidMediaPath(form.photoUrl)) {
      setNotice({ kind: 'error', message: 'Portrait must be a valid local path or HTTPS URL.' });
      return;
    }
    const payload: ProfileData = {
      ...form,
      photoUrl: normalizeMediaPathForStorage(form.photoUrl),
      photoStoragePath: '',
    };
    setSaving(true);
    setNotice(null);
    try {
      await saveProfileData(payload);
      setForm(payload);
      await onSaved();
      setNotice({ kind: 'success', message: 'Personal profile updated on the public site.' });
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setSaving(false);
    }
  };

  const portraitPreview = resolveMediaUrl(form.photoUrl);

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="pb-6 border-b border-[#F4F1EA]/12">
        <h2 className="font-title uppercase text-4xl sm:text-5xl text-[#F1EFEA] tracking-[0.04em]">The Editor Profile</h2>
        <p className="text-sm text-[#9E9A92] mt-1">
          Powers the Hero heading, tagline, and the &ldquo;Behind the Frame&rdquo; section. Empty
          optional fields stay hidden publicly.
        </p>
      </div>

      <AdminNotice notice={notice} onDismiss={() => setNotice(null)} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-3">
          <label className={labelClass}>Portrait Path or HTTPS URL</label>
          {portraitPreview && (
            <img
              src={portraitPreview}
              alt="Portrait preview"
              referrerPolicy="no-referrer"
              className="w-full max-w-[260px] aspect-[3/4] object-cover object-top border border-[#F4F1EA]/12 bg-black"
            />
          )}
          <input
            type="text"
            value={form.photoUrl}
            onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
            placeholder="/thumbnails/portrait.jpg"
            className={inputClass}
          />
          <p className="text-xs text-[#91908B]">
            Recommended 3:4 portrait inside{' '}
            <code className="font-mono text-[#F1EFEA]/80">public/thumbnails/</code>.
          </p>
        </div>

        <div className="lg:col-span-8 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className={labelClass}>Name</label>
              <input
                type="text"
                maxLength={100}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Professional Title</label>
              <input
                type="text"
                maxLength={120}
                value={form.professionalTitle}
                onChange={(e) => setForm({ ...form, professionalTitle: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Hero Tagline</label>
            <input
              type="text"
              maxLength={160}
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Introduction Bio</label>
            <textarea
              rows={4}
              maxLength={2000}
              value={form.aboutBio}
              onChange={(e) => setForm({ ...form, aboutBio: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className={labelClass}>Location</label>
              <input
                type="text"
                maxLength={120}
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="e.g. Mumbai, India"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Availability</label>
              <input
                type="text"
                maxLength={160}
                value={form.availability}
                onChange={(e) => setForm({ ...form, availability: e.target.value })}
                placeholder="e.g. Open to full-time roles & internships"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Education Summary</label>
              <input
                type="text"
                maxLength={300}
                value={form.education}
                onChange={(e) => setForm({ ...form, education: e.target.value })}
                placeholder="Optional summary"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Experience Summary</label>
              <input
                type="text"
                maxLength={300}
                value={form.experience}
                onChange={(e) => setForm({ ...form, experience: e.target.value })}
                placeholder="Optional summary"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Languages</label>
              <input
                type="text"
                maxLength={200}
                value={form.languages}
                onChange={(e) => setForm({ ...form, languages: e.target.value })}
                placeholder="e.g. English, Hindi"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Professional Interests</label>
              <input
                type="text"
                maxLength={400}
                value={form.interests}
                onChange={(e) => setForm({ ...form, interests: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Career Objectives</label>
            <textarea
              rows={2}
              maxLength={600}
              value={form.objectives}
              onChange={(e) => setForm({ ...form, objectives: e.target.value })}
              placeholder="Optional career objectives for hiring teams"
              className={inputClass}
            />
          </div>
        </div>
      </div>

      <button type="submit" disabled={saving} className={primaryBtnClass}>
        <span>{saving ? 'Saving...' : 'Save Profile'}</span>
      </button>
    </form>
  );
}
