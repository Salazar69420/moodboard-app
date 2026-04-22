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
      showToast('Importing project…');
      await importProject(file);
      await loadProjects();
      showToast('Project imported');
    } catch (err) {
      console.error(err);
      showToast('Failed to import project');
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="h-full flex flex-col" style={{ background: 'var(--color-bg-primary)' }}>

      {/* ── Header ── */}
      <header className="app-header flex items-center justify-between px-6 py-4 shrink-0">
        <div className="flex flex-col gap-0.5">
          <h1
            className="text-gradient-brand"
            style={{
              fontSize: '15px',
              fontWeight: 700,
              letterSpacing: '0.10em',
              textTransform: 'uppercase',
              fontFamily: "'JetBrains Mono', monospace",
              lineHeight: 1,
            }}
          >
            AIM MEDIA
          </h1>
          <p style={{ fontSize: '11px', color: 'var(--color-text-secondary)', letterSpacing: '0.02em' }}>
            Mood Board · AI Video Director
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="file"
            accept=".json"
            ref={fileInputRef}
            style={{ display: 'none' }}
            onChange={handleImport}
          />
          <button
            className="btn-secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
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
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            New Project
          </button>
        </div>
      </header>

      {/* ── Content ── */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '28px 24px' }}>
        {projects.length === 0 ? (
          /* ── Empty state ── */
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
            }}
          >
            <div className="empty-state-card" style={{ maxWidth: 400 }}>
              {/* Icon */}
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: '18px',
                  background: 'rgba(249, 115, 22, 0.10)',
                  border: '1px solid rgba(249, 115, 22, 0.20)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 20px',
                  boxShadow: '0 0 32px rgba(249, 115, 22, 0.08)',
                }}
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#f97316" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="3" />
                  <path d="M12 8v8M8 12h8" />
                </svg>
              </div>

              <h2
                style={{
                  fontSize: '18px',
                  fontWeight: 600,
                  color: 'var(--color-text-primary)',
                  marginBottom: '8px',
                  letterSpacing: '-0.01em',
                }}
              >
                No projects yet
              </h2>
              <p
                style={{
                  fontSize: '13px',
                  color: 'var(--color-text-secondary)',
                  lineHeight: 1.6,
                  marginBottom: '24px',
                }}
              >
                Create a project to start building your visual story.
                <br />
                Organize images, craft prompts, and direct your AI generations.
              </p>

              <button
                className="btn-primary"
                style={{ margin: '0 auto' }}
                onClick={() => setCreatingProject(true)}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Create your first project
              </button>
            </div>
          </div>
        ) : (
          /* ── Project grid ── */
          <div>
            <p
              style={{
                fontSize: '11px',
                color: 'var(--color-text-secondary)',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                marginBottom: '16px',
                fontFamily: "'JetBrains Mono', monospace",
              }}
            >
              {projects.length} {projects.length === 1 ? 'Project' : 'Projects'}
            </p>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                gap: '14px',
              }}
            >
              {projects.map((project, i) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  index={i}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {isCreatingProject && <NewProjectDialog />}
    </div>
  );
}
