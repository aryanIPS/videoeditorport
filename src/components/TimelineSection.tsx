import { motion, useReducedMotion } from 'framer-motion';
import {
  TIMELINE_LABELS,
  type TimelineEntry,
  type TimelineType,
} from '../types/portfolio';

interface TimelineSectionProps {
  entries: TimelineEntry[];
}

const ORDERED_TYPES: TimelineType[] = [
  'experience',
  'internship',
  'education',
  'project',
  'certification',
  'achievement',
];

export function TimelineSection({ entries }: TimelineSectionProps) {
  const prefersReduced = useReducedMotion();

  const grouped = ORDERED_TYPES.map((type) => ({
    type,
    label: TIMELINE_LABELS[type],
    items: entries.filter((entry) => entry.type === type),
  })).filter((group) => group.items.length > 0);

  // Strictly hide section if no published information exists
  if (grouped.length === 0) return null;

  return (
    <section
      id="timeline"
      className="relative py-24 sm:py-32 border-t border-[#F4F1EA]/10 bg-[#0A0A0D]"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="pb-12 border-b border-[#F4F1EA]/12 mb-14">
          <p className="font-mono text-[11px] tracking-[0.22em] uppercase text-[#D4BA8A] mb-3">
            04. Background
          </p>
          <h2
            className="font-editorial font-normal text-[#F4F1EA] leading-[0.98]"
            style={{ fontSize: 'clamp(2.5rem, 5.2vw, 4.5rem)' }}
          >
            Experience &amp; Education
          </h2>
        </div>

        <div className="space-y-16">
          {grouped.map((group) => (
            <div
              key={group.type}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12"
            >
              <div className="lg:col-span-4">
                <h3 className="font-display text-sm font-medium uppercase tracking-[0.12em] text-[#D4BA8A]">
                  {group.label}
                </h3>
              </div>

              <div className="lg:col-span-8 relative border-l border-[#F4F1EA]/12 pl-7 sm:pl-10 space-y-10">
                {group.items.map((item, idx) => (
                  <motion.article
                    key={item.id}
                    initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{
                      duration: 0.5,
                      delay: Math.min(idx * 0.05, 0.2),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="relative"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -left-[33px] sm:-left-[45px] top-2 w-2 h-2 bg-[#D4BA8A]"
                    />
                    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 mb-1.5">
                      <h4 className="font-editorial text-2xl sm:text-[26px] text-[#F4F1EA] leading-snug">
                        {item.title}
                      </h4>
                      {item.period && (
                        <span className="font-mono text-xs text-[#D4BA8A]/90 tabular-nums whitespace-nowrap">
                          {item.period}
                        </span>
                      )}
                    </div>
                    {(item.organization || item.location) && (
                      <p className="text-xs text-[#9E9A92] tracking-wide mb-3">
                        {item.organization}
                        {item.organization && item.location ? ' · ' : ''}
                        {item.location}
                      </p>
                    )}
                    {item.description && (
                      <p className="text-sm text-[#F4F1EA]/78 leading-relaxed max-w-2xl">
                        {item.description}
                      </p>
                    )}
                  </motion.article>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
