import { useState, useRef, useCallback } from 'react';
import { useBoardStore } from '../../stores/useBoardStore';
import type { VideoNode } from '../../types';

interface Props {
  node: VideoNode;
  zoomScale: number;
}

export function VideoNodeComponent({ node, zoomScale }: Props) {
  const updateVideoNode = useBoardStore((s) => s.updateVideoNode);
  const removeVideoNode = useBoardStore((s) => s.removeVideoNode);

  const [isDragging, setIsDragging] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, nx: 0, ny: 0 });
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, nx: node.x, ny: node.y };

    const onMove = (me: MouseEvent) => {
      const dx = (me.clientX - dragStart.current.x) / zoomScale;
      const dy = (me.clientY - dragStart.current.y) / zoomScale;
      updateVideoNode(node.id, {
        x: dragStart.current.nx + dx,
        y: dragStart.current.ny + dy,
      });
    };
    const onUp = () => {
      setIsDragging(false);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [node, zoomScale, updateVideoNode]);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const displayW = node.width;
  const aspectParts = node.aspectRatio.split(':').map(Number);
  const aspectRatio = aspectParts.length === 2 && aspectParts[1] !== 0
    ? aspectParts[0] / aspectParts[1]
    : 16 / 9;
  const displayH = Math.round(displayW / aspectRatio);

  return (
    <div
      style={{
        position: 'absolute',
        left: node.x,
        top: node.y,
        width: displayW,
        cursor: isDragging ? 'grabbing' : 'grab',
        userSelect: 'none',
      }}
      onMouseDown={handleMouseDown}
    >
      {/* Video container */}
      <div style={{
        width: displayW,
        height: displayH,
        borderRadius: 10,
        overflow: 'hidden',
        border: '1.5px solid rgba(239,68,68,0.3)',
        background: '#000',
        position: 'relative',
        boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
      }}>
        <video
          ref={videoRef}
          src={node.videoUrl}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          loop
          muted={false}
          onEnded={() => setIsPlaying(false)}
        />

        {/* Play overlay */}
        {!isPlaying && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(0,0,0,0.3)',
              cursor: 'pointer',
            }}
            onClick={togglePlay}
          >
            <div style={{
              width: 44,
              height: 44,
              borderRadius: '50%',
              background: 'rgba(0,0,0,0.6)',
              border: '2px solid rgba(255,255,255,0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="rgba(255,255,255,0.9)">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
          </div>
        )}

        {/* Stop button when playing */}
        {isPlaying && (
          <div
            style={{
              position: 'absolute',
              top: 8,
              right: 8,
              width: 28,
              height: 28,
              borderRadius: '50%',
              background: 'rgba(0,0,0,0.6)',
              border: '1px solid rgba(255,255,255,0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
            onClick={togglePlay}
          >
            <svg width="10" height="10" viewBox="0 0 24 24" fill="rgba(255,255,255,0.9)">
              <rect x="6" y="4" width="4" height="16" />
              <rect x="14" y="4" width="4" height="16" />
            </svg>
          </div>
        )}

        {/* Duration badge */}
        <div style={{
          position: 'absolute',
          bottom: 6,
          left: 6,
          background: 'rgba(0,0,0,0.7)',
          border: '1px solid rgba(255,255,255,0.15)',
          borderRadius: 6,
          padding: '2px 7px',
          fontSize: 10,
          fontFamily: "'JetBrains Mono', monospace",
          color: '#fca5a5',
        }}>
          {node.duration}s
        </div>

        {/* Seedance badge */}
        <div style={{
          position: 'absolute',
          bottom: 6,
          right: 6,
          background: 'rgba(239,68,68,0.2)',
          border: '1px solid rgba(239,68,68,0.3)',
          borderRadius: 6,
          padding: '2px 7px',
          fontSize: 9,
          fontFamily: "'JetBrains Mono', monospace",
          color: '#fca5a5',
          letterSpacing: '0.05em',
        }}>
          SEEDANCE
        </div>
      </div>

      {/* Bottom toolbar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 6,
        padding: '0 2px',
      }}>
        {/* Prompt snippet */}
        {node.prompt && (
          <div style={{
            fontSize: 10,
            fontFamily: "'Inter', system-ui, sans-serif",
            color: '#555',
            flex: 1,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            maxWidth: displayW - 60,
          }}>
            {node.prompt}
          </div>
        )}

        {/* Delete button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            removeVideoNode(node.id);
          }}
          style={{
            width: 20,
            height: 20,
            borderRadius: 5,
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.07)',
            color: '#555',
            fontSize: 10,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.1)';
            (e.currentTarget as HTMLElement).style.color = '#fca5a5';
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)';
            (e.currentTarget as HTMLElement).style.color = '#555';
          }}
        >
          ×
        </button>
      </div>
    </div>
  );
}
