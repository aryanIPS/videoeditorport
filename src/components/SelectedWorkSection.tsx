import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Film, Maximize2, Play, X } from 'lucide-react';
import type { Project } from '../types/portfolio';
import {
  getAutoThumbnailUrl,
  getEmbedUrl,
  isEmbedSource,
  resolveMediaUrl,
  withMediaTimeFragment,
} from '../lib/media';

interface SelectedWorkSectionProps {
  projects: Project[];
  loading: boolean;
  onSelectProject: (project: Project) => void;
}

function ProjectCard({
  project,
  isPlaying,
  canHoverPreview,
  onTogglePlay,
  onExpand,
}: {
  project: Project;
  isPlaying: boolean;
  canHoverPreview: boolean;
  onTogglePlay: (projectId: string) => void;
  onExpand: (project: Project) => void;
}) {
  const prefersReduced = useReducedMotion();
  const cardRef = useRef<HTMLElement | null>(null);
  const hoverVideoRef = useRef<HTMLVideoElement | null>(null);
  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [autoImgFailed, setAutoImgFailed] = useState(false);
  const [frameFailed, setFrameFailed] = useState(false);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || inView) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          obs.disconnect();
        }
      },
      { rootMargin: '250px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [inView]);

  const isDirectVideo = project.sourceType === 'upload' || project.sourceType === 'direct';
  const resolvedVideoUrl = isDirectVideo ? resolveMediaUrl(project.videoUrl) : '';
  const resolvedHoverClip = resolveMediaUrl(project.previewUrl);
  const hoverPreviewSrc = resolvedHoverClip || resolvedVideoUrl;

  const customThumbSrc = resolveMediaUrl(project.thumbnailUrl);
  const autoThumbSrc = useMemo(
    () => getAutoThumbnailUrl(project.sourceType, project.videoUrl),
    [project.sourceType, project.videoUrl]
  );

  const hasCustomThumb = Boolean(customThumbSrc && !imgFailed);
  const hasAutoThumb = Boolean(!hasCustomThumb && autoThumbSrc && !autoImgFailed);
  const shouldRenderVideoFrame = Boolean(
    inView && !hasCustomThumb && !hasAutoThumb && resolvedVideoUrl && !frameFailed
  );

  const embedPlayUrl = useMemo(() => {
    if (!isPlaying || !isEmbedSource(project.sourceType) || !project.videoUrl) return null;
    return getEmbedUrl(project.sourceType, project.videoUrl, {
      autoplay: project.sourceType !== 'gdrive',
    });
  }, [isPlaying, project.sourceType, project.videoUrl]);

  useEffect(() => {
    if (!isPlaying && !hovered && hoverVideoRef.current) {
      hoverVideoRef.current.pause();
    }
  }, [isPlaying, hovered]);

  const handleEnter = () => {
    setHovered(true);
    if (!isPlaying && canHoverPreview && hoverPreviewSrc && hoverVideoRef.current) {
      hoverVideoRef.current.currentTime = 0;
      void hoverVideoRef.current.play().catch(() => {});
    }
  };

  const handleLeave = () => {
    setHovered(false);
    if (hoverVideoRef.current) {
      hoverVideoRef.current.pause();
    }
  };

  const isPortrait = project.format === 'portrait';
  const isSquare = project.format === 'square';
  const aspectClass = isPortrait
    ? 'aspect-[9/16]'
    : isSquare
    ? 'aspect-square'
    : 'aspect-[16/9]';

  const canPlayInline = Boolean(
    (isDirectVideo && resolvedVideoUrl) ||
      (isEmbedSource(project.sourceType) && getEmbedUrl(project.sourceType, project.videoUrl))
  );

  return (
    <motion.article
      ref={cardRef}
      initial={prefersReduced ? false : { opacity: 1, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className={`group flex flex-col w-full ${isPortrait ? 'max-w-[260px]' : ''}`}
    >
      {/* Media frame preserving exact aspect ratio */}
      <div
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        className={`relative w-full ${aspectClass} bg-[#0B0B0F] border border-[#F1EFEA]/14 group-hover:border-[#F1EFEA]/30 overflow-hidden transition-colors duration-300`}
      >
        {isPlaying && (resolvedVideoUrl || embedPlayUrl) ? (
          <>
            {resolvedVideoUrl ? (
              <video
                key={resolvedVideoUrl}
                src={resolvedVideoUrl}
                poster={hasCustomThumb ? customThumbSrc : undefined}
                controls
                autoPlay
                playsInline
                preload="auto"
                className="w-full h-full object-contain bg-black"
              />
            ) : embedPlayUrl ? (
              <iframe
                key={embedPlayUrl}
                src={embedPlayUrl}
                title={project.title}
                allow="autoplay; fullscreen; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0 bg-black"
              />
            ) : null}

            {/* Floating inline player controls */}
            <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onExpand(project);
                }}
                aria-label={`Expand ${project.title} in fullscreen modal`}
                title="Expand player"
                className="w-8 h-8 flex items-center justify-center bg-[#040404]/78 border border-[#F1EFEA]/30 text-[#F5F5F5] hover:border-[#E03131] hover:text-[#E03131] backdrop-blur-sm transition-colors cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onTogglePlay(project.id);
                }}
                aria-label={`Stop playing ${project.title}`}
                title="Close preview"
                className="w-8 h-8 flex items-center justify-center bg-[#040404]/78 border border-[#F1EFEA]/30 text-[#F5F5F5] hover:border-[#E03131] hover:text-[#E03131] backdrop-blur-sm transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Thumbnail / Auto preview frame */}
            {inView && hasCustomThumb ? (
              <img
                src={customThumbSrc}
                alt={project.title}
                referrerPolicy="no-referrer"
                loading="lazy"
                onError={() => setImgFailed(true)}
                className={`w-full h-full object-cover transition-transform duration-500 ease-out ${
                  hovered ? 'scale-[1.03]' : 'scale-100'
                }`}
              />
            ) : inView && hasAutoThumb ? (
              <img
                src={autoThumbSrc}
                alt={project.title}
                referrerPolicy="no-referrer"
                loading="lazy"
                onError={() => setAutoImgFailed(true)}
                className={`w-full h-full object-cover transition-transform duration-500 ease-out ${
                  hovered ? 'scale-[1.03]' : 'scale-100'
                }`}
              />
            ) : shouldRenderVideoFrame ? (
              <video
                src={withMediaTimeFragment(resolvedVideoUrl, 0.5)}
                muted
                playsInline
                preload="metadata"
                onError={() => setFrameFailed(true)}
                className={`w-full h-full object-cover transition-transform duration-500 ease-out pointer-events-none ${
                  hovered ? 'scale-[1.03]' : 'scale-100'
                }`}
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-[#0E0E12] px-4 text-center">
                <Film className="w-6 h-6 text-[#8C8C8C] mb-2" aria-hidden="true" />
                <span className="font-body font-medium text-xs text-[#C5C5C5] line-clamp-2">
                  {project.title}
                </span>
              </div>
            )}

            {/* Lazy muted hover loop (only when no other video is playing) */}
            {inView && canHoverPreview && hoverPreviewSrc && (hasCustomThumb || hasAutoThumb) && (
              <video
                ref={hoverVideoRef}
                src={hoverPreviewSrc}
                muted
                loop
                playsInline
                preload="none"
                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 pointer-events-none ${
                  hovered ? 'opacity-100' : 'opacity-0'
                }`}
              />
            )}

            {/* Subtle cinematic vignette */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#040404]/75 via-transparent to-[#040404]/25 pointer-events-none"
            />

            {/* Primary play trigger covering frame */}
            <button
              type="button"
              onClick={() => (canPlayInline ? onTogglePlay(project.id) : onExpand(project))}
              aria-label={`Play ${project.title}`}
              className="absolute inset-0 z-10 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E03131]"
            >
              <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-full border border-[#F5F5F5]/80 bg-[#040404]/60 backdrop-blur-sm flex items-center justify-center text-[#F5F5F5] group-hover:scale-105 group-hover:border-[#E03131] group-hover:bg-[#E03131]/85 transition-all duration-300 shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
                <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-current ml-0.5" aria-hidden="true" />
              </span>
            </button>

            {/* Expand to modal button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onExpand(project);
              }}
              aria-label={`Open ${project.title} in cinematic modal`}
              title="Expand player"
              className="absolute top-2.5 right-2.5 z-20 w-8 h-8 flex items-center justify-center bg-[#040404]/70 border border-[#F1EFEA]/25 text-[#F5F5F5] hover:border-[#E03131] hover:text-[#E03131] backdrop-blur-sm opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-all cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            {/* Optional duration timecode */}
            {project.duration && (
              <div className="pointer-events-none absolute bottom-2.5 right-2.5 z-10 px-1.5 py-0.5 bg-[#040404]/72 font-mono text-[10px] sm:text-[11px] tabular-nums text-[#F5F5F5]/95 tracking-[0.06em]">
                {project.duration}
              </div>
            )}
          </>
        )}
      </div>

      {/* Metadata below video: Title, Category, Software */}
      <div className="pt-3.5 pb-3 border-b border-white/10 flex flex-col gap-1">
        <button
          type="button"
          onClick={() => onExpand(project)}
          className="text-left font-category font-bold text-[17px] sm:text-[19px] tracking-[-0.015em] text-[#F5F5F5] hover:text-[#E03131] transition-colors leading-snug line-clamp-2 cursor-pointer"
        >
          {project.title}
        </button>
        <p className="font-body text-[13px] sm:text-[14px] text-[#C5C5C5] leading-snug">
          <span className="text-[#E5E5E5] font-medium">{project.category}</span>
          {project.software.length > 0 && (
            <>
              <span className="mx-1.5 text-[#7A7A7A]" aria-hidden="true">
                ·
              </span>
              <span>{project.software.slice(0, 3).join(', ')}</span>
            </>
          )}
        </p>
      </div>
    </motion.article>
  );
}

export function SelectedWorkSection({
  projects,
  loading,
  onSelectProject,
}: SelectedWorkSectionProps) {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [activePlayingId, setActivePlayingId] = useState<string | null>(null);

  // Never render unpublished projects publicly
  const publishedProjects = useMemo(
    () => projects.filter((p) => p.status === 'published'),
    [projects]
  );

  // Hide empty project categories automatically
  const availableCategories = useMemo(
    () => Array.from(new Set(publishedProjects.map((p) => p.category).filter(Boolean))),
    [publishedProjects]
  );
  const filterList = availableCategories.length > 1 ? ['All', ...availableCategories] : [];

  const effectiveCategory =
    activeCategory !== 'All' && !availableCategories.includes(activeCategory)
      ? 'All'
      : activeCategory;

  const filtered = useMemo(() => {
    const base =
      effectiveCategory === 'All'
        ? publishedProjects
        : publishedProjects.filter((p) => p.category === effectiveCategory);
    // Keep featured projects first within their own aspect-ratio group (without oversizing portraits)
    return [...base].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }, [publishedProjects, effectiveCategory]);

  const portraitProjects = useMemo(
    () => filtered.filter((p) => p.format === 'portrait'),
    [filtered]
  );
  const landscapeProjects = useMemo(
    () => filtered.filter((p) => p.format === 'landscape'),
    [filtered]
  );
  const squareProjects = useMemo(
    () => filtered.filter((p) => p.format === 'square'),
    [filtered]
  );

  // Hide section completely if no published projects exist
  if (!loading && publishedProjects.length === 0) {
    return null;
  }

  const formatGroupCount =
    (landscapeProjects.length > 0 ? 1 : 0) +
    (portraitProjects.length > 0 ? 1 : 0) +
    (squareProjects.length > 0 ? 1 : 0);

  const handleTogglePlay = (projectId: string) => {
    setActivePlayingId((prev) => (prev === projectId ? null : projectId));
  };

  const handleExpand = (project: Project) => {
    setActivePlayingId(null);
    onSelectProject(project);
  };

  return (
    <section
      id="cut"
      className="relative py-24 sm:py-32 border-t border-[#F1EFEA]/10 bg-[#040404]"
    >
      <div className="max-w-[1520px] mx-auto px-5 sm:px-8">
        {/* Section Title */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-white/12">
          <div>
            <p className="font-mono text-[11px] sm:text-[12px] uppercase tracking-[0.14em] text-[#E03131] mb-3">
              The Cut
            </p>
            <h2
              className="font-heading font-bold uppercase text-[#F5F5F5] tracking-[-0.03em] leading-[0.95]"
              style={{ fontSize: 'clamp(2.75rem, 6.2vw, 5.75rem)' }}
            >
              Selected Work
            </h2>
          </div>
          <p className="font-body text-[15px] sm:text-[16px] text-[#C5C5C5] max-w-md leading-relaxed">
            Published edits presented in their original aspect ratios. Play directly inline or
            expand into the screening room.
          </p>
        </div>

        {/* Category Filter Tabs */}
        {filterList.length > 0 && (
          <div
            role="tablist"
            aria-label="Filter projects by category"
            className="flex items-center gap-6 overflow-x-auto py-5 border-b border-white/10 no-scrollbar"
          >
            {filterList.map((cat) => {
              const isActive = effectiveCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setActivePlayingId(null);
                    setActiveCategory(cat);
                  }}
                  className={`relative pb-2 font-body font-medium text-[14px] sm:text-[15px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive ? 'text-[#F5F5F5] font-semibold' : 'text-[#C5C5C5] hover:text-[#F5F5F5]'
                  }`}
                >
                  {cat}
                  {isActive && (
                    <motion.span
                      layoutId="cut-active-bar"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#E03131]"
                      transition={{ duration: 0.25 }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Loading skeleton */}
        {loading && (
          <div className="pt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            <div className="aspect-video bg-[#0D0D10] animate-pulse border border-[#F1EFEA]/8" />
            <div className="aspect-video bg-[#0D0D10] animate-pulse border border-[#F1EFEA]/8" />
            <div className="aspect-video bg-[#0D0D10] animate-pulse border border-[#F1EFEA]/8" />
          </div>
        )}

        {/* Format-Aware Responsive Galleries */}
        {!loading && filtered.length > 0 && (
          <div className="space-y-14 pt-12">
            {/* Landscape Videos — 16:9 */}
            {landscapeProjects.length > 0 && (
              <div>
                {formatGroupCount > 1 && (
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#C5C5C5] mb-5">
                    Landscape · 16:9
                  </p>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-7 gap-y-11 justify-start">
                  {landscapeProjects.map((project) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      isPlaying={activePlayingId === project.id}
                      canHoverPreview={activePlayingId === null}
                      onTogglePlay={handleTogglePlay}
                      onExpand={handleExpand}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Portrait Reels — 9:16 (compact max-w-[260px], aligned left-to-right) */}
            {portraitProjects.length > 0 && (
              <div>
                {formatGroupCount > 1 && (
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#C5C5C5] mb-5">
                    Portrait · 9:16
                  </p>
                )}
                <div className="grid grid-cols-[repeat(2,minmax(0,260px))] lg:grid-cols-[repeat(3,minmax(0,260px))] xl:grid-cols-[repeat(4,minmax(0,260px))] gap-x-4 sm:gap-x-6 gap-y-10 justify-start">
                  {portraitProjects.map((project) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      isPlaying={activePlayingId === project.id}
                      canHoverPreview={activePlayingId === null}
                      onTogglePlay={handleTogglePlay}
                      onExpand={handleExpand}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Square Videos — 1:1 */}
            {squareProjects.length > 0 && (
              <div>
                {formatGroupCount > 1 && (
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#C5C5C5] mb-5">
                    Square · 1:1
                  </p>
                )}
                <div className="grid grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,340px))] xl:grid-cols-[repeat(4,minmax(0,320px))] gap-x-5 sm:gap-x-6 gap-y-10 justify-start">
                  {squareProjects.map((project) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      isPlaying={activePlayingId === project.id}
                      canHoverPreview={activePlayingId === null}
                      onTogglePlay={handleTogglePlay}
                      onExpand={handleExpand}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
