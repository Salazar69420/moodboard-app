import { useState } from 'react';
import type { Project } from '../../types';
import { useProjectStore } from '../../stores/useProjectStore';
import { useUIStore } from '../../stores/useUIStore';
import { useBlobUrl } from '../../hooks/useBlobUrl';
import { TypeBadge } from '../shared/TypeBadge';
import { ConfirmDialog } from '../shared/ConfirmDialog';
import { exportProject } from '../../utils/export-import';

export function ProjectCard({ project, index = 0 }: { project: Project; index?: number }) {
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
  const delay = Math.min(index * 50, 400);

  return (
    <>
      <div
        className="project-card"
        style={{ '--card-delay': `${delay}ms` } as React.CSSProperties}
        onClick={() => setCurrentProject(project.id)}
      >
        {/* ── Thumbnail ── */}
        <div
          style={{
            position: 'relative',
            aspectRatio: '16 / 9',
            overflow: 'hidden',
            background: 'rgba(8, 9, 16, 0.80)',
            borderRadius: '14px 14px 0 0',
          }}
        >
          {thumbnailUrl ? (
            <img
              src={thumbnailUrl}
              alt={project.name}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
                transition: 'transform 400ms var(--spring-smooth)',
              }}
              className="card-thumb-img"
              draggable={false}
            />
          ) : (
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'rgba(255,255,255,0.10)',
              }}
            >
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="M21 15l-5-5L5 21" />
              </svg>
            </div>
          )}

          {/* Hover overlay */}
          <div className="thumb-overlay" />
        </div>

        {/* ── Info ── */}
        <div style={{ padding: '11px 14px 13px' }}>
          <h3
            style={{
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--color-text-primary)',
              marginBottom: '7px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              letterSpacing: '-0.01em',
            }}
          >
            {project.name}
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <TypeBadge type={project.type} size="xs" />
            <span
              style={{
                fontSize: '10px',
                color: 'var(--color-text-secondary)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {project.imageCount} {project.imageCount === 1 ? 'img' : 'imgs'} · {timeAgo}
            </span>
          </div>
        </div>

        {/* ── Action buttons ── */}
        <div
          className="card-actions"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            className="card-action-btn export"
            title="Export project"
            onClick={async (e) => {
              e.stopPropagation();
              try {
                showToast('Exporting project…');
                await exportProject(project.id);
                showToast('Project exported');
              } catch (err) {
                console.error(err);
                showToast('Failed to export project');
              }
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
          </button>

          <button
            className="card-action-btn danger"
            title="Delete project"
            onClick={(e) => {
              e.stopPropagation();
              setShowDelete(true);
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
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
