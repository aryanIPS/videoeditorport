import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ChevronDown, Film, Link2, Play } from 'lucide-react';
import type { Project, SkillEntry, SkillGroup, SoftwareTool, ToolkitSettings } from '../types/portfolio';
import { SoftwareLogo } from './SoftwareLogo';
import { resolveMediaUrl } from '../lib/media';

gsap.registerPlugin(ScrollTrigger);

interface SkillsSectionProps {
  software: SoftwareTool[];
  skills: SkillGroup[];
  toolkitSettings: ToolkitSettings;
  projects: Project[];
  onSelectProject: (project: Project) => void;
}

const RULER_TICKS = ['00:00', '00:15', '00:30', '00:45', '01:00', '01:15', '01:30'];

function formatTimelinePosition(pct: number): string {
  const totalSec = Math.round((Math.max(0, Math.min(100, pct)) / 100) * 90);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function stripLeadingSectionNumber(label: string): string {
  return label.replace(/^\s*\d+\s*[-—/|·:]\s*/i, '').trim();
}

function formatCategoryLabel(title: string): string {
  return title
    .split(/\s+/)
    .map((word) => {
      if (word === '&' || word === '/') return word;
      if (/^(VFX|AI|3D|2D|UI|UX|HDR|LUT|SFX)$/i.test(word)) return word.toUpperCase();
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

function getVisibleEntries(group: SkillGroup): SkillEntry[] {
  if (Array.isArray(group.entries) && group.entries.length > 0) {
    return group.entries.filter((e) => e.status === 'published' && e.name.trim().length > 0);
  }
  return group.items
    .filter((i) => i.trim().length > 0)
    .map((name, idx) => ({
      id: `${group.id}-${idx + 1}`,
      name,
      status: 'published' as const,
      linkedProjectIds: [],
    }));
}

function isFusionTool(tool: SoftwareTool): boolean {
  return tool.id.toLowerCase() === 'fusion' || tool.name.trim().toLowerCase() === 'fusion';
}

function getBrandAmbientGlow(tool: SoftwareTool): {
  background: string;
  hoverBorder: string;
  hoverGlow: string;
} {
  const key = tool.name.toLowerCase();
  if (key.includes('davinci') || key.includes('resolve')) {
    return {
      background:
        'radial-gradient(circle at 28% 30%, rgba(255,75,66,0.58) 0%, transparent 62%), radial-gradient(circle at 72% 38%, rgba(59,147,255,0.52) 0%, transparent 60%), radial-gradient(circle at 50% 78%, rgba(255,197,51,0.48) 0%, transparent 62%)',
      hoverBorder: 'rgba(255, 197, 51, 0.45)',
      hoverGlow: 'rgba(255, 120, 70, 0.42)',
    };
  }
  if (key.includes('premiere')) {
    return {
      background: 'radial-gradient(circle at 50% 50%, rgba(153,153,255,0.68) 0%, transparent 72%)',
      hoverBorder: 'rgba(166, 166, 255, 0.55)',
      hoverGlow: 'rgba(153, 153, 255, 0.45)',
    };
  }
  if (key.includes('after effects')) {
    return {
      background: 'radial-gradient(circle at 50% 50%, rgba(167,139,250,0.68) 0%, transparent 72%)',
      hoverBorder: 'rgba(180, 155, 255, 0.55)',
      hoverGlow: 'rgba(167, 139, 250, 0.45)',
    };
  }
  if (key.includes('capcut')) {
    return {
      background: 'radial-gradient(circle at 50% 50%, rgba(245,245,245,0.42) 0%, transparent 72%)',
      hoverBorder: 'rgba(245, 245, 245, 0.5)',
      hoverGlow: 'rgba(245, 245, 245, 0.3)',
    };
  }
  const accent = tool.accentColor || '#F5F5F5';
  return {
    background: `radial-gradient(circle at 50% 50%, ${accent}88 0%, transparent 72%)`,
    hoverBorder: `${accent}88`,
    hoverGlow: `${accent}66`,
  };
}

function MagneticSoftwareTile({
  tool,
  reducedMotion,
}: {
  tool: SoftwareTool;
  reducedMotion: boolean;
}) {
  const tileRef = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });

  const ambient = useMemo(() => getBrandAmbientGlow(tool), [tool]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== 'mouse') return;
    const el = tileRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;
    const cx = relX - rect.width / 2;
    const cy = relY - rect.height / 2;
    el.style.transform = `translate3d(${(cx * 0.06).toFixed(2)}px, ${(cy * 0.06 - 4).toFixed(2)}px, 0)`;
    setSpot({
      x: (relX / rect.width) * 100,
      y: (relY / rect.height) * 100,
      active: true,
    });
  };

  const handlePointerLeave = () => {
    const el = tileRef.current;
    if (el) el.style.transform = 'translate3d(0px, 0px, 0px)';
    setSpot((prev) => ({ ...prev, active: false }));
  };

  const cardVars = {
    '--sw-hover-border': ambient.hoverBorder,
    '--sw-hover-glow': ambient.hoverGlow,
  } as React.CSSProperties;

  return (
    <div
      ref={tileRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={cardVars}
      className="toolkit-sw-card software-card group relative border border-white/18 bg-[#0F0F14] p-5 sm:p-6 overflow-hidden opacity-100"
    >
      {/* Subtle border-light sheen following pointer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(240px circle at ${spot.x}% ${spot.y}%, rgba(255, 255, 255, 0.1), transparent 70%)`,
        }}
      />

      <div className="relative z-10 flex items-center justify-end mb-4">
        <span
          className="w-2 h-2 rounded-full opacity-95"
          style={{ backgroundColor: tool.accentColor || '#F5F5F5' }}
          aria-hidden="true"
        />
      </div>

      <div className="relative z-10 flex flex-col items-start gap-4">
        <div className="relative flex items-center justify-center">
          {/* Persistent subtle brand-coloured ambient glow behind the logo */}
          <span
            aria-hidden="true"
            className="software-glow pointer-events-none absolute -inset-4 rounded-full blur-xl"
            style={{ background: ambient.background }}
          />
          <div className="relative z-10 transition-transform duration-300 ease-out group-hover:scale-105">
            <SoftwareLogo tool={tool} className="w-12 h-12 sm:w-14 sm:h-14" />
          </div>
        </div>
        <h3 className="font-category font-bold text-[19px] sm:text-[21px] tracking-[-0.015em] text-[#FFFFFF] leading-snug opacity-100">
          {tool.name}
        </h3>
      </div>
    </div>
  );
}

export function SkillsSection({
  software,
  skills,
  toolkitSettings,
  projects,
  onSelectProject,
}: SkillsSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [cursorSpot, setCursorSpot] = useState({ x: 50, y: 20, active: false });

  const publishedSoftware = useMemo(
    () =>
      software
        .filter((s) => s.status === 'published' && s.name.trim().length > 0 && !isFusionTool(s))
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [software]
  );

  const publishedTracks = useMemo(
    () =>
      skills
        .filter((g) => g.status === 'published')
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map((g) => ({ group: g, entries: getVisibleEntries(g) }))
        .filter((t) => t.entries.length > 0),
    [skills]
  );

  const publishedProjectsMap = useMemo(() => {
    const map = new Map<string, Project>();
    projects
      .filter((p) => p.status === 'published')
      .forEach((p) => map.set(p.id, p));
    return map;
  }, [projects]);

  // Start with NO category forced open — every category toggles symmetrically via click
  const [expandedTrackId, setExpandedTrackId] = useState<string | null>(null);
  const [hoveredTrackId, setHoveredTrackId] = useState<string | null>(null);
  const [selectedSkillKey, setSelectedSkillKey] = useState<string | null>(null);
  const [playheadPct, setPlayheadPct] = useState(18);

  const toggleTrack = (trackId: string) => {
    setExpandedTrackId((prev) => (prev === trackId ? null : trackId));
    setSelectedSkillKey(null);
  };

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || reducedMotion) return;

    const ctx = gsap.context(() => {
      // Zero-latency visibility: NEVER animate opacity below 1 on essential content.
      gsap.from('.toolkit-reveal-line', {
        y: 16,
        duration: 0.62,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform',
        immediateRender: false,
        scrollTrigger: {
          trigger: el,
          start: 'top 92%',
          once: true,
        },
      });

      gsap.from('.toolkit-sw-card', {
        y: 14,
        scale: 0.98,
        duration: 0.56,
        stagger: 0.05,
        ease: 'power3.out',
        clearProps: 'transform',
        immediateRender: false,
        scrollTrigger: {
          trigger: '.toolkit-sw-grid',
          start: 'top 94%',
          once: true,
        },
      });

      gsap.from('.toolkit-track-row', {
        y: 12,
        duration: 0.48,
        stagger: 0.04,
        ease: 'power3.out',
        clearProps: 'transform',
        immediateRender: false,
        scrollTrigger: {
          trigger: '.toolkit-timeline-board',
          start: 'top 94%',
          once: true,
        },
      });

      const playheadObj = { pct: 18 };
      gsap.to(playheadObj, {
        pct: 62,
        duration: 2.0,
        ease: 'power2.inOut',
        onUpdate: () => setPlayheadPct(playheadObj.pct),
        scrollTrigger: {
          trigger: '.toolkit-timeline-board',
          start: 'top 92%',
          once: true,
        },
      });
    }, sectionRef);

    const refreshId = requestAnimationFrame(() => ScrollTrigger.refresh());
    let active = true;
    document.fonts?.ready.then(() => {
      if (active) ScrollTrigger.refresh();
    });

    return () => {
      active = false;
      cancelAnimationFrame(refreshId);
      ctx.revert();
    };
  }, [reducedMotion, publishedSoftware.length, publishedTracks.length]);

  if (publishedSoftware.length === 0 && publishedTracks.length === 0) {
    return null;
  }

  const handleSectionPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reducedMotion || e.pointerType !== 'mouse') return;
    const rect = sectionRef.current?.getBoundingClientRect();
    if (!rect) return;
    setCursorSpot({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      active: true,
    });
  };

  const handleRulerScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    setPlayheadPct(pct);
  };

  const softwareGridCols =
    publishedSoftware.length === 3
      ? 'lg:grid-cols-3'
      : publishedSoftware.length === 4
        ? 'lg:grid-cols-4'
        : 'lg:grid-cols-5';

  return (
    <section
      id="toolkit"
      ref={sectionRef}
      onPointerMove={handleSectionPointerMove}
      onPointerLeave={() => setCursorSpot((prev) => ({ ...prev, active: false }))}
      className="relative py-24 sm:py-32 lg:py-36 bg-[#040404] border-t border-white/10 overflow-x-clip"
    >
      {/* Subtle technical workspace grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.1]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(245,245,245,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(245,245,245,0.08) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
        }}
      />

      {!reducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            opacity: cursorSpot.active ? 1 : 0,
            background: `radial-gradient(640px circle at ${cursorSpot.x}% ${cursorSpot.y}%, rgba(245, 245, 245, 0.04), transparent 65%)`,
          }}
        />
      )}

      <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 space-y-20 sm:space-y-28">
        {/* Section Header */}
        <div className="space-y-8">
          <div className="pb-4 border-b border-white/12 font-mono text-[11px] sm:text-[12px] tracking-[0.1em] text-[#C5C5C5]">
            <span className="uppercase">
              {stripLeadingSectionNumber(toolkitSettings.chapterLabel) || 'TECHNICAL EXPERTISE'}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-end">
            <div className="lg:col-span-7">
              <h2 className="toolkit-reveal-line font-heading font-bold uppercase text-[clamp(3rem,6.5vw,6rem)] leading-[0.96] tracking-[-0.03em] text-[#FFFFFF] opacity-100">
                {toolkitSettings.heading}
              </h2>
            </div>

            <div className="lg:col-span-5 space-y-3 lg:pb-1">
              <p className="toolkit-reveal-line font-category font-bold text-[24px] sm:text-[28px] leading-[1.2] tracking-[-0.015em] text-[#F5F5F5] opacity-100">
                {toolkitSettings.subtitle}
              </p>
              <p className="toolkit-reveal-line font-body text-[16px] sm:text-[17px] text-[#D4D4D4] leading-relaxed max-w-lg opacity-100">
                &ldquo;{toolkitSettings.quote}&rdquo;
              </p>
            </div>
          </div>
        </div>

        {/* Software Suite */}
        {publishedSoftware.length > 0 && (
          <div className="space-y-7">
            <div>
              <h3 className="font-category font-bold text-[24px] sm:text-[28px] tracking-[-0.02em] text-[#F5F5F5]">
                Software Suite
              </h3>
            </div>

            <div className={`toolkit-sw-grid grid grid-cols-2 sm:grid-cols-2 ${softwareGridCols} gap-4`}>
              {publishedSoftware.map((tool) => (
                <MagneticSoftwareTile
                  key={tool.id}
                  tool={tool}
                  reducedMotion={reducedMotion}
                />
              ))}
            </div>
          </div>
        )}

        {/* High-Contrast Interactive Skills Timeline */}
        {publishedTracks.length > 0 && (
          <div ref={timelineRef} className="space-y-7 scroll-mt-24">
            <div className="space-y-1.5">
              <h3 className="font-category font-bold text-[24px] sm:text-[28px] tracking-[-0.02em] text-[#F5F5F5]">
                Skills Timeline
              </h3>
              <p className="font-body text-[15px] sm:text-[16px] text-[#C5C5C5]">
                Every skill is visible at a glance. Click any category to toggle its expanded view
                and explore linked work.
              </p>
            </div>

            <div className="toolkit-timeline-board space-y-5">
              {/* Timecode Ruler Bar */}
              <div className="hidden md:grid md:grid-cols-[270px_1fr] lg:grid-cols-[300px_1fr] border border-white/14 bg-[#0B0B10]">
                <div className="px-5 py-3 border-r border-white/12 flex items-center justify-between font-mono text-[11px] sm:text-[12px] text-[#C5C5C5]">
                  <span>Timeline</span>
                  <span className="tabular-nums text-[#E03131] font-medium">
                    {formatTimelinePosition(playheadPct)}
                  </span>
                </div>
                <div
                  onClick={handleRulerScrub}
                  role="presentation"
                  className="relative px-4 py-3 cursor-ew-resize select-none"
                >
                  <div className="flex items-center justify-between font-mono text-[11px] sm:text-[12px] text-[#C5C5C5] tabular-nums">
                    {RULER_TICKS.map((tick) => (
                      <span key={tick} className="relative flex flex-col items-center gap-1">
                        <span>{tick}</span>
                        <span className="w-[1px] h-1.5 bg-white/35" />
                      </span>
                    ))}
                  </div>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 bottom-0 z-20 transition-[left] duration-150"
                    style={{ left: `${playheadPct}%` }}
                  >
                    <span className="block -ml-[6px] w-0 h-0 border-l-[6px] border-r-[6px] border-t-[8px] border-l-transparent border-r-transparent border-t-[#E03131]" />
                  </div>
                </div>
              </div>

              {/* Track Rows */}
              <div className="relative space-y-4 sm:space-y-5">
                {/* Continuous subtle playhead line behind cards */}
                <div
                  aria-hidden="true"
                  className="hidden md:block pointer-events-none absolute top-0 bottom-0 left-[270px] lg:left-[300px] right-0 z-0 overflow-hidden"
                >
                  <div
                    className="absolute top-0 bottom-0 w-[1.5px] bg-[#E03131]/55 transition-[left] duration-150"
                    style={{ left: `${playheadPct}%` }}
                  />
                </div>

                {publishedTracks.map(({ group, entries }) => {
                  const isOpen = expandedTrackId === group.id;
                  const isHovered = hoveredTrackId === group.id;
                  const trackColor = group.color || '#5A8CC8';
                  const categoryLabel = formatCategoryLabel(group.groupTitle);
                  const activeSkillEntry = entries.find(
                    (e) => `${group.id}:${e.id}` === selectedSkillKey
                  );
                  const linkedProjectsForActive = (activeSkillEntry?.linkedProjectIds || [])
                    .map((pid) => publishedProjectsMap.get(pid))
                    .filter((p): p is Project => Boolean(p));

                  return (
                    <div
                      key={group.id}
                      onMouseEnter={() => setHoveredTrackId(group.id)}
                      onMouseLeave={() =>
                        setHoveredTrackId((curr) => (curr === group.id ? null : curr))
                      }
                      className="toolkit-track-row relative z-10 border bg-[#0A0A0F] transition-[border-color,background-color] duration-200 overflow-hidden"
                      style={{
                        borderColor:
                          isHovered || isOpen ? `${trackColor}B8` : 'rgba(255,255,255,0.16)',
                        backgroundColor: isHovered ? '#101018' : '#0A0A0F',
                      }}
                    >
                      {/* Main Track Row — when expanded, hides redundant clip row so header stays crisp and clean */}
                      <div
                        className={`grid grid-cols-1 min-h-[96px] sm:min-h-[104px] ${
                          isOpen ? '' : 'md:grid-cols-[270px_1fr] lg:grid-cols-[300px_1fr]'
                        }`}
                      >
                        {/* Category Header Toggle Button (ONLY clean category name — zero counts, zero prefixes) */}
                        <button
                          type="button"
                          onClick={() => toggleTrack(group.id)}
                          aria-expanded={isOpen}
                          aria-controls={`track-panel-${group.id}`}
                          className={`w-full text-left px-5 sm:px-6 py-5 flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                            isOpen ? '' : 'md:border-r border-white/12'
                          }`}
                          style={{
                            backgroundColor:
                              isHovered || isOpen ? `${trackColor}1A` : 'transparent',
                          }}
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <span
                              className="w-1.5 h-10 shrink-0 rounded-full"
                              style={{ backgroundColor: trackColor }}
                              aria-hidden="true"
                            />
                            <h4 className="font-category font-bold text-[24px] sm:text-[26px] lg:text-[28px] leading-[1.15] tracking-[-0.02em] text-[#F5F5F5] break-words">
                              {categoryLabel}
                            </h4>
                          </div>

                          <ChevronDown
                            className={`w-5 h-5 shrink-0 transition-transform duration-300 ${
                              isOpen ? 'rotate-180 text-[#F5F5F5]' : 'text-[#C5C5C5]'
                            }`}
                            aria-hidden="true"
                          />
                        </button>

                        {/* Collapsed Skill Clips Lane — ALL skill names immediately readable & clickable */}
                        {!isOpen && (
                          <div className="px-5 sm:px-6 py-5 flex flex-wrap items-center gap-2.5 sm:gap-3">
                            {entries.map((entry) => {
                              const hasLinks = entry.linkedProjectIds.some((pid) =>
                                publishedProjectsMap.has(pid)
                              );
                              const clipVars = {
                                '--clip-border-hover': trackColor,
                                '--clip-glow-ring': `${trackColor}66`,
                                '--clip-glow-soft': `${trackColor}66`,
                                backgroundColor: `${trackColor}2E`,
                                borderColor: `${trackColor}7A`,
                                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.14)',
                              } as React.CSSProperties;

                              return (
                                <button
                                  key={entry.id}
                                  type="button"
                                  onMouseEnter={() => setHoveredTrackId(group.id)}
                                  onClick={() => {
                                    setExpandedTrackId(group.id);
                                    if (hasLinks) {
                                      setSelectedSkillKey(`${group.id}:${entry.id}`);
                                    } else {
                                      setSelectedSkillKey(null);
                                    }
                                  }}
                                  className="skill-clip inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 border text-left font-body font-medium sm:font-semibold text-[15px] sm:text-[16px] lg:text-[16.5px] leading-snug text-[#F5F5F5] cursor-pointer"
                                  style={clipVars}
                                >
                                  <span
                                    className="w-1.5 h-1.5 rounded-full shrink-0"
                                    style={{ backgroundColor: trackColor }}
                                    aria-hidden="true"
                                  />
                                  <span className="break-words">{entry.name}</span>
                                  {hasLinks && (
                                    <Link2
                                      className="w-3.5 h-3.5 shrink-0 opacity-95"
                                      style={{ color: trackColor }}
                                      aria-hidden="true"
                                    />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Smooth Height & Opacity Accordion Panel */}
                      <div
                        id={`track-panel-${group.id}`}
                        aria-hidden={!isOpen}
                        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                        }`}
                      >
                        <div className="overflow-hidden">
                          <div
                            className="border-t border-white/12 px-5 sm:px-7 py-6 sm:py-7 space-y-6"
                            style={{ backgroundColor: '#0D0D12' }}
                          >
                            <div className="flex flex-wrap gap-3 sm:gap-3.5">
                              {entries.map((entry, idx) => {
                                const skillKey = `${group.id}:${entry.id}`;
                                const linkedCount = entry.linkedProjectIds.filter((pid) =>
                                  publishedProjectsMap.has(pid)
                                ).length;
                                const isSelected = selectedSkillKey === skillKey;

                                const clipVars = {
                                  '--clip-border-hover': trackColor,
                                  '--clip-glow-ring': `${trackColor}66`,
                                  '--clip-glow-soft': `${trackColor}66`,
                                  backgroundColor: isSelected ? `${trackColor}47` : `${trackColor}29`,
                                  borderColor: isSelected ? trackColor : `${trackColor}7A`,
                                  boxShadow: isSelected
                                    ? `inset 0 1px 0 rgba(255,255,255,0.22), 0 0 0 1px ${trackColor}55`
                                    : 'inset 0 1px 0 rgba(255,255,255,0.12)',
                                  transitionDelay:
                                    isOpen && !reducedMotion ? `${Math.min(idx * 25, 220)}ms` : '0ms',
                                } as React.CSSProperties;

                                return (
                                  <button
                                    key={entry.id}
                                    type="button"
                                    tabIndex={isOpen ? 0 : -1}
                                    onClick={() => {
                                      if (linkedCount > 0) {
                                        setSelectedSkillKey(isSelected ? null : skillKey);
                                      } else {
                                        setSelectedSkillKey(null);
                                      }
                                    }}
                                    className={`skill-clip inline-flex items-center gap-2.5 px-4 sm:px-5 py-3 sm:py-3.5 border text-left font-body font-semibold text-[16px] sm:text-[17px] lg:text-[18px] leading-snug text-[#F5F5F5] ${
                                      linkedCount > 0 ? 'cursor-pointer' : 'cursor-default'
                                    } ${
                                      isOpen ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
                                    }`}
                                    style={clipVars}
                                  >
                                    <span
                                      className="w-2 h-2 rounded-full shrink-0"
                                      style={{ backgroundColor: trackColor }}
                                      aria-hidden="true"
                                    />
                                    <span className="break-words">{entry.name}</span>
                                    {linkedCount > 0 && (
                                      <span className="inline-flex items-center gap-1 pl-2 ml-0.5 border-l border-white/25 font-mono text-[11px] font-medium text-[#F5F5F5] tabular-nums shrink-0">
                                        <Link2 className="w-3.5 h-3.5" style={{ color: trackColor }} />
                                        <span>{linkedCount}</span>
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>

                            {/* Optional "View Related Work" panel — ONLY shown when matching published projects exist */}
                            {isOpen && activeSkillEntry && linkedProjectsForActive.length > 0 && (
                              <div className="pt-5 border-t border-white/12 space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <p className="font-category font-bold text-[18px] sm:text-[20px] text-[#F5F5F5]">
                                    View Related Work —{' '}
                                    <span style={{ color: trackColor }}>
                                      {activeSkillEntry.name}
                                    </span>
                                  </p>
                                  <span className="font-mono text-[11px] sm:text-[12px] uppercase tracking-[0.08em] text-[#C5C5C5] tabular-nums">
                                    {linkedProjectsForActive.length}{' '}
                                    {linkedProjectsForActive.length === 1 ? 'project' : 'projects'}
                                  </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                                  {linkedProjectsForActive.map((project) => (
                                    <button
                                      key={project.id}
                                      type="button"
                                      onClick={() => onSelectProject(project)}
                                      className="group flex items-center gap-3.5 p-3 border border-white/15 bg-[#08080C] hover:border-white/45 transition-colors text-left cursor-pointer"
                                    >
                                      <div className="relative w-24 h-14 shrink-0 bg-[#14141A] overflow-hidden">
                                        {project.thumbnailUrl ? (
                                          <img
                                            src={resolveMediaUrl(project.thumbnailUrl)}
                                            alt={project.title}
                                            className="w-full h-full object-cover opacity-90 group-hover:opacity-100 group-hover:scale-105 transition-all duration-300"
                                          />
                                        ) : (
                                          <div className="w-full h-full flex items-center justify-center text-[#C5C5C5]">
                                            <Film className="w-5 h-5" />
                                          </div>
                                        )}
                                        <span className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity">
                                          <Play className="w-4 h-4 text-[#F5F5F5] fill-[#F5F5F5]" />
                                        </span>
                                      </div>
                                      <div className="min-w-0 flex-1 space-y-1">
                                        <p className="font-category font-bold text-[16px] text-[#F5F5F5] leading-snug">
                                          {project.title}
                                        </p>
                                        <p className="font-body text-[13px] text-[#C5C5C5] flex flex-wrap items-center gap-x-2">
                                          <span>{project.category}</span>
                                          {project.duration && (
                                            <span className="font-mono text-[11px] tabular-nums">
                                              {project.duration}
                                            </span>
                                          )}
                                        </p>
                                      </div>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
