import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clapperboard,
  FileText,
  Film,
  LayoutDashboard,
  Link2,
  LogOut,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { usePortfolio } from '../contexts/PortfolioContext';
import {
  fetchAllComparisonsAdmin,
  fetchAllProjectsAdmin,
  fetchAllSkillsAdmin,
  fetchAllSoftwareAdmin,
  fetchAllTimelineAdmin,
} from '../lib/portfolioService';
import { ADMIN_OWNER_EMAIL, firebaseConfig } from '../lib/firebase';
import type {
  Comparison,
  Project,
  SkillGroup,
  SoftwareTool,
  TimelineEntry,
} from '../types/portfolio';
import { ProjectsManager } from '../components/admin/ProjectsManager';
import { ComparisonsManager } from '../components/admin/ComparisonsManager';
import { ShowreelManager } from '../components/admin/ShowreelManager';
import { SkillsManager } from '../components/admin/SkillsManager';
import { ProfileManager } from '../components/admin/ProfileManager';
import { TimelineManager } from '../components/admin/TimelineManager';
import { ResumeManager } from '../components/admin/ResumeManager';
import { ContactManager, SettingsManager } from '../components/admin/ContactSettingsManager';
import { primaryBtnClass, secondaryBtnClass } from '../components/admin/AdminUI';

type AdminTab =
  | 'overview'
  | 'projects'
  | 'comparisons'
  | 'showreel'
  | 'skills'
  | 'profile'
  | 'timeline'
  | 'resume'
  | 'contact'
  | 'settings';

const NAV_TABS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'projects', label: 'Projects (5 Sources)', icon: Film },
  { id: 'comparisons', label: 'Before & After', icon: SlidersHorizontal },
  { id: 'showreel', label: 'Showreel', icon: Clapperboard },
  { id: 'skills', label: 'The Toolkit', icon: Sparkles },
  { id: 'profile', label: 'The Editor', icon: User },
  { id: 'timeline', label: 'Timeline & Certs', icon: Calendar },
  { id: 'resume', label: 'Resume PDF', icon: FileText },
  { id: 'contact', label: 'Contact Links', icon: Link2 },
  { id: 'settings', label: 'Intro & Appearance', icon: Settings },
];

export function AdminPage() {
  const { user, authReady, isAdmin, adminChecked, authError, signInWithGoogle, signOutUser } =
    useAuth();
  const { data: publicData, refresh: refreshPublic } = usePortfolio();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [projects, setProjects] = useState<Project[]>([]);
  const [comparisons, setComparisons] = useState<Comparison[]>([]);
  const [software, setSoftware] = useState<SoftwareTool[]>([]);
  const [skills, setSkills] = useState<SkillGroup[]>([]);
  const [timeline, setTimeline] = useState<TimelineEntry[]>([]);
  const [loadingAdmin, setLoadingAdmin] = useState(false);

  const loadAdminData = useCallback(async () => {
    setLoadingAdmin(true);
    try {
      const [p, c, sw, s, t] = await Promise.all([
        fetchAllProjectsAdmin(),
        fetchAllComparisonsAdmin(),
        fetchAllSoftwareAdmin(),
        fetchAllSkillsAdmin(),
        fetchAllTimelineAdmin(),
      ]);
      setProjects(p);
      setComparisons(c);
      setSoftware(sw);
      setSkills(s);
      setTimeline(t);
    } finally {
      setLoadingAdmin(false);
    }
  }, []);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAdminData();
    }
  }, [authReady, isAdmin, loadAdminData]);

  const reloadAll = async () => {
    await Promise.all([refreshPublic(), loadAdminData()]);
  };

  if (!authReady || (user && !adminChecked)) {
    return (
      <div className="min-h-screen bg-[#040404] text-[#F1EFEA] flex items-center justify-center">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#91908B]">
          Checking Access...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#040404] text-[#F1EFEA] flex items-center justify-center px-5">
        <div className="w-full max-w-md border border-[#F1EFEA]/15 bg-[#0C0C0F] p-8 sm:p-10 space-y-6">
          <div>
            <p className="font-title text-3xl tracking-[0.14em] text-[#F1EFEA] mb-5">AS</p>
            <h1 className="font-title uppercase text-5xl text-[#F1EFEA] mb-2">Admin Studio</h1>
            <p className="text-sm text-[#91908B] leading-relaxed">
              Sign in with the verified owner Google account ({ADMIN_OWNER_EMAIL}) to manage all
              videos, breakdowns, intro text, skills, and resume.
            </p>
          </div>
          {authError && (
            <div className="p-3 border border-[#E03131]/50 bg-[#E03131]/10 text-xs text-[#F1EFEA]">
              {authError}
            </div>
          )}
          <button type="button" onClick={signInWithGoogle} className={`${primaryBtnClass} w-full`}>
            Continue with Google
          </button>
          <Link to="/" className="inline-flex items-center gap-2 font-mono text-xs text-[#91908B] hover:text-[#F1EFEA]">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Portfolio</span>
          </Link>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#040404] text-[#F1EFEA] flex items-center justify-center px-5">
        <div className="w-full max-w-md border border-[#F1EFEA]/15 bg-[#0C0C0F] p-8 space-y-5">
          <ShieldAlert className="w-8 h-8 text-[#E03131]" />
          <h1 className="font-title uppercase text-4xl">Access Restricted</h1>
          <p className="text-sm text-[#91908B] leading-relaxed">
            Signed in as <span className="text-[#F1EFEA]">{user.email}</span>. Only{' '}
            <span className="text-[#F1EFEA]">{ADMIN_OWNER_EMAIL}</span> or an authorized admin UID
            can edit this portfolio.
          </p>
          <div className="flex gap-3">
            <button type="button" onClick={signOutUser} className={secondaryBtnClass}>
              Sign Out
            </button>
            <Link to="/" className={primaryBtnClass}>
              Public Site
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const publishedProjects = projects.filter((p) => p.status === 'published').length;
  const publishedComparisons = comparisons.filter((c) => c.status === 'published').length;
  const publishedSkills = skills.filter((s) => s.status === 'published').length;

  return (
    <div className="min-h-screen bg-[#040404] text-[#F1EFEA] flex flex-col lg:flex-row">
      <aside className="lg:w-64 shrink-0 bg-[#08080A] border-b lg:border-b-0 lg:border-r border-[#F1EFEA]/12 flex flex-col">
        <div className="px-6 py-5 border-b border-[#F1EFEA]/10 flex items-center justify-between">
          <Link to="/" className="font-title text-2xl tracking-[0.12em] text-[#F1EFEA]">
            AS STUDIO
          </Link>
          <Link to="/" className="font-mono text-[10px] uppercase text-[#91908B] lg:hidden">
            View Site
          </Link>
        </div>

        <nav className="flex lg:flex-col overflow-x-auto lg:overflow-visible px-3 py-3 lg:py-4 gap-1 flex-1">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 px-3.5 py-2.5 font-mono text-[11px] uppercase tracking-[0.1em] whitespace-nowrap shrink-0 text-left border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#17171B] border-[#E03131]/50 text-[#F1EFEA]'
                    : 'border-transparent text-[#91908B] hover:text-[#F1EFEA]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#E03131]' : ''}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:flex flex-col gap-3 p-5 border-t border-[#F1EFEA]/10">
          <p className="font-mono text-[10px] text-[#91908B] truncate">{user.email}</p>
          <Link to="/" className={secondaryBtnClass}>
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Public Portfolio</span>
          </Link>
          <button
            type="button"
            onClick={signOutUser}
            className="inline-flex items-center gap-2 font-mono text-[11px] uppercase text-[#91908B] hover:text-[#F1EFEA] py-1 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 px-5 sm:px-8 lg:px-12 py-8 sm:py-12 max-w-[1180px] w-full">
        {activeTab === 'overview' && (
          <div className="space-y-10">
            <div className="pb-6 border-b border-[#F1EFEA]/12 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#E03131] mb-2">
                  Admin Overview
                </p>
                <h1 className="font-title uppercase text-5xl sm:text-6xl text-[#F1EFEA]">
                  Control Room
                </h1>
              </div>
              <button type="button" onClick={() => setActiveTab('projects')} className={primaryBtnClass}>
                Add Video Project
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#F1EFEA]/12 border border-[#F1EFEA]/12">
              <div className="bg-[#09090B] p-6">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#91908B] mb-2">
                  Published Cuts
                </p>
                <p className="font-title text-5xl tabular-nums">{loadingAdmin ? '—' : publishedProjects}</p>
              </div>
              <div className="bg-[#09090B] p-6">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#91908B] mb-2">
                  Breakdowns Live
                </p>
                <p className="font-title text-5xl tabular-nums">{loadingAdmin ? '—' : publishedComparisons}</p>
              </div>
              <div className="bg-[#09090B] p-6">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#91908B] mb-2">
                  Published Skill Groups
                </p>
                <p className="font-title text-5xl tabular-nums">{loadingAdmin ? '—' : publishedSkills}</p>
              </div>
              <div className="bg-[#09090B] p-6">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#91908B] mb-2">
                  Timeline Entries
                </p>
                <p className="font-title text-5xl tabular-nums">{loadingAdmin ? '—' : timeline.length}</p>
              </div>
            </div>

            <div className="border border-[#F1EFEA]/12 bg-[#0A0A0D] p-6 space-y-3 text-sm text-[#91908B] leading-relaxed">
              <h2 className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#F1EFEA]">
                Backend Setup Reference
              </h2>
              <p>
                Firebase Project:{' '}
                <span className="font-mono text-[#F1EFEA]">{firebaseConfig.projectId}</span> ·
                Firestore database &amp; security rules are deployed.
              </p>
              <p>
                To enable direct MP4/WebM, thumbnail, portrait, comparison, and resume PDF uploads,
                activate Firebase Cloud Storage in the Firebase Console and deploy the included{' '}
                <span className="font-mono text-[#F1EFEA]">storage.rules</span> file. You can also
                publish projects immediately using YouTube, Vimeo, Google Drive, or direct HTTPS
                video URLs without waiting for Storage.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'projects' && <ProjectsManager projects={projects} onReload={reloadAll} />}
        {activeTab === 'comparisons' && <ComparisonsManager comparisons={comparisons} onReload={reloadAll} />}
        {activeTab === 'showreel' && <ShowreelManager initial={publicData.showreel} onSaved={reloadAll} />}
        {activeTab === 'skills' && (
          <SkillsManager
            software={software}
            skills={skills}
            toolkitSettings={publicData.toolkitSettings}
            projects={projects}
            onReload={reloadAll}
          />
        )}
        {activeTab === 'profile' && <ProfileManager initial={publicData.profile} onSaved={reloadAll} />}
        {activeTab === 'timeline' && <TimelineManager entries={timeline} onReload={reloadAll} />}
        {activeTab === 'resume' && <ResumeManager initial={publicData.resume} onSaved={reloadAll} />}
        {activeTab === 'contact' && <ContactManager initial={publicData.contact} onSaved={reloadAll} />}
        {activeTab === 'settings' && <SettingsManager initial={publicData.settings} onSaved={reloadAll} />}
      </main>
    </div>
  );
}
