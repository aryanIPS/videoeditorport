import { useState } from 'react';
import type { ContactData, SettingsData } from '../../types/portfolio';
import { saveContactData, saveSettingsData } from '../../lib/portfolioService';
import { getReadableFirebaseError } from '../../lib/firebase';
import { AdminNotice, inputClass, labelClass, primaryBtnClass } from './AdminUI';

export function ContactManager({
  initial,
  onSaved,
}: {
  initial: ContactData;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState<ContactData>(initial);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await saveContactData(form);
      await onSaved();
      setNotice({ kind: 'success', message: 'Contact settings saved.' });
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-2xl">
      <div className="pb-6 border-b border-[#F1EFEA]/12">
        <h2 className="font-title uppercase text-4xl sm:text-5xl text-[#F1EFEA] tracking-[0.04em]">
          Contact Settings
        </h2>
        <p className="text-sm text-[#91908B] mt-1">
          Recruiter links shown in END CREDITS. Leave any field blank to hide it.
        </p>
      </div>

      <AdminNotice notice={notice} onDismiss={() => setNotice(null)} />

      <div>
        <label className={labelClass}>Email</label>
        <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} />
      </div>
      <div>
        <label className={labelClass}>LinkedIn URL</label>
        <input type="url" value={form.linkedin} onChange={(e) => setForm({ ...form, linkedin: e.target.value })} className={inputClass} />
      </div>
      <div>
        <label className={labelClass}>Instagram URL</label>
        <input type="url" value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.target.value })} className={inputClass} />
      </div>
      <div>
        <label className={labelClass}>YouTube URL</label>
        <input type="url" value={form.youtube} onChange={(e) => setForm({ ...form, youtube: e.target.value })} className={inputClass} />
      </div>
      <div className="space-y-2">
        <label className="inline-flex items-center gap-2.5 text-sm text-[#F1EFEA] cursor-pointer">
          <input
            type="checkbox"
            checked={form.showPhone}
            onChange={(e) => setForm({ ...form, showPhone: e.target.checked })}
            className="accent-[#E03131] w-4 h-4"
          />
          <span>Display phone number publicly</span>
        </label>
        <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} />
      </div>

      <button type="submit" disabled={saving} className={primaryBtnClass}>
        {saving ? 'Saving...' : 'Save Contact Settings'}
      </button>
    </form>
  );
}

export function SettingsManager({
  initial,
  onSaved,
}: {
  initial: SettingsData;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState<SettingsData>(initial);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await saveSettingsData(form);
      await onSaved();
      setNotice({ kind: 'success', message: 'Intro & appearance settings saved.' });
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-7 max-w-2xl">
      <div className="pb-6 border-b border-[#F1EFEA]/12">
        <h2 className="font-title uppercase text-4xl sm:text-5xl text-[#F1EFEA] tracking-[0.04em]">
          Intro &amp; Appearance Settings
        </h2>
        <p className="text-sm text-[#91908B] mt-1">
          Customize the opening title sequence phrases, film grain, vignette, and SEO metadata.
        </p>
      </div>

      <AdminNotice notice={notice} onDismiss={() => setNotice(null)} />

      <div className="space-y-4">
        <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-[#E03131]">
          Opening Sequence Text
        </h3>
        <div>
          <label className={labelClass}>Opening Phrase 1</label>
          <input
            type="text"
            maxLength={140}
            value={form.introPhrase1}
            onChange={(e) => setForm({ ...form, introPhrase1: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Opening Phrase 2 (Impact Cut)</label>
          <input
            type="text"
            maxLength={80}
            value={form.introPhrase2}
            onChange={(e) => setForm({ ...form, introPhrase2: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Opening Role Subtitle</label>
          <input
            type="text"
            maxLength={120}
            value={form.introRoleLabel}
            onChange={(e) => setForm({ ...form, introRoleLabel: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>

      <div className="space-y-3 pt-4 border-t border-[#F1EFEA]/10">
        <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-[#E03131]">
          Atmosphere &amp; Motion
        </h3>
        <label className="flex items-center gap-3 text-sm text-[#F1EFEA] cursor-pointer">
          <input
            type="checkbox"
            checked={form.showIntroAnimation}
            onChange={(e) => setForm({ ...form, showIntroAnimation: e.target.checked })}
            className="accent-[#E03131] w-4 h-4"
          />
          <span>Play cinematic split-shutter opening sequence (once per session)</span>
        </label>
        <label className="flex items-center gap-3 text-sm text-[#F1EFEA] cursor-pointer">
          <input
            type="checkbox"
            checked={form.filmGrainEnabled}
            onChange={(e) => setForm({ ...form, filmGrainEnabled: e.target.checked })}
            className="accent-[#E03131] w-4 h-4"
          />
          <span>Enable subtle 35mm film grain overlay</span>
        </label>
        <label className="flex items-center gap-3 text-sm text-[#F1EFEA] cursor-pointer">
          <input
            type="checkbox"
            checked={form.vignetteEnabled}
            onChange={(e) => setForm({ ...form, vignetteEnabled: e.target.checked })}
            className="accent-[#E03131] w-4 h-4"
          />
          <span>Enable cinematic edge vignette</span>
        </label>
      </div>

      <div className="space-y-4 pt-4 border-t border-[#F1EFEA]/10">
        <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-[#E03131]">
          SEO &amp; Footer
        </h3>
        <div>
          <label className={labelClass}>Browser / SEO Title</label>
          <input
            type="text"
            value={form.siteTitle}
            onChange={(e) => setForm({ ...form, siteTitle: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>SEO Description</label>
          <textarea
            rows={2}
            value={form.seoDescription}
            onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Footer Note</label>
          <input
            type="text"
            value={form.footerNote}
            onChange={(e) => setForm({ ...form, footerNote: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>

      <button type="submit" disabled={saving} className={primaryBtnClass}>
        {saving ? 'Saving...' : 'Save Settings'}
      </button>
    </form>
  );
}
