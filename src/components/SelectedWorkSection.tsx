import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Film, Play } from 'lucide-react';
import { VIDEO_SOURCE_LABELS, type Project } from '../types/portfolio';
import { resolveMediaUrl } from '../lib/media';

interface SelectedWorkSectionProps {
  projects: Project[];
  loading: boolean;
  onSelectProject: (project: Project) => void;
}

function ReelTile({
  project,
  index,
  variant = 'standard',
  onSelect,
}: {
  project: Project;
  index: number;
  variant?: 'featured' | 'filmstrip' | 'vertical' | 'standard';
  onSelect: (project: Project) => void;
}) {
  const prefersReduced = useReducedMotion();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const rawHoverVideo =
    project.previewUrl ||
    (project.sourceType === 'upload' || project.sourceType === 'direct'
      ? project.videoUrl
      : '');
  const hoverVideoSrc = resolveMediaUrl(rawHoverVideo);
  const thumbSrc = resolveMediaUrl(project.thumbnailUrl);

  const handleEnter = () => {
    setHovered(true);
    if (hoverVideoSrc && videoRef.current) {
      videoRef.current.currentTime = 0;
      void videoRef.current.play().catch(() => {});
    }
  };

  const handleLeave = () => {
    setHovered(false);
    if (videoRef.current) {
      videoRef.current.pause();
    }
  };

  const aspectClass =
    variant === 'featured'
      ? 'aspect-[16/9] lg:aspect-[21/9]'
      : variant === 'vertical' || project.format === 'portrait'
      ? 'aspect-[9/16]'
      : project.format === 'square'
      ? 'aspect-square'
      : 'aspect-[16/9]';

  return (
    <motion.article
      initial={prefersReduced ? false : { opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
      className="group flex flex-col shrink-0 w-full"
    >
      <button
        type="button"
        onClick={() => onSelect(project)}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        className={`relative w-full ${aspectClass} bg-[#0D0D10] border border-[#F1EFEA]/12 overflow-hidden text-left cursor-pointer`}
      >
        {thumbSrc && !imgFailed ? (
          <img
            src={thumbSrc}
            alt={project.title}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgFailed(true)}
            className={`w-full h-full object-cover transition-transform duration-700 ease-out ${
              hovered ? 'scale-[1.04]' : 'scale-100'
            }`}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-[#0F0F13] px-6 text-center">
            <Film className="w-7 h-7 text-[#91908B] mb-2" aria-hidden="true" />
            <span className="font-display uppercase tracking-[0.14em] text-sm text-[#C9C7C1]">
              {project.title}
            </span>
          </div>
        )}

        {hoverVideoSrc && (
          <video
            ref={videoRef}
            src={hoverVideoSrc}
            muted
            loop
            playsInline
            preload="none"
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
              hovered ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#040404]/88 via-transparent to-[#040404]/30 opacity-85 group-hover:opacity-95 transition-opacity"
        />

        {/* Source format indicator */}
        <div className="absolute top-3.5 right-4 flex items-center justify-end font-mono text-[10px] tracking-[0.18em] text-[#F1EFEA]/85">
          <span>{VIDEO_SOURCE_LABELS[project.sourceType]}</span>
        </div>

        {/* Center Play indicator */}
        <div
          className={`absolute inset-0 flex items-center justify-center transition-opacity duration-300 ${
            hovered ? 'opacity-100' : 'opacity-0 group-focus-visible:opacity-100'
          }`}
        >
          <span className="w-16 h-16 border border-[#F1EFEA]/85 bg-[#040404]/65 backdrop-blur-sm flex items-center justify-center text-[#F1EFEA]">
            <Play className="w-5 h-5 fill-current ml-0.5" aria-hidden="true" />
          </span>
        </div>

        {/* Bottom metadata */}
        <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[#F1EFEA]/85">
          <span>{project.format}</span>
          {project.duration && <span className="tabular-nums">{project.duration}</span>}
        </div>
      </button>

      <div className="pt-4 pb-3 border-b border-white/12 flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="font-category font-bold text-[22px] sm:text-[25px] tracking-[-0.015em] text-[#F5F5F5] group-hover:text-[#E03131] transition-colors leading-snug">
            {project.title}
          </h3>
          {project.completionDate && (
            <span className="font-mono text-[11px] sm:text-[12px] text-[#C5C5C5] tabular-nums whitespace-nowrap shrink-0">
              {project.completionDate}
            </span>
          )}
        </div>
        <p className="font-body text-[14px] sm:text-[15px] text-[#C5C5C5] flex flex-wrap items-center gap-x-2">
          <span className="text-[#F5F5F5] font-medium">{project.category}</span>
          {project.software.length > 0 && (
            <>
              <span aria-hidden="true">/</span>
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

  // Hide empty project categories automatically — only show categories with published projects
  const availableCategories = Array.from(
    new Set(projects.map((p) => p.category).filter(Boolean))
  );
  const filterList = availableCategories.length > 1 ? ['All', ...availableCategories] : [];

  const effectiveCategory =
    activeCategory !== 'All' && !availableCategories.includes(activeCategory)
      ? 'All'
      : activeCategory;

  // Hide the entire Selected Work section when no published projects exist
  if (!loading && projects.length === 0) {
    return null;
  }

  const filtered =
    effectiveCategory === 'All'
      ? projects
      : projects.filter((p) => p.category === effectiveCategory);

  const featuredProject =
    effectiveCategory === 'All' ? filtered.find((p) => p.featured) || filtered[0] : null;
  const remaining = featuredProject
    ? filtered.filter((p) => p.id !== featuredProject.id)
    : filtered;

  const verticalReels = remaining.filter((p) => p.format === 'portrait');
  const horizontalAndSquare = remaining.filter((p) => p.format !== 'portrait');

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
            Exhibition of published film edits across landscape cinema, vertical reels, motion
            design, and experimental formats. Hover to preview where supported.
          </p>
        </div>

        {/* Category Filter Tabs — only rendered when multiple populated categories exist */}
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
                  onClick={() => setActiveCategory(cat)}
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

        {/* Loading */}
        {loading && (
          <div className="pt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="md:col-span-2 aspect-[21/9] bg-[#0D0D10] animate-pulse border border-[#F1EFEA]/8" />
            <div className="aspect-video bg-[#0D0D10] animate-pulse border border-[#F1EFEA]/8" />
            <div className="aspect-video bg-[#0D0D10] animate-pulse border border-[#F1EFEA]/8" />
          </div>
        )}



        {/* Live Exhibition Layouts */}
        {!loading && filtered.length > 0 && (
          <div className="space-y-16 pt-12">
            {/* Full-Width Featured Project */}
            {featuredProject && (
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#91908B] mb-4">
                  Featured Cut
                </p>
                <ReelTile
                  project={featuredProject}
                  index={0}
                  variant="featured"
                  onSelect={onSelectProject}
                />
              </div>
            )}

            {/* Horizontal Filmstrip / Editorial Grid */}
            {horizontalAndSquare.length > 0 && (
              <div>
                {horizontalAndSquare.length >= 2 && (
                  <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#91908B] mb-4">
                    Cinema Filmstrip
                  </p>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-12">
                  {horizontalAndSquare.map((proj, idx) => (
                    <ReelTile
                      key={proj.id}
                      project={proj}
                      index={featuredProject ? idx + 1 : idx}
                      variant="standard"
                      onSelect={onSelectProject}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Vertical Reel Showcase */}
            {verticalReels.length > 0 && (
              <div className="pt-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#91908B] mb-4">
                  Vertical Reels · 9:16
                </p>
                <div className="flex gap-6 overflow-x-auto pb-4 no-scrollbar">
                  {verticalReels.map((proj, idx) => (
                    <div key={proj.id} className="w-[260px] sm:w-[300px] shrink-0">
                      <ReelTile
                        project={proj}
                        index={idx + horizontalAndSquare.length + (featuredProject ? 1 : 0)}
                        variant="vertical"
                        onSelect={onSelectProject}
                      />
                    </div>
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
