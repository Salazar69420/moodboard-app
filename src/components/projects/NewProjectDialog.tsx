import { useState } from 'react';
import type { ProjectType } from '../../types';
import { useProjectStore } from '../../stores/useProjectStore';
import { useUIStore } from '../../stores/useUIStore';

const projectTypes: {
  value: ProjectType;
  label: string;
  description: string;
  activeClass: string;
}[] = [
  {
    value: 'mood-board',
    label: 'Mood Board',
    description: 'Visual references & aesthetics',
    activeClass: 'active-mood-board',
  },
  {
    value: 'storyboard',
    label: 'Storyboard',
    description: 'Shot-by-shot narrative',
    activeClass: 'active-storyboard',
  },
  {
    value: 'first-frames',
    label: 'First Frames',
    description: 'Opening scene composition',
    activeClass: 'active-first-frames',
  },
];

export function NewProjectDialog() {
  const [name, setName] = useState('');
  const [type, setType] = useState<ProjectType>('mood-board');
  const createProject = useProjectStore((s) => s.createProject);
  const setCurrentProject = useProjectStore((s) => s.setCurrentProject);
  const setCreatingProject = useUIStore((s) => s.setCreatingProject);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const project = await createProject(trimmed, type);
    setCurrentProject(project.id);
    setCreatingProject(false);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0,0,0,0.7)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
      }}
      onClick={() => setCreatingProject(false)}
    >
      <div
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: 460,
          margin: '0 16px',
          padding: '30px 32px',
          animation: 'modalSlideUp 320ms var(--spring-smooth)',
          zIndex: 1,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ marginBottom: 26 }}>
          <h2 style={{
            fontSize: 20,
            fontWeight: 700,
            color: 'var(--color-text-primary)',
            letterSpacing: '-0.02em',
            marginBottom: 4,
          }}>
            Create New Project
          </h2>
          <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
            Choose a name and project type to get started.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Project Name */}
          <div style={{ marginBottom: 22 }}>
            <label style={{
              display: 'block',
              fontSize: 11,
              fontWeight: 600,
              color: 'var(--color-text-secondary)',
              textTransform: 'uppercase',
              letterSpacing: '0.09em',
              marginBottom: 8,
              fontFamily: "'JetBrains Mono', monospace",
            }}>
              Project Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Short Film Lookbook..."
              autoFocus
              className="input-glass"
            />
          </div>

          {/* Project Type */}
          <div style={{ marginBottom: 28 }}>
            <label style={{
              display: 'block',
              fontSize: 11,
              fontWeight: 600,
              color: 'var(--color-text-secondary)',
              textTransform: 'uppercase',
              letterSpacing: '0.09em',
              marginBottom: 8,
              fontFamily: "'JetBrains Mono', monospace",
            }}>
              Project Type
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {projectTypes.map((pt) => (
                <button
                  key={pt.value}
                  type="button"
                  onClick={() => setType(pt.value)}
                  className={`type-btn ${type === pt.value ? pt.activeClass : ''}`}
                  style={{ display: 'flex', flexDirection: 'column', gap: 3 }}
                >
                  <span style={{ fontWeight: 600 }}>{pt.label}</span>
                  <span style={{
                    fontSize: 10,
                    opacity: 0.65,
                    lineHeight: 1.3,
                    fontWeight: 400,
                  }}>
                    {pt.description}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setCreatingProject(false)}
              style={{ padding: '10px 20px' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={!name.trim()}
              style={{ padding: '10px 24px' }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 5v14M5 12h14" />
              </svg>
              Create Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
