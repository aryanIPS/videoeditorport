import type {
  ContactData,
  ProfileData,
  ResumeData,
  SettingsData,
  ShowreelData,
  SkillEntry,
  SkillGroup,
  SoftwareTool,
  ToolkitSettings,
} from '../types/portfolio';

export const LEGACY_HERO_POSTER_IMAGE = '/src/assets/images/hero_showreel_poster_1798528183703.jpg';
export const HERO_POSTER_IMAGE = '/src/assets/images/hero_interview_studio_1798618016462.jpg';
export const HERO_POSTER_MOBILE_IMAGE = '/src/assets/images/hero_studio_mobile_1798639055044.jpg';
export const LEGACY_PORTRAIT_IMAGE = '/src/assets/images/about_portrait_aryan_1798528183120.jpg';
export const LEGACY_PORTRAIT_IMAGES = [
  LEGACY_PORTRAIT_IMAGE,
  '/assets/aistudio/Golden-Hour_Portrait_by_the_Reflective_Channel_a704ac97.png',
];
export const DEFAULT_PORTRAIT_IMAGE =
  '/assets/aistudio/Golden-Hour_Portrait_by_the_Reflective_Channel_c9f9e8b6.jpg';

export const DEFAULT_PROFILE: ProfileData = {
  name: 'Aryan Sharma',
  professionalTitle: 'Video Editor & Visual Storyteller',
  tagline: 'I turn footage into feeling.',
  aboutBio: `I'm Aryan Sharma, a video editor and visual storyteller.

I believe a great edit isn't noticed, it's felt. From the first cut to the final grade, I shape raw footage into stories with rhythm, emotion and purpose.

My craft blends cinematic editing, motion graphics, sound design and AI-assisted filmmaking. Whether it's a 30-second reel or a long-form film, my goal stays the same: to keep your audience watching.`,
  photoUrl: DEFAULT_PORTRAIT_IMAGE,
  location: '',
  education: '',
  experience: '',
  languages: '',
  interests: '',
  objectives: '',
  availability: '',
};

export const DEFAULT_SHOWREEL: ShowreelData = {
  sourceType: 'none',
  title: 'Showreel',
  videoUrl: '',
  posterUrl: HERO_POSTER_IMAGE,
};

export const DEFAULT_RESUME: ResumeData = {
  fileUrl: '',
  fileName: '',
  updatedAtLabel: '',
};

export const DEFAULT_CONTACT: ContactData = {
  email: 'aureviastudeoo@gmail.com',
  linkedin: '',
  instagram: '',
  youtube: '',
  phone: '',
  showPhone: false,
};

export const DEFAULT_SETTINGS: SettingsData = {
  siteTitle: 'Aryan Sharma – Video Editor & Visual Storyteller',
  siteSubtitle: 'I turn footage into feeling.',
  seoDescription:
    'Interactive cinematic portfolio and digital resume of Aryan Sharma, Video Editor & Visual Storyteller.',
  showDemoWhenEmpty: false,
  showIntroAnimation: true,
  introPhrase1: 'Every story begins with a frame.',
  introPhrase2: 'THIS IS MINE.',
  introRoleLabel: 'VIDEO EDITOR / VISUAL STORYTELLER',
  filmGrainEnabled: true,
  vignetteEnabled: true,
  footerNote: 'Personal digital resume and creative portfolio.',
};

export const DEFAULT_TOOLKIT_SETTINGS: ToolkitSettings = {
  chapterLabel: 'TECHNICAL EXPERTISE',
  heading: 'THE TOOLKIT.',
  subtitle: 'Where creativity meets technology.',
  quote: 'Every frame is a combination of imagination, precision and technique.',
};

/**
 * Confirmed primary post-production software tools.
 */
export const DEFAULT_SOFTWARE_TOOLS: SoftwareTool[] = [
  {
    id: 'davinci-resolve',
    name: 'DaVinci Resolve',
    shortCode: 'DR',
    accentColor: '#E03131',
    status: 'published',
    order: 0,
  },
  {
    id: 'adobe-premiere-pro',
    name: 'Adobe Premiere Pro',
    shortCode: 'Pr',
    accentColor: '#9999FF',
    status: 'published',
    order: 1,
  },
  {
    id: 'adobe-after-effects',
    name: 'Adobe After Effects',
    shortCode: 'Ae',
    accentColor: '#A78BFA',
    status: 'published',
    order: 2,
  },
  {
    id: 'capcut',
    name: 'CapCut',
    shortCode: 'CC',
    accentColor: '#F1EFEA',
    status: 'published',
    order: 3,
  },
];

function makeEntries(prefix: string, names: string[]): SkillEntry[] {
  return names.map((name, idx) => ({
    id: `${prefix}-${idx + 1}`,
    name,
    status: 'published',
    linkedProjectIds: [],
  }));
}

const VIDEO_EDITING_SKILLS = [
  'Cutting and Trimming',
  'Cinematic Editing',
  'Time Remapping',
  'Seamless Transitions',
  'Match Cuts',
  'Beat Synchronisation',
  'Short-form Video Editing',
  'Long-form Video Editing',
  'Reverse Effects',
  'Slow Motion',
  'Keyframe Animation',
];

const MOTION_GRAPHICS_SKILLS = [
  'Text Animation',
  'Logo Animation',
  '2D Animation',
  'Particle Effects',
  'Motion Blur',
  'Animated Titles',
];

const VFX_SKILLS = ['Masking', 'Glow and Light Effects'];

const COLOUR_GRADING_SKILLS = [
  'Colour Correction',
  'Cinematic Colour Grading',
  'Curves',
  'Skin Tone Correction',
  'Colour Management',
];

const AUDIO_SKILLS = [
  'Sound Effects',
  'Background Music Selection',
  'Audio Synchronisation',
  'Audio Mixing',
  'Noise Reduction',
  'Audio Ducking',
  'Voiceover Editing',
];

const AI_SKILLS = [
  'Google Gemini / Veo',
  'ElevenLabs',
  'AI Image Generation',
  'AI Video Generation',
  'AI Voiceover Generation',
  'AI Animation',
  'AI-assisted Storytelling',
];

/**
 * Confirmed timeline tracks and skills (exact 38 confirmed skills across 6 tracks).
 */
export const DEFAULT_SKILL_GROUPS: SkillGroup[] = [
  {
    id: 'video-editing',
    trackCode: 'V1',
    groupTitle: 'VIDEO EDITING',
    color: '#4F7CAC',
    nodeKey: 'video-editing',
    status: 'published',
    order: 0,
    items: VIDEO_EDITING_SKILLS,
    entries: makeEntries('ve', VIDEO_EDITING_SKILLS),
  },
  {
    id: 'motion-graphics',
    trackCode: 'V2',
    groupTitle: 'MOTION GRAPHICS',
    color: '#8B6FD9',
    nodeKey: 'motion-graphics',
    status: 'published',
    order: 1,
    items: MOTION_GRAPHICS_SKILLS,
    entries: makeEntries('mg', MOTION_GRAPHICS_SKILLS),
  },
  {
    id: 'vfx-compositing',
    trackCode: 'V3',
    groupTitle: 'VFX & COMPOSITING',
    color: '#2A9D8F',
    nodeKey: 'vfx-compositing',
    status: 'published',
    order: 2,
    items: VFX_SKILLS,
    entries: makeEntries('vfx', VFX_SKILLS),
  },
  {
    id: 'colour-grading',
    trackCode: 'V4',
    groupTitle: 'COLOUR GRADING',
    color: '#D4883A',
    nodeKey: 'colour-grading',
    status: 'published',
    order: 3,
    items: COLOUR_GRADING_SKILLS,
    entries: makeEntries('cg', COLOUR_GRADING_SKILLS),
  },
  {
    id: 'audio-sound-design',
    trackCode: 'A1',
    groupTitle: 'AUDIO & SOUND DESIGN',
    color: '#4C9F70',
    nodeKey: 'sound-design',
    status: 'published',
    order: 4,
    items: AUDIO_SKILLS,
    entries: makeEntries('au', AUDIO_SKILLS),
  },
  {
    id: 'ai-filmmaking',
    trackCode: 'AI',
    groupTitle: 'AI FILMMAKING',
    color: '#B84A4A',
    nodeKey: 'ai-filmmaking',
    status: 'published',
    order: 5,
    items: AI_SKILLS,
    entries: makeEntries('ai', AI_SKILLS),
  },
];
