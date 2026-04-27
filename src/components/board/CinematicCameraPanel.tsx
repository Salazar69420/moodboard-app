import { useState } from 'react';
import type { BoardImage } from '../../types';
import { useBoardStore } from '../../stores/useBoardStore';
import { useImageStore } from '../../stores/useImageStore';
import { useProjectStore } from '../../stores/useProjectStore';
import { useUIStore } from '../../stores/useUIStore';

interface CinematicCameraPanelProps {
    image: BoardImage;
    onClose: () => void;
}

const CAMERA_MOVEMENTS = [
    {
        group: 'Push / Pull',
        items: [
            { id: 'push-in', label: 'Push In', icon: '→', desc: 'Camera moves forward', prompt: 'Slow cinematic push in, camera steadily moves forward toward subject, rack focus, intimate reveal' },
            { id: 'pull-out', label: 'Pull Out', icon: '←', desc: 'Camera pulls back', prompt: 'Cinematic pull out, camera slowly retreats revealing the full scene, context established' },
            { id: 'zoom-in', label: 'Zoom In', icon: '🔍', desc: 'Lens zooms in', prompt: 'Smooth zoom in, lens compression effect, subject fills frame, dramatic intensity' },
            { id: 'zoom-out', label: 'Zoom Out', icon: '🔭', desc: 'Lens zooms out', prompt: 'Smooth zoom out, lens expands view, subject shrinks in frame, world revealed' },
        ],
    },
    {
        group: 'Orbit / Arc',
        items: [
            { id: 'orbit-left', label: 'Orbit Left', icon: '↺', desc: 'Arc around left', prompt: 'Smooth orbital arc movement to the left around subject, 90° sweep, cinematic revolution' },
            { id: 'orbit-right', label: 'Orbit Right', icon: '↻', desc: 'Arc around right', prompt: 'Smooth orbital arc movement to the right around subject, 90° sweep, cinematic revolution' },
            { id: 'orbit-top', label: 'Orbit Top', icon: '↑↻', desc: 'Rising orbit', prompt: 'Orbital camera move rising upward and around subject, crane-orbit hybrid, dramatic reveal from above' },
            { id: 'orbit-low', label: 'Low Orbit', icon: '↓↺', desc: 'Low-angle orbit', prompt: 'Low angle orbital movement, camera sweeps around subject close to ground level, heroic perspective' },
        ],
    },
    {
        group: 'Pan / Tilt',
        items: [
            { id: 'pan-left', label: 'Pan Left', icon: '⟵', desc: 'Pivot left', prompt: 'Smooth slow pan left, camera pivots on axis revealing environment to the left' },
            { id: 'pan-right', label: 'Pan Right', icon: '⟶', desc: 'Pivot right', prompt: 'Smooth slow pan right, camera pivots on axis revealing environment to the right' },
            { id: 'tilt-up', label: 'Tilt Up', icon: '↑', desc: 'Tilts upward', prompt: 'Slow tilt upward, camera angle rises from subject to sky, majestic reveal' },
            { id: 'tilt-down', label: 'Tilt Down', icon: '↓', desc: 'Tilts downward', prompt: 'Slow tilt downward, camera angle descends from wide to detail, intimate close examination' },
        ],
    },
    {
        group: 'Crane / Jib',
        items: [
            { id: 'crane-up', label: 'Crane Up', icon: '⬆', desc: 'Rises vertically', prompt: 'Crane shot rising straight up, camera ascends vertically, epic bird\'s eye view revealed' },
            { id: 'crane-down', label: 'Crane Down', icon: '⬇', desc: 'Descends vertically', prompt: 'Crane shot descending, camera drops down to subject level, ground-level grounding shot' },
            { id: 'jib-swoop', label: 'Jib Swoop', icon: '↗', desc: 'Arc swoop up', prompt: 'Jib arm swoop, camera arcs from low to high in smooth fluid curve, dramatic overhead reveal' },
        ],
    },
    {
        group: 'Tracking',
        items: [
            { id: 'tracking-forward', label: 'Track Forward', icon: '▶', desc: 'Follows subject', prompt: 'Tracking shot moving forward parallel to subject, steadicam smooth follow, immersive movement' },
            { id: 'dolly-left', label: 'Dolly Left', icon: '⟵', desc: 'Slides left', prompt: 'Dolly slide to the left, camera travels laterally, parallax effect, depth revealed' },
            { id: 'dolly-right', label: 'Dolly Right', icon: '⟶', desc: 'Slides right', prompt: 'Dolly slide to the right, camera travels laterally, parallax effect, world unfolds' },
        ],
    },
    {
        group: 'Special',
        items: [
            { id: 'handheld', label: 'Handheld', icon: '📷', desc: 'Organic shake', prompt: 'Handheld camera movement, subtle organic wobble and breathing, intimate documentary feel' },
            { id: 'steadicam', label: 'Steadicam', icon: '🎥', desc: 'Smooth follow', prompt: 'Steadicam smooth follow shot, fluid gliding movement, elegant camera choreography' },
            { id: 'whip-pan', label: 'Whip Pan', icon: '⚡', desc: 'Fast blur pan', prompt: 'Whip pan transition, fast lateral blur sweep, high energy dynamic motion, stylistic cut' },
            { id: 'static', label: 'Static', icon: '🔒', desc: 'Locked off', prompt: 'Completely static locked-off shot, no camera movement, subjects move within frame only' },
            { id: 'dutch-tilt', label: 'Dutch Tilt', icon: '↗', desc: 'Canted angle', prompt: 'Dutch tilt angle, camera slightly rotated on roll axis, disorienting psychological tension' },
            { id: 'drone', label: 'Drone', icon: '🚁', desc: 'Aerial drift', prompt: 'Drone aerial shot, smooth high altitude drift, vast landscape perspective, cinematic aerial' },
        ],
    },
];

const ASPECT_RATIO_OVERLAYS = [
    { value: '16:9', label: '16:9', ratio: 16 / 9, desc: 'Standard cinema' },
    { value: '2.39:1', label: '2.39:1', ratio: 2.39, desc: 'Anamorphic' },
    { value: '2.35:1', label: '2.35:1', ratio: 2.35, desc: 'CinemaScope' },
    { value: '1.85:1', label: '1.85:1', ratio: 1.85, desc: 'American widescreen' },
    { value: '4:3', label: '4:3', ratio: 4 / 3, desc: 'Classic' },
];

export function CinematicCameraPanel({ image, onClose }: CinematicCameraPanelProps) {
    const [activeGroup, setActiveGroup] = useState(CAMERA_MOVEMENTS[0].group);
    const categoryNotes = useBoardStore((s) => s.categoryNotes);
    const addCategoryNote = useBoardStore((s) => s.addCategoryNote);
    const updateCategoryNote = useBoardStore((s) => s.updateCategoryNote);
    const updateImageFields = useImageStore((s) => s.updateImageFields);
    const currentProjectId = useProjectStore((s) => s.currentProjectId);
    const showToast = useUIStore((s) => s.showToast);

    const cameraNote = categoryNotes.find(n => n.imageId === image.id && n.categoryId === 'camera');

    const handlePreset = async (prompt: string) => {
        if (!currentProjectId) return;
        if (cameraNote) {
            const existing = cameraNote.text?.trim();
            const combined = existing ? `${existing}, ${prompt}` : prompt;
            await updateCategoryNote(cameraNote.id, { text: combined });
            showToast('Camera note updated');
        } else {
            const displayW = image.displayWidth || image.width;
            await addCategoryNote(currentProjectId, image.id, 'camera', image.x + displayW + 60, image.y);
            // Re-fetch note and set text
            const notes = useBoardStore.getState().categoryNotes;
            const newNote = notes.find(n => n.imageId === image.id && n.categoryId === 'camera');
            if (newNote) {
                await updateCategoryNote(newNote.id, { text: prompt });
            }
            showToast('Camera note created');
        }
    };

    const handleAspectRatio = async (ratio: typeof image.cinematicAspectRatio) => {
        const current = image.cinematicAspectRatio;
        await updateImageFields(image.id, {
            cinematicAspectRatio: current === ratio ? undefined : ratio,
        });
    };

    const activeItems = CAMERA_MOVEMENTS.find(g => g.group === activeGroup)?.items ?? [];

    return (
        <div
            style={{
                position: 'absolute',
                top: 0,
                left: (image.displayWidth || 320) + 16,
                width: 280,
                background: 'rgba(8,8,12,0.97)',
                backdropFilter: 'blur(24px)',
                border: '1px solid rgba(96,165,250,0.25)',
                borderRadius: 14,
                boxShadow: '0 12px 40px rgba(0,0,0,0.7), 0 0 0 1px rgba(96,165,250,0.08)',
                zIndex: 60,
                overflow: 'hidden',
                animation: 'fadeSlideDown 0.15s ease',
                maxHeight: 500,
                display: 'flex',
                flexDirection: 'column',
            }}
            onPointerDown={e => e.stopPropagation()}
        >
            {/* Header */}
            <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '10px 12px 8px',
                borderBottom: '1px solid rgba(96,165,250,0.12)',
                flexShrink: 0,
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <span style={{ fontSize: 13 }}>📷</span>
                    <div>
                        <div style={{
                            fontSize: 11, fontWeight: 600,
                            fontFamily: "'Inter', system-ui, sans-serif",
                            color: '#93c5fd',
                        }}>Cinema Studio</div>
                        <div style={{
                            fontSize: 9, fontFamily: "'JetBrains Mono', monospace", color: '#555',
                        }}>Camera movements · v3.5</div>
                    </div>
                </div>
                <button onClick={onClose} style={{
                    background: 'none', border: 'none', color: '#555', cursor: 'pointer',
                    padding: 4, display: 'flex',
                }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = '#e5e5e5'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = '#555'}
                >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                </button>
            </div>

            {/* Aspect Ratio Overlay */}
            <div style={{
                padding: '8px 12px',
                borderBottom: '1px solid rgba(96,165,250,0.08)',
                flexShrink: 0,
            }}>
                <div style={{
                    fontSize: 9, fontFamily: "'JetBrains Mono', monospace",
                    color: '#555', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 5,
                }}>
                    Cinematic Frame Overlay
                </div>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {ASPECT_RATIO_OVERLAYS.map(ar => {
                        const isActive = image.cinematicAspectRatio === ar.value as typeof image.cinematicAspectRatio;
                        return (
                            <button
                                key={ar.value}
                                onClick={() => handleAspectRatio(ar.value as typeof image.cinematicAspectRatio)}
                                title={ar.desc}
                                style={{
                                    padding: '3px 7px', borderRadius: 5,
                                    fontSize: 9.5, fontFamily: "'JetBrains Mono', monospace",
                                    cursor: 'pointer', transition: 'all 0.1s ease',
                                    background: isActive ? 'rgba(96,165,250,0.2)' : 'rgba(255,255,255,0.04)',
                                    border: `1px solid ${isActive ? 'rgba(96,165,250,0.5)' : 'rgba(255,255,255,0.08)'}`,
                                    color: isActive ? '#93c5fd' : '#666',
                                }}
                            >
                                {ar.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Group tabs */}
            <div style={{
                display: 'flex', gap: 0, overflowX: 'auto',
                padding: '6px 8px 0',
                flexShrink: 0,
                scrollbarWidth: 'none',
            }}>
                {CAMERA_MOVEMENTS.map(g => (
                    <button
                        key={g.group}
                        onClick={() => setActiveGroup(g.group)}
                        style={{
                            padding: '4px 9px', borderRadius: '6px 6px 0 0',
                            fontSize: 9.5, fontFamily: "'Inter', system-ui, sans-serif",
                            whiteSpace: 'nowrap',
                            cursor: 'pointer', transition: 'all 0.1s ease',
                            background: activeGroup === g.group ? 'rgba(96,165,250,0.15)' : 'transparent',
                            border: `1px solid ${activeGroup === g.group ? 'rgba(96,165,250,0.3)' : 'transparent'}`,
                            borderBottom: 'none',
                            color: activeGroup === g.group ? '#93c5fd' : '#555',
                        }}
                    >
                        {g.group}
                    </button>
                ))}
            </div>

            {/* Movement presets grid */}
            <div style={{
                padding: '8px 10px 12px',
                overflowY: 'auto',
                flex: 1,
            }}>
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 5,
                }}>
                    {activeItems.map(item => (
                        <button
                            key={item.id}
                            onClick={() => handlePreset(item.prompt)}
                            style={{
                                padding: '8px 10px', borderRadius: 8, textAlign: 'left',
                                background: 'rgba(96,165,250,0.05)',
                                border: '1px solid rgba(96,165,250,0.12)',
                                cursor: 'pointer', transition: 'all 0.12s ease',
                            }}
                            onMouseEnter={e => {
                                (e.currentTarget as HTMLElement).style.background = 'rgba(96,165,250,0.14)';
                                (e.currentTarget as HTMLElement).style.borderColor = 'rgba(96,165,250,0.3)';
                            }}
                            onMouseLeave={e => {
                                (e.currentTarget as HTMLElement).style.background = 'rgba(96,165,250,0.05)';
                                (e.currentTarget as HTMLElement).style.borderColor = 'rgba(96,165,250,0.12)';
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 2 }}>
                                <span style={{ fontSize: 12 }}>{item.icon}</span>
                                <span style={{
                                    fontSize: 11, fontFamily: "'Inter', system-ui, sans-serif",
                                    fontWeight: 600, color: '#93c5fd',
                                }}>
                                    {item.label}
                                </span>
                            </div>
                            <div style={{
                                fontSize: 9.5, fontFamily: "'Inter', system-ui, sans-serif",
                                color: '#555', lineHeight: 1.3,
                            }}>
                                {item.desc}
                            </div>
                        </button>
                    ))}
                </div>
            </div>

            {/* Current camera note preview */}
            {cameraNote?.text?.trim() && (
                <div style={{
                    padding: '7px 12px 10px',
                    borderTop: '1px solid rgba(96,165,250,0.08)',
                    flexShrink: 0,
                }}>
                    <div style={{
                        fontSize: 9, fontFamily: "'JetBrains Mono', monospace",
                        color: '#555', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 4,
                    }}>
                        Current Camera Note
                    </div>
                    <div style={{
                        fontSize: 10, fontFamily: "'Inter', system-ui, sans-serif",
                        color: '#93c5fd', lineHeight: 1.4,
                        background: 'rgba(96,165,250,0.06)',
                        border: '1px solid rgba(96,165,250,0.12)',
                        borderRadius: 6, padding: '5px 7px',
                        maxHeight: 60, overflowY: 'auto',
                    }}>
                        {cameraNote.text}
                    </div>
                </div>
            )}
        </div>
    );
}
