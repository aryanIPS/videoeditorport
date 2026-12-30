import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { CameraHUD } from './CameraHUD';
import { resolveMediaUrl } from '../lib/media';

interface CinematicIntroProps {
  enabled: boolean;
  replayCount: number;
  phrase1: string;
  phrase2: string;
  ownerName: string;
  roleLabel: string;
  posterUrl: string;
  onComplete: () => void;
}

const SESSION_KEY = 'as_cinematic_intro_played';

export function CinematicIntro({
  enabled,
  replayCount,
  phrase1,
  phrase2,
  ownerName,
  roleLabel,
  posterUrl,
  onComplete,
}: CinematicIntroProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const topPanelRef = useRef<HTMLDivElement | null>(null);
  const bottomPanelRef = useRef<HTMLDivElement | null>(null);
  const slitRef = useRef<HTMLDivElement | null>(null);
  const bgRef = useRef<HTMLDivElement | null>(null);
  const hudRef = useRef<HTMLDivElement | null>(null);
  const phrase1Ref = useRef<HTMLDivElement | null>(null);
  const phrase2Ref = useRef<HTMLDivElement | null>(null);
  const nameRef = useRef<HTMLDivElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  const [active, setActive] = useState(false);
  const [focusLocked, setFocusLocked] = useState(false);

  const finishIntro = () => {
    tlRef.current?.kill();
    try {
      window.sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // Ignore storage failures
    }
    setActive(false);
    document.body.style.overflow = '';
    onComplete();
  };

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!enabled || prefersReduced) {
      finishIntro();
      return;
    }

    let alreadyPlayed = false;
    try {
      alreadyPlayed = window.sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
      alreadyPlayed = false;
    }

    if (alreadyPlayed && replayCount === 0) {
      setActive(false);
      onComplete();
      return;
    }

    setFocusLocked(false);
    setActive(true);
    document.body.style.overflow = 'hidden';

    const raf = window.requestAnimationFrame(() => {
      const ctx = gsap.context(() => {
        const tl = gsap.timeline({
          onComplete: finishIntro,
        });
        tlRef.current = tl;

        // Initial states: Phase 1 — Pure black split screen
        gsap.set(topPanelRef.current, { yPercent: 0 });
        gsap.set(bottomPanelRef.current, { yPercent: 0 });
        gsap.set(slitRef.current, { scaleX: 0, opacity: 0 });
        gsap.set(bgRef.current, { filter: 'blur(14px) brightness(0.45)', scale: 1.12 });
        gsap.set(hudRef.current, { opacity: 0, scale: 1.03 });
        gsap.set(phrase1Ref.current, { opacity: 0, y: 18, filter: 'blur(10px)' });
        gsap.set(phrase2Ref.current, { opacity: 0, y: 20, scale: 0.96, filter: 'blur(8px)' });
        gsap.set(nameRef.current, { opacity: 0, y: 22, filter: 'blur(10px)' });

        // Phase 2 — Thin horizontal slit opening + Dual shutter split reveal
        tl.to(slitRef.current, {
          scaleX: 1,
          opacity: 0.9,
          duration: 0.36,
          ease: 'power3.out',
        })
          .to(
            slitRef.current,
            {
              opacity: 0,
              duration: 0.25,
              ease: 'power2.out',
            },
            '+=0.08'
          )
          .to(
            topPanelRef.current,
            {
              yPercent: -101,
              duration: 0.95,
              ease: 'expo.inOut',
            },
            '-=0.22'
          )
          .to(
            bottomPanelRef.current,
            {
              yPercent: 101,
              duration: 0.95,
              ease: 'expo.inOut',
            },
            '<'
          )
          // Phase 3 — Reveal camera viewfinder + focus rack transition
          .to(
            hudRef.current,
            {
              opacity: 1,
              scale: 1,
              duration: 0.65,
              ease: 'power3.out',
            },
            '-=0.62'
          )
          .to(
            bgRef.current,
            {
              filter: 'blur(0px) brightness(0.65)',
              scale: 1.02,
              duration: 1.05,
              ease: 'power2.out',
            },
            '-=0.65'
          )
          .call(() => setFocusLocked(true), [], '-=0.25')
          // Phase 4 — Kinetic typography sequence
          .to(
            phrase1Ref.current,
            {
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
              duration: 0.65,
              ease: 'power3.out',
            },
            '-=0.35'
          )
          .to(
            phrase1Ref.current,
            {
              opacity: 0,
              y: -14,
              filter: 'blur(8px)',
              duration: 0.42,
              ease: 'power2.in',
            },
            '+=0.55'
          )
          .to(phrase2Ref.current, {
            opacity: 1,
            y: 0,
            scale: 1,
            filter: 'blur(0px)',
            duration: 0.5,
            ease: 'power4.out',
          })
          .to(
            phrase2Ref.current,
            {
              opacity: 0,
              y: -14,
              filter: 'blur(8px)',
              duration: 0.35,
              ease: 'power2.in',
            },
            '+=0.42'
          )
          .to(nameRef.current, {
            opacity: 1,
            y: 0,
            filter: 'blur(0px)',
            duration: 0.72,
            ease: 'power3.out',
          })
          // Phase 5 — Seamless transition into main portfolio hero
          .to(
            containerRef.current,
            {
              opacity: 0,
              duration: 0.65,
              ease: 'power2.inOut',
            },
            '+=0.45'
          );
      }, containerRef);

      return () => ctx.revert();
    });

    return () => {
      window.cancelAnimationFrame(raf);
      tlRef.current?.kill();
      document.body.style.overflow = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, replayCount]);

  if (!active) return null;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[120] bg-[#040404] overflow-hidden select-none"
      role="region"
      aria-label="Cinematic opening sequence"
    >
      {/* Revealed dark cinema backdrop with rack-focus blur transition */}
      <div ref={bgRef} className="absolute inset-0 w-full h-full">
        {posterUrl && (
          <img
            src={resolveMediaUrl(posterUrl)}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-[#040404]/55" />
      </div>

      {/* Vignette + Grain */}
      <div className="absolute inset-0 cinema-vignette" />
      <div className="film-grain film-grain-animated !z-10" />

      {/* Camera Recording Interface HUD */}
      <div ref={hudRef} className="absolute inset-0 z-20">
        <CameraHUD mode="intro" showCenterFocus focusLocked={focusLocked} />
      </div>

      {/* Kinetic Typography Overlay */}
      <div className="absolute inset-0 z-30 flex items-center justify-center px-6 text-center pointer-events-none">
        <div
          ref={phrase1Ref}
          className="absolute inset-x-6 flex flex-col items-center justify-center"
        >
          <p className="font-display font-medium uppercase tracking-[0.2em] text-[#F1EFEA] text-xl sm:text-3xl md:text-5xl text-balance max-w-3xl">
            {phrase1}
          </p>
        </div>

        <div
          ref={phrase2Ref}
          className="absolute inset-x-6 flex flex-col items-center justify-center"
        >
          <p
            className="font-title uppercase tracking-[0.14em] text-[#F1EFEA] leading-none"
            style={{ fontSize: 'clamp(3.5rem, 11vw, 9rem)' }}
          >
            {phrase2}
          </p>
        </div>

        <div
          ref={nameRef}
          className="absolute inset-x-6 flex flex-col items-center justify-center"
        >
          <p
            className="font-title uppercase text-[#F1EFEA] tracking-[0.1em] leading-[0.92]"
            style={{ fontSize: 'clamp(3.75rem, 12vw, 10rem)' }}
          >
            {ownerName.toUpperCase()}
          </p>
          <p className="mt-4 font-mono text-[11px] sm:text-xs uppercase tracking-[0.34em] text-[#C9C7C1]">
            {roleLabel}
          </p>
        </div>
      </div>

      {/* Phase 1 & 2 — Dual Split Black Shutter Panels */}
      <div
        ref={topPanelRef}
        aria-hidden="true"
        className="absolute top-0 left-0 right-0 h-1/2 bg-[#040404] z-40"
      />
      <div
        ref={bottomPanelRef}
        aria-hidden="true"
        className="absolute bottom-0 left-0 right-0 h-1/2 bg-[#040404] z-40"
      />
      {/* Exact Vertical Center Razor-Thin Slit */}
      <div
        ref={slitRef}
        aria-hidden="true"
        className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[2px] bg-[#F1EFEA] shadow-[0_0_24px_rgba(241,239,234,0.8)] z-50 origin-center"
      />

      {/* Skip Intro button */}
      <button
        type="button"
        onClick={finishIntro}
        className="fixed bottom-6 right-6 z-[130] px-4 py-2 font-mono text-[10px] uppercase tracking-[0.2em] border border-[#F1EFEA]/30 bg-[#040404]/70 text-[#F1EFEA]/85 hover:border-[#F1EFEA] hover:text-[#F1EFEA] transition-colors cursor-pointer"
      >
        Skip Intro
      </button>
    </div>
  );
}
