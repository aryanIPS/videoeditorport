import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  DEFAULT_CONTACT,
  DEFAULT_PROFILE,
  DEFAULT_RESUME,
  DEFAULT_SETTINGS,
  DEFAULT_SHOWREEL,
  DEFAULT_SKILL_GROUPS,
  DEFAULT_SOFTWARE_TOOLS,
  DEFAULT_TOOLKIT_SETTINGS,
} from './defaults';
import type {
  Comparison,
  ContactData,
  PortfolioSnapshot,
  ProfileData,
  Project,
  ResumeData,
  SettingsData,
  ShowreelData,
  SkillEntry,
  SkillGroup,
  SoftwareTool,
  TimelineEntry,
  ToolkitSettings,
} from '../types/portfolio';

function clampStr(value: string | undefined, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

function clampList(items: string[] | undefined, maxItems: number, maxLen = 60): string[] {
  return (items ?? [])
    .map((item) => item.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function normalizeSkillEntries(raw: Partial<SkillGroup>, fallbackId: string): SkillEntry[] {
  if (Array.isArray(raw.entries) && raw.entries.length > 0) {
    return raw.entries
      .map((entry, idx) => ({
        id: clampStr(entry.id, 64) || `${fallbackId}-${idx + 1}`,
        name: clampStr(entry.name, 80),
        status: entry.status === 'draft' ? ('draft' as const) : ('published' as const),
        linkedProjectIds: Array.isArray(entry.linkedProjectIds)
          ? entry.linkedProjectIds.map((pid) => clampStr(String(pid), 128)).filter(Boolean).slice(0, 20)
          : [],
      }))
      .filter((e) => Boolean(e.name))
      .slice(0, 40);
  }
  return clampList(raw.items, 40, 80).map((name, idx) => ({
    id: `${fallbackId}-${idx + 1}`,
    name,
    status: 'published' as const,
    linkedProjectIds: [],
  }));
}

function normalizeSkillGroup(id: string, raw: Partial<SkillGroup>): SkillGroup {
  const entries = normalizeSkillEntries(raw, id);
  const trackDefaults = DEFAULT_SKILL_GROUPS.find((g) => g.id === id);
  return {
    id,
    trackCode: clampStr(raw.trackCode, 12) || trackDefaults?.trackCode || 'V',
    groupTitle: clampStr(raw.groupTitle, 80) || trackDefaults?.groupTitle || 'Skill Track',
    color: clampStr(raw.color, 24) || trackDefaults?.color || '#4F7CAC',
    nodeKey: clampStr(raw.nodeKey, 40) || trackDefaults?.nodeKey || id,
    items: entries.map((e) => e.name),
    entries,
    status: raw.status === 'draft' ? 'draft' : 'published',
    order: Number.isFinite(raw.order) ? Number(raw.order) : 0,
    updatedAt: raw.updatedAt,
  };
}

function normalizeSoftwareTool(id: string, raw: Partial<SoftwareTool>): SoftwareTool {
  return {
    id,
    name: clampStr(raw.name, 80) || 'Software',
    shortCode: clampStr(raw.shortCode, 12) || (raw.name ?? 'SW').slice(0, 2).toUpperCase(),
    accentColor: clampStr(raw.accentColor, 24) || '#F1EFEA',
    iconUrl: clampStr(raw.iconUrl, 1200),
    iconStoragePath: clampStr(raw.iconStoragePath, 500),
    status: raw.status === 'draft' ? 'draft' : 'published',
    order: Number.isFinite(raw.order) ? Number(raw.order) : 0,
    updatedAt: raw.updatedAt,
  };
}

function sanitizeEntriesForWrite(entries: SkillEntry[] | undefined, items: string[]): SkillEntry[] {
  if (Array.isArray(entries) && entries.length > 0) {
    return entries
      .map((entry, idx) => ({
        id: clampStr(entry.id, 64) || `skill-${idx + 1}`,
        name: clampStr(entry.name, 80),
        status: entry.status === 'draft' ? ('draft' as const) : ('published' as const),
        linkedProjectIds: clampList(entry.linkedProjectIds, 20, 128),
      }))
      .filter((e) => Boolean(e.name))
      .slice(0, 40);
  }
  return clampList(items, 40, 80).map((name, idx) => ({
    id: `skill-${idx + 1}`,
    name,
    status: 'published' as const,
    linkedProjectIds: [],
  }));
}

async function getSiteDoc<T>(
  docId: 'profile' | 'showreel' | 'resume' | 'contact' | 'settings' | 'toolkit'
): Promise<Partial<T> | null> {
  const path = `site/${docId}`;
  try {
    const snap = await getDoc(doc(db, 'site', docId));
    return snap.exists() ? (snap.data() as Partial<T>) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fetchPublicPortfolio(): Promise<PortfolioSnapshot> {
  const [
    projectsSnap,
    comparisonsSnap,
    softwareSnap,
    skillsSnap,
    timelineSnap,
    profileSnap,
    showreelSnap,
    resumeSnap,
    contactSnap,
    settingsSnap,
    toolkitSnap,
  ] = await Promise.all([
    (async () => {
      try {
        const q = query(
          collection(db, 'projects'),
          where('status', '==', 'published'),
          limit(100)
        );
        return await getDocs(q);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'projects');
      }
    })(),
    (async () => {
      try {
        const q = query(
          collection(db, 'comparisons'),
          where('status', '==', 'published'),
          limit(50)
        );
        return await getDocs(q);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'comparisons');
      }
    })(),
    (async () => {
      try {
        const q = query(
          collection(db, 'software'),
          where('status', '==', 'published'),
          limit(50)
        );
        return await getDocs(q);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'software');
      }
    })(),
    (async () => {
      try {
        const q = query(
          collection(db, 'skills'),
          where('status', '==', 'published'),
          limit(50)
        );
        return await getDocs(q);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'skills');
      }
    })(),
    (async () => {
      try {
        const q = query(
          collection(db, 'timeline'),
          where('status', '==', 'published'),
          limit(100)
        );
        return await getDocs(q);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'timeline');
      }
    })(),
    getSiteDoc<ProfileData>('profile'),
    getSiteDoc<ShowreelData>('showreel'),
    getSiteDoc<ResumeData>('resume'),
    getSiteDoc<ContactData>('contact'),
    getSiteDoc<SettingsData>('settings'),
    getSiteDoc<ToolkitSettings>('toolkit'),
  ]);

  const projects: Project[] = projectsSnap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<Project, 'id'>) }))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const comparisons: Comparison[] = comparisonsSnap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<Comparison, 'id'>) }))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const firestoreSoftware: SoftwareTool[] = softwareSnap.docs
    .map((d) => normalizeSoftwareTool(d.id, d.data() as Partial<SoftwareTool>))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const firestoreSkills: SkillGroup[] = skillsSnap.docs
    .map((d) => normalizeSkillGroup(d.id, d.data() as Partial<SkillGroup>))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const timeline: TimelineEntry[] = timelineSnap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<TimelineEntry, 'id'>) }))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const rawContact = { ...DEFAULT_CONTACT, ...(contactSnap ?? {}) };
  const resolvedContact: ContactData =
    !rawContact.email || rawContact.email.trim().toLowerCase() === 'aryansharma4427@gmail.com'
      ? { ...rawContact, email: DEFAULT_CONTACT.email }
      : rawContact;

  return {
    projects,
    comparisons,
    software: firestoreSoftware.length > 0 ? firestoreSoftware : DEFAULT_SOFTWARE_TOOLS,
    skills: firestoreSkills.length > 0 ? firestoreSkills : DEFAULT_SKILL_GROUPS,
    toolkitSettings: { ...DEFAULT_TOOLKIT_SETTINGS, ...(toolkitSnap ?? {}) },
    timeline,
    profile: { ...DEFAULT_PROFILE, ...(profileSnap ?? {}) },
    showreel: { ...DEFAULT_SHOWREEL, ...(showreelSnap ?? {}) },
    resume: { ...DEFAULT_RESUME, ...(resumeSnap ?? {}) },
    contact: resolvedContact,
    settings: { ...DEFAULT_SETTINGS, ...(settingsSnap ?? {}) },
  };
}

export async function fetchAllProjectsAdmin(): Promise<Project[]> {
  try {
    const snap = await getDocs(query(collection(db, 'projects'), limit(200)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Project, 'id'>) }))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'projects');
  }
}

export async function fetchAllComparisonsAdmin(): Promise<Comparison[]> {
  try {
    const snap = await getDocs(query(collection(db, 'comparisons'), limit(100)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Comparison, 'id'>) }))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'comparisons');
  }
}

export async function fetchAllSoftwareAdmin(): Promise<SoftwareTool[]> {
  try {
    const snap = await getDocs(query(collection(db, 'software'), limit(50)));
    return snap.docs
      .map((d) => normalizeSoftwareTool(d.id, d.data() as Partial<SoftwareTool>))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'software');
  }
}

export async function fetchAllSkillsAdmin(): Promise<SkillGroup[]> {
  try {
    const snap = await getDocs(query(collection(db, 'skills'), limit(50)));
    return snap.docs
      .map((d) => normalizeSkillGroup(d.id, d.data() as Partial<SkillGroup>))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'skills');
  }
}

export async function fetchAllTimelineAdmin(): Promise<TimelineEntry[]> {
  try {
    const snap = await getDocs(query(collection(db, 'timeline'), limit(100)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<TimelineEntry, 'id'>) }))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'timeline');
  }
}

export function generateSafeId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${random}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function saveProject(
  input: Omit<Project, 'id' | 'createdBy' | 'createdAt' | 'updatedAt' | 'isDemo'>,
  existingId?: string
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in required to save projects.');

  const id = existingId || generateSafeId('proj');
  const path = `projects/${id}`;

  const payload = {
    title: clampStr(input.title, 120) || 'Untitled Project',
    category: input.category,
    format: input.format,
    duration: clampStr(input.duration, 20),
    description: clampStr(input.description, 2000),
    software: clampList(input.software, 12, 60),
    techniques: clampList(input.techniques, 16, 60),
    contribution: clampStr(input.contribution, 600),
    completionDate: clampStr(input.completionDate, 40),
    sourceType: input.sourceType,
    videoUrl: clampStr(input.videoUrl, 1200),
    videoStoragePath: clampStr(input.videoStoragePath, 500),
    previewUrl: clampStr(input.previewUrl, 1200),
    previewStoragePath: clampStr(input.previewStoragePath, 500),
    thumbnailUrl: clampStr(input.thumbnailUrl, 1200),
    thumbnailStoragePath: clampStr(input.thumbnailStoragePath, 500),
    featured: Boolean(input.featured),
    status: input.status,
    order: Number.isFinite(input.order) ? input.order : 0,
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'projects', id), payload);
    } else {
      await setDoc(doc(db, 'projects', id), {
        ...payload,
        createdBy: uid,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteProject(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'projects', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `projects/${id}`);
  }
}

export async function reorderProjects(orderedIds: string[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    orderedIds.forEach((id, index) => {
      batch.update(doc(db, 'projects', id), {
        order: index,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'projects');
  }
}

export async function saveComparison(
  input: Omit<Comparison, 'id' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('cmp');
  const payload = {
    title: clampStr(input.title, 120) || 'Untitled Breakdown',
    breakdownType: input.breakdownType,
    mediaType: input.mediaType,
    beforeUrl: clampStr(input.beforeUrl, 1200),
    beforeStoragePath: clampStr(input.beforeStoragePath, 500),
    afterUrl: clampStr(input.afterUrl, 1200),
    afterStoragePath: clampStr(input.afterStoragePath, 500),
    timelineImageUrl: clampStr(input.timelineImageUrl, 1200),
    timelineStoragePath: clampStr(input.timelineStoragePath, 500),
    nodeGraphImageUrl: clampStr(input.nodeGraphImageUrl, 1200),
    nodeGraphStoragePath: clampStr(input.nodeGraphStoragePath, 500),
    explanation: clampStr(input.explanation, 2000),
    software: clampList(input.software, 12, 60),
    status: input.status,
    order: Number.isFinite(input.order) ? input.order : 0,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'comparisons', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(
      err,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      `comparisons/${id}`
    );
  }
}

export async function deleteComparison(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'comparisons', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `comparisons/${id}`);
  }
}

export async function seedConfirmedToolkitIfEmpty(): Promise<{
  software: SoftwareTool[];
  skills: SkillGroup[];
}> {
  const [existingSw, existingSkills] = await Promise.all([
    fetchAllSoftwareAdmin(),
    fetchAllSkillsAdmin(),
  ]);

  try {
    const batch = writeBatch(db);
    let wrote = false;

    if (existingSw.length === 0) {
      wrote = true;
      for (const tool of DEFAULT_SOFTWARE_TOOLS) {
        batch.set(doc(db, 'software', tool.id), {
          name: clampStr(tool.name, 80),
          shortCode: clampStr(tool.shortCode, 12),
          accentColor: clampStr(tool.accentColor, 24),
          iconUrl: clampStr(tool.iconUrl, 1200),
          iconStoragePath: clampStr(tool.iconStoragePath, 500),
          status: tool.status,
          order: tool.order,
          updatedAt: serverTimestamp(),
        });
      }
    }

    if (existingSkills.length === 0) {
      wrote = true;
      for (const group of DEFAULT_SKILL_GROUPS) {
        const entries = sanitizeEntriesForWrite(group.entries, group.items);
        batch.set(doc(db, 'skills', group.id), {
          trackCode: clampStr(group.trackCode, 12),
          groupTitle: clampStr(group.groupTitle, 80),
          color: clampStr(group.color, 24),
          nodeKey: clampStr(group.nodeKey, 40),
          items: entries.map((e) => e.name),
          entries,
          status: group.status,
          order: group.order,
          updatedAt: serverTimestamp(),
        });
      }
    }

    if (wrote) {
      await batch.commit();
    }

    return {
      software: existingSw.length > 0 ? existingSw : DEFAULT_SOFTWARE_TOOLS,
      skills: existingSkills.length > 0 ? existingSkills : DEFAULT_SKILL_GROUPS,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'skills');
  }
}

export async function saveSoftwareTool(tool: Omit<SoftwareTool, 'updatedAt'>): Promise<void> {
  const safeId = tool.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || generateSafeId('sw');
  try {
    await setDoc(doc(db, 'software', safeId), {
      name: clampStr(tool.name, 80) || 'Software',
      shortCode: clampStr(tool.shortCode, 12) || (tool.name || 'SW').slice(0, 2).toUpperCase(),
      accentColor: clampStr(tool.accentColor, 24) || '#F1EFEA',
      iconUrl: clampStr(tool.iconUrl, 1200),
      iconStoragePath: clampStr(tool.iconStoragePath, 500),
      status: tool.status,
      order: Number.isFinite(tool.order) ? tool.order : 0,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `software/${safeId}`);
  }
}

export async function deleteSoftwareTool(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'software', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `software/${id}`);
  }
}

export async function reorderSoftwareTools(orderedIds: string[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    orderedIds.forEach((id, index) => {
      batch.update(doc(db, 'software', id), {
        order: index,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'software');
  }
}

export async function saveToolkitSettings(data: ToolkitSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'site', 'toolkit'), {
      chapterLabel: clampStr(data.chapterLabel, 80),
      heading: clampStr(data.heading, 80),
      subtitle: clampStr(data.subtitle, 160),
      quote: clampStr(data.quote, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'site/toolkit');
  }
}

export async function saveSkillGroup(group: Omit<SkillGroup, 'updatedAt'>): Promise<void> {
  const safeId = group.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || generateSafeId('skill');
  const entries = sanitizeEntriesForWrite(group.entries, group.items);
  try {
    await setDoc(doc(db, 'skills', safeId), {
      trackCode: clampStr(group.trackCode, 12) || 'V',
      groupTitle: clampStr(group.groupTitle, 80) || 'Skill Track',
      color: clampStr(group.color, 24) || '#4F7CAC',
      nodeKey: clampStr(group.nodeKey, 40) || safeId,
      items: entries.map((e) => e.name),
      entries,
      status: group.status,
      order: Number.isFinite(group.order) ? group.order : 0,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `skills/${safeId}`);
  }
}

export async function reorderSkillGroups(orderedIds: string[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    orderedIds.forEach((id, index) => {
      batch.update(doc(db, 'skills', id), {
        order: index,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'skills');
  }
}

export async function deleteSkillGroup(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'skills', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `skills/${id}`);
  }
}

export async function saveTimelineEntry(
  entry: Omit<TimelineEntry, 'id' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('tl');
  const payload = {
    type: entry.type,
    title: clampStr(entry.title, 140) || 'Untitled Entry',
    organization: clampStr(entry.organization, 140),
    location: clampStr(entry.location, 100),
    period: clampStr(entry.period, 60),
    description: clampStr(entry.description, 1000),
    order: Number.isFinite(entry.order) ? entry.order : 0,
    status: entry.status,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'timeline', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `timeline/${id}`);
  }
}

export async function deleteTimelineEntry(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'timeline', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `timeline/${id}`);
  }
}

export async function saveProfileData(data: ProfileData): Promise<void> {
  try {
    await setDoc(doc(db, 'site', 'profile'), {
      name: clampStr(data.name, 100),
      professionalTitle: clampStr(data.professionalTitle, 120),
      tagline: clampStr(data.tagline, 160),
      aboutBio: clampStr(data.aboutBio, 2000),
      photoUrl: clampStr(data.photoUrl, 1200),
      photoStoragePath: clampStr(data.photoStoragePath, 500),
      location: clampStr(data.location, 120),
      education: clampStr(data.education, 300),
      experience: clampStr(data.experience, 300),
      languages: clampStr(data.languages, 200),
      interests: clampStr(data.interests, 400),
      objectives: clampStr(data.objectives, 600),
      availability: clampStr(data.availability, 160),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'site/profile');
  }
}

export async function saveShowreelData(data: ShowreelData): Promise<void> {
  try {
    await setDoc(doc(db, 'site', 'showreel'), {
      sourceType: data.sourceType,
      title: clampStr(data.title, 120),
      videoUrl: clampStr(data.videoUrl, 1200),
      videoStoragePath: clampStr(data.videoStoragePath, 500),
      posterUrl: clampStr(data.posterUrl, 1200),
      posterStoragePath: clampStr(data.posterStoragePath, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'site/showreel');
  }
}

export async function saveResumeData(data: ResumeData): Promise<void> {
  try {
    await setDoc(doc(db, 'site', 'resume'), {
      fileUrl: clampStr(data.fileUrl, 1200),
      storagePath: clampStr(data.storagePath, 500),
      fileName: clampStr(data.fileName, 160),
      updatedAtLabel: clampStr(data.updatedAtLabel, 60),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'site/resume');
  }
}

export async function saveContactData(data: ContactData): Promise<void> {
  try {
    await setDoc(doc(db, 'site', 'contact'), {
      email: clampStr(data.email, 160),
      linkedin: clampStr(data.linkedin, 300),
      instagram: clampStr(data.instagram, 300),
      youtube: clampStr(data.youtube, 300),
      phone: clampStr(data.phone, 40),
      showPhone: Boolean(data.showPhone),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'site/contact');
  }
}

export async function saveSettingsData(data: SettingsData): Promise<void> {
  try {
    await setDoc(doc(db, 'site', 'settings'), {
      siteTitle: clampStr(data.siteTitle, 100),
      siteSubtitle: clampStr(data.siteSubtitle, 140),
      seoDescription: clampStr(data.seoDescription, 300),
      showDemoWhenEmpty: Boolean(data.showDemoWhenEmpty),
      showIntroAnimation: Boolean(data.showIntroAnimation),
      introPhrase1: clampStr(data.introPhrase1, 140),
      introPhrase2: clampStr(data.introPhrase2, 80),
      introRoleLabel: clampStr(data.introRoleLabel, 120),
      filmGrainEnabled: Boolean(data.filmGrainEnabled),
      vignetteEnabled: Boolean(data.vignetteEnabled),
      footerNote: clampStr(data.footerNote, 200),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'site/settings');
  }
}
