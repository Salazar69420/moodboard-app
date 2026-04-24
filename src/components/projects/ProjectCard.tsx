import { useState } from 'react';
import type { Project } from '../../types';
import { useProjectStore } from '../../stores/useProjectStore';
import { useUIStore } from '../../stores/useUIStore';
import { useBlobUrl } from '../../hooks/useBlobUrl';
import { TypeBadge } from '../shared/TypeBadge';
import { ConfirmDialog } from '../shared/ConfirmDialog';
import { exportProject } from '../../utils/export-import';

export function ProjectCard({ project }: { project: Project }) {
  const [showDelete, setShowDelete] = useState(false);
  const setCurrentProject = useProjectStore((s) => s.setCurrentProject);
  const deleteProject = useProjectStore((s) => s.deleteProject);
  const showToast = useUIStore((s) => s.showToast);
  const thumbnailUrl = useBlobUrl(project.thumbnailBlobId);

  const handleDelete = async () => {
    await deleteProject(project.id);
    showToast('Project deleted');
    setShowDelete(false);
  };

  const timeAgo = getTimeAgo(project.updatedAt);

  return (
    <>
      <div
        className="glass-card group"
        style={{ cursor: 'pointer' }}
        onClick={() => setCurrentProject(project.id)}
      >
        {/* ── Thumbnail ── */}
        <div style={{
          aspectRatio: '16 / 9',
          position: 'relative',
          overflow: 'hidden',
          borderRadius: '15px 15px 0 0',
          background: 'rgba(0,0,0,0.25)',
        }}>
          {thumbnailUrl ? (
            <img
              src={thumbnailUrl}
              alt={project.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              draggable={false}
            />
          ) : (
            <div style={{
              width: '100%', height: '100%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'radial-gradient(ellipse at center, rgba(255,255,255,0.04) 0%, transparent 70%)',
            }}>
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="M21 15l-5-5L5 21" />
              </svg>
            </div>
          )}

          {/* Gradient fade to card bottom */}
          <div style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(to bottom, transparent 50%, rgba(5,6,13,0.55) 100%)',
            pointerEvents: 'none',
          }} />

          {/* Action buttons — appear on hover */}
          <div
            className="absolute top-2 right-2 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ gap: 6 }}
          >
            <button
              onClick={async (e) => {
                e.stopPropagation();
                try {
                  showToast('Exporting project...');
                  await exportProject(project.id);
                  showToast('Project exported');
                } catch (err) {
                  console.error(err);
                  showToast('Failed to export');
                }
              }}
              title="Export Project"
              style={{
                width: 30, height: 30,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                borderRadius: 8,
                background: 'rgba(0,0,0,0.65)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(255,255,255,0.12)',
                color: 'rgba(255,255,255,0.6)',
                cursor: 'pointer',
                transition: 'all 130ms ease',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.background = 'rgba(59,130,246,0.4)';
                (e.currentTarget as HTMLElement).style.color = '#93c5fd';
                (e.currentTarget as HTMLElement).style.borderColor = 'rgba(59,130,246,0.5)';
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.background = 'rgba(0,0,0,0.65)';
                (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.6)';
                (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.12)';
              }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
            </button>

            <button
              onClick={(e) => { e.stopPropagation(); setShowDelete(true); }}
              title="Delete Project"
              style={{
                width: 30, height: 30,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                borderRadius: 8,
                background: 'rgba(0,0,0,0.65)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(255,255,255,0.12)',
                color: 'rgba(255,255,255,0.6)',
                cursor: 'pointer',
                transition: 'all 130ms ease',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.4)';
                (e.currentTarget as HTMLElement).style.color = '#fca5a5';
                (e.currentTarget as HTMLElement).style.borderColor = 'rgba(239,68,68,0.5)';
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.background = 'rgba(0,0,0,0.65)';
                (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.6)';
                (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.12)';
              }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* ── Info ── */}
        <div style={{ padding: '12px 14px 13px' }}>
          <h3 style={{
            fontSize: 14,
            fontWeight: 600,
            color: 'var(--color-text-primary)',
            marginBottom: 8,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            letterSpacing: '-0.01em',
            lineHeight: 1.3,
          }}>
            {project.name}
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <TypeBadge type={project.type} size="xs" />
            <span style={{ fontSize: 11, color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
              {project.imageCount} {project.imageCount === 1 ? 'image' : 'images'} · {timeAgo}
            </span>
          </div>
        </div>
      </div>

      {showDelete && (
        <ConfirmDialog
          title="Delete Project"
          message={`Delete "${project.name}" and all its images? This cannot be undone.`}
          onConfirm={handleDelete}
          onCancel={() => setShowDelete(false)}
        />
      )}
    </>
  );
}

function getTimeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
}
