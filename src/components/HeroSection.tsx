import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Download, Play, RotateCcw } from 'lucide-react';
import { MagneticButton } from './MagneticButton';
import { getEmbedUrl, isEmbedSource, resolveMediaUrl } from '../lib/media';
import {
  HERO_POSTER_IMAGE,
  HERO_POSTER_MOBILE_IMAGE,
  LEGACY_HERO_POSTER_IMAGE,
} from '../lib/defaults';
import type { ProfileData, ShowreelData } from '../types/portfolio';

gsap.registerPlugin(ScrollTrigger);

interface HeroSectionProps {
  profile: ProfileData;
  showreel: ShowreelData;
  introDone: boolean;
  hasProjects: boolean;
  hasShowreel: boolean;
  hasResume: boolean;
  onExploreWork: () => void;
  onPlayShowreel: () => void;
  onDownloadResume: () => void;
  onReplayIntro: () => void;
}

interface DustParticle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

/**
 * Lightweight 60fps canvas rendering subtle warm amber dust motes suspended
 * inside the studio softbox's diagonal light cone. Automatically pauses when
 * out of view or when prefers-reduced-motion is active.
 */
function StudioDustParticles({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !active) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let particles: DustParticle[] = [];

    const createParticle = (): DustParticle => {
      // Bias spawn positions inside the diagonal warm beam (upper-left to centre-right lower)
      const t = Math.random();
      const beamX = (0.14 + t * 0.56) + (Math.random() - 0.5) * 0.24;
      const beamY = (0.12 + t * 0.62) + (Math.random() - 0.5) * 0.22;
      return {
        x: Math.max(0.05, Math.min(0.88, beamX)) * width,
        y: Math.max(0.05, Math.min(0.92, beamY)) * height,
        r: 0.7 + Math.random() * 1.9,
        vx: (Math.random() - 0.35) * 0.16,
        vy: -0.05 - Math.random() * 0.14,
        alpha: 0.14 + Math.random() * 0.42,
        phase: Math.random() * Math.PI * 2,
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = width < 640 ? 22 : 42;
      particles = Array.from({ length: count }, createParticle);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    let time = 0;
    const render = () => {
      time += 0.012;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx + Math.sin(time + p.phase) * 0.09;
        p.y += p.vy;

        // Soft twinkle that stays subtle and organic
        const twinkle = 0.62 + 0.38 * Math.sin(time * 1.6 + p.phase);
        const normX = p.x / width;
        const normY = p.y / height;
        // Fade gently outside the diagonal light cone
        const distFromCone = Math.abs(normY - (normX * 0.86 + 0.05));
        const coneFactor = Math.max(0, 1 - distFromCone * 2.35);

        if (p.y < -12 || p.x < -12 || p.x > width + 12) {
          particles[i] = createParticle();
          particles[i].y = height * (0.6 + Math.random() * 0.32);
          continue;
        }

        const a = p.alpha * twinkle * (0.3 + 0.7 * coneFactor);
        if (a <= 0.02) continue;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(242, 198, 128, ${a.toFixed(3)})`;
        ctx.fill();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-[3]"
    />
  );
}

export function HeroSection({
  profile,
  showreel,
  introDone,
  hasProjects,
  hasShowreel,
  hasResume,
  onExploreWork,
  onPlayShowreel,
  onDownloadResume,
  onReplayIntro,
}: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const scrollParallaxRef = useRef<HTMLDivElement | null>(null);
  const mouseParallaxRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const quoteRef = useRef<HTMLParagraphElement | null>(null);
  const ctaRef = useRef<HTMLDivElement | null>(null);
  const [posterFailed, setPosterFailed] = useState(false);
  const [heroVisible, setHeroVisible] = useState(true);

  const hasCustomPoster =
    Boolean(showreel.posterUrl) && showreel.posterUrl !== LEGACY_HERO_POSTER_IMAGE;
  const posterSrc = resolveMediaUrl(
    !posterFailed && hasCustomPoster ? showreel.posterUrl! : HERO_POSTER_IMAGE
  );
  const mobilePosterSrc = resolveMediaUrl(
    !posterFailed && hasCustomPoster ? showreel.posterUrl! : HERO_POSTER_MOBILE_IMAGE
  );
  const directVideoSrc = resolveMediaUrl(showreel.videoUrl);

  const isDirectLoop =
    (showreel.sourceType === 'upload' || showreel.sourceType === 'direct') &&
    Boolean(showreel.videoUrl);
  const embedSrc =
    showreel.sourceType !== 'none' &&
    isEmbedSource(showreel.sourceType) &&
    showreel.videoUrl
      ? getEmbedUrl(showreel.sourceType, showreel.videoUrl, {
          autoplay: true,
          muted: true,
          loop: true,
          background: true,
        })
      : null;
  const isEmbedLoop = Boolean(embedSrc && showreel.sourceType !== 'gdrive');
  const showStudioBackdrop = !isDirectLoop && !isEmbedLoop;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => setHeroVisible(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!introDone || !sectionRef.current) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        titleRef.current,
        { y: 24, opacity: 1 },
        { y: 0, opacity: 1, duration: 0.85, ease: 'power3.out', clearProps: 'transform' }
      );
      gsap.fromTo(
        quoteRef.current,
        { y: 16, opacity: 1 },
        { y: 0, opacity: 1, duration: 0.72, delay: 0.1, ease: 'power3.out', clearProps: 'transform' }
      );
      if (ctaRef.current) {
        gsap.fromTo(
          ctaRef.current,
          { y: 14, opacity: 1 },
          { y: 0, opacity: 1, duration: 0.7, delay: 0.2, ease: 'power3.out', clearProps: 'transform' }
        );
      }

      if (scrollParallaxRef.current) {
        gsap.to(scrollParallaxRef.current, {
          yPercent: 10,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [introDone]);

  // Subtle depth-based pointer parallax on desktop without moving furniture unnaturally
  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || !mouseParallaxRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = sectionRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    mouseParallaxRef.current.style.transform = `translate3d(${(-nx * 14).toFixed(2)}px, ${(-ny * 9).toFixed(2)}px, 0) scale(1.03)`;
  };

  const handlePointerLeave = () => {
    if (!mouseParallaxRef.current) return;
    mouseParallaxRef.current.style.transform = 'translate3d(0px, 0px, 0px) scale(1.03)';
  };

  return (
    <section
      id="opening"
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative min-h-[100svh] w-full overflow-hidden flex items-start md:items-center justify-center bg-[#040404]"
    >
      {/* Scroll Parallax Outer Layer */}
      <div
        ref={scrollParallaxRef}
        className="absolute inset-0 w-full h-full will-change-transform"
      >
        {/* Minimal Depth-Based Mouse Parallax Layer (no excess zoom on mobile) */}
        <div
          ref={mouseParallaxRef}
          className="relative w-full h-full transition-transform duration-700 ease-out will-change-transform scale-100 md:scale-[1.03]"
        >
          {isDirectLoop ? (
            <video
              src={directVideoSrc}
              poster={posterSrc}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              className="w-full h-full object-cover hero-slow-push"
            />
          ) : isEmbedLoop && embedSrc ? (
            <div className="relative w-full h-full overflow-hidden pointer-events-none">
              <iframe
                src={embedSrc}
                title={showreel.title || 'Background Showreel'}
                allow="autoplay; fullscreen; picture-in-picture"
                className="absolute top-1/2 left-1/2 w-[177.78vh] min-w-full h-[56.25vw] min-h-full -translate-x-1/2 -translate-y-1/2 border-0"
              />
            </div>
          ) : (
            <>
              {/* Desktop studio background (also used on mobile landscape) — completely unchanged */}
              <img
                src={posterSrc}
                alt="Empty dark cinematic interview studio with wooden table, two chairs, warm amber softbox light, and cinema camera on tripod"
                referrerPolicy="no-referrer"
                onError={() => setPosterFailed(true)}
                className="hidden md:block max-md:landscape:block w-full h-full object-cover object-[50%_58%] opacity-100 hero-slow-push brightness-[0.98] contrast-[1.04]"
              />

              {/* Dedicated mobile (<768px portrait) studio background — full table and both chairs visible */}
              <div className="block md:hidden landscape:hidden relative w-full h-full overflow-hidden bg-[#040404]">
                <img
                  src={mobilePosterSrc}
                  alt="Empty dark cinematic interview studio with wooden table, two chairs, and warm amber softbox light"
                  referrerPolicy="no-referrer"
                  onError={() => setPosterFailed(true)}
                  className="absolute inset-x-0 bottom-0 w-full h-auto max-w-none opacity-100 brightness-[0.98] contrast-[1.04] select-none pointer-events-none"
                  style={{
                    WebkitMaskImage:
                      'linear-gradient(to bottom, transparent 0%, #000 18%, #000 100%)',
                    maskImage:
                      'linear-gradient(to bottom, transparent 0%, #000 18%, #000 100%)',
                  }}
                />
                {/* Soft atmospheric fade across upper ceiling */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[38%]"
                  style={{
                    background:
                      'linear-gradient(to bottom, #040404 0%, rgba(4,4,4,0.85) 38%, rgba(4,4,4,0) 100%)',
                  }}
                />
              </div>
            </>
          )}

          {/* Subtle Volumetric Warm Amber Light Rays (originating from left softbox) */}
          {showStudioBackdrop && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-[2]">
              <div
                className="hero-beam-primary absolute -top-[18%] left-[8%] w-[36vw] max-w-[540px] h-[125%] origin-top-left mix-blend-screen"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(235, 178, 98, 0.22) 0%, rgba(214, 148, 66, 0.1) 42%, rgba(214, 148, 66, 0) 82%)',
                  filter: 'blur(34px)',
                }}
              />
              <div
                className="hero-beam-secondary absolute -top-[12%] left-[15%] w-[18vw] max-w-[260px] h-[110%] origin-top-left mix-blend-screen"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(255, 206, 138, 0.18) 0%, rgba(224, 160, 78, 0.06) 52%, transparent 86%)',
                  filter: 'blur(26px)',
                }}
              />
            </div>
          )}

          {/* Subtle Floating Dust Particles inside the light beam */}
          <StudioDustParticles active={heroVisible && showStudioBackdrop} />
        </div>

        {/* Measured cinema scrims: keep studio equipment & lighting clearly visible while boosting text readability */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[4]"
          style={{
            background:
              'linear-gradient(to bottom, rgba(4,4,4,0.46) 0%, rgba(4,4,4,0.16) 36%, rgba(4,4,4,0.18) 68%, rgba(4,4,4,0.82) 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[4]"
          style={{
            background:
              'radial-gradient(ellipse 58% 36% at 50% 41%, rgba(4,4,4,0.42) 0%, rgba(4,4,4,0.14) 68%, rgba(4,4,4,0) 100%)',
          }}
        />
        <div aria-hidden="true" className="absolute inset-0 hero-studio-vignette z-[5]" />
      </div>

      {/* Center Stage Typography (anchored above chairs on mobile, centered on desktop) */}
      <div className="relative z-20 max-w-[1360px] w-full mx-auto px-5 sm:px-10 pt-16 sm:pt-20 pb-10 md:pt-20 md:pb-40 text-center flex flex-col items-center md:-translate-y-6">
        <p className="font-mono text-[11px] sm:text-[12px] uppercase tracking-[0.16em] text-[#E0DDD6] mb-3 md:mb-5 drop-shadow-[0_1px_8px_rgba(0,0,0,0.8)]">
          The Opening
        </p>

        <h1
          ref={titleRef}
          className="font-heading font-bold uppercase text-[#FFFFFF] tracking-[-0.03em] leading-[0.94] text-balance drop-shadow-[0_8px_28px_rgba(0,0,0,0.72)]"
          style={{ fontSize: 'clamp(2.85rem, 9.5vw, 8.5rem)' }}
        >
          {(profile.name || 'ARYAN SHARMA').toUpperCase()}
        </h1>

        <p
          ref={quoteRef}
          className="mt-3 md:mt-5 font-category font-semibold text-[#EFECE6] tracking-[-0.01em] text-base sm:text-2xl md:text-3xl text-balance max-w-2xl drop-shadow-[0_4px_18px_rgba(0,0,0,0.8)]"
        >
          &ldquo;{profile.tagline || 'I turn footage into feeling.'}&rdquo;
        </p>

        {(hasProjects || hasShowreel || hasResume) && (
          <div
            ref={ctaRef}
            className="mt-5 md:mt-10 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 md:gap-3.5 w-full max-w-[240px] sm:max-w-none sm:w-auto"
          >
            {hasProjects && (
              <MagneticButton variant="primary" onClick={onExploreWork}>
                <span>Explore My Work</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </MagneticButton>
            )}

            {hasShowreel && (
              <MagneticButton variant={hasProjects ? 'secondary' : 'primary'} onClick={onPlayShowreel}>
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Play Showreel</span>
              </MagneticButton>
            )}

            {hasResume && (
              <MagneticButton variant="ghost" onClick={onDownloadResume}>
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download Resume</span>
              </MagneticButton>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onReplayIntro}
          className="mt-4 md:hidden inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#C5C5C5] hover:text-[#FFFFFF] cursor-pointer drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]"
        >
          <RotateCcw className="w-3 h-3" aria-hidden="true" />
          <span>Replay Intro</span>
        </button>
      </div>

      {/* Playhead Scroll Indicator */}
      <button
        type="button"
        onClick={onExploreWork}
        aria-label="Scroll to Selected Work"
        className="absolute bottom-5 sm:bottom-8 md:bottom-20 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 md:gap-2 group cursor-pointer"
      >
        <span className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#D4D2CC] group-hover:text-[#FFFFFF] transition-colors drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
          Scroll
        </span>
        <span className="relative h-8 md:h-10 w-[1px] bg-[#F5F5F5]/30 overflow-hidden">
          <span className="absolute top-0 left-0 w-full h-4 bg-[#E03131] animate-bounce" />
        </span>
      </button>
    </section>
  );
}
