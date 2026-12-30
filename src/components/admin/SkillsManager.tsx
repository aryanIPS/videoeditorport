import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Link2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Project,
  SkillEntry,
  SkillGroup,
  SoftwareTool,
  ToolkitSettings,
} from '../../types/portfolio';
import {
  deleteSkillGroup,
  deleteSoftwareTool,
  generateSafeId,
  reorderSkillGroups,
  reorderSoftwareTools,
  saveSkillGroup,
  saveSoftwareTool,
  saveToolkitSettings,
  seedConfirmedToolkitIfEmpty,
} from '../../lib/portfolioService';
import { isValidMediaPath, normalizeMediaPathForStorage } from '../../lib/media';
import { getReadableFirebaseError } from '../../lib/firebase';
import { SoftwareLogo } from '../SoftwareLogo';
import { AdminNotice, inputClass, labelClass, primaryBtnClass, secondaryBtnClass } from './AdminUI';

interface SkillsManagerProps {
  software: SoftwareTool[];
  skills: SkillGroup[];
  toolkitSettings: ToolkitSettings;
  projects: Project[];
  onReload: () => Promise<void>;
}

type ManagerTab = 'software' | 'tracks' | 'links';

const TRACK_COLORS = [
  '#4F7CAC',
  '#8B6FD9',
  '#2A9D8F',
  '#D4883A',
  '#4C9F70',
  '#B84A4A',
  '#91908B',
  '#E03131',
];

const NODE_KEY_OPTIONS = [
  { value: 'video-editing', label: 'VIDEO EDITING' },
  { value: 'motion-graphics', label: 'MOTION GRAPHICS' },
  { value: 'vfx-compositing', label: 'VFX & COMPOSITING' },
  { value: 'colour-grading', label: 'COLOUR GRADING' },
  { value: 'sound-design', label: 'SOUND DESIGN' },
  { value: 'ai-filmmaking', label: 'AI FILMMAKING (Timeline Only)' },
];

function getEntries(group: SkillGroup): SkillEntry[] {
  if (Array.isArray(group.entries) && group.entries.length > 0) {
    return group.entries;
  }
  return group.items.map((name, idx) => ({
    id: `${group.id}-${idx + 1}`,
    name,
    status: 'published',
    linkedProjectIds: [],
  }));
}

export function SkillsManager({
  software,
  skills,
  toolkitSettings,
  projects,
  onReload,
}: SkillsManagerProps) {
  const [tab, setTab] = useState<ManagerTab>('software');
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Section copy state
  const [copyForm, setCopyForm] = useState<ToolkitSettings>(toolkitSettings);
  useEffect(() => {
    setCopyForm(toolkitSettings);
  }, [toolkitSettings]);

  // Software creation / editing state
  const [newSwName, setNewSwName] = useState('');
  const [newSwCode, setNewSwCode] = useState('');
  const [newSwColor, setNewSwColor] = useState('#F1EFEA');
  const [editingSwId, setEditingSwId] = useState<string | null>(null);
  const [swEditDraft, setSwEditDraft] = useState<{
    name: string;
    shortCode: string;
    accentColor: string;
    iconUrl: string;
  }>({
    name: '',
    shortCode: '',
    accentColor: '#F1EFEA',
    iconUrl: '',
  });
  const [confirmDeleteSwId, setConfirmDeleteSwId] = useState<string | null>(null);

  // Track / Skill state
  const [newGroupCode, setNewGroupCode] = useState('V5');
  const [newGroupTitle, setNewGroupTitle] = useState('');
  const [newGroupColor, setNewGroupColor] = useState(TRACK_COLORS[0]);
  const [newGroupNodeKey, setNewGroupNodeKey] = useState('video-editing');
  const [newSkillText, setNewSkillText] = useState<Record<string, string>>({});
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);
  const [trackDraft, setTrackDraft] = useState<{
    trackCode: string;
    groupTitle: string;
    color: string;
    nodeKey: string;
  }>({ trackCode: '', groupTitle: '', color: '#4F7CAC', nodeKey: '' });
  const [editingSkill, setEditingSkill] = useState<{ groupId: string; entryId: string; name: string } | null>(
    null
  );
  const [confirmDeleteGroupId, setConfirmDeleteGroupId] = useState<string | null>(null);

  // Project links filter state
  const [linkSearch, setLinkSearch] = useState('');

  const needsSeed = software.length === 0 || skills.length === 0;

  const sortedSoftware = useMemo(
    () => [...software].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [software]
  );

  const sortedSkills = useMemo(
    () => [...skills].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [skills]
  );

  const handleSeedConfirmed = async () => {
    setBusyId('seed');
    setNotice(null);
    try {
      await seedConfirmedToolkitIfEmpty();
      await onReload();
      setNotice({
        kind: 'success',
        message:
          'Confirmed toolkit synced to Firestore (5 software tools, 6 tracks, 38 skills). Every item is now editable directly in Admin Studio.',
      });
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveCopy = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId('copy');
    setNotice(null);
    try {
      await saveToolkitSettings(copyForm);
      await onReload();
      setNotice({ kind: 'success', message: 'Toolkit headings and supporting phrase saved.' });
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  // --- Software CRUD ---
  const handleAddSoftware = async () => {
    const name = newSwName.trim();
    if (!name) return;
    setBusyId('sw-new');
    setNotice(null);
    try {
      const slug =
        name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') ||
        generateSafeId('sw');
      await saveSoftwareTool({
        id: slug,
        name,
        shortCode: (newSwCode.trim() || name.slice(0, 2)).toUpperCase().slice(0, 4),
        accentColor: newSwColor,
        iconUrl: '',
        iconStoragePath: '',
        status: 'published',
        order: sortedSoftware.length,
      });
      setNewSwName('');
      setNewSwCode('');
      await onReload();
      setNotice({ kind: 'success', message: `Added "${name}" to Software Suite.` });
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSoftwareEdit = async (tool: SoftwareTool) => {
    if (!swEditDraft.name.trim()) return;
    if (swEditDraft.iconUrl && !isValidMediaPath(swEditDraft.iconUrl)) {
      setNotice({ kind: 'error', message: 'Icon path must be a valid local path or HTTPS URL.' });
      return;
    }
    setBusyId(tool.id);
    setNotice(null);
    try {
      await saveSoftwareTool({
        ...tool,
        name: swEditDraft.name.trim(),
        shortCode: (swEditDraft.shortCode.trim() || swEditDraft.name.slice(0, 2)).slice(0, 12),
        accentColor: swEditDraft.accentColor,
        iconUrl: normalizeMediaPathForStorage(swEditDraft.iconUrl),
        iconStoragePath: '',
      });
      setEditingSwId(null);
      await onReload();
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleSoftwareStatus = async (tool: SoftwareTool) => {
    setBusyId(tool.id);
    setNotice(null);
    try {
      await saveSoftwareTool({
        ...tool,
        status: tool.status === 'published' ? 'draft' : 'published',
      });
      await onReload();
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleMoveSoftware = async (index: number, delta: -1 | 1) => {
    const next = [...sortedSoftware];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setBusyId('sw-order');
    try {
      await reorderSoftwareTools(next.map((t) => t.id));
      await onReload();
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleClearSoftwareIcon = async (tool: SoftwareTool) => {
    setBusyId(tool.id);
    try {
      await saveSoftwareTool({ ...tool, iconUrl: '', iconStoragePath: '' });
      await onReload();
      setNotice({ kind: 'success', message: `Reverted "${tool.name}" to built-in vector mark.` });
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteSoftware = async (tool: SoftwareTool) => {
    setBusyId(tool.id);
    setNotice(null);
    try {
      await deleteSoftwareTool(tool.id);
      setConfirmDeleteSwId(null);
      await onReload();
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  // --- Track & Skill CRUD ---
  const saveGroupEntries = async (group: SkillGroup, entries: SkillEntry[]) => {
    await saveSkillGroup({
      ...group,
      entries,
      items: entries.map((e) => e.name),
    });
  };

  const handleCreateTrack = async () => {
    const title = newGroupTitle.trim();
    if (!title) return;
    setBusyId('track-new');
    setNotice(null);
    try {
      const slug =
        title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') ||
        generateSafeId('track');
      await saveSkillGroup({
        id: slug,
        trackCode: newGroupCode.trim().toUpperCase().slice(0, 8) || 'V',
        groupTitle: title.toUpperCase(),
        color: newGroupColor,
        nodeKey: newGroupNodeKey,
        items: [],
        entries: [],
        status: 'published',
        order: sortedSkills.length,
      });
      setNewGroupTitle('');
      await onReload();
      setNotice({ kind: 'success', message: `Created track "${title.toUpperCase()}".` });
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveTrackMeta = async (group: SkillGroup) => {
    if (!trackDraft.groupTitle.trim()) return;
    setBusyId(group.id);
    setNotice(null);
    try {
      await saveSkillGroup({
        ...group,
        trackCode: trackDraft.trackCode.trim().toUpperCase() || group.trackCode,
        groupTitle: trackDraft.groupTitle.trim(),
        color: trackDraft.color,
        nodeKey: trackDraft.nodeKey,
        entries: getEntries(group),
      });
      setEditingTrackId(null);
      await onReload();
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleMoveTrack = async (index: number, delta: -1 | 1) => {
    const next = [...sortedSkills];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setBusyId('track-order');
    try {
      await reorderSkillGroups(next.map((g) => g.id));
      await onReload();
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleTrackPublish = async (group: SkillGroup) => {
    setBusyId(group.id);
    setNotice(null);
    try {
      await saveSkillGroup({
        ...group,
        status: group.status === 'published' ? 'draft' : 'published',
        entries: getEntries(group),
      });
      await onReload();
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteTrack = async (group: SkillGroup) => {
    setBusyId(group.id);
    setNotice(null);
    try {
      await deleteSkillGroup(group.id);
      setConfirmDeleteGroupId(null);
      await onReload();
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleAddSkill = async (group: SkillGroup) => {
    const val = (newSkillText[group.id] || '').trim();
    const entries = getEntries(group);
    if (!val || entries.length >= 40) return;
    setBusyId(group.id);
    try {
      const nextEntries: SkillEntry[] = [
        ...entries,
        {
          id: generateSafeId('sk'),
          name: val,
          status: 'published',
          linkedProjectIds: [],
        },
      ];
      await saveGroupEntries(group, nextEntries);
      setNewSkillText((prev) => ({ ...prev, [group.id]: '' }));
      await onReload();
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleRenameSkill = async (group: SkillGroup, entryId: string, nextName: string) => {
    const trimmed = nextName.trim();
    if (!trimmed) return;
    setBusyId(group.id);
    try {
      const nextEntries = getEntries(group).map((e) =>
        e.id === entryId ? { ...e, name: trimmed } : e
      );
      await saveGroupEntries(group, nextEntries);
      setEditingSkill(null);
      await onReload();
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleSkillStatus = async (group: SkillGroup, entryId: string) => {
    setBusyId(group.id);
    try {
      const nextEntries: SkillEntry[] = getEntries(group).map((e) =>
        e.id === entryId
          ? { ...e, status: e.status === 'published' ? 'draft' : 'published' }
          : e
      );
      await saveGroupEntries(group, nextEntries);
      await onReload();
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleMoveSkill = async (group: SkillGroup, idx: number, delta: -1 | 1) => {
    const entries = [...getEntries(group)];
    const target = idx + delta;
    if (target < 0 || target >= entries.length) return;
    [entries[idx], entries[target]] = [entries[target], entries[idx]];
    setBusyId(group.id);
    try {
      await saveGroupEntries(group, entries);
      await onReload();
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveSkill = async (group: SkillGroup, entryId: string) => {
    setBusyId(group.id);
    try {
      const nextEntries = getEntries(group).filter((e) => e.id !== entryId);
      await saveGroupEntries(group, nextEntries);
      await onReload();
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleProjectLink = async (
    group: SkillGroup,
    entryId: string,
    projectId: string
  ) => {
    setBusyId(`${group.id}:${entryId}`);
    setNotice(null);
    try {
      const nextEntries = getEntries(group).map((e) => {
        if (e.id !== entryId) return e;
        const exists = e.linkedProjectIds.includes(projectId);
        return {
          ...e,
          linkedProjectIds: exists
            ? e.linkedProjectIds.filter((pid) => pid !== projectId)
            : [...e.linkedProjectIds, projectId],
        };
      });
      await saveGroupEntries(group, nextEntries);
      await onReload();
    } catch (err) {
      setNotice({ kind: 'error', message: getReadableFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#F1EFEA]/12">
        <div>
          <h2 className="font-title uppercase text-4xl sm:text-5xl text-[#F1EFEA] tracking-[0.04em]">
            The Toolkit Studio
          </h2>
          <p className="text-sm text-[#91908B] mt-1">
            Manage section copy, software suite icons, editing timeline tracks, individual skills,
            and project links. All published updates appear immediately on the public portfolio.
          </p>
        </div>

        {needsSeed && (
          <button
            type="button"
            onClick={handleSeedConfirmed}
            disabled={busyId === 'seed'}
            className={primaryBtnClass}
          >
            {busyId === 'seed' ? 'Syncing...' : 'Sync Confirmed Defaults to Database'}
          </button>
        )}
      </div>

      <AdminNotice notice={notice} onDismiss={() => setNotice(null)} />

      {/* Internal Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#F1EFEA]/12 pb-3">
        {(
          [
            { id: 'software', label: 'Copy & Software' },
            { id: 'tracks', label: 'Tracks & Skills' },
            { id: 'links', label: 'Project Links' },
          ] as { id: ManagerTab; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] border transition-colors cursor-pointer ${
              tab === item.id
                ? 'bg-[#F1EFEA] text-[#040404] border-[#F1EFEA]'
                : 'border-[#F1EFEA]/16 text-[#91908B] hover:text-[#F1EFEA]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: SECTION COPY & SOFTWARE */}
      {tab === 'software' && (
        <div className="space-y-10">
          <form onSubmit={handleSaveCopy} className="border border-[#F1EFEA]/12 bg-[#0C0C0F] p-6 space-y-5">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#F1EFEA]">
              Section Headings &amp; Supporting Phrase
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Chapter Label</label>
                <input
                  type="text"
                  value={copyForm.chapterLabel}
                  onChange={(e) => setCopyForm((p) => ({ ...p, chapterLabel: e.target.value }))}
                  className={inputClass}
                  maxLength={80}
                />
              </div>
              <div>
                <label className={labelClass}>Main Heading</label>
                <input
                  type="text"
                  value={copyForm.heading}
                  onChange={(e) => setCopyForm((p) => ({ ...p, heading: e.target.value }))}
                  className={inputClass}
                  maxLength={80}
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>Subtitle</label>
              <input
                type="text"
                value={copyForm.subtitle}
                onChange={(e) => setCopyForm((p) => ({ ...p, subtitle: e.target.value }))}
                className={inputClass}
                maxLength={160}
              />
            </div>
            <div>
              <label className={labelClass}>Supporting Phrase</label>
              <textarea
                rows={2}
                value={copyForm.quote}
                onChange={(e) => setCopyForm((p) => ({ ...p, quote: e.target.value }))}
                className={inputClass}
                maxLength={300}
              />
            </div>
            <button type="submit" disabled={busyId === 'copy'} className={primaryBtnClass}>
              {busyId === 'copy' ? 'Saving...' : 'Save Section Copy'}
            </button>
          </form>

          {/* Software List */}
          <div className="space-y-4">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#F1EFEA]">
              Software Suite ({sortedSoftware.length})
            </h3>

            {sortedSoftware.length === 0 ? (
              <div className="p-8 border border-[#F1EFEA]/12 bg-[#09090B] text-sm text-[#91908B] space-y-3">
                <p>
                  No software tools are stored in Firestore yet. The public portfolio currently
                  displays the 5 confirmed tools by default (DaVinci Resolve, Fusion, Adobe Premiere
                  Pro, Adobe After Effects, CapCut).
                </p>
                <button
                  type="button"
                  onClick={handleSeedConfirmed}
                  disabled={busyId === 'seed'}
                  className={secondaryBtnClass}
                >
                  Sync Confirmed Defaults to Edit
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {sortedSoftware.map((tool, index) => {
                  const isEditing = editingSwId === tool.id;

                  return (
                    <div
                      key={tool.id}
                      className="border border-[#F1EFEA]/12 bg-[#0C0C0F] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4 min-w-0 flex-1">
                        <div className="shrink-0">
                          <SoftwareLogo tool={tool} className="w-11 h-11" />
                        </div>

                        {isEditing ? (
                          <div className="space-y-2 flex-1">
                            <div className="grid grid-cols-1 sm:grid-cols-[1fr_90px_110px] gap-2">
                              <input
                                type="text"
                                value={swEditDraft.name}
                                onChange={(e) =>
                                  setSwEditDraft((p) => ({ ...p, name: e.target.value }))
                                }
                                className={inputClass}
                                placeholder="Software name"
                              />
                              <input
                                type="text"
                                value={swEditDraft.shortCode}
                                onChange={(e) =>
                                  setSwEditDraft((p) => ({ ...p, shortCode: e.target.value }))
                                }
                                className={inputClass}
                                placeholder="Code"
                                maxLength={6}
                              />
                              <input
                                type="color"
                                value={swEditDraft.accentColor}
                                onChange={(e) =>
                                  setSwEditDraft((p) => ({ ...p, accentColor: e.target.value }))
                                }
                                className="h-[42px] w-full bg-[#060608] border border-[#F1EFEA]/16 p-1 cursor-pointer"
                              />
                            </div>
                            <input
                              type="text"
                              value={swEditDraft.iconUrl}
                              onChange={(e) =>
                                setSwEditDraft((p) => ({ ...p, iconUrl: e.target.value }))
                              }
                              className={inputClass}
                              placeholder="Optional custom icon path (/thumbnails/icon.png) or blank for built-in SVG"
                            />
                          </div>
                        ) : (
                          <div className="min-w-0">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <p className="font-display uppercase text-xl text-[#F1EFEA]">
                                {tool.name}
                              </p>
                              <span
                                className={`font-mono text-[9.5px] uppercase tracking-[0.16em] ${
                                  tool.status === 'published' ? 'text-[#4C9F70]' : 'text-[#91908B]'
                                }`}
                              >
                                {tool.status}
                              </span>
                            </div>
                            <p className="font-mono text-[10px] text-[#91908B] mt-0.5">
                              {tool.iconUrl ? 'Custom icon path / URL' : 'Built-in vector mark'}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleSaveSoftwareEdit(tool)}
                              className={primaryBtnClass}
                              disabled={busyId === tool.id}
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Save</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingSwId(null)}
                              className={secondaryBtnClass}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            {tool.iconUrl && (
                              <button
                                type="button"
                                onClick={() => handleClearSoftwareIcon(tool)}
                                className="p-2.5 border border-[#F1EFEA]/15 text-[#91908B] hover:text-[#F1EFEA] cursor-pointer"
                                title="Revert to vector logo"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSwId(tool.id);
                                setSwEditDraft({
                                  name: tool.name,
                                  shortCode: tool.shortCode,
                                  accentColor: tool.accentColor,
                                  iconUrl: tool.iconUrl || '',
                                });
                              }}
                              className="p-2.5 border border-[#F1EFEA]/15 text-[#91908B] hover:text-[#F1EFEA] cursor-pointer"
                              aria-label={`Edit ${tool.name}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveSoftware(index, -1)}
                              disabled={index === 0 || busyId === 'sw-order'}
                              className="p-2.5 border border-[#F1EFEA]/15 text-[#91908B] hover:text-[#F1EFEA] disabled:opacity-30 cursor-pointer"
                              aria-label="Move up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveSoftware(index, 1)}
                              disabled={index === sortedSoftware.length - 1 || busyId === 'sw-order'}
                              className="p-2.5 border border-[#F1EFEA]/15 text-[#91908B] hover:text-[#F1EFEA] disabled:opacity-30 cursor-pointer"
                              aria-label="Move down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleSoftwareStatus(tool)}
                              className="p-2.5 border border-[#F1EFEA]/15 text-[#91908B] hover:text-[#F1EFEA] cursor-pointer"
                              title={tool.status === 'published' ? 'Unpublish' : 'Publish'}
                            >
                              {tool.status === 'published' ? (
                                <Eye className="w-3.5 h-3.5" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5" />
                              )}
                            </button>
                            {confirmDeleteSwId === tool.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSoftware(tool)}
                                  className="px-2.5 py-2 border border-[#E03131] bg-[#E03131]/20 font-mono text-[10px] uppercase text-[#F1EFEA] cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteSwId(null)}
                                  className="p-2 border border-[#F1EFEA]/15 text-[#91908B] cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteSwId(tool.id)}
                                className="p-2.5 border border-[#F1EFEA]/15 text-[#91908B] hover:border-[#E03131] hover:text-[#E03131] cursor-pointer"
                                aria-label={`Delete ${tool.name}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Add Software Form */}
            <div className="border border-[#F1EFEA]/12 bg-[#09090B] p-5 space-y-3">
              <p className={labelClass}>Add Software Tool</p>
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_100px_64px_auto] gap-2.5">
                <input
                  type="text"
                  value={newSwName}
                  onChange={(e) => setNewSwName(e.target.value)}
                  placeholder="Software name (e.g. Blender)"
                  className={inputClass}
                  maxLength={80}
                />
                <input
                  type="text"
                  value={newSwCode}
                  onChange={(e) => setNewSwCode(e.target.value)}
                  placeholder="Code (BL)"
                  className={inputClass}
                  maxLength={6}
                />
                <input
                  type="color"
                  value={newSwColor}
                  onChange={(e) => setNewSwColor(e.target.value)}
                  className="h-[42px] w-full bg-[#060608] border border-[#F1EFEA]/16 p-1 cursor-pointer"
                  aria-label="Accent color"
                />
                <button
                  type="button"
                  onClick={handleAddSoftware}
                  disabled={!newSwName.trim() || busyId === 'sw-new'}
                  className={primaryBtnClass}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TRACKS & SKILLS */}
      {tab === 'tracks' && (
        <div className="space-y-6">
          {sortedSkills.length === 0 ? (
            <div className="p-8 border border-[#F1EFEA]/12 bg-[#09090B] text-sm text-[#91908B] space-y-3">
              <p>
                No skill tracks are saved in Firestore yet. The public portfolio displays the 6
                confirmed timeline tracks (38 confirmed skills) by default.
              </p>
              <button
                type="button"
                onClick={handleSeedConfirmed}
                disabled={busyId === 'seed'}
                className={primaryBtnClass}
              >
                Sync Confirmed Defaults to Edit
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {sortedSkills.map((group, groupIdx) => {
                const entries = getEntries(group);
                const isEditingMeta = editingTrackId === group.id;

                return (
                  <div key={group.id} className="border border-[#F1EFEA]/12 bg-[#0C0C0F] p-5 sm:p-6 space-y-5">
                    {/* Track header */}
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#F1EFEA]/10">
                      {isEditingMeta ? (
                        <div className="grid grid-cols-1 sm:grid-cols-[80px_1fr_140px_1fr] gap-2.5 flex-1">
                          <input
                            type="text"
                            value={trackDraft.trackCode}
                            onChange={(e) =>
                              setTrackDraft((p) => ({ ...p, trackCode: e.target.value }))
                            }
                            className={inputClass}
                            placeholder="V1"
                            maxLength={8}
                          />
                          <input
                            type="text"
                            value={trackDraft.groupTitle}
                            onChange={(e) =>
                              setTrackDraft((p) => ({ ...p, groupTitle: e.target.value }))
                            }
                            className={inputClass}
                            placeholder="Track Title"
                            maxLength={80}
                          />
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={trackDraft.color}
                              onChange={(e) =>
                                setTrackDraft((p) => ({ ...p, color: e.target.value }))
                              }
                              className="h-[42px] w-12 bg-[#060608] border border-[#F1EFEA]/16 p-1 cursor-pointer shrink-0"
                            />
                            <select
                              value={trackDraft.color}
                              onChange={(e) =>
                                setTrackDraft((p) => ({ ...p, color: e.target.value }))
                              }
                              className={inputClass}
                            >
                              {TRACK_COLORS.map((hex) => (
                                <option key={hex} value={hex}>
                                  {hex}
                                </option>
                              ))}
                            </select>
                          </div>
                          <select
                            value={trackDraft.nodeKey}
                            onChange={(e) =>
                              setTrackDraft((p) => ({ ...p, nodeKey: e.target.value }))
                            }
                            className={inputClass}
                          >
                            {NODE_KEY_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-1.5 h-10 shrink-0"
                            style={{ backgroundColor: group.color || '#4F7CAC' }}
                          />
                          <div>
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <span
                                className="font-mono text-xs font-semibold tracking-[0.14em]"
                                style={{ color: group.color || '#4F7CAC' }}
                              >
                                {group.trackCode}
                              </span>
                              <h3 className="font-display uppercase text-2xl text-[#F1EFEA]">
                                {group.groupTitle}
                              </h3>
                              <span
                                className={`font-mono text-[10px] uppercase tracking-[0.18em] ${
                                  group.status === 'published' ? 'text-[#4C9F70]' : 'text-[#91908B]'
                                }`}
                              >
                                {group.status}
                              </span>
                            </div>
                            <p className="font-mono text-[10px] text-[#91908B] mt-0.5">
                              {entries.length} skills · Node: {group.nodeKey}
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        {isEditingMeta ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleSaveTrackMeta(group)}
                              className={primaryBtnClass}
                            >
                              Save Track
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingTrackId(null)}
                              className={secondaryBtnClass}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTrackId(group.id);
                                setTrackDraft({
                                  trackCode: group.trackCode,
                                  groupTitle: group.groupTitle,
                                  color: group.color,
                                  nodeKey: group.nodeKey,
                                });
                              }}
                              className={secondaryBtnClass}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit Track</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveTrack(groupIdx, -1)}
                              disabled={groupIdx === 0 || busyId === 'track-order'}
                              className="p-2.5 border border-[#F1EFEA]/15 text-[#91908B] hover:text-[#F1EFEA] disabled:opacity-30 cursor-pointer"
                              aria-label="Move track up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveTrack(groupIdx, 1)}
                              disabled={
                                groupIdx === sortedSkills.length - 1 || busyId === 'track-order'
                              }
                              className="p-2.5 border border-[#F1EFEA]/15 text-[#91908B] hover:text-[#F1EFEA] disabled:opacity-30 cursor-pointer"
                              aria-label="Move track down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleTrackPublish(group)}
                              disabled={busyId === group.id}
                              className={secondaryBtnClass}
                            >
                              {group.status === 'published' ? (
                                <>
                                  <EyeOff className="w-3.5 h-3.5" />
                                  <span>Unpublish</span>
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Publish</span>
                                </>
                              )}
                            </button>
                            {confirmDeleteGroupId === group.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTrack(group)}
                                  className="px-2.5 py-2 border border-[#E03131] bg-[#E03131]/20 font-mono text-[10px] uppercase text-[#F1EFEA] cursor-pointer"
                                >
                                  Confirm Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteGroupId(null)}
                                  className="p-2 border border-[#F1EFEA]/15 text-[#91908B] cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteGroupId(group.id)}
                                className="p-2.5 border border-[#F1EFEA]/15 text-[#91908B] hover:border-[#E03131] hover:text-[#E03131] cursor-pointer"
                                aria-label="Delete track"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {/* Individual skill entries */}
                    <div className="divide-y divide-[#F1EFEA]/8 border border-[#F1EFEA]/10 bg-[#08080B]">
                      {entries.map((entry, idx) => {
                        const isRenaming =
                          editingSkill?.groupId === group.id &&
                          editingSkill?.entryId === entry.id;
                        return (
                          <div
                            key={entry.id}
                            className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{
                                  backgroundColor:
                                    entry.status === 'published' ? group.color : '#44444A',
                                }}
                              />
                              {isRenaming ? (
                                <div className="flex items-center gap-2 flex-1 max-w-md">
                                  <input
                                    type="text"
                                    value={editingSkill.name}
                                    onChange={(e) =>
                                      setEditingSkill({ ...editingSkill, name: e.target.value })
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        void handleRenameSkill(group, entry.id, editingSkill.name);
                                      }
                                    }}
                                    className={inputClass}
                                    maxLength={80}
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRenameSkill(group, entry.id, editingSkill.name)
                                    }
                                    className="p-2 border border-[#F1EFEA]/30 text-[#F1EFEA] cursor-pointer"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingSkill(null)}
                                    className="p-2 border border-[#F1EFEA]/15 text-[#91908B] cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <span
                                    className={`text-sm truncate ${
                                      entry.status === 'published'
                                        ? 'text-[#F1EFEA]'
                                        : 'text-[#91908B] line-through'
                                    }`}
                                  >
                                    {entry.name}
                                  </span>
                                  {entry.linkedProjectIds.length > 0 && (
                                    <span className="inline-flex items-center gap-1 font-mono text-[9.5px] text-[#91908B]">
                                      <Link2 className="w-2.5 h-2.5" />
                                      <span>{entry.linkedProjectIds.length}</span>
                                    </span>
                                  )}
                                </>
                              )}
                            </div>

                            {!isRenaming && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditingSkill({
                                      groupId: group.id,
                                      entryId: entry.id,
                                      name: entry.name,
                                    })
                                  }
                                  className="p-1.5 text-[#91908B] hover:text-[#F1EFEA] cursor-pointer"
                                  title="Rename skill"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveSkill(group, idx, -1)}
                                  disabled={idx === 0}
                                  className="p-1.5 text-[#91908B] hover:text-[#F1EFEA] disabled:opacity-25 cursor-pointer"
                                  title="Move up"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveSkill(group, idx, 1)}
                                  disabled={idx === entries.length - 1}
                                  className="p-1.5 text-[#91908B] hover:text-[#F1EFEA] disabled:opacity-25 cursor-pointer"
                                  title="Move down"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleSkillStatus(group, entry.id)}
                                  className="p-1.5 text-[#91908B] hover:text-[#F1EFEA] cursor-pointer"
                                  title={entry.status === 'published' ? 'Unpublish skill' : 'Publish skill'}
                                >
                                  {entry.status === 'published' ? (
                                    <Eye className="w-3.5 h-3.5" />
                                  ) : (
                                    <EyeOff className="w-3.5 h-3.5" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveSkill(group, entry.id)}
                                  className="p-1.5 text-[#91908B] hover:text-[#E03131] cursor-pointer"
                                  title="Remove skill"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Add skill row */}
                    <div className="flex gap-2 max-w-md">
                      <input
                        type="text"
                        value={newSkillText[group.id] || ''}
                        onChange={(e) =>
                          setNewSkillText((prev) => ({ ...prev, [group.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void handleAddSkill(group);
                          }
                        }}
                        placeholder={`Add skill to ${group.groupTitle}`}
                        className={inputClass}
                        maxLength={80}
                      />
                      <button
                        type="button"
                        onClick={() => handleAddSkill(group)}
                        className={secondaryBtnClass}
                        disabled={!(newSkillText[group.id] || '').trim() || busyId === group.id}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Create custom track */}
          <div className="border border-[#F1EFEA]/12 bg-[#09090B] p-5 space-y-3">
            <p className={labelClass}>Add Custom Timeline Track</p>
            <div className="grid grid-cols-1 sm:grid-cols-[80px_1fr_72px_180px_auto] gap-2.5">
              <input
                type="text"
                value={newGroupCode}
                onChange={(e) => setNewGroupCode(e.target.value)}
                placeholder="V5"
                className={inputClass}
                maxLength={8}
              />
              <input
                type="text"
                value={newGroupTitle}
                onChange={(e) => setNewGroupTitle(e.target.value)}
                placeholder="e.g. DELIVERY & CODECS"
                className={inputClass}
                maxLength={80}
              />
              <input
                type="color"
                value={newGroupColor}
                onChange={(e) => setNewGroupColor(e.target.value)}
                className="h-[42px] w-full bg-[#060608] border border-[#F1EFEA]/16 p-1 cursor-pointer"
                aria-label="Track color"
              />
              <select
                value={newGroupNodeKey}
                onChange={(e) => setNewGroupNodeKey(e.target.value)}
                className={inputClass}
              >
                {NODE_KEY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleCreateTrack}
                disabled={!newGroupTitle.trim() || busyId === 'track-new'}
                className={primaryBtnClass}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Track</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PROJECT LINKS */}
      {tab === 'links' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-[#91908B] max-w-xl">
              Link individual skills to your uploaded video projects. On the public portfolio, the{' '}
              <span className="text-[#F1EFEA]">&ldquo;View Related Work&rdquo;</span> button only
              appears when a skill has at least one linked published project.
            </p>
            <input
              type="text"
              value={linkSearch}
              onChange={(e) => setLinkSearch(e.target.value)}
              placeholder="Filter skills..."
              className={`${inputClass} max-w-xs`}
            />
          </div>

          {projects.length === 0 ? (
            <div className="p-8 border border-[#F1EFEA]/12 bg-[#09090B] text-sm text-[#91908B]">
              No projects uploaded yet. Add video projects in the Projects tab first, then return
              here to connect them to specific skills.
            </div>
          ) : sortedSkills.length === 0 ? (
            <div className="p-8 border border-[#F1EFEA]/12 bg-[#09090B] text-sm text-[#91908B] space-y-3">
              <p>Sync the confirmed toolkit defaults to Firestore before linking projects.</p>
              <button type="button" onClick={handleSeedConfirmed} className={primaryBtnClass}>
                Sync Confirmed Defaults
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {sortedSkills.map((group) => {
                const entries = getEntries(group).filter((e) =>
                  e.name.toLowerCase().includes(linkSearch.trim().toLowerCase())
                );
                if (entries.length === 0) return null;

                return (
                  <div key={group.id} className="border border-[#F1EFEA]/12 bg-[#0C0C0F] p-5 space-y-4">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: group.color }}
                      />
                      <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#F1EFEA]">
                        {group.trackCode} — {group.groupTitle}
                      </h3>
                    </div>

                    <div className="divide-y divide-[#F1EFEA]/8">
                      {entries.map((entry) => (
                        <div key={entry.id} className="py-3 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm text-[#F1EFEA] font-medium">{entry.name}</span>
                            <span className="font-mono text-[10px] text-[#91908B]">
                              {entry.linkedProjectIds.length} linked
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {projects.map((project) => {
                              const linked = entry.linkedProjectIds.includes(project.id);
                              return (
                                <button
                                  key={project.id}
                                  type="button"
                                  disabled={busyId === `${group.id}:${entry.id}`}
                                  onClick={() =>
                                    handleToggleProjectLink(group, entry.id, project.id)
                                  }
                                  className={`px-3 py-1.5 border font-mono text-[10px] transition-colors cursor-pointer ${
                                    linked
                                      ? 'border-[#F1EFEA] bg-[#F1EFEA]/15 text-[#F1EFEA]'
                                      : 'border-[#F1EFEA]/14 text-[#91908B] hover:border-[#F1EFEA]/35 hover:text-[#F1EFEA]'
                                  }`}
                                >
                                  {project.title}
                                  {project.status !== 'published' ? ' (draft)' : ''}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
