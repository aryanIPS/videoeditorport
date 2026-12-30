import { useRef, useState } from 'react';
import { MoveHorizontal, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { Comparison } from '../types/portfolio';
import { resolveMediaUrl } from '../lib/media';

interface BehindTheEditSectionProps {
  comparisons: Comparison[];
}

function ImageCompareSlider({ beforeUrl, afterUrl, title }: { beforeUrl: string; afterUrl: string; title: string }) {
  const [pos, setPos] = useState(50);

  return (
    <div className="relative w-full aspect-video bg-[#08080A] border border-[#F1EFEA]/15 overflow-hidden select-none">
      {/* After (Final Edited) full background */}
      <img
        src={afterUrl}
        alt={`${title} — Final edited frame`}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover"
      />
      {/* Before (Raw) clipped overlay */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
      >
        <img
          src={beforeUrl}
          alt={`${title} — Raw footage frame`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>

      {/* Labels */}
      <span className="absolute top-3.5 left-4 font-mono text-[10px] uppercase tracking-[0.2em] bg-[#040404]/75 px-2.5 py-1 text-[#F1EFEA]">
        Raw
      </span>
      <span className="absolute top-3.5 right-4 font-mono text-[10px] uppercase tracking-[0.2em] bg-[#040404]/75 px-2.5 py-1 text-[#F1EFEA]">
        Final Grade
      </span>

      {/* Divider line + handle */}
      <div
        aria-hidden="true"
        className="absolute top-0 bottom-0 w-[1.5px] bg-[#F1EFEA] pointer-events-none"
        style={{ left: `${pos}%` }}
      >
        <span className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-9 h-9 bg-[#040404]/85 border border-[#F1EFEA] flex items-center justify-center text-[#F1EFEA]">
          <MoveHorizontal className="w-4 h-4" />
        </span>
      </div>

      {/* Accessible range control overlay */}
      <input
        type="range"
        min={0}
        max={100}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label={`Compare raw and final edited frames for ${title}`}
        className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
      />
    </div>
  );
}

function SyncedVideoCompare({ beforeUrl, afterUrl }: { beforeUrl: string; afterUrl: string }) {
  const beforeRef = useRef<HTMLVideoElement | null>(null);
  const afterRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [split, setSplit] = useState(50);

  const togglePlay = () => {
    const b = beforeRef.current;
    const a = afterRef.current;
    if (!b || !a) return;
    if (playing) {
      b.pause();
      a.pause();
      setPlaying(false);
    } else {
      a.currentTime = b.currentTime;
      void Promise.all([b.play(), a.play()]).then(() => setPlaying(true)).catch(() => {});
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (afterRef.current) afterRef.current.muted = next;
  };

  const syncTime = () => {
    const b = beforeRef.current;
    const a = afterRef.current;
    if (b && a && Math.abs(b.currentTime - a.currentTime) > 0.12) {
      a.currentTime = b.currentTime;
    }
  };

  return (
    <div className="space-y-3">
      <div className="relative w-full aspect-video bg-black border border-[#F1EFEA]/15 overflow-hidden select-none">
        <video
          ref={afterRef}
          src={afterUrl}
          muted={muted}
          loop
          playsInline
          preload="metadata"
          className="w-full h-full object-cover"
        />
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
        >
          <video
            ref={beforeRef}
            src={beforeUrl}
            muted
            loop
            playsInline
            preload="metadata"
            onTimeUpdate={syncTime}
            className="w-full h-full object-cover"
          />
        </div>
        <span className="absolute top-3.5 left-4 font-mono text-[10px] uppercase tracking-[0.2em] bg-[#040404]/75 px-2.5 py-1 text-[#F1EFEA]">
          Raw Footage
        </span>
        <span className="absolute top-3.5 right-4 font-mono text-[10px] uppercase tracking-[0.2em] bg-[#040404]/75 px-2.5 py-1 text-[#F1EFEA]">
          Final Cut
        </span>
        <div
          aria-hidden="true"
          className="absolute top-0 bottom-0 w-[1.5px] bg-[#E03131] pointer-events-none"
          style={{ left: `${split}%` }}
        />
        <input
          type="range"
          min={0}
          max={100}
          value={split}
          onChange={(e) => setSplit(Number(e.target.value))}
          aria-label="Adjust split comparison position"
          className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
        />
      </div>

      <div className="flex items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.16em]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={togglePlay}
            className="inline-flex items-center gap-2 px-4 py-2 border border-[#F1EFEA]/25 text-[#F1EFEA] hover:border-[#E03131] cursor-pointer"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{playing ? 'Pause Both' : 'Play Synced'}</span>
          </button>
          <button
            type="button"
            onClick={toggleMute}
            className="p-2 border border-[#F1EFEA]/20 text-[#C9C7C1] hover:text-[#F1EFEA] cursor-pointer"
            aria-label={muted ? 'Unmute final cut' : 'Mute final cut'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
        <span className="text-[#91908B] tabular-nums">Split {split}%</span>
      </div>
    </div>
  );
}

export function BehindTheEditSection({ comparisons }: BehindTheEditSectionProps) {
  const [selectedId, setSelectedId] = useState<string>(comparisons[0]?.id || '');
  const [viewMode, setViewMode] = useState<'compare' | 'timeline' | 'nodes'>('compare');

  // Strictly hide this entire section when no published comparison projects exist
  if (comparisons.length === 0) return null;

  const active = comparisons.find((c) => c.id === selectedId) || comparisons[0];

  return (
    <section
      id="behind-the-edit"
      className="relative py-24 sm:py-32 border-t border-[#F1EFEA]/10 bg-[#08080A]"
    >
      <div className="max-w-[1520px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-white/12">
          <div>
            <p className="font-mono text-[11px] sm:text-[12px] uppercase tracking-[0.14em] text-[#E03131] mb-3">
              Behind The Edit
            </p>
            <h2
              className="font-heading font-bold uppercase text-[#F5F5F5] tracking-[-0.03em] leading-[0.95]"
              style={{ fontSize: 'clamp(2.75rem, 6.2vw, 5.75rem)' }}
            >
              Raw vs. Final
            </h2>
          </div>

          {comparisons.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {comparisons.map((cmp) => (
                <button
                  key={cmp.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(cmp.id);
                    setViewMode('compare');
                  }}
                  className={`px-4 py-2 font-body font-medium text-[14px] border cursor-pointer ${
                    active.id === cmp.id
                      ? 'border-[#F5F5F5] bg-[#F5F5F5] text-[#040404] font-semibold'
                      : 'border-white/20 text-[#C5C5C5] hover:text-[#F5F5F5]'
                  }`}
                >
                  {cmp.title}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Breakdown Selector Tabs */}
        <div className="flex flex-wrap items-center gap-6 py-5 border-b border-white/10 font-body font-medium text-[14px] sm:text-[15px]">
          <button
            type="button"
            onClick={() => setViewMode('compare')}
            className={`pb-1.5 border-b-2 cursor-pointer ${
              viewMode === 'compare'
                ? 'border-[#E03131] text-[#F5F5F5] font-semibold'
                : 'border-transparent text-[#C5C5C5] hover:text-[#F5F5F5]'
            }`}
          >
            {active.breakdownType} Comparison
          </button>
          {active.timelineImageUrl && (
            <button
              type="button"
              onClick={() => setViewMode('timeline')}
              className={`pb-1.5 border-b-2 cursor-pointer ${
                viewMode === 'timeline'
                  ? 'border-[#E03131] text-[#F5F5F5] font-semibold'
                  : 'border-transparent text-[#C5C5C5] hover:text-[#F5F5F5]'
              }`}
            >
              Timeline Screenshot
            </button>
          )}
          {active.nodeGraphImageUrl && (
            <button
              type="button"
              onClick={() => setViewMode('nodes')}
              className={`pb-1.5 border-b-2 cursor-pointer ${
                viewMode === 'nodes'
                  ? 'border-[#E03131] text-[#F5F5F5] font-semibold'
                  : 'border-transparent text-[#C5C5C5] hover:text-[#F5F5F5]'
              }`}
            >
              Node Graph
            </button>
          )}
        </div>

        {/* Active Breakdown Viewer */}
        <div className="pt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8">
            {viewMode === 'compare' &&
              (active.mediaType === 'video' ? (
                <SyncedVideoCompare
                  beforeUrl={resolveMediaUrl(active.beforeUrl)}
                  afterUrl={resolveMediaUrl(active.afterUrl)}
                />
              ) : (
                <ImageCompareSlider
                  beforeUrl={resolveMediaUrl(active.beforeUrl)}
                  afterUrl={resolveMediaUrl(active.afterUrl)}
                  title={active.title}
                />
              ))}

            {viewMode === 'timeline' && active.timelineImageUrl && (
              <div className="border border-[#F1EFEA]/15 bg-black">
                <img
                  src={resolveMediaUrl(active.timelineImageUrl)}
                  alt={`${active.title} editing timeline`}
                  referrerPolicy="no-referrer"
                  className="w-full h-auto object-contain"
                />
              </div>
            )}

            {viewMode === 'nodes' && active.nodeGraphImageUrl && (
              <div className="border border-[#F1EFEA]/15 bg-black">
                <img
                  src={resolveMediaUrl(active.nodeGraphImageUrl)}
                  alt={`${active.title} node graph`}
                  referrerPolicy="no-referrer"
                  className="w-full h-auto object-contain"
                />
              </div>
            )}
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div>
              <p className="font-mono text-[11px] sm:text-[12px] uppercase tracking-[0.12em] text-[#C5C5C5] mb-2">
                {active.breakdownType}
              </p>
              <h3 className="font-category font-bold text-[26px] sm:text-[30px] text-[#F5F5F5] tracking-[-0.02em] leading-snug mb-4">
                {active.title}
              </h3>
              <p className="font-body text-[15px] sm:text-[16px] text-[#C5C5C5] leading-relaxed whitespace-pre-line">
                {active.explanation || 'Drag the comparison divider to inspect raw footage against the final output.'}
              </p>
            </div>
            {active.software.length > 0 && (
              <div className="pt-4 border-t border-white/12">
                <p className="font-mono text-[11px] sm:text-[12px] uppercase tracking-[0.1em] text-[#C5C5C5] mb-1.5">
                  Software
                </p>
                <p className="font-body font-medium text-[15px] text-[#F5F5F5]">
                  {active.software.join(' · ')}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
