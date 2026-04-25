import { useState, useCallback, useRef } from 'react';
import type { BoardImage } from '../../types';
import { useBlobUrl } from '../../hooks/useBlobUrl';
import { useUIStore } from '../../stores/useUIStore';
import { useBoardStore } from '../../stores/useBoardStore';

interface CinemaGridViewProps {
    images: BoardImage[];
    onClose: () => void;
}

type SortMode = 'sequence' | 'created' | 'label' | 'type';
type FilterMode = 'all' | 'images' | 'videos' | 'generating';

function CinemaCard({ image, index, onSelect }: { image: BoardImage; index: number; onSelect: (id: string) => void }) {
    const blobUrl = useBlobUrl(image.blobId);
    const promptNodes = useBoardStore((s) => s.promptNodes);
    const [videoPlaying, setVideoPlaying] = useState(false);
    const [hovered, setHovered] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);

    const isVideo = image.mediaType === 'video';
    const isGenerating = !!image.isGenerating;

    // Find the most recent prompt for this image
    const prompt = promptNodes
        .filter(p => p.imageId === image.id)
        .sort((a, b) => b.createdAt - a.createdAt)[0];

    const handleVideoToggle = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        if (!videoRef.current) return;
        if (videoPlaying) {
            videoRef.current.pause();
            setVideoPlaying(false);
        } else {
            videoRef.current.play().catch(() => {});
            setVideoPlaying(true);
        }
    }, [videoPlaying]);

    const evalColor = image.evaluation === 'accepted' ? '#4ade80' : image.evaluation === 'rejected' ? '#f87171' : null;

    return (
        <div
            onClick={() => onSelect(image.id)}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
                position: 'relative',
                borderRadius: 12,
                overflow: 'hidden',
                background: '#0d0d12',
                border: `1px solid ${hovered ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.05)'}`,
                cursor: 'pointer',
                transition: 'border-color 0.2s ease, transform 0.15s ease, box-shadow 0.2s ease',
                transform: hovered ? 'translateY(-2px)' : 'none',
                boxShadow: hovered ? '0 8px 32px rgba(0,0,0,0.6)' : '0 2px 12px rgba(0,0,0,0.4)',
                aspectRatio: isVideo ? '16/9' : undefined,
                minHeight: 160,
            }}
        >
            {/* Scene number badge */}
            <div style={{
                position: 'absolute', top: 8, left: 8, zIndex: 10,
                background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 6, padding: '2px 7px',
                fontSize: 10, fontFamily: "'JetBrains Mono', monospace",
                fontWeight: 700, color: 'rgba(255,255,255,0.7)',
                letterSpacing: '0.05em',
            }}>
                {String(index + 1).padStart(2, '0')}
            </div>

            {/* Media type badge */}
            {isVideo && (
                <div style={{
                    position: 'absolute', top: 8, right: 8, zIndex: 10,
                    background: 'rgba(16,185,129,0.2)', backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(16,185,129,0.35)',
                    borderRadius: 6, padding: '2px 7px',
                    fontSize: 9, fontFamily: "'JetBrains Mono', monospace",
                    fontWeight: 600, color: '#34d399', display: 'flex', alignItems: 'center', gap: 4,
                }}>
                    <svg width="8" height="8" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                    {image.duration ? `${image.duration}s` : 'VIDEO'}
                </div>
            )}

            {/* Eval badge */}
            {evalColor && (
                <div style={{
                    position: 'absolute', top: isVideo ? 8 : 8, right: isVideo ? 70 : 8, zIndex: 10,
                    width: 20, height: 20, borderRadius: '50%',
                    background: `${evalColor}22`, border: `1.5px solid ${evalColor}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 10, fontWeight: 800, color: evalColor,
                }}>
                    {image.evaluation === 'accepted' ? '✓' : '✗'}
                </div>
            )}

            {/* Image / Video content */}
            {isGenerating ? (
                <div style={{
                    width: '100%', height: 180,
                    background: 'linear-gradient(135deg, #0d0d12 25%, #1a1a2e 50%, #0d0d12 75%)',
                    backgroundSize: '200% 200%',
                    animation: 'cinemaShimmer 1.8s ease-in-out infinite',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 8,
                }}>
                    <div style={{
                        width: 32, height: 32, border: '2px solid rgba(249,115,22,0.2)',
                        borderTopColor: '#f97316', borderRadius: '50%', animation: 'spin 0.8s linear infinite',
                    }} />
                    <span style={{ fontSize: 10, fontFamily: "'JetBrains Mono', monospace", color: 'rgba(249,115,22,0.6)', letterSpacing: '0.08em' }}>
                        GENERATING
                    </span>
                </div>
            ) : isVideo && blobUrl ? (
                <video
                    ref={videoRef}
                    src={blobUrl}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    muted
                    loop
                    playsInline
                    onEnded={() => setVideoPlaying(false)}
                />
            ) : blobUrl ? (
                <img
                    src={blobUrl}
                    alt={image.label || `Scene ${index + 1}`}
                    style={{
                        width: '100%', height: '100%', objectFit: 'cover', display: 'block',
                        minHeight: 160, maxHeight: 260,
                    }}
                />
            ) : (
                <div style={{ width: '100%', height: 160, background: '#111' }} />
            )}

            {/* Hover overlay */}
            <div style={{
                position: 'absolute', inset: 0,
                background: hovered ? 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.3) 40%, transparent 70%)' : 'linear-gradient(to top, rgba(0,0,0,0.5) 0%, transparent 50%)',
                transition: 'background 0.2s ease',
                pointerEvents: 'none',
            }} />

            {/* Video play button */}
            {isVideo && !isGenerating && blobUrl && (
                <button
                    onClick={handleVideoToggle}
                    style={{
                        position: 'absolute', top: '50%', left: '50%',
                        transform: 'translate(-50%, -50%)',
                        width: 44, height: 44, borderRadius: '50%',
                        background: videoPlaying ? 'rgba(0,0,0,0.6)' : 'rgba(16,185,129,0.85)',
                        border: `1.5px solid ${videoPlaying ? 'rgba(255,255,255,0.3)' : 'rgba(16,185,129,1)'}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: 'pointer', transition: 'all 0.15s ease', backdropFilter: 'blur(8px)',
                        opacity: hovered || videoPlaying ? 1 : 0.5,
                        zIndex: 5,
                    }}
                >
                    {videoPlaying ? (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="white"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
                    ) : (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="white" style={{ marginLeft: 2 }}><polygon points="5 3 19 12 5 21 5 3"/></svg>
                    )}
                </button>
            )}

            {/* Label + prompt preview */}
            <div style={{
                position: 'absolute', bottom: 0, left: 0, right: 0, padding: '8px 10px',
                pointerEvents: 'none',
                opacity: hovered ? 1 : 0.85, transition: 'opacity 0.2s ease',
            }}>
                {image.label && (
                    <div style={{
                        fontSize: 11, fontFamily: "'Inter', system-ui, sans-serif", fontWeight: 600,
                        color: '#fff', marginBottom: prompt ? 2 : 0,
                        textShadow: '0 1px 4px rgba(0,0,0,0.8)',
                        overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis',
                    }}>
                        {image.label}
                    </div>
                )}
                {prompt && hovered && (
                    <div style={{
                        fontSize: 9, fontFamily: "'Inter', system-ui, sans-serif",
                        color: 'rgba(255,255,255,0.55)',
                        overflow: 'hidden', display: '-webkit-box',
                        WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                        lineHeight: 1.4,
                    }}>
                        {prompt.text.slice(0, 100)}{prompt.text.length > 100 ? '…' : ''}
                    </div>
                )}
            </div>
        </div>
    );
}

export function CinemaGridView({ images, onClose }: CinemaGridViewProps) {
    const [sortMode, setSortMode] = useState<SortMode>('sequence');
    const [filterMode, setFilterMode] = useState<FilterMode>('all');
    const [columns, setColumns] = useState<3 | 4 | 5>(4);

    const handleSelect = useCallback((id: string) => {
        // Focus the image on the canvas and close the grid
        useUIStore.getState().setFocusedImage(id);
        onClose();
    }, [onClose]);

    const sorted = [...images].sort((a, b) => {
        switch (sortMode) {
            case 'sequence': return (a.shotOrder ?? 0) - (b.shotOrder ?? 0);
            case 'created': return b.createdAt - a.createdAt;
            case 'label': return (a.label || '').localeCompare(b.label || '');
            case 'type': {
                const ta = a.mediaType === 'video' ? 1 : 0;
                const tb = b.mediaType === 'video' ? 1 : 0;
                return tb - ta;
            }
        }
    });

    const filtered = sorted.filter(img => {
        switch (filterMode) {
            case 'images': return img.mediaType !== 'video' && !img.isGenerating;
            case 'videos': return img.mediaType === 'video';
            case 'generating': return !!img.isGenerating;
            default: return true;
        }
    });

    const videoCount = images.filter(i => i.mediaType === 'video').length;
    const generatingCount = images.filter(i => i.isGenerating).length;
    const imageCount = images.filter(i => i.mediaType !== 'video' && !i.isGenerating).length;

    return (
        <div
            style={{
                position: 'fixed', inset: 0, zIndex: 500,
                background: 'rgba(0,0,0,0.95)', backdropFilter: 'blur(20px) saturate(150%)',
                display: 'flex', flexDirection: 'column',
                animation: 'fadeIn 0.2s ease-out',
            }}
        >
            <style>{`
                @keyframes cinemaShimmer {
                    0% { background-position: 200% 0; }
                    100% { background-position: -200% 0; }
                }
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
            `}</style>

            {/* Cinema Header */}
            <div style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px',
                borderBottom: '1px solid rgba(255,255,255,0.06)',
                background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(20px)', flexShrink: 0,
            }}>
                {/* Logo mark */}
                <div style={{
                    width: 28, height: 28, borderRadius: 7,
                    background: 'linear-gradient(135deg, rgba(249,115,22,0.3), rgba(168,85,247,0.3))',
                    border: '1px solid rgba(249,115,22,0.3)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f97316" strokeWidth="2">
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
                        fontSize: 13, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace",
                        color: '#e5e5e5', letterSpacing: '0.04em',
                    }}>
                        CINEMA GRID
                    </div>
                    <div style={{ fontSize: 10, fontFamily: "'Inter', system-ui, sans-serif", color: '#555', marginTop: 1 }}>
                        {images.length} assets · {videoCount} videos · {imageCount} images{generatingCount > 0 ? ` · ${generatingCount} generating` : ''}
                    </div>
                </div>

                <div style={{ flex: 1 }} />

                {/* Filter tabs */}
                <div style={{
                    display: 'flex', gap: 2, background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '3px',
                }}>
                    {(['all', 'images', 'videos', 'generating'] as FilterMode[]).map(f => (
                        <button key={f}
                            onClick={() => setFilterMode(f)}
                            style={{
                                padding: '4px 10px', borderRadius: 6, border: 'none',
                                background: filterMode === f ? 'rgba(255,255,255,0.08)' : 'transparent',
                                color: filterMode === f ? '#e5e5e5' : '#666',
                                fontSize: 11, fontFamily: "'JetBrains Mono', monospace",
                                cursor: 'pointer', transition: 'all 0.12s ease', textTransform: 'capitalize',
                            }}
                        >{f}</button>
                    ))}
                </div>

                {/* Sort */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 10, color: '#555', fontFamily: "'JetBrains Mono', monospace" }}>SORT</span>
                    <select
                        value={sortMode}
                        onChange={e => setSortMode(e.target.value as SortMode)}
                        style={{
                            background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
                            borderRadius: 6, color: '#aaa', fontSize: 11,
                            fontFamily: "'JetBrains Mono', monospace", padding: '4px 8px', cursor: 'pointer',
                            outline: 'none',
                        }}
                    >
                        <option value="sequence">Sequence</option>
                        <option value="created">Newest</option>
                        <option value="label">Label</option>
                        <option value="type">Type</option>
                    </select>
                </div>

                {/* Column selector */}
                <div style={{ display: 'flex', gap: 2, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '3px' }}>
                    {([3, 4, 5] as const).map(c => (
                        <button key={c} onClick={() => setColumns(c)} style={{
                            width: 28, height: 26, borderRadius: 5, border: 'none',
                            background: columns === c ? 'rgba(249,115,22,0.15)' : 'transparent',
                            color: columns === c ? '#f97316' : '#555',
                            fontSize: 11, fontFamily: "'JetBrains Mono', monospace",
                            cursor: 'pointer', transition: 'all 0.12s ease',
                        }}>{c}</button>
                    ))}
                </div>

                {/* Close */}
                <button
                    onClick={onClose}
                    title="Close Cinema Grid (G)"
                    style={{
                        width: 32, height: 32, borderRadius: 8,
                        background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: 'pointer', color: '#666', transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.08)'; (e.currentTarget as HTMLElement).style.color = '#ddd'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)'; (e.currentTarget as HTMLElement).style.color = '#666'; }}
                >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                </button>
            </div>

            {/* Film strip accent bar */}
            <div style={{
                height: 3, flexShrink: 0,
                background: 'linear-gradient(90deg, transparent 0%, rgba(249,115,22,0.4) 20%, rgba(168,85,247,0.4) 50%, rgba(16,185,129,0.4) 80%, transparent 100%)',
            }} />

            {/* Grid */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
                {filtered.length === 0 ? (
                    <div style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        height: '60%', flexDirection: 'column', gap: 12,
                    }}>
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="1.5">
                            <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"/>
                            <line x1="7" y1="2" x2="7" y2="22"/>
                            <line x1="17" y1="2" x2="17" y2="22"/>
                            <line x1="2" y1="12" x2="22" y2="12"/>
                        </svg>
                        <span style={{ fontSize: 13, color: '#444', fontFamily: "'Inter', system-ui, sans-serif" }}>
                            No assets match this filter
                        </span>
                    </div>
                ) : (
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: `repeat(${columns}, 1fr)`,
                        gap: 12,
                    }}>
                        {filtered.map((image) => (
                            <CinemaCard
                                key={image.id}
                                image={image}
                                index={sorted.indexOf(image)}
                                onSelect={handleSelect}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* Film strip footer */}
            <div style={{
                height: 24, flexShrink: 0,
                borderTop: '1px solid rgba(255,255,255,0.05)',
                background: 'rgba(0,0,0,0.6)',
                display: 'flex', alignItems: 'center', gap: 8, padding: '0 16px',
                overflow: 'hidden',
            }}>
                {/* Film sprocket holes pattern */}
                {Array.from({ length: 30 }).map((_, i) => (
                    <div key={i} style={{
                        width: 14, height: 10, borderRadius: 2, flexShrink: 0,
                        border: '1px solid rgba(255,255,255,0.06)',
                        background: 'rgba(255,255,255,0.02)',
                    }} />
                ))}
            </div>
        </div>
    );
}
