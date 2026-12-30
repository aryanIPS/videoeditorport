import { useEffect, useState } from 'react';
import { Download, Menu, RotateCcw, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

export interface TimelineClip {
  id: string;
  code: string;
  label: string;
}

interface TimelineNavProps {
  clips: TimelineClip[];
  activeId: string;
  progress: number;
  hasResume: boolean;
  onSelectClip: (id: string) => void;
  onDownloadResume: () => void;
  onReplayIntro: () => void;
}

export function TimelineNav({
  clips,
  activeId,
  progress,
  hasResume,
  onSelectClip,
  onDownloadResume,
  onReplayIntro,
}: TimelineNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const clampedProgress = Math.max(0, Math.min(100, progress * 100));

  return (
    <>
      {/* Minimal Top Bar */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-colors duration-300 ${
          scrolled
            ? 'bg-[#040404]/90 backdrop-blur-md border-b border-[#F1EFEA]/10'
            : 'bg-gradient-to-b from-[#040404]/75 to-transparent'
        }`}
      >
        <div className="max-w-[1520px] mx-auto px-5 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-6">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => onSelectClip('opening')}
            className="font-title text-2xl tracking-[0.14em] text-[#F1EFEA] hover:text-[#C9C7C1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Aryan Sharma — Jump to top"
          >
            AS
          </button>

          {/* Compact Desktop Quick Controls */}
          <div className="hidden md:flex items-center gap-6 text-[11px] font-mono uppercase tracking-[0.16em] text-[#91908B]">
            <button
              type="button"
              onClick={onReplayIntro}
              className="inline-flex items-center gap-1.5 hover:text-[#F1EFEA] transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Replay Intro</span>
            </button>
            {hasResume && (
              <button
                type="button"
                onClick={onDownloadResume}
                className="inline-flex items-center gap-2 px-4 py-1.5 border border-white/35 text-[#F5F5F5] hover:bg-[#F5F5F5] hover:text-[#040404] transition-colors whitespace-nowrap cursor-pointer"
                title="Download Resume PDF"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Resume</span>
              </button>
            )}
          </div>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden w-10 h-10 inline-flex items-center justify-center text-[#F1EFEA] cursor-pointer"
            aria-label={mobileOpen ? 'Close timeline menu' : 'Open timeline menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Compact Timeline Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22 }}
            className="fixed top-14 inset-x-0 z-50 md:hidden bg-[#08080A] border-b border-[#F1EFEA]/15 px-5 py-5"
          >
            <nav aria-label="Sequence navigation" className="flex flex-col divide-y divide-[#F1EFEA]/8">
              {clips.map((clip) => {
                const isActive = activeId === clip.id;
                return (
                  <button
                    key={clip.id}
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onSelectClip(clip.id);
                    }}
                    className={`py-3 flex items-center justify-between text-left font-body font-medium text-[15px] cursor-pointer ${
                      isActive ? 'text-[#F5F5F5] font-semibold' : 'text-[#C5C5C5]'
                    }`}
                  >
                    <span className="truncate">{clip.label}</span>
                    {isActive && <span className="w-1.5 h-1.5 bg-[#E03131]" aria-hidden="true" />}
                  </button>
                );
              })}
            </nav>
            <div className="pt-4 mt-2 flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onReplayIntro();
                }}
                className="flex-1 py-2.5 border border-[#F1EFEA]/20 font-mono text-[10px] uppercase tracking-[0.16em] text-[#C9C7C1] cursor-pointer"
              >
                Replay Intro
              </button>
              {hasResume && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onDownloadResume();
                  }}
                  className="flex-1 py-2.5 bg-[#F5F5F5] text-[#040404] font-body text-sm font-semibold cursor-pointer"
                >
                  Download Resume
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop Bottom Video Editing Timeline Navigation */}
      <nav
        aria-label="Editing timeline navigation"
        className="hidden md:block fixed bottom-0 inset-x-0 z-40 bg-[#060608]/92 backdrop-blur-md border-t border-[#F1EFEA]/12"
      >
        {/* Top scrubbing progress rail + playhead */}
        <div className="relative h-[2px] w-full bg-[#F1EFEA]/10">
          <div
            className="h-full bg-[#F1EFEA]/65 transition-[width] duration-75"
            style={{ width: `${clampedProgress}%` }}
          />
          <div
            aria-hidden="true"
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[2px] h-14 bg-[#E03131] shadow-[0_0_10px_rgba(224,49,49,0.6)] pointer-events-none"
            style={{ left: `${clampedProgress}%`, top: '26px' }}
          >
            <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-[#E03131] rotate-45" />
          </div>
        </div>

        {/* Clips track */}
        <div className="max-w-[1520px] mx-auto px-5 h-12 flex items-center gap-1">
          {clips.map((clip) => {
            const isActive = activeId === clip.id;
            return (
              <button
                key={clip.id}
                type="button"
                onClick={() => onSelectClip(clip.id)}
                className={`relative flex-1 h-9 px-3 flex items-center justify-center text-center border transition-colors duration-200 overflow-hidden cursor-pointer ${
                  isActive
                    ? 'bg-[#191922] border-white/40 text-[#F5F5F5]'
                    : 'bg-[#0D0D12] border-white/12 text-[#C5C5C5] hover:border-white/30 hover:text-[#F5F5F5]'
                }`}
              >
                <span className="font-body font-medium text-[13px] truncate whitespace-nowrap">
                  {clip.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
