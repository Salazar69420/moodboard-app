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
    <div className="h-full flex flex-col" style={{ background: '#07080e' }}>
      <style>{`
        @keyframes gradientShift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .hero-glow {
          background: radial-gradient(ellipse 80% 60% at 50% -10%, rgba(249,115,22,0.08) 0%, transparent 60%),
                      radial-gradient(ellipse 60% 40% at 80% 50%, rgba(168,85,247,0.05) 0%, transparent 50%);
        }
      `}</style>

      {/* Header */}
      <div
        className="hero-glow"
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 24px',
          background: 'rgba(8,9,16,0.88)',
          backdropFilter: 'blur(24px) saturate(180%)',
          borderBottom: '1px solid rgba(255,255,255,0.055)',
          boxShadow: '0 1px 0 rgba(255,255,255,0.04)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {/* Cinema Studio logo mark */}
          <div style={{
            width: 36, height: 36, borderRadius: 10, flexShrink: 0,
            background: 'linear-gradient(135deg, rgba(249,115,22,0.2) 0%, rgba(168,85,247,0.15) 100%)',
            border: '1px solid rgba(249,115,22,0.25)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f97316" strokeWidth="2">
              <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"/>
              <line x1="7" y1="2" x2="7" y2="22"/>
              <line x1="17" y1="2" x2="17" y2="22"/>
              <line x1="2" y1="12" x2="22" y2="12"/>
              <line x1="2" y1="7" x2="7" y2="7"/>
              <line x1="2" y1="17" x2="7" y2="17"/>
              <line x1="17" y1="17" x2="22" y2="17"/>
              <line x1="17" y1="7" x2="22" y2="7"/>
            </svg>
          </div>

          <div>
            <div style={{
              fontSize: '15px', fontWeight: 700, color: '#e2e4f0',
              letterSpacing: '0.04em', fontFamily: "'JetBrains Mono', monospace",
              display: 'flex', alignItems: 'center', gap: 8,
            }}>
              MOODBOARD
              <span style={{
                fontSize: 9, fontFamily: "'JetBrains Mono', monospace",
                fontWeight: 600, color: '#f97316',
                background: 'rgba(249,115,22,0.12)', border: '1px solid rgba(249,115,22,0.25)',
                borderRadius: 4, padding: '1px 5px', letterSpacing: '0.06em',
              }}>STUDIO</span>
            </div>
            <p style={{ fontSize: '11px', color: '#555a70', marginTop: '2px', fontFamily: "'Inter', system-ui, sans-serif" }}>
              AI Video &amp; Image Generation Workspace
            </p>
          </div>
        </div>

        {/* Power badge row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10, padding: '4px 12px',
            background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)',
            borderRadius: 8, flexShrink: 0,
          }}>
            <span style={{ fontSize: 9, color: '#444', fontFamily: "'JetBrains Mono', monospace", letterSpacing: '0.06em', textTransform: 'uppercase' }}>Powered by</span>
            {[
              { label: 'Nano Banana 2', color: '#60a5fa' },
              { label: 'Seedance 2.0', color: '#34d399' },
            ].map(({ label, color }) => (
              <span key={label} style={{
                fontSize: 9, fontFamily: "'JetBrains Mono', monospace", fontWeight: 600,
                color, background: `${color}15`, border: `1px solid ${color}30`,
                borderRadius: 4, padding: '1px 5px',
              }}>{label}</span>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', marginLeft: 16 }}>
          <input type="file" accept=".json" ref={fileInputRef} style={{ display: 'none' }} onChange={handleImport} />
          <button
            onClick={() => fileInputRef.current?.click()}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '7px 14px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.09)',
              color: '#888', fontSize: '12px', fontWeight: 500,
              borderRadius: '9px', cursor: 'pointer', transition: 'all 0.15s ease',
              fontFamily: "'Inter', system-ui, sans-serif",
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.08)'; (e.currentTarget as HTMLElement).style.color = '#ccc'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)'; (e.currentTarget as HTMLElement).style.color = '#888'; }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
            Import
          </button>
          <button
            onClick={() => setCreatingProject(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '7px 16px',
              background: 'rgba(249,115,22,0.12)',
              border: '1px solid rgba(249,115,22,0.3)',
              color: '#f97316', fontSize: '12px', fontWeight: 600,
              borderRadius: '9px', cursor: 'pointer', transition: 'all 0.15s ease',
              fontFamily: "'Inter', system-ui, sans-serif",
              boxShadow: '0 0 16px rgba(249,115,22,0.08)',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(249,115,22,0.2)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 0 20px rgba(249,115,22,0.15)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(249,115,22,0.12)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 0 16px rgba(249,115,22,0.08)'; }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 5v14M5 12h14"/>
            </svg>
            New Project
          </button>
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '28px 24px' }}>
        {projects.length === 0 ? (
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', height: '100%', textAlign: 'center',
            gap: 0,
          }}>
            {/* Hero icon */}
            <div style={{
              width: 72, height: 72, borderRadius: 18, marginBottom: 20,
              background: 'linear-gradient(135deg, rgba(249,115,22,0.1) 0%, rgba(168,85,247,0.1) 100%)',
              border: '1px solid rgba(249,115,22,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#f97316" strokeWidth="1.5">
                <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"/>
                <line x1="7" y1="2" x2="7" y2="22"/>
                <line x1="17" y1="2" x2="17" y2="22"/>
                <line x1="2" y1="12" x2="22" y2="12"/>
              </svg>
            </div>

            <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#e2e4f0', marginBottom: '8px', fontFamily: "'Inter', system-ui, sans-serif" }}>
              Your AI Video Studio
            </h2>
            <p style={{ fontSize: '13px', color: '#555a70', marginBottom: '28px', maxWidth: 400, lineHeight: 1.6 }}>
              Build cinematic moodboards, generate images with Nano Banana 2,
              and produce videos with Seedance 2.0 — all in one workspace.
            </p>

            {/* Feature chips */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 28, maxWidth: 520 }}>
              {[
                { icon: '🎬', label: 'Cinema Grid View', color: '#f97316' },
                { icon: '🎥', label: 'I2V with Seedance 2.0', color: '#34d399' },
                { icon: '🖼️', label: 'Nano Banana 2 Images', color: '#60a5fa' },
                { icon: '📷', label: 'Cinematic Camera Presets', color: '#c084fc' },
                { icon: '✍️', label: 'AI Prompt Generator', color: '#f472b6' },
                { icon: '🔄', label: 'Real-time Collaboration', color: '#fbbf24' },
              ].map(({ icon, label, color }) => (
                <div key={label} style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '5px 12px', borderRadius: 8,
                  background: `${color}0d`, border: `1px solid ${color}22`,
                  fontSize: 11, color: `${color}cc`,
                  fontFamily: "'Inter', system-ui, sans-serif",
                }}>
                  <span style={{ fontSize: 12 }}>{icon}</span>
                  {label}
                </div>
              ))}
            </div>

            <button
              onClick={() => setCreatingProject(true)}
              style={{
                padding: '10px 24px',
                background: 'rgba(249,115,22,0.12)', border: '1px solid rgba(249,115,22,0.3)',
                color: '#f97316', fontSize: '13px', fontWeight: 600,
                borderRadius: '10px', cursor: 'pointer', transition: 'all 0.15s ease',
                fontFamily: "'Inter', system-ui, sans-serif",
                boxShadow: '0 0 20px rgba(249,115,22,0.1)',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(249,115,22,0.2)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 0 28px rgba(249,115,22,0.18)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(249,115,22,0.12)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 0 20px rgba(249,115,22,0.1)'; }}
            >
              Create your first project
            </button>
          </div>
        ) : (
          <>
            {/* Section header */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              marginBottom: 20,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{
                  fontSize: 12, fontFamily: "'JetBrains Mono', monospace",
                  color: '#555', letterSpacing: '0.08em', textTransform: 'uppercase',
                }}>
                  WORKSPACES
                </span>
                <div style={{
                  background: 'rgba(249,115,22,0.15)', border: '1px solid rgba(249,115,22,0.25)',
                  borderRadius: 5, padding: '1px 7px',
                  fontSize: 10, fontFamily: "'JetBrains Mono', monospace",
                  fontWeight: 700, color: '#f97316',
                }}>
                  {projects.length}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {projects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          </>
        )}
      </div>

      {isCreatingProject && <NewProjectDialog />}
    </div>
  );
}
