import { useState, useCallback, useRef } from 'react';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useUIStore } from '../../stores/useUIStore';
import { useProjectStore } from '../../stores/useProjectStore';
import { generateImageFromText } from '../../utils/wavespeed';
import { importImageFiles } from '../../utils/importImages';

interface TextToImagePanelProps {
    onClose: () => void;
}

const ASPECT_RATIOS = [
    { value: '16:9', label: '16:9', desc: 'Cinematic' },
    { value: '2.39:1', label: '2.39:1', desc: 'Anamorphic' },
    { value: '1:1', label: '1:1', desc: 'Square' },
    { value: '9:16', label: '9:16', desc: 'Vertical' },
    { value: '4:3', label: '4:3', desc: 'Classic' },
];

const RESOLUTIONS = [
    { value: '1K', label: '1K', desc: 'Standard' },
    { value: '2K', label: '2K', desc: 'High quality' },
    { value: '4K', label: '4K', desc: 'Ultra' },
];

const STYLE_PRESETS = [
    { label: 'Cinematic', prompt: 'cinematic photography, film grain, anamorphic lens, dramatic lighting, shallow depth of field' },
    { label: 'Golden Hour', prompt: 'golden hour lighting, warm amber tones, long shadows, cinematic atmosphere' },
    { label: 'Neon Noir', prompt: 'neon noir, night photography, colorful neon reflections, rain-slicked streets, moody atmosphere' },
    { label: 'Ethereal', prompt: 'ethereal soft lighting, dreamy bokeh, pastel color palette, otherworldly atmosphere' },
    { label: 'Documentary', prompt: 'documentary style, candid photography, natural lighting, authentic moment, photojournalism' },
    { label: 'Sci-Fi', prompt: 'science fiction aesthetic, futuristic technology, blue-teal color grade, dystopian atmosphere' },
    { label: 'Studio', prompt: 'professional studio lighting, clean background, high-contrast, commercial photography' },
    { label: 'Film Grain', prompt: 'analog film photography, heavy grain, muted colors, 35mm film aesthetic, vintage mood' },
];

export function TextToImagePanel({ onClose }: TextToImagePanelProps) {
    const wavespeedApiKey = useSettingsStore((s) => s.wavespeedApiKey);
    const showToast = useUIStore((s) => s.showToast);
    const currentProjectId = useProjectStore((s) => s.currentProjectId);

    const [prompt, setPrompt] = useState('');
    const [aspectRatio, setAspectRatio] = useState('16:9');
    const [resolution, setResolution] = useState<'1K' | '2K' | '4K'>('1K');
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedUrl, setGeneratedUrl] = useState('');
    const [addedCount, setAddedCount] = useState(0);
    const promptRef = useRef<HTMLTextAreaElement>(null);

    const handlePreset = (presetPrompt: string) => {
        setPrompt(prev => {
            const base = prev.trim();
            return base ? `${base}, ${presetPrompt}` : presetPrompt;
        });
        promptRef.current?.focus();
    };

    const handleGenerate = useCallback(async () => {
        if (!wavespeedApiKey) {
            showToast('Add your Pi Key (WaveSpeed) in Settings');
            return;
        }
        if (!prompt.trim()) {
            showToast('Enter a prompt first');
            return;
        }
        setIsGenerating(true);
        setGeneratedUrl('');
        try {
            const result = await generateImageFromText(
                wavespeedApiKey,
                prompt.trim(),
                aspectRatio,
                resolution as '1K' | '2K' | '4K',
            );
            setGeneratedUrl(result.imageUrl);
            showToast('Image generated!');
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Generation failed';
            showToast(msg);
        } finally {
            setIsGenerating(false);
        }
    }, [wavespeedApiKey, prompt, aspectRatio, resolution, showToast]);

    const handleAddToCanvas = useCallback(async () => {
        if (!generatedUrl || !currentProjectId) return;
        try {
            const res = await fetch(generatedUrl);
            const blob = await res.blob();
            const file = new File([blob], 'generated.png', { type: 'image/png' });
            const dt = new DataTransfer();
            dt.items.add(file);
            await importImageFiles(dt.files, currentProjectId, 200 + addedCount * 60, 200 + addedCount * 40);
            setAddedCount(n => n + 1);
            showToast('Image added to canvas');
        } catch {
            showToast('Could not add to canvas — try downloading');
        }
    }, [generatedUrl, currentProjectId, addedCount, showToast]);

    return (
        <div
            style={{
                position: 'fixed',
                inset: 0,
                zIndex: 300,
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'center',
                paddingTop: 56,
                pointerEvents: 'none',
            }}
        >
            <div
                style={{
                    width: 480,
                    maxHeight: 'calc(100vh - 80px)',
                    background: 'rgba(8,8,12,0.97)',
                    backdropFilter: 'blur(32px)',
                    border: '1px solid rgba(168,85,247,0.25)',
                    borderRadius: 16,
                    boxShadow: '0 20px 60px rgba(0,0,0,0.85), 0 0 0 1px rgba(168,85,247,0.08)',
                    overflow: 'hidden',
                    animation: 'modalSlideUp 0.2s ease-out',
                    display: 'flex',
                    flexDirection: 'column',
                    pointerEvents: 'all',
                }}
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div style={{
                    padding: '14px 18px 12px',
                    borderBottom: '1px solid rgba(168,85,247,0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexShrink: 0,
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                        <div style={{
                            width: 28, height: 28, borderRadius: 8,
                            background: 'rgba(168,85,247,0.15)',
                            border: '1px solid rgba(168,85,247,0.3)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#c084fc" strokeWidth="2">
                                <rect x="3" y="3" width="18" height="18" rx="2" />
                                <circle cx="8.5" cy="8.5" r="1.5" />
                                <path d="m21 15-5-5L5 21" />
                            </svg>
                        </div>
                        <div>
                            <div style={{
                                fontSize: 13, fontWeight: 600,
                                fontFamily: "'Inter', system-ui, sans-serif",
                                color: '#e5e5e5',
                            }}>
                                Text to Image
                            </div>
                            <div style={{
                                fontSize: 10, fontFamily: "'JetBrains Mono', monospace",
                                color: '#666',
                            }}>
                                Nano Banana 2 · WaveSpeed AI
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        style={{
                            background: 'none', border: 'none', color: '#555', cursor: 'pointer',
                            padding: 5, borderRadius: 6, display: 'flex',
                            transition: 'color 0.12s ease',
                        }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = '#e5e5e5'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = '#555'}
                    >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>

                {/* Scrollable content */}
                <div style={{
                    padding: '14px 18px 18px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    overflowY: 'auto',
                    flex: 1,
                }}>
                    {/* Style presets */}
                    <div>
                        <div style={{
                            fontSize: 10, fontFamily: "'JetBrains Mono', monospace",
                            color: '#666', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 7,
                        }}>
                            Style Presets
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                            {STYLE_PRESETS.map(p => (
                                <button
                                    key={p.label}
                                    onClick={() => handlePreset(p.prompt)}
                                    style={{
                                        padding: '4px 10px', borderRadius: 6,
                                        fontSize: 11, fontFamily: "'Inter', system-ui, sans-serif",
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

                    {/* Prompt */}
                    <div>
                        <div style={{
                            fontSize: 10, fontFamily: "'JetBrains Mono', monospace",
                            color: '#666', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 6,
                        }}>
                            Prompt
                        </div>
                        <textarea
                            ref={promptRef}
                            value={prompt}
                            onChange={e => setPrompt(e.target.value)}
                            onKeyDown={e => {
                                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                                    e.preventDefault();
                                    handleGenerate();
                                }
                                e.stopPropagation();
                            }}
                            placeholder="Describe the image you want to create… (Cmd+Enter to generate)"
                            rows={4}
                            style={{
                                width: '100%', background: 'rgba(255,255,255,0.04)',
                                border: '1px solid rgba(168,85,247,0.2)',
                                borderRadius: 9, color: '#e5e5e5', fontSize: 13,
                                fontFamily: "'Inter', system-ui, sans-serif",
                                padding: '10px 12px', outline: 'none', resize: 'vertical',
                                lineHeight: 1.55,
                                transition: 'border-color 0.12s ease',
                                boxSizing: 'border-box',
                            }}
                            onFocus={e => (e.target as HTMLElement).style.borderColor = 'rgba(168,85,247,0.5)'}
                            onBlur={e => (e.target as HTMLElement).style.borderColor = 'rgba(168,85,247,0.2)'}
                        />
                    </div>

                    {/* Settings row */}
                    <div style={{ display: 'flex', gap: 10 }}>
                        {/* Aspect ratio */}
                        <div style={{ flex: 2 }}>
                            <div style={{
                                fontSize: 10, fontFamily: "'JetBrains Mono', monospace",
                                color: '#666', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 6,
                            }}>
                                Aspect Ratio
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                {ASPECT_RATIOS.map(ar => (
                                    <button
                                        key={ar.value}
                                        onClick={() => setAspectRatio(ar.value)}
                                        style={{
                                            padding: '4px 9px', borderRadius: 6,
                                            fontSize: 10, fontFamily: "'JetBrains Mono', monospace",
                                            cursor: 'pointer', transition: 'all 0.12s ease',
                                            background: aspectRatio === ar.value ? 'rgba(168,85,247,0.2)' : 'rgba(255,255,255,0.04)',
                                            border: `1px solid ${aspectRatio === ar.value ? 'rgba(168,85,247,0.5)' : 'rgba(255,255,255,0.08)'}`,
                                            color: aspectRatio === ar.value ? '#c084fc' : '#888',
                                        }}
                                        title={ar.desc}
                                    >
                                        {ar.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Resolution */}
                        <div style={{ flex: 1 }}>
                            <div style={{
                                fontSize: 10, fontFamily: "'JetBrains Mono', monospace",
                                color: '#666', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 6,
                            }}>
                                Resolution
                            </div>
                            <div style={{ display: 'flex', gap: 4 }}>
                                {RESOLUTIONS.map(r => (
                                    <button
                                        key={r.value}
                                        onClick={() => setResolution(r.value)}
                                        style={{
                                            flex: 1, padding: '4px 0', borderRadius: 6,
                                            fontSize: 10, fontFamily: "'JetBrains Mono', monospace",
                                            cursor: 'pointer', transition: 'all 0.12s ease',
                                            background: resolution === r.value ? 'rgba(168,85,247,0.2)' : 'rgba(255,255,255,0.04)',
                                            border: `1px solid ${resolution === r.value ? 'rgba(168,85,247,0.5)' : 'rgba(255,255,255,0.08)'}`,
                                            color: resolution === r.value ? '#c084fc' : '#888',
                                        }}
                                        title={r.desc}
                                    >
                                        {r.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Generate button */}
                    <button
                        onClick={handleGenerate}
                        disabled={isGenerating || !prompt.trim() || !wavespeedApiKey}
                        style={{
                            width: '100%', padding: '10px 0', borderRadius: 9,
                            fontSize: 13, fontFamily: "'Inter', system-ui, sans-serif", fontWeight: 600,
                            cursor: (isGenerating || !prompt.trim() || !wavespeedApiKey) ? 'not-allowed' : 'pointer',
                            transition: 'all 0.15s ease',
                            background: isGenerating ? 'rgba(168,85,247,0.08)' : 'rgba(168,85,247,0.18)',
                            border: `1px solid ${isGenerating ? 'rgba(168,85,247,0.2)' : 'rgba(168,85,247,0.4)'}`,
                            color: isGenerating ? '#9333ea' : '#c084fc',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                        }}
                    >
                        {isGenerating ? (
                            <>
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                                    style={{ animation: 'spin 0.8s linear infinite' }}>
                                    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                                </svg>
                                Generating…
                            </>
                        ) : (
                            <>
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M12 2L2 7l10 5 10-5-10-5z" />
                                    <path d="m2 17 10 5 10-5" />
                                    <path d="m2 12 10 5 10-5" />
                                </svg>
                                Generate Image
                            </>
                        )}
                    </button>

                    {/* Result */}
                    {generatedUrl && !isGenerating && (
                        <div>
                            <div style={{
                                fontSize: 10, fontFamily: "'JetBrains Mono', monospace",
                                color: '#666', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 7,
                            }}>
                                Result
                            </div>
                            <div style={{ position: 'relative' }}>
                                <img
                                    src={generatedUrl}
                                    alt="Generated"
                                    style={{
                                        width: '100%', borderRadius: 10,
                                        border: '1px solid rgba(168,85,247,0.2)',
                                        display: 'block',
                                    }}
                                />
                            </div>
                            <div style={{ display: 'flex', gap: 7, marginTop: 8 }}>
                                <button
                                    onClick={handleAddToCanvas}
                                    style={{
                                        flex: 1, padding: '8px 0', borderRadius: 7, fontSize: 12,
                                        fontFamily: "'Inter', system-ui, sans-serif", fontWeight: 500,
                                        background: 'rgba(74,222,128,0.1)',
                                        border: '1px solid rgba(74,222,128,0.3)',
                                        color: '#4ade80', cursor: 'pointer',
                                        transition: 'all 0.12s ease',
                                    }}
                                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(74,222,128,0.2)'; }}
                                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(74,222,128,0.1)'; }}
                                >
                                    + Add to Canvas
                                </button>
                                <button
                                    onClick={handleGenerate}
                                    style={{
                                        flex: 1, padding: '8px 0', borderRadius: 7, fontSize: 12,
                                        fontFamily: "'Inter', system-ui, sans-serif", fontWeight: 500,
                                        background: 'rgba(168,85,247,0.1)',
                                        border: '1px solid rgba(168,85,247,0.3)',
                                        color: '#c084fc', cursor: 'pointer',
                                        transition: 'all 0.12s ease',
                                    }}
                                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(168,85,247,0.2)'; }}
                                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(168,85,247,0.1)'; }}
                                >
                                    Regenerate
                                </button>
                                <a
                                    href={generatedUrl}
                                    download="generated.png"
                                    style={{
                                        padding: '8px 14px', borderRadius: 7, fontSize: 12,
                                        fontFamily: "'Inter', system-ui, sans-serif", fontWeight: 500,
                                        background: 'rgba(255,255,255,0.05)',
                                        border: '1px solid rgba(255,255,255,0.1)',
                                        color: '#aaa', cursor: 'pointer', textDecoration: 'none',
                                        display: 'flex', alignItems: 'center',
                                        transition: 'all 0.12s ease',
                                    }}
                                >
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                                        <polyline points="7 10 12 15 17 10" />
                                        <line x1="12" y1="15" x2="12" y2="3" />
                                    </svg>
                                </a>
                            </div>
                        </div>
                    )}

                    {!wavespeedApiKey && (
                        <div style={{
                            padding: '10px 12px', borderRadius: 8, fontSize: 12,
                            fontFamily: "'Inter', system-ui, sans-serif",
                            background: 'rgba(251,191,36,0.07)',
                            border: '1px solid rgba(251,191,36,0.2)',
                            color: '#fbbf24',
                        }}>
                            Add your Pi Key (WaveSpeed) in Settings to enable image generation
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
