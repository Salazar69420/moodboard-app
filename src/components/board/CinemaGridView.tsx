import { useState, useMemo } from 'react';
import { useImageStore } from '../../stores/useImageStore';
import { useUIStore } from '../../stores/useUIStore';
import { useBlobUrl } from '../../hooks/useBlobUrl';
import type { BoardImage } from '../../types';

const ASPECT_RATIOS = [
  { label: '16:9', value: 16 / 9, icon: '▬' },
  { label: '2.39:1', value: 2.39, icon: '▬▬' },
  { label: '4:3', value: 4 / 3, icon: '▭' },
  { label: '1:1', value: 1, icon: '⬛' },
  { label: '9:16', value: 9 / 16, icon: '▮' },
];

const GRID_SIZES = [
  { label: '2×2', cols: 2 },
  { label: '3×3', cols: 3 },
  { label: '4×4', cols: 4 },
];

interface CinemaCardProps {
  image: BoardImage;
  cellW: number;
  cellH: number;
  isSelected: boolean;
  onSelect: (id: string) => void;
  showVideoButton: boolean;
  onGenerateVideo: (image: BoardImage) => void;
}

function CinemaCard({ image, cellW, cellH, isSelected, onSelect, showVideoButton, onGenerateVideo }: CinemaCardProps) {
  const blobUrl = useBlobUrl(image.blobId);
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onClick={() => onSelect(image.id)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        width: cellW,
        height: cellH,
        borderRadius: 10,
        overflow: 'hidden',
        position: 'relative',
        cursor: 'pointer',
        border: isSelected
          ? '2px solid rgba(249,115,22,0.8)'
          : `2px solid ${hovered ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.06)'}`,
        background: '#0a0a0f',
        transition: 'border-color 0.15s ease',
        flexShrink: 0,
        boxShadow: isSelected ? '0 0 20px rgba(249,115,22,0.2)' : 'none',
      }}
    >
      {blobUrl && (
        <img
          src={blobUrl}
          alt={image.label || ''}
          draggable={false}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transition: 'transform 0.3s ease',
            transform: hovered ? 'scale(1.04)' : 'scale(1)',
          }}
        />
      )}

      {/* Overlay on hover */}
      {hovered && (
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 50%)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          padding: '8px 10px',
          gap: 4,
        }}>
          {image.label && (
            <div style={{
              fontSize: 10,
              fontFamily: "'Inter', system-ui, sans-serif",
              fontWeight: 500,
              color: 'rgba(255,255,255,0.9)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}>
              {image.label}
            </div>
          )}
          <div style={{ display: 'flex', gap: 4 }}>
            {isSelected && (
              <div style={{
                fontSize: 9,
                padding: '2px 6px',
                borderRadius: 20,
                background: 'rgba(249,115,22,0.8)',
                color: '#fff',
                fontFamily: "'JetBrains Mono', monospace",
                fontWeight: 600,
              }}>
                SELECTED
              </div>
            )}
            {showVideoButton && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onGenerateVideo(image);
                }}
                style={{
                  fontSize: 9,
                  padding: '2px 6px',
                  borderRadius: 20,
                  background: 'rgba(239,68,68,0.8)',
                  color: '#fff',
                  fontFamily: "'JetBrains Mono', monospace",
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                ▶ GEN VIDEO
              </button>
            )}
          </div>
        </div>
      )}

      {/* Shot order badge */}
      {image.shotOrder !== undefined && (
        <div style={{
          position: 'absolute',
          top: 6,
          left: 6,
          width: 20,
          height: 20,
          borderRadius: '50%',
          background: 'rgba(0,0,0,0.7)',
          border: '1px solid rgba(255,255,255,0.2)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 9,
          fontFamily: "'JetBrains Mono', monospace",
          color: '#aaa',
        }}>
          {image.shotOrder + 1}
        </div>
      )}

      {/* Eval badge */}
      {image.evaluation && (
        <div style={{
          position: 'absolute',
          top: 6,
          right: 6,
          width: 16,
          height: 16,
          borderRadius: '50%',
          background: image.evaluation === 'accepted' ? 'rgba(74,222,128,0.9)' : 'rgba(248,113,113,0.9)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 8,
          fontWeight: 800,
          color: '#fff',
        }}>
          {image.evaluation === 'accepted' ? '✓' : '✗'}
        </div>
      )}
    </div>
  );
}

interface Props {
  onClose: () => void;
  onGenerateVideo: (image: BoardImage) => void;
}

export function CinemaGridView({ onClose, onGenerateVideo }: Props) {
  const images = useImageStore((s) => s.images);
  const selectedImageIds = useUIStore((s) => s.selectedImageIds);
  const selectImage = useUIStore((s) => s.selectImage);
  const clearSelection = useUIStore((s) => s.clearSelection);

  const [cols, setCols] = useState(3);
  const [aspectRatioValue, setAspectRatioValue] = useState(16 / 9);
  const [selectedAR, setSelectedAR] = useState('16:9');
  const [filterEval, setFilterEval] = useState<'all' | 'accepted' | 'rejected' | 'unrated'>('all');

  const filteredImages = useMemo(() => {
    const sorted = [...images].sort((a, b) => (a.shotOrder ?? 0) - (b.shotOrder ?? 0));
    if (filterEval === 'all') return sorted;
    if (filterEval === 'accepted') return sorted.filter(i => i.evaluation === 'accepted');
    if (filterEval === 'rejected') return sorted.filter(i => i.evaluation === 'rejected');
    return sorted.filter(i => !i.evaluation);
  }, [images, filterEval]);

  // Cell dimensions: fixed container width, derive cell from cols + AR
  const containerW = Math.min(window.innerWidth - 80, 1200);
  const gap = 8;
  const cellW = Math.floor((containerW - gap * (cols - 1)) / cols);
  const cellH = Math.round(cellW / aspectRatioValue);

  const handleSelectCard = (id: string) => {
    if (selectedImageIds.has(id)) {
      // Deselect — rebuild set without this one
      clearSelection();
    } else {
      selectImage(id);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1500,
        background: 'rgba(4,4,8,0.97)',
        backdropFilter: 'blur(20px)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Top bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '14px 20px',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        background: 'rgba(8,8,14,0.9)',
        backdropFilter: 'blur(20px)',
        flexShrink: 0,
      }}>
        {/* Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginRight: 8 }}>
          <div style={{
            width: 26, height: 26, borderRadius: 8,
            background: 'linear-gradient(135deg, rgba(249,115,22,0.3), rgba(239,68,68,0.3))',
            border: '1px solid rgba(249,115,22,0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 13,
          }}>🎞</div>
          <span style={{
            fontSize: 13, fontWeight: 600, color: '#d0d0d0',
            fontFamily: "'Inter', system-ui, sans-serif",
          }}>
            Cinema Grid
          </span>
          <span style={{
            fontSize: 11, color: '#555',
            fontFamily: "'Inter', system-ui, sans-serif",
          }}>
            {filteredImages.length} {filteredImages.length === 1 ? 'frame' : 'frames'}
          </span>
        </div>

        {/* Grid size selector */}
        <div style={{ display: 'flex', gap: 4 }}>
          {GRID_SIZES.map(g => (
            <button
              key={g.cols}
              onClick={() => setCols(g.cols)}
              style={{
                padding: '4px 10px',
                borderRadius: 8,
                fontSize: 11,
                fontFamily: "'JetBrains Mono', monospace",
                background: cols === g.cols ? 'rgba(249,115,22,0.15)' : 'rgba(255,255,255,0.04)',
                border: `1px solid ${cols === g.cols ? 'rgba(249,115,22,0.4)' : 'rgba(255,255,255,0.08)'}`,
                color: cols === g.cols ? '#f97316' : '#666',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {g.label}
            </button>
          ))}
        </div>

        {/* Aspect ratio selector */}
        <div style={{ display: 'flex', gap: 4 }}>
          {ASPECT_RATIOS.map(ar => (
            <button
              key={ar.label}
              onClick={() => { setAspectRatioValue(ar.value); setSelectedAR(ar.label); }}
              style={{
                padding: '4px 10px',
                borderRadius: 8,
                fontSize: 11,
                fontFamily: "'JetBrains Mono', monospace",
                background: selectedAR === ar.label ? 'rgba(249,115,22,0.15)' : 'rgba(255,255,255,0.04)',
                border: `1px solid ${selectedAR === ar.label ? 'rgba(249,115,22,0.4)' : 'rgba(255,255,255,0.08)'}`,
                color: selectedAR === ar.label ? '#f97316' : '#666',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {ar.label}
            </button>
          ))}
        </div>

        {/* Filter */}
        <div style={{ display: 'flex', gap: 4, marginLeft: 'auto' }}>
          {(['all', 'accepted', 'rejected', 'unrated'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilterEval(f)}
              style={{
                padding: '4px 10px',
                borderRadius: 8,
                fontSize: 11,
                fontFamily: "'Inter', system-ui, sans-serif",
                background: filterEval === f ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.03)',
                border: `1px solid ${filterEval === f ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.06)'}`,
                color: filterEval === f ? '#e5e5e5' : '#555',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                textTransform: 'capitalize',
              }}
            >
              {f === 'unrated' ? 'Unrated' : f === 'all' ? 'All' : f === 'accepted' ? '✓ Accepted' : '✗ Rejected'}
            </button>
          ))}
        </div>

        {/* Close */}
        <button
          onClick={onClose}
          style={{
            padding: '5px 14px',
            borderRadius: 8,
            fontSize: 12,
            fontFamily: "'Inter', system-ui, sans-serif",
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.1)',
            color: '#888',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.1)';
            (e.currentTarget as HTMLElement).style.color = '#e5e5e5';
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.05)';
            (e.currentTarget as HTMLElement).style.color = '#888';
          }}
        >
          ← Back to Canvas
        </button>
      </div>

      {/* Grid */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: 20,
      }}>
        {filteredImages.length === 0 ? (
          <div style={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            color: '#444',
          }}>
            <div style={{ fontSize: 48 }}>🎞</div>
            <div style={{ fontSize: 14, fontFamily: "'Inter', system-ui, sans-serif" }}>
              No images to display
            </div>
            <div style={{ fontSize: 12, color: '#333', fontFamily: "'Inter', system-ui, sans-serif" }}>
              Import images to your board first
            </div>
          </div>
        ) : (
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap,
            width: containerW,
            margin: '0 auto',
          }}>
            {filteredImages.map(image => (
              <CinemaCard
                key={image.id}
                image={image}
                cellW={cellW}
                cellH={cellH}
                isSelected={selectedImageIds.has(image.id)}
                onSelect={handleSelectCard}
                showVideoButton={true}
                onGenerateVideo={onGenerateVideo}
              />
            ))}
          </div>
        )}
      </div>

      {/* Bottom bar — selected count */}
      {selectedImageIds.size > 0 && (
        <div style={{
          padding: '10px 20px',
          borderTop: '1px solid rgba(255,255,255,0.06)',
          background: 'rgba(249,115,22,0.08)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}>
          <div style={{
            fontSize: 12,
            fontFamily: "'Inter', system-ui, sans-serif",
            color: '#fb923c',
            fontWeight: 500,
          }}>
            {selectedImageIds.size} frame{selectedImageIds.size > 1 ? 's' : ''} selected
          </div>
          <button
            onClick={() => clearSelection()}
            style={{
              fontSize: 11,
              fontFamily: "'Inter', system-ui, sans-serif",
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 6,
              padding: '3px 10px',
              color: '#888',
              cursor: 'pointer',
            }}
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
}
