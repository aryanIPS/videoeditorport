import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { User } from 'lucide-react';
import { DEFAULT_PORTRAIT_IMAGE, LEGACY_PORTRAIT_IMAGES } from '../lib/defaults';
import { resolveMediaUrl } from '../lib/media';
import type { ProfileData, TimelineEntry } from '../types/portfolio';

interface AboutSectionProps {
  profile: ProfileData;
  timeline?: TimelineEntry[];
}

export function AboutSection({ profile }: AboutSectionProps) {
  const prefersReduced = useReducedMotion();
  const [imgFailed, setImgFailed] = useState(false);
  const rawPhotoUrl =
    profile.photoUrl && !LEGACY_PORTRAIT_IMAGES.includes(profile.photoUrl) ? profile.photoUrl : '';
  const portraitSrc = resolveMediaUrl(
    (!imgFailed && rawPhotoUrl) || DEFAULT_PORTRAIT_IMAGE
  );

  return (
    <section
      id="editor"
      className="relative py-24 sm:py-32 border-t border-[#F1EFEA]/10 bg-[#040404]"
    >
      <div className="max-w-[1520px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
          {/* Portrait */}
          <motion.div
            initial={prefersReduced ? false : { y: 18 }}
            whileInView={{ y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            className="lg:col-span-5"
          >
            <div className="relative aspect-[3/4] lg:aspect-auto lg:h-full min-h-[420px] w-full bg-[#0C0C0F] border border-[#F1EFEA]/15 overflow-hidden">
              {!imgFailed ? (
                <img
                  src={portraitSrc}
                  alt={profile.name || 'Aryan Sharma'}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover object-top grayscale-[22%] contrast-[1.06]"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-[#91908B]">
                  <User className="w-10 h-10 mb-3" aria-hidden="true" />
                  <span className="font-title uppercase text-2xl text-[#F1EFEA]">
                    {profile.name}
                  </span>
                </div>
              )}
              <div className="absolute inset-0 cinema-vignette opacity-60" aria-hidden="true" />
              <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-[#F1EFEA]/80">
                <span>Subject</span>
                <span>{(profile.name || 'ARYAN SHARMA').toUpperCase()}</span>
              </div>
            </div>
          </motion.div>

          {/* Editorial Bio */}
          <motion.div
            initial={prefersReduced ? false : { y: 18 }}
            whileInView={{ y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.65, delay: 0.06, ease: 'easeOut' }}
            className="lg:col-span-7 flex flex-col justify-center"
          >
            <p className="font-mono text-[11px] sm:text-[12px] uppercase tracking-[0.14em] text-[#E03131] mb-3">
              The Editor
            </p>
            <h2
              className="font-heading font-bold uppercase text-[#FFFFFF] tracking-[-0.03em] leading-[0.95] mb-10"
              style={{ fontSize: 'clamp(2.75rem, 6.2vw, 5.75rem)' }}
            >
              Behind the Frame
            </h2>

            <div className="space-y-6 max-w-2xl">
              <p className="font-category font-bold text-[22px] sm:text-[26px] md:text-[28px] text-[#FFFFFF] leading-[1.35] tracking-[-0.015em]">
                I&apos;m Aryan Sharma, a video editor and visual storyteller.
              </p>
              <p className="font-body text-[18px] sm:text-[21px] text-[#E5E5E5] leading-[1.6]">
                I believe a great edit isn&apos;t noticed, it&apos;s felt. From the first cut to
                the final grade, I shape raw footage into stories with rhythm, emotion and purpose.
              </p>
              <p className="font-body text-[18px] sm:text-[21px] text-[#E5E5E5] leading-[1.6]">
                My craft blends cinematic editing, motion graphics, sound design and AI-assisted
                filmmaking. Whether it&apos;s a 30-second reel or a long-form film, my goal stays
                the same: to keep your audience watching.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
