import { useState, useCallback } from 'react';
import type { BoardImage } from '../../types';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useImageStore } from '../../stores/useImageStore';
import { useUIStore } from '../../stores/useUIStore';
import { useBoardStore } from '../../stores/useBoardStore';
import { generateVideoWithSeedance } from '../../utils/wavespeed';
import { getBlobAsBase64DataUrl } from '../../utils/image';
import { importImageFiles } from '../../utils/importImages';
import { useProjectStore } from '../../stores/useProjectStore';

interface VideoGenerationPanelProps {
    image: BoardImage;
    onClose: () => void;
}

const DURATION_OPTIONS = [
    { value: 5 as const, label: '5s' },
    { value: 10 as const, label: '10s' },
    { value: 15 as const, label: '15s' },
];

const RESOLUTION_OPTIONS = [
    { value: '720p' as const, label: '720p' },
    { value: '1080p' as const, label: '1080p' },
];

const CAMERA_PRESETS = [
    { label: 'Push In', prompt: 'slow cinematic push in, camera slowly moves forward toward subject' },
    { label: 'Pull Out', prompt: 'slow cinematic pull out, camera slowly pulls back revealing the scene' },
    { label: 'Pan Left', prompt: 'smooth cinematic pan left, camera pivots left revealing the environment' },
    { label: 'Pan Right', prompt: 'smooth cinematic pan right, camera pivots right following the scene' },
    { label: 'Orbit', prompt: 'smooth orbital camera movement, revolving around the subject' },
    { label: 'Crane Up', prompt: 'cinematic crane shot rising upward, bird\'s eye reveal' },
    { label: 'Crane Down', prompt: 'cinematic crane shot descending downward, establishing the scene' },
    { label: 'Handheld', prompt: 'handheld camera movement, subtle organic shake, intimate feel' },
    { label: 'Static', prompt: 'completely static locked-off shot, no camera movement' },
    { label: 'Whip Pan', prompt: 'fast whip pan transition, high energy dynamic movement' },
];

export function VideoGenerationPanel({ image, onClose }: VideoGenerationPanelProps) {
    const wavespeedApiKey = useSettingsStore((s) => s.wavespeedApiKey);
    const updateImageFields = useImageStore((s) => s.updateImageFields);
    const showToast = useUIStore((s) => s.showToast);
    const categoryNotes = useBoardStore((s) => s.categoryNotes);
    const currentProjectId = useProjectStore((s) => s.currentProjectId);

    const [prompt, setPrompt] = useState(() => {
        const cameraNote = categoryNotes.find(n => n.imageId === image.id && n.categoryId === 'camera');
        return cameraNote?.text?.trim() || '';
    });
    const [duration, setDuration] = useState<5 | 10 | 15>(5);
    const [resolution, setResolution] = useState<'720p' | '1080p'>('720p');
    const [generateAudio, setGenerateAudio] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);
    const [status, setStatus] = useState('');
    const [previewUrl, setPreviewUrl] = useState(image.generatedVideoUrl || '');

    const handlePreset = (presetPrompt: string) => {
        setPrompt(prev => prev ? `${prev}, ${presetPrompt}` : presetPrompt);
    };

    const handleGenerate = useCallback(async () => {
        if (!wavespeedApiKey) {
            showToast('Add your Pi Key (WaveSpeed) in Settings');
            return;
        }
        if (!prompt.trim()) {
            showToast('Enter a motion prompt first');
            return;
        }
        setIsGenerating(true);
        setStatus('Preparing image…');
        await updateImageFields(image.id, { isGeneratingVideo: true });

        try {
            const imageData = await getBlobAsBase64DataUrl(image.blobId);
            setStatus('Generating video… (this takes ~30-90s)');
            const result = await generateVideoWithSeedance(
                wavespeedApiKey,
                prompt.trim(),
                imageData,
                duration,
                resolution,
                generateAudio,
            );
            setPreviewUrl(result.videoUrl);
            await updateImageFields(image.id, {
                isGeneratingVideo: false,
                generatedVideoUrl: result.videoUrl,
            });
            setStatus('Done!');
            showToast('Video generated!');
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Video generation failed';
            showToast(msg);
            setStatus('');
            await updateImageFields(image.id, { isGeneratingVideo: false });
        } finally {
            setIsGenerating(false);
        }
    }, [wavespeedApiKey, prompt, duration, resolution, image.id, image.blobId, updateImageFields, showToast]);

    const handleAddToCanvas = useCallback(async () => {
        if (!previewUrl || !currentProjectId) return;
        try {
            const res = await fetch(previewUrl);
            const blob = await res.blob();
            const file = new File([blob], 'seedance-video.mp4', { type: 'video/mp4' });
            const dt = new DataTransfer();
            dt.items.add(file);
            await importImageFiles(dt.files, currentProjectId, image.x + (image.displayWidth || 320) + 40, image.y);
            showToast('Video added to canvas');
        } catch {
            showToast('Could not add video to canvas — try downloading it');
        }
    }, [previewUrl, currentProjectId, image, showToast]);

    return (
        <div
            style={{
                position: 'absolute',
                top: 0,
                left: (image.displayWidth || 320) + 16,
                width: 300,
                background: 'rgba(8,8,12,0.96)',
                backdropFilter: 'blur(24px)',
                border: '1px solid rgba(168,85,247,0.25)',
                borderRadius: 14,
                boxShadow: '0 12px 40px rgba(0,0,0,0.7), 0 0 0 1px rgba(168,85,247,0.1)',
                zIndex: 60,
                overflow: 'hidden',
                animation: 'fadeSlideDown 0.15s ease',
            }}
            onPointerDown={e => e.stopPropagation()}
        >
            {/* Header */}
            <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '10px 14px 8px',
                borderBottom: '1px solid rgba(168,85,247,0.15)',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <span style={{ fontSize: 14 }}>🎬</span>
                    <span style={{
                        fontSize: 12, fontWeight: 600,
                        fontFamily: "'Inter', system-ui, sans-serif",
                        color: '#c084fc',
                    }}>
                        Generate Video
                    </span>
                    <span style={{
                        fontSize: 9, fontFamily: "'JetBrains Mono', monospace",
                        color: '#666', background: '#1a1a1a',
                        border: '1px solid #2a2a2a', borderRadius: 4, padding: '1px 5px',
                    }}>
                        Seedance 2.0
                    </span>
                </div>
                <button onClick={onClose} style={{
                    background: 'none', border: 'none', color: '#555', cursor: 'pointer',
                    padding: 4, display: 'flex',
                }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = '#e5e5e5'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = '#555'}
                >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                </button>
            </div>

            <div style={{ padding: '10px 14px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>

                {/* Camera movement presets */}
                <div>
                    <div style={{
                        fontSize: 9, fontFamily: "'JetBrains Mono', monospace",
                        color: '#666', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 6,
                    }}>
                        Camera Presets
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {CAMERA_PRESETS.map(p => (
                            <button
                                key={p.label}
                                onClick={() => handlePreset(p.prompt)}
                                style={{
                                    padding: '3px 8px', borderRadius: 5,
                                    fontSize: 10, fontFamily: "'Inter', system-ui, sans-serif",
                                    background: 'rgba(168,85,247,0.07)',
                                    border: '1px solid rgba(168,85,247,0.2)',
                                    color: '#c084fc', cursor: 'pointer',
                                    transition: 'all 0.1s ease',
                                }}
                                onMouseEnter={e => {
                                    (e.currentTarget as HTMLElement).style.background = 'rgba(168,85,247,0.18)';
                                    (e.currentTarget as HTMLElement).style.borderColor = 'rgba(168,85,247,0.45)';
                                }}
                                onMouseLeave={e => {
                                    (e.currentTarget as HTMLElement).style.background = 'rgba(168,85,247,0.07)';
                                    (e.currentTarget as HTMLElement).style.borderColor = 'rgba(168,85,247,0.2)';
                                }}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Motion prompt */}
                <div>
                    <div style={{
                        fontSize: 9, fontFamily: "'JetBrains Mono', monospace",
                        color: '#666', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 5,
                    }}>
                        Motion Prompt
                    </div>
                    <textarea
                        value={prompt}
                        onChange={e => setPrompt(e.target.value)}
                        placeholder="Describe the camera movement and motion…"
                        rows={3}
                        style={{
                            width: '100%', background: 'rgba(255,255,255,0.04)',
                            border: '1px solid rgba(168,85,247,0.2)',
                            borderRadius: 8, color: '#e5e5e5', fontSize: 12,
                            fontFamily: "'Inter', system-ui, sans-serif",
                            padding: '8px 10px', outline: 'none', resize: 'vertical',
                            lineHeight: 1.5,
                            transition: 'border-color 0.12s ease',
                            boxSizing: 'border-box',
                        }}
                        onFocus={e => (e.target as HTMLElement).style.borderColor = 'rgba(168,85,247,0.5)'}
                        onBlur={e => (e.target as HTMLElement).style.borderColor = 'rgba(168,85,247,0.2)'}
                    />
                </div>

                {/* Options row */}
                <div style={{ display: 'flex', gap: 8 }}>
                    <div style={{ flex: 1 }}>
                        <div style={{
                            fontSize: 9, fontFamily: "'JetBrains Mono', monospace",
                            color: '#666', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 5,
                        }}>Duration</div>
                        <div style={{ display: 'flex', gap: 4 }}>
                            {DURATION_OPTIONS.map(opt => (
                                <button
                                    key={opt.value}
                                    onClick={() => setDuration(opt.value)}
                                    style={{
                                        flex: 1, padding: '5px 0', borderRadius: 6, fontSize: 11,
                                        fontFamily: "'JetBrains Mono', monospace",
                                        cursor: 'pointer', transition: 'all 0.12s ease',
                                        background: duration === opt.value ? 'rgba(168,85,247,0.2)' : 'rgba(255,255,255,0.04)',
                                        border: `1px solid ${duration === opt.value ? 'rgba(168,85,247,0.5)' : 'rgba(255,255,255,0.08)'}`,
                                        color: duration === opt.value ? '#c084fc' : '#888',
                                    }}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div style={{ flex: 1 }}>
                        <div style={{
                            fontSize: 9, fontFamily: "'JetBrains Mono', monospace",
                            color: '#666', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 5,
                        }}>Resolution</div>
                        <div style={{ display: 'flex', gap: 4 }}>
                            {RESOLUTION_OPTIONS.map(opt => (
                                <button
                                    key={opt.value}
                                    onClick={() => setResolution(opt.value)}
                                    style={{
                                        flex: 1, padding: '5px 0', borderRadius: 6, fontSize: 11,
                                        fontFamily: "'JetBrains Mono', monospace",
                                        cursor: 'pointer', transition: 'all 0.12s ease',
                                        background: resolution === opt.value ? 'rgba(168,85,247,0.2)' : 'rgba(255,255,255,0.04)',
                                        border: `1px solid ${resolution === opt.value ? 'rgba(168,85,247,0.5)' : 'rgba(255,255,255,0.08)'}`,
                                        color: resolution === opt.value ? '#c084fc' : '#888',
                                    }}
                                >
                                    {opt.value}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Audio toggle */}
                <div style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '7px 10px', borderRadius: 7,
                    background: 'rgba(255,255,255,0.025)',
                    border: '1px solid rgba(255,255,255,0.06)',
                }}>
                    <div>
                        <div style={{ fontSize: 11, color: '#c0c0c0', fontFamily: "'Inter', system-ui, sans-serif", fontWeight: 500 }}>
                            Generate Audio
                        </div>
                        <div style={{ fontSize: 9, color: '#555', fontFamily: "'Inter', system-ui, sans-serif" }}>
                            Native AI audio sync (Seedance 2.0)
                        </div>
                    </div>
                    <button
                        onClick={() => setGenerateAudio(v => !v)}
                        style={{
                            width: 32, height: 18, borderRadius: 9, border: 'none',
                            background: generateAudio ? '#a855f7' : 'rgba(255,255,255,0.1)',
                            cursor: 'pointer', position: 'relative', flexShrink: 0,
                            transition: 'background 0.2s ease', marginLeft: 12,
                        }}
                    >
                        <span style={{
                            position: 'absolute', top: 2, left: generateAudio ? 15 : 2,
                            width: 14, height: 14, borderRadius: '50%',
                            background: '#fff', transition: 'left 0.2s ease',
                        }} />
                    </button>
                </div>

                {/* Generate button */}
                <button
                    onClick={handleGenerate}
                    disabled={isGenerating || !prompt.trim()}
                    style={{
                        width: '100%', padding: '9px 0', borderRadius: 8,
                        fontSize: 12, fontFamily: "'Inter', system-ui, sans-serif", fontWeight: 600,
                        cursor: isGenerating || !prompt.trim() ? 'not-allowed' : 'pointer',
                        transition: 'all 0.15s ease',
                        background: isGenerating ? 'rgba(168,85,247,0.1)' : 'rgba(168,85,247,0.2)',
                        border: `1px solid ${isGenerating ? 'rgba(168,85,247,0.2)' : 'rgba(168,85,247,0.45)'}`,
                        color: isGenerating ? '#9333ea' : '#c084fc',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    }}
                >
                    {isGenerating ? (
                        <>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                                style={{ animation: 'spin 0.8s linear infinite' }}>
                                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                            </svg>
                            {status || 'Generating…'}
                        </>
                    ) : (
                        <>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M5 3l14 9-14 9V3z" />
                            </svg>
                            Generate Video
                        </>
                    )}
                </button>

                {/* Video preview */}
                {previewUrl && !isGenerating && (
                    <div>
                        <div style={{
                            fontSize: 9, fontFamily: "'JetBrains Mono', monospace",
                            color: '#666', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 6,
                        }}>
                            Preview
                        </div>
                        <video
                            src={previewUrl}
                            controls
                            autoPlay
                            loop
                            muted
                            style={{ width: '100%', borderRadius: 8, border: '1px solid rgba(168,85,247,0.2)' }}
                        />
                        <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                            <button
                                onClick={handleAddToCanvas}
                                style={{
                                    flex: 1, padding: '6px 0', borderRadius: 6, fontSize: 11,
                                    fontFamily: "'Inter', system-ui, sans-serif", fontWeight: 500,
                                    background: 'rgba(74,222,128,0.1)',
                                    border: '1px solid rgba(74,222,128,0.3)',
                                    color: '#4ade80', cursor: 'pointer',
                                    transition: 'all 0.12s ease',
                                }}
                            >
                                + Add to Canvas
                            </button>
                            <a
                                href={previewUrl}
                                download="seedance-video.mp4"
                                style={{
                                    flex: 1, padding: '6px 0', borderRadius: 6, fontSize: 11,
                                    fontFamily: "'Inter', system-ui, sans-serif", fontWeight: 500,
                                    background: 'rgba(255,255,255,0.05)',
                                    border: '1px solid rgba(255,255,255,0.1)',
                                    color: '#aaa', cursor: 'pointer', textDecoration: 'none',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    transition: 'all 0.12s ease',
                                }}
                            >
                                Download
                            </a>
                        </div>
                    </div>
                )}

                {!wavespeedApiKey && (
                    <div style={{
                        padding: '8px 10px', borderRadius: 7, fontSize: 11,
                        fontFamily: "'Inter', system-ui, sans-serif",
                        background: 'rgba(251,191,36,0.07)',
                        border: '1px solid rgba(251,191,36,0.2)',
                        color: '#fbbf24',
                    }}>
                        Add your Pi Key in Settings to enable video generation
                    </div>
                )}
            </div>
        </div>
    );
}
