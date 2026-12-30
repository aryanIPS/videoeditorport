import React, { useRef, useState } from 'react';
import { AlertCircle, Check, Upload, X } from 'lucide-react';

export const inputClass =
  'w-full bg-[#060608] border border-[#F1EFEA]/16 px-3.5 py-2.5 text-sm text-[#F1EFEA] placeholder:text-[#91908B]/60 focus:border-[#F1EFEA] focus:outline-none transition-colors';

export const labelClass =
  'block font-mono text-[10px] uppercase tracking-[0.18em] text-[#91908B] mb-2';

export const primaryBtnClass =
  'inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#F1EFEA] text-[#040404] font-mono text-[11px] font-semibold tracking-[0.14em] uppercase hover:bg-[#C9C7C1] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap';

export const secondaryBtnClass =
  'inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#F1EFEA]/22 text-[#F1EFEA] font-mono text-[11px] font-medium tracking-[0.12em] uppercase hover:border-[#F1EFEA] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap';

export function AdminNotice({
  notice,
  onDismiss,
}: {
  notice: { kind: 'success' | 'error'; message: string } | null;
  onDismiss: () => void;
}) {
  if (!notice) return null;
  const isError = notice.kind === 'error';
  return (
    <div
      role="status"
      className={`mb-6 px-4 py-3 border flex items-start justify-between gap-4 text-sm ${
        isError
          ? 'bg-[#1A0909] border-[#E03131]/55 text-[#F1EFEA]'
          : 'bg-[#111115] border-[#F1EFEA]/30 text-[#F1EFEA]'
      }`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        {isError ? (
          <AlertCircle className="w-4 h-4 text-[#E03131] mt-0.5 shrink-0" aria-hidden="true" />
        ) : (
          <Check className="w-4 h-4 text-[#F1EFEA] mt-0.5 shrink-0" aria-hidden="true" />
        )}
        <span className="break-words leading-relaxed">{notice.message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="text-[#91908B] hover:text-[#F1EFEA] shrink-0 cursor-pointer"
        aria-label="Dismiss notification"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export function FileDropzone({
  label,
  hint,
  accept,
  uploading,
  progress,
  onFileSelected,
  onCancelUpload,
}: {
  label: string;
  hint: string;
  accept: string;
  uploading: boolean;
  progress: number;
  onFileSelected: (file: File) => void;
  onCancelUpload?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (uploading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!uploading) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => !uploading && inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (!uploading && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      className={`relative border border-dashed px-5 py-6 text-center transition-colors ${
        uploading
          ? 'border-[#E03131]/60 bg-[#120909] cursor-default'
          : dragging
          ? 'border-[#F1EFEA] bg-[#16161B] cursor-pointer'
          : 'border-[#F1EFEA]/20 bg-[#08080B] hover:border-[#F1EFEA]/60 cursor-pointer'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFileSelected(file);
          e.target.value = '';
        }}
      />

      {uploading ? (
        <div className="space-y-3 max-w-sm mx-auto">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#F1EFEA] tabular-nums">
            Uploading · {progress}%
          </p>
          <div className="h-[3px] w-full bg-[#F1EFEA]/15 overflow-hidden">
            <div
              className="h-full bg-[#E03131] transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
          {onCancelUpload && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCancelUpload();
              }}
              className="font-mono text-[11px] text-[#91908B] hover:text-[#F1EFEA] underline cursor-pointer"
            >
              Cancel Upload
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-1.5">
          <Upload className="w-5 h-5 text-[#F1EFEA]" aria-hidden="true" />
          <p className="text-sm text-[#F1EFEA] font-medium">{label}</p>
          <p className="text-xs text-[#91908B]">{hint}</p>
        </div>
      )}
    </div>
  );
}
