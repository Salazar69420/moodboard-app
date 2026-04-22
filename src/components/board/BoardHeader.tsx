import { useState, useRef, useEffect } from 'react';
import { useProjectStore } from '../../stores/useProjectStore';
import { useImageStore } from '../../stores/useImageStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useBoardStore } from '../../stores/useBoardStore';
import { useUIStore } from '../../stores/useUIStore';
import { TypeBadge } from '../shared/TypeBadge';
import { importImageFiles } from '../../utils/importImages';
import { CollabBar } from '../collab/CollabBar';
import { computeAutoLayout } from '../../utils/auto-layout';
import { generateImageName } from '../../utils/ai-features';
import { ImportNotesModal } from './ImportNotesModal';

const IS_TOUCH = typeof window !== 'undefined' && navigator.maxTouchPoints > 0;

function ImageCount({ fallbackCount }: { fallbackCount: number }) {
  const loadedImages = useImageStore((s) => s.images);
  const isLoaded = useImageStore((s) => s.isLoaded);
  const count = isLoaded ? loadedImages.length : fallbackCount;
  return (
    <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)', flexShrink: 0 }}>
      {count} {count === 1 ? 'img' : 'imgs'}
    </span>
  );
}

export function BoardHeader() {
  const projects = useProjectStore((s) => s.projects);
  const currentProjectId = useProjectStore((s) => s.currentProjectId);
  const setCurrentProject = useProjectStore((s) => s.setCurrentProject);
  const renameProject = useProjectStore((s) => s.renameProject);
  const clearImages = useImageStore((s) => s.clear);
  const images = useImageStore((s) => s.images);
  const toggleSettings = useSettingsStore((s) => s.toggleSettings);
  const hasApiKey = useSettingsStore((s) => !!s.apiKey);
  const autoArrangeNotes = useBoardStore((s) => s.autoArrangeNotes);
  const categoryNotes = useBoardStore((s) => s.categoryNotes);
  const editNotes = useBoardStore((s) => s.editNotes);
  const promptNodes = useBoardStore((s) => s.promptNodes);
  const addGodModeNode = useBoardStore((s) => s.addGodModeNode);
  const godModeNodes = useBoardStore((s) => s.godModeNodes);
  const addDocumentNode = useBoardStore((s) => s.addDocumentNode);
  const documentNodes = useBoardStore((s) => s.documentNodes);
  const boardMode = useBoardStore((s) => s.boardMode);
  const setBoardMode = useBoardStore((s) => s.setBoardMode);
  const setSearchOpen = useUIStore((s) => s.setSearchOpen);
  const isSearchOpen = useUIStore((s) => s.isSearchOpen);
  const isShotPanelOpen = useUIStore((s) => s.isShotPanelOpen);
  const setShotPanelOpen = useUIStore((s) => s.setShotPanelOpen);
  const showToast = useUIStore((s) => s.showToast);
  const noteDisplayMode = useUIStore((s) => s.noteDisplayMode);
  const setNoteDisplayMode = useUIStore((s) => s.setNoteDisplayMode);
  const isQuietMode = useUIStore((s) => s.isQuietMode);
  const toggleQuietMode = useUIStore((s) => s.toggleQuietMode);

  const project = projects.find((p) => p.id === currentProjectId);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [isArranging, setIsArranging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Double-tap detection for touch rename
  const lastTapRef = useRef<number>(0);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  if (!project) return null;

  const handleBack = () => {
    clearImages();
    setCurrentProject(null);
  };

  const startEditing = () => {
    setEditName(project.name);
    setIsEditing(true);
  };

  const commitEdit = () => {
    const trimmed = editName.trim();
    if (trimmed && trimmed !== project.name) {
      renameProject(project.id, trimmed);
    }
    setIsEditing(false);
  };

  const handleTitleTap = () => {
    if (!IS_TOUCH) return;
    const now = Date.now();
    if (now - lastTapRef.current < 400) startEditing();
    lastTapRef.current = now;
  };

  const hasNotes = categoryNotes.length > 0 || editNotes.length > 0;
  const hasActiveGodNode = godModeNodes.some((g) => g.isEnabled);
  const hasDocContent = documentNodes.some((d) => d.content.trim());

  const handleAddGodNode = async () => {
    if (!currentProjectId) return;
    await addGodModeNode(currentProjectId, 120, 120);
  };

  const handleAddDocNode = async () => {
    if (!currentProjectId) return;
    await addDocumentNode(currentProjectId, 160, 160);
  };

  const handleAutoArrange = async () => {
    if (!hasNotes || isArranging) return;
    setIsArranging(true);
    await autoArrangeNotes(images);
    setTimeout(() => setIsArranging(false), 600);
  };

  const [isAutoLayouting, setIsAutoLayouting] = useState(false);
  const handleAutoLayout = () => {
    if (images.length === 0 || isAutoLayouting) return;
    setIsAutoLayouting(true);
    const result = computeAutoLayout(images, categoryNotes, editNotes, promptNodes, boardMode);
    for (const pos of result.images) {
      useImageStore.getState().updatePosition(pos.id, pos.x, pos.y);
      useImageStore.getState().persistPosition(pos.id);
    }
    for (const pos of result.categoryNotes) {
      useBoardStore.getState().updateCategoryNote(pos.id, { x: pos.x, y: pos.y });
    }
    for (const pos of result.editNotes) {
      useBoardStore.getState().updateEditNote(pos.id, { x: pos.x, y: pos.y });
    }
    for (const pos of result.promptNodes) {
      useBoardStore.getState().updatePromptNode(pos.id, { x: pos.x, y: pos.y });
    }
    showToast('Auto layout applied');
    setTimeout(() => setIsAutoLayouting(false), 600);
  };

  const [isNamingAll, setIsNamingAll] = useState(false);
  const [showImportNotes, setShowImportNotes] = useState(false);

  const handleAutoNameAll = async () => {
    const unnamed = images.filter((i) => !i.label || i.label.trim() === '');
    if (unnamed.length === 0) { showToast('All images already named'); return; }
    const { apiKey, model: settingsModel } = useSettingsStore.getState();
    if (!apiKey) { showToast('Set your API key in Settings'); return; }
    setIsNamingAll(true);
    let named = 0;
    for (const img of unnamed) {
      try {
        const model = settingsModel || 'anthropic/claude-opus-4-6';
        const name = await generateImageName(apiKey, model, img.blobId, img.mimeType);
        useImageStore.getState().updateLabel(img.id, name);
        named++;
        showToast(`Named ${named}/${unnamed.length}…`);
      } catch { /* continue */ }
    }
    showToast(`${named} images named`);
    setIsNamingAll(false);
  };

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && currentProjectId) {
      await importImageFiles(files, currentProjectId, 200, 200);
    }
    e.target.value = '';
  };

  const handleCopyAllPrompts = () => {
    if (promptNodes.length === 0) { showToast('No generated prompts to copy'); return; }
    const sorted = [...promptNodes].sort((a, b) => {
      const imgA = images.find((i) => i.id === a.imageId);
      const imgB = images.find((i) => i.id === b.imageId);
      return (imgA?.shotOrder ?? 0) - (imgB?.shotOrder ?? 0);
    });
    const text = sorted.map((p, i) => `${i + 1}. ${p.text}`).join('\n\n');
    navigator.clipboard.writeText(text)
      .then(() => showToast(`${sorted.length} prompt(s) copied`))
      .catch(() => showToast('Failed to copy'));
  };

  return (
    <div
      className="app-header flex items-center gap-2 px-3 py-2 shrink-0 z-10"
      style={{ minHeight: 48, position: 'relative' }}
    >
      {/* Back */}
      <HdrBtn
        onClick={handleBack}
        title="Back to projects"
        icon={
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
        }
      />

      {/* Divider */}
      <div className="header-divider" />

      {/* Project name */}
      {isEditing ? (
        <input
          ref={inputRef}
          value={editName}
          onChange={(e) => setEditName(e.target.value)}
          onBlur={commitEdit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitEdit();
            if (e.key === 'Escape') setIsEditing(false);
          }}
          style={{
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(249,115,22,0.45)',
            borderRadius: '8px',
            padding: '3px 9px',
            fontSize: '13px',
            fontWeight: 500,
            color: 'var(--color-text-primary)',
            outline: 'none',
            backdropFilter: 'blur(8px)',
            minWidth: 80,
            maxWidth: 200,
            transition: 'border-color 150ms ease',
          }}
        />
      ) : (
        <h2
          style={{
            fontSize: '13px',
            fontWeight: 600,
            color: 'rgba(226,228,240,0.85)',
            cursor: 'pointer',
            transition: 'color 150ms ease',
            userSelect: 'none',
            WebkitUserSelect: 'none',
            maxWidth: 180,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            flexShrink: 0,
            letterSpacing: '-0.01em',
          }}
          onDoubleClick={startEditing}
          onClick={handleTitleTap}
          onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = '#fff')}
          onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = 'rgba(226,228,240,0.85)')}
          title={IS_TOUCH ? 'Double-tap to rename' : 'Double-click to rename'}
        >
          {project.name}
        </h2>
      )}

      <TypeBadge type={project.type} size="xs" />
      <ImageCount fallbackCount={project.imageCount} />

      {/* Divider */}
      <div className="header-divider" />

      {/* Upload images */}
      <>
        <input
          ref={fileInputRef}
          id="board-image-upload"
          type="file"
          accept="image/*,video/*"
          multiple
          style={{ display: 'none' }}
          onChange={handleFileInput}
        />
        <label
          htmlFor="board-image-upload"
          title="Import images"
          className="spring-btn"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: IS_TOUCH ? '9px' : '5px 9px',
            borderRadius: '9px',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            color: 'rgba(255,255,255,0.45)',
            cursor: 'pointer',
            transition: 'all 160ms var(--spring-smooth)',
            flexShrink: 0,
            touchAction: 'manipulation',
            gap: 5,
            fontSize: '11px',
            fontWeight: 500,
            fontFamily: "'Inter', system-ui",
          }}
          onMouseEnter={(e) => {
            const el = e.currentTarget as HTMLElement;
            el.style.background = 'rgba(249,115,22,0.10)';
            el.style.borderColor = 'rgba(249,115,22,0.25)';
            el.style.color = '#f97316';
          }}
          onMouseLeave={(e) => {
            const el = e.currentTarget as HTMLElement;
            el.style.background = 'rgba(255,255,255,0.04)';
            el.style.borderColor = 'rgba(255,255,255,0.08)';
            el.style.color = 'rgba(255,255,255,0.45)';
          }}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          <span>Add Images</span>
        </label>
      </>

      {/* Scrollable action toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          flex: 1,
          overflowX: 'auto',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          minWidth: 0,
        }}
      >
        {/* Mode toggle */}
        <div className="mode-toggle" style={{ marginRight: 4 }}>
          <button
            className={`mode-toggle-btn ${boardMode === 'i2v' ? 'active-i2v' : 'inactive'}`}
            onClick={() => setBoardMode('i2v')}
            style={{ padding: IS_TOUCH ? '6px 14px' : '4px 11px' }}
          >
            I2V
          </button>
          <button
            className={`mode-toggle-btn ${boardMode === 'edit' ? 'active-edit' : 'inactive'}`}
            onClick={() => setBoardMode('edit')}
            style={{ padding: IS_TOUCH ? '6px 14px' : '4px 11px' }}
          >
            Edit
          </button>
        </div>

        <div className="header-divider" />

        {/* Shot panel */}
        <HdrBtn
          onClick={() => setShotPanelOpen(!isShotPanelOpen)}
          title="Shot sequence panel"
          active={isShotPanelOpen}
          label="Shots"
          icon={
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" />
              <line x1="8" y1="18" x2="21" y2="18" />
              <line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" />
              <line x1="3" y1="18" x2="3.01" y2="18" />
            </svg>
          }
        />

        {/* Search */}
        <HdrBtn
          onClick={() => setSearchOpen(!isSearchOpen)}
          title="Search (Cmd+F)"
          active={isSearchOpen}
          label="Search"
          icon={
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          }
        />

        {/* Note display mode */}
        <HdrBtn
          onClick={() => setNoteDisplayMode(noteDisplayMode === 'canvas' ? 'sidebar' : 'canvas')}
          title={`Switch notes to ${noteDisplayMode === 'canvas' ? 'sidebar' : 'canvas'} (N)`}
          active={noteDisplayMode === 'sidebar'}
          label={noteDisplayMode === 'sidebar' ? 'Sidebar' : 'Canvas'}
          icon={
            noteDisplayMode === 'sidebar' ? (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <line x1="15" y1="3" x2="15" y2="21" />
              </svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
            )
          }
        />

        {/* Quiet mode */}
        <HdrBtn
          onClick={() => { toggleQuietMode(); showToast(isQuietMode ? 'Quiet mode off' : 'Quiet mode on'); }}
          title={`${isQuietMode ? 'Exit' : 'Enter'} quiet mode (Q)`}
          active={isQuietMode}
          label={isQuietMode ? 'Show' : 'Quiet'}
          icon={
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              {isQuietMode && <line x1="1" y1="1" x2="23" y2="23" />}
              <circle cx="12" cy="12" r="3" />
            </svg>
          }
        />

        <div className="header-divider" />

        {/* Auto-arrange */}
        {hasNotes && (
          <HdrBtn
            onClick={handleAutoArrange}
            disabled={isArranging}
            title="Arrange all notes next to their images"
            label={isArranging ? 'Arranging…' : 'Arrange'}
            active={isArranging}
            icon={
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                style={{ animation: isArranging ? 'spin 0.8s linear infinite' : 'none' }}>
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
              </svg>
            }
          />
        )}

        {/* Auto layout */}
        {images.length > 1 && (
          <HdrBtn
            onClick={handleAutoLayout}
            disabled={isAutoLayouting}
            title="Auto-arrange images and notes in a grid"
            label="Layout"
            active={isAutoLayouting}
            icon={
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                style={{ animation: isAutoLayouting ? 'spin 0.8s linear infinite' : 'none' }}>
                <rect x="3" y="3" width="7" height="9" rx="1" />
                <rect x="14" y="3" width="7" height="5" rx="1" />
                <rect x="14" y="12" width="7" height="9" rx="1" />
                <rect x="3" y="16" width="7" height="5" rx="1" />
              </svg>
            }
          />
        )}

        {/* Copy prompts */}
        {promptNodes.length > 0 && (
          <HdrBtn
            onClick={handleCopyAllPrompts}
            title="Copy all generated prompts"
            label="Copy Prompts"
            active={false}
            icon={
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="9" y="9" width="13" height="13" rx="2" />
                <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
              </svg>
            }
          />
        )}

        {/* Auto name */}
        {images.length > 0 && (
          <HdrBtn
            onClick={handleAutoNameAll}
            disabled={isNamingAll}
            title="AI-name all unnamed images"
            label={isNamingAll ? 'Naming…' : 'Name All'}
            active={isNamingAll}
            icon={
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                style={{ animation: isNamingAll ? 'spin 0.8s linear infinite' : 'none' }}>
                <path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z" />
                <line x1="7" y1="7" x2="7.01" y2="7" />
              </svg>
            }
          />
        )}

        {/* Import notes */}
        <HdrBtn
          onClick={() => setShowImportNotes(true)}
          title="Import note categories from another project"
          label="Import"
          active={false}
          icon={
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
          }
        />

        <div className="header-divider" />

        {/* God Mode */}
        <button
          onClick={handleAddGodNode}
          title="Add God Mode node — injects rules into every prompt"
          className="spring-btn"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            padding: IS_TOUCH ? '8px 10px' : '4px 10px',
            borderRadius: '9px',
            fontSize: '11px',
            fontFamily: "'Inter', system-ui",
            fontWeight: 500,
            background: hasActiveGodNode ? 'rgba(251,191,36,0.13)' : 'rgba(255,255,255,0.04)',
            border: `1px solid ${hasActiveGodNode ? 'rgba(251,191,36,0.30)' : 'rgba(255,255,255,0.08)'}`,
            color: hasActiveGodNode ? '#fbbf24' : 'rgba(255,255,255,0.40)',
            cursor: 'pointer',
            transition: 'all 160ms var(--spring-smooth)',
            backdropFilter: 'blur(8px)',
            touchAction: 'manipulation',
            flexShrink: 0,
          }}
          onMouseEnter={(e) => {
            const el = e.currentTarget as HTMLElement;
            el.style.background = 'rgba(251,191,36,0.14)';
            el.style.borderColor = 'rgba(251,191,36,0.35)';
            el.style.color = '#fbbf24';
          }}
          onMouseLeave={(e) => {
            const el = e.currentTarget as HTMLElement;
            el.style.background = hasActiveGodNode ? 'rgba(251,191,36,0.13)' : 'rgba(255,255,255,0.04)';
            el.style.borderColor = hasActiveGodNode ? 'rgba(251,191,36,0.30)' : 'rgba(255,255,255,0.08)';
            el.style.color = hasActiveGodNode ? '#fbbf24' : 'rgba(255,255,255,0.40)';
          }}
        >
          <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
            <path d="M5 16L3 5l5.5 5L12 2l3.5 8L21 5l-2 11H5zm0 2h14v2H5v-2z" />
          </svg>
          <span>God Mode</span>
        </button>

        {/* Doc */}
        <button
          onClick={handleAddDocNode}
          title="Add document brief node (Ctrl+D)"
          className="spring-btn"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            padding: IS_TOUCH ? '8px 10px' : '4px 10px',
            borderRadius: '9px',
            fontSize: '11px',
            fontFamily: "'Inter', system-ui",
            fontWeight: 500,
            background: hasDocContent ? 'rgba(59,130,246,0.13)' : 'rgba(255,255,255,0.04)',
            border: `1px solid ${hasDocContent ? 'rgba(59,130,246,0.30)' : 'rgba(255,255,255,0.08)'}`,
            color: hasDocContent ? '#60a5fa' : 'rgba(255,255,255,0.40)',
            cursor: 'pointer',
            transition: 'all 160ms var(--spring-smooth)',
            backdropFilter: 'blur(8px)',
            touchAction: 'manipulation',
            flexShrink: 0,
          }}
          onMouseEnter={(e) => {
            const el = e.currentTarget as HTMLElement;
            el.style.background = 'rgba(59,130,246,0.14)';
            el.style.borderColor = 'rgba(59,130,246,0.35)';
            el.style.color = '#60a5fa';
          }}
          onMouseLeave={(e) => {
            const el = e.currentTarget as HTMLElement;
            el.style.background = hasDocContent ? 'rgba(59,130,246,0.13)' : 'rgba(255,255,255,0.04)';
            el.style.borderColor = hasDocContent ? 'rgba(59,130,246,0.30)' : 'rgba(255,255,255,0.08)';
            el.style.color = hasDocContent ? '#60a5fa' : 'rgba(255,255,255,0.40)';
          }}
        >
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" />
            <polyline points="10 9 9 9 8 9" />
          </svg>
          <span>Doc</span>
        </button>
      </div>

      {/* Right side: Collab + Settings */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
        <CollabBar />

        <button
          onClick={toggleSettings}
          title="Settings"
          className="spring-btn"
          style={{
            position: 'relative',
            padding: IS_TOUCH ? '8px' : '5px',
            borderRadius: '10px',
            background: hasApiKey ? 'rgba(249,115,22,0.10)' : 'rgba(255,255,255,0.04)',
            border: `1px solid ${hasApiKey ? 'rgba(249,115,22,0.25)' : 'rgba(255,255,255,0.08)'}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 160ms var(--spring-smooth)',
            touchAction: 'manipulation',
          }}
          onMouseEnter={(e) => {
            const el = e.currentTarget as HTMLElement;
            el.style.background = 'rgba(249,115,22,0.15)';
            el.style.borderColor = 'rgba(249,115,22,0.35)';
          }}
          onMouseLeave={(e) => {
            const el = e.currentTarget as HTMLElement;
            el.style.background = hasApiKey ? 'rgba(249,115,22,0.10)' : 'rgba(255,255,255,0.04)';
            el.style.borderColor = hasApiKey ? 'rgba(249,115,22,0.25)' : 'rgba(255,255,255,0.08)';
          }}
        >
          <svg
            width="15" height="15" viewBox="0 0 24 24" fill="none"
            stroke={hasApiKey ? '#f97316' : 'rgba(255,255,255,0.45)'}
            strokeWidth="2"
            style={{ transition: 'stroke 150ms ease' }}
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
          {hasApiKey && (
            <div style={{
              position: 'absolute', top: 3, right: 3,
              width: 5, height: 5, borderRadius: '50%',
              background: '#4ade80',
              boxShadow: '0 0 6px rgba(74,222,128,0.8)',
            }} />
          )}
        </button>
      </div>

      {showImportNotes && <ImportNotesModal onClose={() => setShowImportNotes(false)} />}
    </div>
  );
}

// Minimal icon-with-label header button
function HdrBtn({
  onClick,
  title,
  icon,
  label,
  active = false,
  disabled = false,
}: {
  onClick: () => void;
  title: string;
  icon: React.ReactNode;
  label?: string;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="spring-btn"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: label ? 5 : 0,
        padding: IS_TOUCH ? '8px 10px' : label ? '4px 10px' : '5px',
        borderRadius: '9px',
        fontSize: '11px',
        fontFamily: "'Inter', system-ui",
        fontWeight: 500,
        background: active ? 'rgba(249,115,22,0.13)' : 'rgba(255,255,255,0.04)',
        border: `1px solid ${active ? 'rgba(249,115,22,0.28)' : 'rgba(255,255,255,0.08)'}`,
        color: active ? '#f97316' : 'rgba(255,255,255,0.42)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.45 : 1,
        transition: 'all 160ms var(--spring-smooth)',
        backdropFilter: 'blur(8px)',
        touchAction: 'manipulation',
        flexShrink: 0,
        whiteSpace: 'nowrap',
      }}
      onMouseEnter={(e) => {
        if (disabled) return;
        const el = e.currentTarget as HTMLElement;
        el.style.background = 'rgba(249,115,22,0.10)';
        el.style.borderColor = 'rgba(249,115,22,0.28)';
        el.style.color = '#f97316';
      }}
      onMouseLeave={(e) => {
        if (disabled) return;
        const el = e.currentTarget as HTMLElement;
        el.style.background = active ? 'rgba(249,115,22,0.13)' : 'rgba(255,255,255,0.04)';
        el.style.borderColor = active ? 'rgba(249,115,22,0.28)' : 'rgba(255,255,255,0.08)';
        el.style.color = active ? '#f97316' : 'rgba(255,255,255,0.42)';
      }}
    >
      {icon}
      {label && <span>{label}</span>}
    </button>
  );
}
