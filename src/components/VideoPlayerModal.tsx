import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, Film, X } from 'lucide-react';
import { getEmbedUrl, isEmbedSource, resolveMediaUrl } from '../lib/media';
import { VIDEO_SOURCE_LABELS, type Project, type ShowreelData } from '../types/portfolio';

export type ModalMediaItem =
  | { kind: 'project'; project: Project }
  | { kind: 'showreel'; showreel: ShowreelData };

interface VideoPlayerModalProps {
  item: ModalMediaItem | null;
  onClose: () => void;
}

export function VideoPlayerModal({ item, onClose }: VideoPlayerModalProps) {
  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [item, onClose]);

  const renderVideo = (
    sourceType: ShowreelData['sourceType'],
    url: string,
    poster: string,
    title: string,
    aspectClass: string
  ) => {
    const resolvedUrl = resolveMediaUrl(url);
    const resolvedPoster = resolveMediaUrl(poster);

    if ((sourceType === 'upload' || sourceType === 'direct') && resolvedUrl) {
      return (
        <div className={`${aspectClass} bg-black`}>
          <video
            src={resolvedUrl}
            poster={resolvedPoster || undefined}
            controls
            autoPlay
            playsInline
            className="w-full h-full object-contain bg-black"
          />
        </div>
      );
    }

    if (sourceType !== 'none' && isEmbedSource(sourceType) && url) {
      const embed = getEmbedUrl(sourceType, url, {
        autoplay: sourceType !== 'gdrive',
      });
      if (embed) {
        return (
          <div className="space-y-2 bg-black">
            <div className={`${aspectClass} bg-black`}>
              <iframe
                src={embed}
                title={title}
                allow="autoplay; fullscreen; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            </div>
            {sourceType === 'gdrive' && (
              <div className="px-5 py-2.5 bg-[#0C0C0F] border-t border-[#F1EFEA]/10 flex items-center justify-between text-xs font-mono text-[#91908B]">
                <span>If Google Drive preview is restricted by sharing settings:</span>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#F1EFEA] hover:text-[#E03131]"
                >
                  <span>Open External Link</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        );
      }
    }

    return (
      <div className={`${aspectClass} bg-[#0B0B0D] flex flex-col items-center justify-center px-6 text-center relative overflow-hidden`}>
        {resolvedPoster && (
          <img
            src={resolvedPoster}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-25"
          />
        )}
        <div className="relative z-10 max-w-md">
          <Film className="w-8 h-8 text-[#C5C5C5] mx-auto mb-3" aria-hidden="true" />
          <p className="font-category font-bold text-xl text-[#F5F5F5] mb-1.5">
            Preview Unavailable
          </p>
          <p className="font-body text-[15px] text-[#C5C5C5]">
            This video stream is currently unavailable.
          </p>
        </div>
      </div>
    );
  };

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          key="player-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          role="dialog"
          aria-modal="true"
          onClick={onClose}
          className="fixed inset-0 z-[110] bg-[#040404]/96 backdrop-blur-md overflow-y-auto px-4 sm:px-8 py-10 flex items-center justify-center"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[1220px] bg-[#0A0A0D] border border-[#F1EFEA]/15 overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 sm:px-7 py-4 border-b border-[#F1EFEA]/12 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#E03131] truncate">
                  {item.kind === 'showreel'
                    ? 'Screening Room · Showreel'
                    : `${item.project.category} · ${VIDEO_SOURCE_LABELS[item.project.sourceType]}${
                        item.project.duration ? ` · ${item.project.duration}` : ''
                      }`}
                </p>
                <h2 className="font-title uppercase text-3xl sm:text-4xl text-[#F1EFEA] tracking-[0.04em] truncate">
                  {item.kind === 'showreel'
                    ? item.showreel.title || 'Showreel'
                    : item.project.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-10 h-10 border border-[#F1EFEA]/20 flex items-center justify-center text-[#F1EFEA] hover:border-[#E03131] hover:text-[#E03131] transition-colors shrink-0 cursor-pointer"
                aria-label="Close screening modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Player */}
            <div className="border-b border-[#F1EFEA]/12">
              {item.kind === 'showreel'
                ? renderVideo(
                    item.showreel.sourceType,
                    item.showreel.videoUrl,
                    item.showreel.posterUrl,
                    item.showreel.title || 'Showreel',
                    'aspect-video w-full'
                  )
                : renderVideo(
                    item.project.sourceType,
                    item.project.videoUrl,
                    item.project.thumbnailUrl,
                    item.project.title,
                    item.project.format === 'portrait'
                      ? 'aspect-[9/16] max-h-[70vh] mx-auto'
                      : item.project.format === 'square'
                      ? 'aspect-square max-h-[68vh] mx-auto'
                      : 'aspect-video w-full'
                  )}
            </div>

            {/* Project Details */}
            {item.kind === 'project' && (
              <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-7 space-y-5">
                  {item.project.description && (
                    <div>
                      <h3 className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#C5C5C5] mb-2">
                        Project Description
                      </h3>
                      <p className="font-body text-[15px] sm:text-[16px] text-[#F5F5F5] leading-relaxed whitespace-pre-line">
                        {item.project.description}
                      </p>
                    </div>
                  )}
                  {item.project.contribution && (
                    <div>
                      <h3 className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#C5C5C5] mb-2">
                        My Contribution
                      </h3>
                      <p className="font-body text-[15px] sm:text-[16px] text-[#C5C5C5] leading-relaxed">
                        {item.project.contribution}
                      </p>
                    </div>
                  )}
                </div>

                <dl className="lg:col-span-5 space-y-4 lg:border-l border-[#F1EFEA]/10 lg:pl-8 text-sm">
                  {item.project.completionDate && (
                    <div>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#91908B] mb-1">
                        Completion Date
                      </dt>
                      <dd className="text-[#F1EFEA]">{item.project.completionDate}</dd>
                    </div>
                  )}
                  {item.project.duration && (
                    <div>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#91908B] mb-1">
                        Duration
                      </dt>
                      <dd className="font-mono tabular-nums text-[#F1EFEA]">
                        {item.project.duration}
                      </dd>
                    </div>
                  )}
                  {item.project.software.length > 0 && (
                    <div>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#91908B] mb-1">
                        Software Used
                      </dt>
                      <dd className="text-[#F1EFEA]">{item.project.software.join(' / ')}</dd>
                    </div>
                  )}
                  {item.project.techniques.length > 0 && (
                    <div>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#91908B] mb-1">
                        Editing Techniques
                      </dt>
                      <dd className="text-[#C9C7C1]">{item.project.techniques.join(' / ')}</dd>
                    </div>
                  )}
                </dl>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
