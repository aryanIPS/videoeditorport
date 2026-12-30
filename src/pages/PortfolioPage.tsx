import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePortfolio } from '../contexts/PortfolioContext';
import { CinematicIntro } from '../components/CinematicIntro';
import { CameraHUD } from '../components/CameraHUD';
import { TimelineNav, type TimelineClip } from '../components/TimelineNav';
import { HeroSection } from '../components/HeroSection';
import { SelectedWorkSection } from '../components/SelectedWorkSection';
import { BehindTheEditSection } from '../components/BehindTheEditSection';
import { SkillsSection } from '../components/SkillsSection';
import { AboutSection } from '../components/AboutSection';
import { ContactSection } from '../components/ContactSection';
import { VideoPlayerModal, type ModalMediaItem } from '../components/VideoPlayerModal';
import { HERO_POSTER_IMAGE, LEGACY_HERO_POSTER_IMAGE } from '../lib/defaults';
import { resolveMediaUrl } from '../lib/media';

export function PortfolioPage() {
  const { data, loading } = usePortfolio();
  const [modalMedia, setModalMedia] = useState<ModalMediaItem | null>(null);
  const [introDone, setIntroDone] = useState(false);
  const [replayCount, setReplayCount] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeClipId, setActiveClipId] = useState('opening');

  const hasProjects = data.projects.length > 0;
  const hasShowreel = data.showreel.sourceType !== 'none' && Boolean(data.showreel.videoUrl);
  const hasResume = Boolean(data.resume.fileUrl);

  const clips: TimelineClip[] = useMemo(() => {
    const list: TimelineClip[] = [{ id: 'opening', code: '01', label: 'The Opening' }];
    if (hasProjects) {
      list.push({ id: 'cut', code: '02', label: 'The Cut' });
    }
    if (data.comparisons.length > 0) {
      list.push({ id: 'behind-the-edit', code: '03', label: 'Behind The Edit' });
    }
    if (
      data.software.some((s) => s.status === 'published') ||
      data.skills.some((g) => g.status === 'published' && g.items.length > 0)
    ) {
      list.push({ id: 'toolkit', code: '04', label: 'The Toolkit' });
    }
    list.push(
      { id: 'editor', code: '05', label: 'The Editor' },
      { id: 'end-credits', code: '06', label: 'End Credits' }
    );
    return list;
  }, [hasProjects, data.comparisons.length, data.skills, data.software]);

  useEffect(() => {
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? window.scrollY / docHeight : 0;
      setScrollProgress(Math.max(0, Math.min(1, ratio)));

      const marker = window.scrollY + window.innerHeight * 0.35;
      let current = clips[0]?.id || 'opening';
      for (const clip of clips) {
        const el = document.getElementById(clip.id);
        if (el && el.offsetTop <= marker) {
          current = clip.id;
        }
      }
      setActiveClipId(current);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [clips]);

  const scrollToSection = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleDownloadResume = useCallback(() => {
    const resolvedResumeUrl = resolveMediaUrl(data.resume.fileUrl);
    if (resolvedResumeUrl) {
      const a = document.createElement('a');
      a.href = resolvedResumeUrl;
      a.download = data.resume.fileName || 'Aryan_Sharma_Resume.pdf';
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else {
      scrollToSection('resume');
    }
  }, [data.resume.fileName, data.resume.fileUrl, scrollToSection]);

  const handleReplayIntro = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    setIntroDone(false);
    setReplayCount((c) => c + 1);
  }, []);

  return (
    <div className="min-h-screen bg-[#040404] text-[#F1EFEA] relative">
      {/* Subtle 35mm film grain overlay */}
      {data.settings.filmGrainEnabled && (
        <div className="film-grain film-grain-animated" aria-hidden="true" />
      )}

      {/* Subtle ambient vignette */}
      {data.settings.vignetteEnabled && (
        <div className="fixed inset-0 cinema-vignette z-[52]" aria-hidden="true" />
      )}

      {/* Mandatory 5-Phase GSAP Cinematic Opening Sequence */}
      <CinematicIntro
        enabled={data.settings.showIntroAnimation}
        replayCount={replayCount}
        phrase1={data.settings.introPhrase1 || 'Every story begins with a frame.'}
        phrase2={data.settings.introPhrase2 || 'THIS IS MINE.'}
        ownerName={data.profile.name || 'ARYAN SHARMA'}
        roleLabel={data.settings.introRoleLabel || 'VIDEO EDITOR / VISUAL STORYTELLER'}
        posterUrl={
          data.showreel.posterUrl && data.showreel.posterUrl !== LEGACY_HERO_POSTER_IMAGE
            ? data.showreel.posterUrl
            : HERO_POSTER_IMAGE
        }
        onComplete={() => setIntroDone(true)}
      />

      {/* Global Fixed Camera Recording HUD (active across all public sections after intro) */}
      {introDone && <CameraHUD mode="global" active={introDone} />}

      {/* Video Editing Timeline Navigation */}
      <TimelineNav
        clips={clips}
        activeId={activeClipId}
        progress={scrollProgress}
        hasResume={hasResume}
        onSelectClip={scrollToSection}
        onDownloadResume={handleDownloadResume}
        onReplayIntro={handleReplayIntro}
      />

      <main>
        <HeroSection
          profile={data.profile}
          showreel={data.showreel}
          introDone={introDone}
          hasProjects={hasProjects}
          hasShowreel={hasShowreel}
          hasResume={hasResume}
          onExploreWork={() => scrollToSection(hasProjects ? 'cut' : 'toolkit')}
          onPlayShowreel={() => setModalMedia({ kind: 'showreel', showreel: data.showreel })}
          onDownloadResume={handleDownloadResume}
          onReplayIntro={handleReplayIntro}
        />

        <SelectedWorkSection
          projects={data.projects}
          loading={loading}
          onSelectProject={(project) => setModalMedia({ kind: 'project', project })}
        />

        <BehindTheEditSection comparisons={data.comparisons} />

        <SkillsSection
          software={data.software}
          skills={data.skills}
          toolkitSettings={data.toolkitSettings}
          projects={data.projects}
          onSelectProject={(project) => setModalMedia({ kind: 'project', project })}
        />

        <AboutSection profile={data.profile} timeline={data.timeline} />
      </main>

      <ContactSection
        contact={data.contact}
        profile={data.profile}
        resume={data.resume}
        settings={data.settings}
        onReplayIntro={handleReplayIntro}
      />

      <VideoPlayerModal item={modalMedia} onClose={() => setModalMedia(null)} />
    </div>
  );
}
