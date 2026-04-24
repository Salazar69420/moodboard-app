import { useProjectStore } from '../../stores/useProjectStore';
import { useUIStore } from '../../stores/useUIStore';
import { ProjectCard } from './ProjectCard';
import { NewProjectDialog } from './NewProjectDialog';
import { importProject } from '../../utils/export-import';
import { useRef } from 'react';

export function ProjectListPage() {
  const projects = useProjectStore((s) => s.projects);
  const isCreatingProject = useUIStore((s) => s.isCreatingProject);
  const setCreatingProject = useUIStore((s) => s.setCreatingProject);
  const showToast = useUIStore((s) => s.showToast);
  const loadProjects = useProjectStore((s) => s.loadProjects);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      showToast('Importing project...');
      await importProject(file);
      await loadProjects();
      showToast('Project imported successfully');
    } catch (err) {
      console.error(err);
      showToast('Failed to import project');
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="h-full flex flex-col aurora-bg" style={{ position: 'relative', overflow: 'hidden' }}>

      {/* ── Header ── */}
      <header
        className="glass-toolbar"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 28px',
          flexShrink: 0,
          zIndex: 10,
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          borderRadius: 0,
        }}
      >
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="logo-mark">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
          </div>
          <div>
            <h1 style={{
              fontSize: 16,
              fontWeight: 700,
              color: 'var(--color-text-primary)',
              letterSpacing: '0.01em',
              lineHeight: 1.2,
            }}>
              AIM Moodboard
            </h1>
            <p style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 1, letterSpacing: '0.02em' }}>
              AI Video Generation Studio
            </p>
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <input
            type="file"
            accept=".json"
            ref={fileInputRef}
            style={{ display: 'none' }}
            onChange={handleImport}
          />
          <button
            className="btn-ghost"
            onClick={() => fileInputRef.current?.click()}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            Import
          </button>
          <button
            className="btn-primary"
            onClick={() => setCreatingProject(true)}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 5v14M5 12h14" />
            </svg>
            New Project
          </button>
        </div>
      </header>

      {/* ── Content ── */}
      <main style={{ flex: 1, overflowY: 'auto', padding: '32px 28px' }}>
        {projects.length === 0 ? (
          <EmptyState onCreateProject={() => setCreatingProject(true)} />
        ) : (
          <>
            {/* Section label */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 20,
            }}>
              <p style={{
                fontSize: 11,
                fontWeight: 600,
                color: 'var(--color-text-muted)',
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                fontFamily: "'JetBrains Mono', monospace",
              }}>
                {projects.length} {projects.length === 1 ? 'Project' : 'Projects'}
              </p>
            </div>

            <div
              className="stagger-children"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                gap: 16,
              }}
            >
              {projects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          </>
        )}
      </main>

      {isCreatingProject && <NewProjectDialog />}
    </div>
  );
}

function EmptyState({ onCreateProject }: { onCreateProject: () => void }) {
  return (
    <div
      className="liquid-enter"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: 'calc(100vh - 140px)',
        textAlign: 'center',
        padding: '0 24px',
      }}
    >
      {/* Icon */}
      <div style={{
        width: 72,
        height: 72,
        borderRadius: 22,
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.09)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
        backdropFilter: 'blur(10px)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08)',
      }}>
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="M21 15l-5-5L5 21" />
        </svg>
      </div>

      <h2 style={{
        fontSize: 20,
        fontWeight: 700,
        color: 'var(--color-text-primary)',
        marginBottom: 8,
        letterSpacing: '-0.01em',
      }}>
        No projects yet
      </h2>
      <p style={{
        fontSize: 14,
        color: 'var(--color-text-secondary)',
        marginBottom: 28,
        maxWidth: 320,
        lineHeight: 1.6,
      }}>
        Create your first project to start organizing your AI video generations and mood boards.
      </p>
      <button
        className="btn-primary"
        onClick={onCreateProject}
        style={{ padding: '12px 28px', fontSize: 15 }}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M12 5v14M5 12h14" />
        </svg>
        Create First Project
      </button>
    </div>
  );
}
