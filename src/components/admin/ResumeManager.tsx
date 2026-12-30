import { useState } from 'react';
import { ExternalLink, FileText, Trash2 } from 'lucide-react';
import type { ResumeData } from '../../types/portfolio';
import { saveResumeData } from '../../lib/portfolioService';
import {
  isValidMediaPath,
  normalizeMediaPathForStorage,
  resolveMediaUrl,
} from '../../lib/media';
import { getReadableFirebaseError } from '../../lib/firebase';
import {
  AdminNotice,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from './AdminUI';

interface ResumeManagerProps {
  initial: ResumeData;
  onSaved: () => Promise<void>;
}

export function ResumeManager({ initial, onSaved }: ResumeManagerProps) {
  const [resume, setResume] = useState<ResumeData>(initial);
  const [fileUrlInput, setFileUrlInput] = useState(initial.fileUrl || '');
  const [fileNameInput, setFileNameInput] = useState(initial.fileName || '');
  const [updatedLabelInput, setUpdatedLabelInput] = useState(initial.updatedAtLabel || '');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(
    null
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawUrl = fileUrlInput.trim();
    if (!rawUrl) {
      setNotice({ kind: 'error', message: 'Enter a local PDF path or HTTPS URL.' });
      return;
    }
    if (!isValidMediaPath(rawUrl)) {
      setNotice({ kind: 'error', message: 'Enter a valid local path (e.g. /resume/cv.pdf) or HTTPS URL.' });
      return;
    }

    const normalizedUrl = normalizeMediaPathForStorage(rawUrl);
    const derivedName =
      fileNameInput.trim() ||
      normalizedUrl.split('/').pop()?.split('?')[0] ||
      'Resume.pdf';
    const updatedLabel =
      updatedLabelInput.trim() ||
      new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

    setSaving(true);
    setNotice(null);
    try {
      const next: ResumeData = {
        fileUrl: normalizedUrl,
        storagePath: '',
        fileName: derivedName,
        updatedAtLabel: updatedLabel,
      };
      await saveResumeData(next);
      setResume(next);
      setFileUrlInput(next.fileUrl);
      setFileNameInput(next.fileName);
      setUpdatedLabelInput(next.updatedAtLabel);
      await onSaved();
      setNotice({
        kind: 'success',
        message: 'Resume PDF updated and published live on the portfolio.',
      });
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    if (!window.confirm('Remove the currently published resume PDF?')) return;
    setNotice(null);
    setSaving(true);
    try {
      const empty: ResumeData = {
        fileUrl: '',
        storagePath: '',
        fileName: '',
        updatedAtLabel: '',
      };
      await saveResumeData(empty);
      setResume(empty);
      setFileUrlInput('');
      setFileNameInput('');
      setUpdatedLabelInput('');
      await onSaved();
      setNotice({ kind: 'success', message: 'Resume PDF removed.' });
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setSaving(false);
    }
  };

  const previewUrl = resolveMediaUrl(resume.fileUrl);

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b border-[#F4F1EA]/12">
        <h2 className="font-title uppercase text-4xl sm:text-5xl text-[#F1EFEA] tracking-[0.04em]">
          Resume PDF
        </h2>
        <p className="text-sm text-[#9E9A92] mt-1">
          Place your PDF inside <code className="font-mono text-[#F1EFEA]/85">public/resume/</code>{' '}
          and reference it below (e.g.{' '}
          <code className="font-mono text-[#F1EFEA]/85">/resume/Aryan_Sharma_Resume.pdf</code>), or
          paste an external HTTPS URL.
        </p>
      </div>

      <AdminNotice notice={notice} onDismiss={() => setNotice(null)} />

      <form
        onSubmit={handleSave}
        className="border border-[#F4F1EA]/12 bg-[#0E0E12] p-6 space-y-5"
      >
        <div>
          <label className={labelClass}>Resume PDF Path or HTTPS URL *</label>
          <input
            type="text"
            value={fileUrlInput}
            onChange={(e) => setFileUrlInput(e.target.value)}
            placeholder="/resume/Aryan_Sharma_Resume.pdf"
            className={inputClass}
          />
          <p className="mt-1.5 text-xs text-[#91908B]">
            Local paths resolve automatically under the GitHub Pages repository base path.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className={labelClass}>Display / Download File Name</label>
            <input
              type="text"
              value={fileNameInput}
              onChange={(e) => setFileNameInput(e.target.value)}
              placeholder="Aryan_Sharma_Resume.pdf"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Updated Date Label (optional)</label>
            <input
              type="text"
              value={updatedLabelInput}
              onChange={(e) => setUpdatedLabelInput(e.target.value)}
              placeholder="e.g. December 2026"
              className={inputClass}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={saving} className={primaryBtnClass}>
            {saving ? 'Saving...' : 'Save Resume PDF'}
          </button>
          {resume.fileUrl && (
            <button
              type="button"
              onClick={handleRemove}
              disabled={saving}
              className={secondaryBtnClass}
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Remove</span>
            </button>
          )}
        </div>
      </form>

      {previewUrl && (
        <div className="border border-[#F4F1EA]/12 bg-[#0E0E12] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-[#E03131]" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium text-[#F4F1EA]">{resume.fileName}</p>
                {resume.updatedAtLabel && (
                  <p className="font-mono text-[11px] text-[#9E9A92] tabular-nums">
                    Last updated {resume.updatedAtLabel}
                  </p>
                )}
              </div>
            </div>
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={secondaryBtnClass}
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Open PDF</span>
            </a>
          </div>

          <iframe
            src={`${previewUrl}#view=FitH`}
            title="Published resume preview"
            className="w-full h-[520px] border border-[#F4F1EA]/10 bg-[#15151A]"
          />
        </div>
      )}
    </div>
  );
}
