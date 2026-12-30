import { ArrowUpRight, Download, ExternalLink, FileText, Mail, Phone, RotateCcw } from 'lucide-react';
import type { ContactData, ProfileData, ResumeData, SettingsData } from '../types/portfolio';
import { resolveMediaUrl } from '../lib/media';

interface ContactSectionProps {
  contact: ContactData;
  profile: ProfileData;
  resume: ResumeData;
  settings: SettingsData;
  onReplayIntro: () => void;
}

export function ContactSection({
  contact,
  profile,
  resume,
  settings,
  onReplayIntro,
}: ContactSectionProps) {
  const resumeUrl = resolveMediaUrl(resume.fileUrl);
  const hasResume = Boolean(resumeUrl);
  const currentYear = new Date().getFullYear();

  const links = [
    contact.email
      ? { label: 'Email', value: contact.email, href: `mailto:${contact.email}`, external: false }
      : null,
    contact.linkedin
      ? {
          label: 'LinkedIn',
          value: contact.linkedin.replace(/^https?:\/\/(www\.)?/, ''),
          href: contact.linkedin,
          external: true,
        }
      : null,
    contact.instagram
      ? {
          label: 'Instagram',
          value: contact.instagram.replace(/^https?:\/\/(www\.)?/, ''),
          href: contact.instagram,
          external: true,
        }
      : null,
    contact.youtube
      ? {
          label: 'YouTube',
          value: contact.youtube.replace(/^https?:\/\/(www\.)?/, ''),
          href: contact.youtube,
          external: true,
        }
      : null,
    contact.showPhone && contact.phone
      ? {
          label: 'Phone',
          value: contact.phone,
          href: `tel:${contact.phone.replace(/[^+\d]/g, '')}`,
          external: false,
        }
      : null,
  ].filter(Boolean) as { label: string; value: string; href: string; external: boolean }[];

  return (
    <footer
      id="end-credits"
      className="relative border-t border-[#F1EFEA]/12 bg-[#040404] pt-28 sm:pt-36 pb-28 md:pb-24"
    >
      <div className="max-w-[1520px] mx-auto px-5 sm:px-8">
        {/* Cinematic End-Credit Title Sequence */}
        <div className="text-center max-w-4xl mx-auto mb-20">
          <p className="font-mono text-[11px] sm:text-[12px] uppercase tracking-[0.14em] text-[#E03131] mb-8">
            End Credits
          </p>

          <p className="font-category font-semibold text-[#C5C5C5] text-xl sm:text-2xl leading-snug mb-10">
            Edited with intention.
            <br />
            Created with imagination.
          </p>

          <h2
            className="font-heading font-bold uppercase text-[#F5F5F5] tracking-[-0.03em] leading-[0.94]"
            style={{ fontSize: 'clamp(3rem, 7vw, 6rem)' }}
          >
            {(profile.name || 'ARYAN SHARMA').toUpperCase()}
          </h2>
          <p className="mt-4 font-body font-medium text-[15px] sm:text-[17px] text-[#C5C5C5]">
            {profile.professionalTitle || 'Video Editor & Visual Storyteller'}
          </p>
        </div>

        {/* Resume Preview & Download Panel — only shown when a published PDF exists */}
        {hasResume && (
          <div id="resume" className="max-w-4xl mx-auto mb-20 border border-white/15 bg-[#09090D]">
            <div className="px-5 sm:px-7 py-5 border-b border-white/12 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <FileText className="w-4 h-4 text-[#E03131]" aria-hidden="true" />
                <div>
                  <p className="font-category font-bold text-[17px] text-[#F5F5F5]">
                    Curriculum Vitae
                  </p>
                  {resume.updatedAtLabel && (
                    <p className="font-mono text-[11px] text-[#C5C5C5] tabular-nums">
                      Updated {resume.updatedAtLabel}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <a
                  href={resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 border border-white/25 font-body font-semibold text-[14px] text-[#F5F5F5] hover:border-[#F5F5F5] transition-colors"
                >
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  <span>View Resume</span>
                </a>
                <a
                  href={resumeUrl}
                  download={resume.fileName || 'Aryan_Sharma_Resume.pdf'}
                  className="inline-flex items-center gap-2 px-5 py-2 bg-[#F5F5F5] text-[#040404] font-body font-semibold text-[14px] hover:bg-[#E2E2E2] transition-colors"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download PDF</span>
                </a>
              </div>
            </div>

            <div className="h-[460px] bg-[#101014]">
              <iframe
                src={`${resumeUrl}#view=FitH`}
                title="Aryan Sharma Resume PDF"
                className="w-full h-full border-0"
              />
            </div>
          </div>
        )}

        {/* Direct Recruiter Contact Links */}
        {links.length > 0 && (
          <div className="max-w-4xl mx-auto border-t border-[#F1EFEA]/12 divide-y divide-[#F1EFEA]/12 border-b mb-16">
            {links.map((item) => {
              const Icon =
                item.label === 'Email' ? Mail : item.label === 'Phone' ? Phone : ArrowUpRight;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  target={item.external ? '_blank' : undefined}
                  rel={item.external ? 'noopener noreferrer' : undefined}
                  className="group flex items-center justify-between gap-4 py-5 hover:text-[#E03131] transition-colors"
                >
                  <span className="font-mono text-[11px] sm:text-[12px] uppercase tracking-[0.1em] text-[#C5C5C5] w-28 shrink-0">
                    {item.label}
                  </span>
                  <span className="font-category font-bold text-lg sm:text-[22px] tracking-[-0.015em] text-[#F5F5F5] group-hover:text-[#E03131] transition-colors truncate flex-1">
                    {item.value}
                  </span>
                  <Icon className="w-4 h-4 text-[#C5C5C5] group-hover:text-[#E03131] shrink-0" />
                </a>
              );
            })}
          </div>
        )}

        {/* Quiet End Roll Footer */}
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 font-body text-[13px] text-[#C5C5C5]">
          <span>
            © {currentYear} {profile.name} · {settings.footerNote}
          </span>
          <button
            type="button"
            onClick={onReplayIntro}
            className="inline-flex items-center gap-1.5 hover:text-[#F5F5F5] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Replay Intro</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
