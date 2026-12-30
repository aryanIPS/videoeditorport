import { useEffect, useState } from 'react';

interface CameraHUDProps {
  mode: 'intro' | 'global';
  showCenterFocus?: boolean;
  focusLocked?: boolean;
  active?: boolean;
  className?: string;
}

export function useSmpteTimecode(active: boolean, fps = 24): string {
  const [frames, setFrames] = useState(0);

  useEffect(() => {
    if (!active) return;
    const interval = window.setInterval(() => {
      setFrames((prev) => prev + 1);
    }, Math.round(1000 / fps));
    return () => window.clearInterval(interval);
  }, [active, fps]);

  const f = frames % fps;
  const totalSeconds = Math.floor(frames / fps);
  const s = totalSeconds % 60;
  const m = Math.floor(totalSeconds / 60) % 60;
  const h = Math.floor(totalSeconds / 3600) % 24;

  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}:${pad(f)}`;
}

export function CameraHUD({
  mode,
  showCenterFocus = false,
  focusLocked = false,
  active = true,
  className = '',
}: CameraHUDProps) {
  const timecode = useSmpteTimecode(active, 24);
  const isGlobal = mode === 'global';

  // Position global HUD cleanly beneath the fixed header bar and above the desktop editing timeline nav
  const wrapperClass = isGlobal
    ? `fixed inset-0 z-[48] pointer-events-none select-none font-mono text-[#F5F5F5] ${className}`
    : `pointer-events-none select-none font-mono text-[#F1EFEA] ${className}`;

  const insetClass = isGlobal
    ? 'top-[62px] sm:top-[72px] bottom-[16px] md:bottom-[64px] left-3.5 right-3.5 sm:left-6 sm:right-6 lg:left-8 lg:right-8'
    : 'inset-5 sm:inset-9 md:inset-12';

  const hudTextShadow = isGlobal
    ? 'drop-shadow-[0_1px_5px_rgba(0,0,0,0.92)]'
    : '';

  return (
    <div aria-hidden="true" className={wrapperClass}>
      {/* Frame Corner Brackets */}
      <div className={`absolute ${insetClass} transition-all duration-700`}>
        {/* Top Left */}
        <div
          className={`hud-bracket absolute top-0 left-0 w-5 h-5 sm:w-8 sm:h-8 border-t-[1.5px] border-l-[1.5px] ${
            isGlobal ? 'border-[#F5F5F5]/55' : 'border-[#F1EFEA]/85'
          } ${hudTextShadow}`}
        />
        {/* Top Right */}
        <div
          className={`hud-bracket absolute top-0 right-0 w-5 h-5 sm:w-8 sm:h-8 border-t-[1.5px] border-r-[1.5px] ${
            isGlobal ? 'border-[#F5F5F5]/55' : 'border-[#F1EFEA]/85'
          } ${hudTextShadow}`}
        />
        {/* Bottom Left */}
        <div
          className={`hud-bracket absolute bottom-0 left-0 w-5 h-5 sm:w-8 sm:h-8 border-b-[1.5px] border-l-[1.5px] ${
            isGlobal ? 'border-[#F5F5F5]/55' : 'border-[#F1EFEA]/85'
          } ${hudTextShadow}`}
        />
        {/* Bottom Right */}
        <div
          className={`hud-bracket absolute bottom-0 right-0 w-5 h-5 sm:w-8 sm:h-8 border-b-[1.5px] border-r-[1.5px] ${
            isGlobal ? 'border-[#F5F5F5]/55' : 'border-[#F1EFEA]/85'
          } ${hudTextShadow}`}
        />

        {/* Top Bar Telemetry */}
        <div
          className={`absolute top-2 sm:top-2.5 left-3.5 sm:left-4 right-3.5 sm:right-4 flex items-center justify-between gap-2 sm:gap-4 text-[9px] sm:text-[11px] tracking-[0.12em] sm:tracking-[0.16em] ${
            isGlobal ? 'opacity-80' : 'opacity-95'
          } ${hudTextShadow}`}
        >
          <div className="flex items-center gap-2.5 sm:gap-4 whitespace-nowrap">
            <span className="inline-flex items-center gap-1.5 sm:gap-2 font-medium text-[#FFFFFF]">
              <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[#E03131] rec-blink shadow-[0_0_8px_rgba(224,49,49,0.75)]" />
              <span>REC</span>
            </span>
            <span className="text-[#E6E6E6]/90">RAW 12-BIT</span>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 tabular-nums whitespace-nowrap">
            <span>4K</span>
            <span className="text-[#F5F5F5]/45">·</span>
            <span>24 FPS</span>
            <span className="hidden sm:inline text-[#F5F5F5]/45">·</span>
            {/* Minimalist Battery Indicator */}
            <span className="inline-flex items-center gap-1 text-[#F5F5F5]/90">
              <span className="hidden sm:inline">94%</span>
              <span className="inline-flex items-center">
                <span className="w-4 sm:w-5 h-2 sm:h-2.5 border border-[#F5F5F5]/80 p-[1px] flex items-center">
                  <span className="h-full w-[88%] bg-[#F5F5F5]/95" />
                </span>
                <span className="w-[1.5px] sm:w-[2px] h-1 bg-[#F5F5F5]/80" />
              </span>
            </span>
          </div>
        </div>

        {/* Bottom Bar Telemetry */}
        <div
          className={`absolute bottom-2 sm:bottom-2.5 left-3.5 sm:left-4 right-3.5 sm:right-4 flex items-center justify-between gap-2 sm:gap-4 text-[9px] sm:text-[11px] tracking-[0.1em] sm:tracking-[0.16em] tabular-nums ${
            isGlobal ? 'opacity-80' : 'opacity-95'
          } ${hudTextShadow}`}
        >
          <div className="flex items-center gap-2 sm:gap-4 whitespace-nowrap">
            <span>ISO 400</span>
            <span className="text-[#F5F5F5]/45">·</span>
            <span>F/2.8</span>
            <span className="text-[#F5F5F5]/45">·</span>
            <span className="text-[#E6E6E6]/90">
              180°<span className="hidden sm:inline"> SHUTTER</span>
            </span>
          </div>

          <div className="flex items-center whitespace-nowrap">
            <span className="text-[#FFFFFF] font-medium">{timecode}</span>
          </div>
        </div>

        {/* Center Focus Brackets (intro sequence only) */}
        {showCenterFocus && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
            <div
              className={`relative transition-all duration-500 ${
                focusLocked
                  ? 'w-32 h-20 sm:w-44 sm:h-28 opacity-45'
                  : 'w-20 h-14 sm:w-28 sm:h-20 focus-bracket-pulse'
              }`}
            >
              <span className="absolute top-0 left-0 w-3 h-3 border-t border-l border-[#F1EFEA]/80" />
              <span className="absolute top-0 right-0 w-3 h-3 border-t border-r border-[#F1EFEA]/80" />
              <span className="absolute bottom-0 left-0 w-3 h-3 border-b border-l border-[#F1EFEA]/80" />
              <span className="absolute bottom-0 right-0 w-3 h-3 border-b border-r border-[#F1EFEA]/80" />
              <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1 h-1 bg-[#E03131]/80 rounded-full" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
