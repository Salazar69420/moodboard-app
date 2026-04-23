import { useRef, useState } from 'react';
import type { BoardImage } from '../../types';
import { useImageStore } from '../../stores/useImageStore';
import { useBoardStore } from '../../stores/useBoardStore';
import { useUIStore } from '../../stores/useUIStore';
import { useBlobUrl } from '../../hooks/useBlobUrl';

interface CinemaGridViewProps {
    onClose: () => void;
    onFocusImage: (imageId: string) => void;
}

function ShotCard({
    image,
    index,
    isSelected,
    onSelect,
    onFocus,
    onReorder,
    dragOverId,
    onDragOver,
    onDragLeave,
}: {
    image: BoardImage;
    index: number;
    isSelected: boolean;
    onSelect: (id: string) => void;
    onFocus: (id: string) => void;
    onReorder: (fromId: string, toId: string) => void;
    dragOverId: string | null;
    onDragOver: (id: string) => void;
    onDragLeave: () => void;
}) {
    const blobUrl = useBlobUrl(image.blobId);
    const categoryNotes = useBoardStore((s) => s.categoryNotes);
    const cameraNote = categoryNotes.find(n => n.imageId === image.id && n.categoryId === 'camera');
    const isDragOver = dragOverId === image.id;

    const evalColor = image.evaluation === 'accepted' ? '#4ade80'
        : image.evaluation === 'rejected' ? '#f87171'
        : 'transparent';

    return (
        <div
            draggable
            onDragStart={e => { e.dataTransfer.setData('shotId', image.id); }}
            onDragOver={e => { e.preventDefault(); onDragOver(image.id); }}
            onDragLeave={onDragLeave}
            onDrop={e => {
                e.preventDefault();
                const fromId = e.dataTransfer.getData('shotId');
                if (fromId && fromId !== image.id) onReorder(fromId, image.id);
                onDragLeave();
            }}
            style={{
                flexShrink: 0,
                width: 140,
                cursor: 'pointer',
                transition: 'transform 0.12s ease, opacity 0.12s ease',
                opacity: isDragOver ? 0.5 : 1,
                transform: isDragOver ? 'scale(0.96)' : undefined,
            }}
        >
            {/* Shot number badge + thumbnail */}
            <div
                onClick={() => onSelect(image.id)}
                onDoubleClick={() => onFocus(image.id)}
                style={{
                    position: 'relative',
                    width: '100%',
                    aspectRatio: '16/9',
                    background: '#111',
                    borderRadius: 8,
                    overflow: 'hidden',
                    border: `2px solid ${isSelected ? '#f97316' : evalColor !== 'transparent' ? evalColor + '80' : 'rgba(255,255,255,0.08)'}`,
                    transition: 'border-color 0.12s ease',
                    boxShadow: isSelected ? '0 0 0 1px rgba(249,115,22,0.3)' : undefined,
                }}
            >
                {blobUrl && (
                    image.mediaType === 'video'
                        ? <video src={blobUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} muted />
                        : <img src={blobUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                )}

                {/* Cinematic aspect ratio letterbox overlay */}
                {image.cinematicAspectRatio && (
                    <CinematicOverlay ratio={image.cinematicAspectRatio} />
                )}

                {/* Shot index */}
                <div style={{
                    position: 'absolute', top: 4, left: 4,
                    background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)',
                    borderRadius: 4, padding: '1px 5px',
                    fontSize: 9, fontFamily: "'JetBrains Mono', monospace",
                    color: '#aaa', fontWeight: 600,
                }}>
                    #{index + 1}
                </div>

                {/* Eval dot */}
                {image.evaluation && (
                    <div style={{
                        position: 'absolute', top: 4, right: 4,
                        width: 7, height: 7, borderRadius: '50%',
                        background: evalColor,
                        boxShadow: `0 0 6px ${evalColor}`,
                    }} />
                )}

                {/* Video indicator */}
                {image.mediaType === 'video' && (
                    <div style={{
                        position: 'absolute', bottom: 4, right: 4,
                        background: 'rgba(0,0,0,0.7)', borderRadius: 3, padding: '1px 4px',
                        fontSize: 8, color: '#c084fc', fontFamily: "'JetBrains Mono', monospace",
                    }}>
                        VID
                    </div>
                )}

                {/* Generated video indicator */}
                {image.generatedVideoUrl && (
                    <div style={{
                        position: 'absolute', bottom: 4, left: 4,
                        background: 'rgba(168,85,247,0.8)', borderRadius: 3, padding: '1px 4px',
                        fontSize: 8, color: '#fff', fontFamily: "'JetBrains Mono', monospace",
                    }}>
                        +VID
                    </div>
                )}

                {/* Generating overlay */}
                {(image.isGenerating || image.isGeneratingVideo) && (
                    <div style={{
                        position: 'absolute', inset: 0,
                        background: 'rgba(0,0,0,0.6)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#c084fc" strokeWidth="2"
                            style={{ animation: 'spin 0.8s linear infinite' }}>
                            <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                        </svg>
                    </div>
                )}
            </div>

            {/* Shot info */}
            <div style={{ marginTop: 5, padding: '0 2px' }}>
                <div style={{
                    fontSize: 10, fontFamily: "'Inter', system-ui, sans-serif",
                    color: '#ccc', fontWeight: 500,
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>
                    {image.label || `Shot ${index + 1}`}
                </div>
                {cameraNote?.text?.trim() && (
                    <div style={{
                        fontSize: 9, fontFamily: "'Inter', system-ui, sans-serif",
                        color: '#4d6fa0', marginTop: 2,
                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>
                        📷 {cameraNote.text.slice(0, 50)}{cameraNote.text.length > 50 ? '…' : ''}
                    </div>
                )}
            </div>
        </div>
    );
}

function CinematicOverlay({ ratio }: { ratio: string }) {
    const numericRatio = ratio === '2.39:1' ? 2.39
        : ratio === '16:9' ? 16 / 9
        : ratio === '4:3' ? 4 / 3
        : ratio === '1:1' ? 1
        : ratio === '9:16' ? 9 / 16
        : 1.85;

    const containerRatio = 16 / 9;
    if (numericRatio >= containerRatio) return null;

    const barHeightPct = ((1 - numericRatio / containerRatio) / 2) * 100;
    return (
        <>
            <div style={{
                position: 'absolute', top: 0, left: 0, right: 0,
                height: `${barHeightPct}%`,
                background: 'rgba(0,0,0,0.75)',
            }} />
            <div style={{
                position: 'absolute', bottom: 0, left: 0, right: 0,
                height: `${barHeightPct}%`,
                background: 'rgba(0,0,0,0.75)',
            }} />
        </>
    );
}

export function CinemaGridView({ onClose, onFocusImage }: CinemaGridViewProps) {
    const images = useImageStore((s) => s.images);
    const reorderImages = useImageStore((s) => s.reorderImages);
    const selectedImageIds = useUIStore((s) => s.selectedImageIds);
    const selectImage = useUIStore((s) => s.selectImage);
    const [dragOverId, setDragOverId] = useState<string | null>(null);
    const scrollRef = useRef<HTMLDivElement>(null);

    const sorted = [...images].sort((a, b) => (a.shotOrder ?? 0) - (b.shotOrder ?? 0));

    const acceptedCount = images.filter(i => i.evaluation === 'accepted').length;
    const rejectedCount = images.filter(i => i.evaluation === 'rejected').length;
    const videoCount = images.filter(i => i.generatedVideoUrl || i.mediaType === 'video').length;

    const handleReorder = async (fromId: string, toId: string) => {
        const fromIdx = sorted.findIndex(i => i.id === fromId);
        const toIdx = sorted.findIndex(i => i.id === toId);
        if (fromIdx < 0 || toIdx < 0) return;
        const reordered = [...sorted];
        const [moved] = reordered.splice(fromIdx, 1);
        reordered.splice(toIdx, 0, moved);
        await reorderImages(reordered.map(i => i.id));
    };

    return (
        <div
            style={{
                position: 'fixed',
                bottom: 0,
                left: 0,
                right: 0,
                zIndex: 90,
                background: 'rgba(6,6,10,0.96)',
                backdropFilter: 'blur(20px)',
                borderTop: '1px solid rgba(255,255,255,0.07)',
                boxShadow: '0 -4px 24px rgba(0,0,0,0.6)',
                animation: 'slideUp 0.2s ease-out',
            }}
        >
            {/* Header bar */}
            <div style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '7px 16px',
                borderBottom: '1px solid rgba(255,255,255,0.05)',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#f97316" strokeWidth="2">
                        <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                        <polyline points="10 17 15 12 10 7" />
                        <line x1="15" y1="12" x2="3" y2="12" />
                    </svg>
                    <span style={{
                        fontSize: 11, fontFamily: "'Inter', system-ui, sans-serif",
                        fontWeight: 600, color: '#e5e5e5',
                    }}>
                        Cinema Grid
                    </span>
                    <span style={{
                        fontSize: 9, fontFamily: "'JetBrains Mono', monospace",
                        color: '#555', background: '#1a1a1a',
                        border: '1px solid #222', borderRadius: 4, padding: '1px 5px',
                    }}>
                        {sorted.length} shots
                    </span>
                </div>

                {/* Stats */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 4 }}>
                    {acceptedCount > 0 && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 10, color: '#4ade80', fontFamily: "'Inter', system-ui, sans-serif" }}>
                            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#4ade80', display: 'inline-block' }} />
                            {acceptedCount}
                        </div>
                    )}
                    {rejectedCount > 0 && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 10, color: '#f87171', fontFamily: "'Inter', system-ui, sans-serif" }}>
                            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#f87171', display: 'inline-block' }} />
                            {rejectedCount}
                        </div>
                    )}
                    {videoCount > 0 && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 10, color: '#c084fc', fontFamily: "'Inter', system-ui, sans-serif" }}>
                            <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M5 3l14 9-14 9V3z" />
                            </svg>
                            {videoCount} videos
                        </div>
                    )}
                </div>

                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 9, color: '#444', fontFamily: "'Inter', system-ui, sans-serif" }}>
                        Drag to reorder · Double-click to focus
                    </span>
                    <button
                        onClick={onClose}
                        style={{
                            background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)',
                            color: '#666', cursor: 'pointer', padding: '3px 8px',
                            borderRadius: 6, fontSize: 10, fontFamily: "'Inter', system-ui, sans-serif",
                            transition: 'all 0.12s ease',
                        }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#e5e5e5'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#666'; }}
                    >
                        ✕ Close
                    </button>
                </div>
            </div>

            {/* Scrollable filmstrip */}
            <div
                ref={scrollRef}
                style={{
                    display: 'flex',
                    gap: 10,
                    padding: '10px 16px 12px',
                    overflowX: 'auto',
                    scrollbarWidth: 'thin',
                    scrollbarColor: '#2a2a2a transparent',
                }}
            >
                {sorted.length === 0 ? (
                    <div style={{
                        width: '100%', textAlign: 'center', padding: '16px 0',
                        fontSize: 12, color: '#444', fontFamily: "'Inter', system-ui, sans-serif",
                    }}>
                        No shots yet — import images to get started
                    </div>
                ) : (
                    sorted.map((image, index) => (
                        <ShotCard
                            key={image.id}
                            image={image}
                            index={index}
                            isSelected={selectedImageIds.has(image.id)}
                            onSelect={id => selectImage(id)}
                            onFocus={onFocusImage}
                            onReorder={handleReorder}
                            dragOverId={dragOverId}
                            onDragOver={setDragOverId}
                            onDragLeave={() => setDragOverId(null)}
                        />
                    ))
                )}
            </div>
        </div>
    );
}
