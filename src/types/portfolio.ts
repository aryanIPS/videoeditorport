export const PROJECT_CATEGORIES = [
  'Cinematic Edits',
  'Automotive Edits',
  'Product Commercials',
  'Motion Graphics',
  'Visual Effects',
  'Reels',
  'AI Filmmaking',
  'Documentaries',
  'Experimental',
  'Short Films',
] as const;

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export type VideoFormat = 'landscape' | 'portrait' | 'square';
export type VideoSourceType = 'upload' | 'youtube' | 'vimeo' | 'gdrive' | 'direct';
export type PublishStatus = 'draft' | 'published';

export const VIDEO_SOURCE_LABELS: Record<VideoSourceType, string> = {
  upload: 'Local Video File',
  youtube: 'YouTube',
  vimeo: 'Vimeo',
  gdrive: 'Google Drive',
  direct: 'Direct URL',
};

export interface Project {
  id: string;
  title: string;
  category: string;
  format: VideoFormat;
  duration: string;
  description: string;
  software: string[];
  techniques: string[];
  contribution: string;
  completionDate: string;
  sourceType: VideoSourceType;
  videoUrl: string;
  videoStoragePath?: string;
  previewUrl?: string;
  previewStoragePath?: string;
  thumbnailUrl: string;
  thumbnailStoragePath?: string;
  featured: boolean;
  status: PublishStatus;
  order: number;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isDemo?: boolean;
}

export type BreakdownType =
  | 'Colour Grading'
  | 'Motion Graphics'
  | 'Visual Effects'
  | 'Editing';

export interface Comparison {
  id: string;
  title: string;
  breakdownType: BreakdownType;
  mediaType: 'image' | 'video';
  beforeUrl: string;
  beforeStoragePath?: string;
  afterUrl: string;
  afterStoragePath?: string;
  timelineImageUrl?: string;
  timelineStoragePath?: string;
  nodeGraphImageUrl?: string;
  nodeGraphStoragePath?: string;
  explanation: string;
  software: string[];
  status: PublishStatus;
  order: number;
  updatedAt?: unknown;
}

export interface SoftwareTool {
  id: string;
  name: string;
  shortCode: string;
  accentColor: string;
  iconUrl?: string;
  iconStoragePath?: string;
  status: PublishStatus;
  order: number;
  updatedAt?: unknown;
}

export interface SkillEntry {
  id: string;
  name: string;
  status: PublishStatus;
  linkedProjectIds: string[];
}

export interface SkillGroup {
  id: string;
  trackCode: string;
  groupTitle: string;
  color: string;
  nodeKey: string;
  items: string[];
  entries?: SkillEntry[];
  status: PublishStatus;
  order: number;
  updatedAt?: unknown;
}

export interface ToolkitSettings {
  chapterLabel: string;
  heading: string;
  subtitle: string;
  quote: string;
}

export type TimelineType =
  | 'experience'
  | 'internship'
  | 'education'
  | 'project'
  | 'certification'
  | 'achievement';

export const TIMELINE_LABELS: Record<TimelineType, string> = {
  experience: 'Professional Experience',
  internship: 'Internships',
  education: 'Education',
  project: 'Personal Projects',
  certification: 'Certifications',
  achievement: 'Achievements',
};

export interface TimelineEntry {
  id: string;
  type: TimelineType;
  title: string;
  organization: string;
  location: string;
  period: string;
  description: string;
  order: number;
  status: PublishStatus;
  updatedAt?: unknown;
}

export interface ProfileData {
  name: string;
  professionalTitle: string;
  tagline: string;
  aboutBio: string;
  photoUrl: string;
  photoStoragePath?: string;
  location: string;
  education: string;
  experience: string;
  languages: string;
  interests: string;
  objectives: string;
  availability: string;
}

export interface ShowreelData {
  sourceType: 'none' | VideoSourceType;
  title: string;
  videoUrl: string;
  videoStoragePath?: string;
  posterUrl: string;
  posterStoragePath?: string;
}

export interface ResumeData {
  fileUrl: string;
  storagePath?: string;
  fileName: string;
  updatedAtLabel: string;
}

export interface ContactData {
  email: string;
  linkedin: string;
  instagram: string;
  youtube: string;
  phone: string;
  showPhone: boolean;
}

export interface SettingsData {
  siteTitle: string;
  siteSubtitle: string;
  seoDescription: string;
  showDemoWhenEmpty: boolean;
  showIntroAnimation: boolean;
  introPhrase1: string;
  introPhrase2: string;
  introRoleLabel: string;
  filmGrainEnabled: boolean;
  vignetteEnabled: boolean;
  footerNote: string;
}

export interface PortfolioSnapshot {
  projects: Project[];
  comparisons: Comparison[];
  software: SoftwareTool[];
  skills: SkillGroup[];
  toolkitSettings: ToolkitSettings;
  timeline: TimelineEntry[];
  profile: ProfileData;
  showreel: ShowreelData;
  resume: ResumeData;
  contact: ContactData;
  settings: SettingsData;
}
