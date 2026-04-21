import { useState, useCallback, useRef, useEffect } from 'react';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useImageStore } from '../../stores/useImageStore';
import { useProjectStore } from '../../stores/useProjectStore';
import { useUIStore } from '../../stores/useUIStore';
import { generateTextToImage } from '../../utils/wavespeed';

const ASPECT_RATIOS = [
  { label: '1:1', value: '1:1', icon: '⬛' },
  { label: '16:9', value: '16:9', icon: '▬' },
  { label: '9:16', value: '9:16', icon: '▮' },
  { label: '4:3', value: '4:3', icon: '▭' },
  { label: '3:4', value: '3:4', icon: '▯' },
  { label: '21:9', value: '21:9', icon: '▬▬' },
];

const RESOLUTIONS = [
  { label: '0.5k', value: '0.5k' },
  { label: '1k', value: '1k' },
  { label: '2k', value: '2k' },
];

const STYLE_PRESETS = [
  { label: 'Cinematic', insert: ', cinematic lighting, anamorphic lens, film grain, 35mm' },
  { label: 'Editorial', insert: ', editorial photography, lifestyle, natural light, iPhone shot' },
  { label: 'Noir', insert: ', film noir, high contrast, deep shadows, black and white' },
  { label: 'Golden Hour', insert: ', golden hour, warm tones, soft backlight, bokeh' },
  { label: 'Studio', insert: ', studio photography, clean background, professional lighting' },
  { label: 'Hyper-real', insert: ', hyperrealistic, 8K, ultra-detailed, photorealistic' },
];

interface Props {
  onClose: () => void;
  spawnX?: number;
  spawnY?: number;
}

export function TextToImagePanel({ onClose, spawnX = 200, spawnY = 200 }: Props) {
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [resolution, setResolution] = useState('1k');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedCount, setGeneratedCount] = useState(0);

  const wavespeedApiKey = useSettingsStore((s) => s.wavespeedApiKey);
  const toggleSettings = useSettingsStore((s) => s.toggleSettings);
  const currentProjectId = useProjectStore((s) => s.currentProjectId);
  const addImageFromUrl = useImageStore((s) => s.addImageFromUrl);
  const showToast = useUIStore((s) => s.showToast);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const handleGenerate = useCallback(async () => {
    if (!prompt.trim()) return;
    if (!wavespeedApiKey) {
      toggleSettings();
      return;
    }
    if (!currentProjectId) return;

    setIsGenerating(true);
    setError(null);

    try {
      const result = await generateTextToImage(wavespeedApiKey, prompt.trim(), aspectRatio, resolution);
      // Place the generated image on the canvas
      const offsetX = spawnX + (generatedCount % 3) * 380;
      const offsetY = spawnY + Math.floor(generatedCount / 3) * 420;
      await addImageFromUrl(result.imageUrl, currentProjectId, offsetX, offsetY);
      setGeneratedCount(c => c + 1);
      showToast('Image generated and added to board');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed');
    } finally {
      setIsGenerating(false);
    }
  }, [prompt, aspectRatio, resolution, wavespeedApiKey, currentProjectId, addImageFromUrl, showToast, spawnX, spawnY, generatedCount, toggleSettings]);

  const appendPreset = (insert: string) => {
    setPrompt(p => {
      const trimmed = p.trimEnd();
      if (trimmed.endsWith(insert.trim())) return p;
      return trimmed + insert;
    });
    textareaRef.current?.focus();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2000,
        background: 'rgba(0,0,0,0.65)',
        backdropFilter: 'blur(6px)',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        style={{
          background: 'rgba(10,10,16,0.98)',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: 20,
          padding: '28px 28px 24px',
          width: 520,
          maxWidth: '95vw',
          boxShadow: '0 32px 80px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.04)',
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 10,
              background: 'linear-gradient(135deg, rgba(139,92,246,0.3), rgba(59,130,246,0.3))',
              border: '1px solid rgba(139,92,246,0.4)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 16,
            }}>✨</div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: '#e5e5e5', fontFamily: "'Inter', system-ui, sans-serif" }}>
                Generate Image
              </div>
              <div style={{ fontSize: 11, color: '#555', fontFamily: "'Inter', system-ui, sans-serif", marginTop: 1 }}>
                Nano Banana 2 · Text-to-Image
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              width: 28, height: 28, borderRadius: 8,
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.08)',
              color: '#666', cursor: 'pointer', fontSize: 16,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >×</button>
        </div>

        {/* Prompt textarea */}
        <div style={{ position: 'relative' }}>
          <textarea
            ref={textareaRef}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleGenerate();
            }}
            placeholder="Describe the image you want to create…"
            rows={4}
            style={{
              width: '100%',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 12,
              padding: '12px 14px',
              fontSize: 13,
              color: '#e5e5e5',
              resize: 'none',
              outline: 'none',
              fontFamily: "'Inter', system-ui, sans-serif",
              lineHeight: 1.6,
              boxSizing: 'border-box',
              transition: 'border-color 0.15s ease',
            }}
            onFocus={e => (e.target.style.borderColor = 'rgba(139,92,246,0.5)')}
            onBlur={e => (e.target.style.borderColor = 'rgba(255,255,255,0.1)')}
          />
          <div style={{ position: 'absolute', bottom: 10, right: 10, fontSize: 10, color: '#444', pointerEvents: 'none' }}>
            ⌘↵ generate
          </div>
        </div>

        {/* Style presets */}
        <div>
          <div style={{ fontSize: 11, color: '#555', fontFamily: "'Inter', system-ui, sans-serif", marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Style Presets
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {STYLE_PRESETS.map(p => (
              <button
                key={p.label}
                onClick={() => appendPreset(p.insert)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 20,
                  fontSize: 11,
                  fontFamily: "'Inter', system-ui, sans-serif",
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  color: '#888',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.background = 'rgba(139,92,246,0.15)';
                  (e.currentTarget as HTMLElement).style.borderColor = 'rgba(139,92,246,0.4)';
                  (e.currentTarget as HTMLElement).style.color = '#a78bfa';
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)';
                  (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.08)';
                  (e.currentTarget as HTMLElement).style.color = '#888';
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Aspect ratio + resolution row */}
        <div style={{ display: 'flex', gap: 16 }}>
          {/* Aspect ratio */}
          <div style={{ flex: 2 }}>
            <div style={{ fontSize: 11, color: '#555', fontFamily: "'Inter', system-ui, sans-serif", marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Aspect Ratio
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {ASPECT_RATIOS.map(r => (
                <button
                  key={r.value}
                  onClick={() => setAspectRatio(r.value)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: 8,
                    fontSize: 11,
                    fontFamily: "'JetBrains Mono', monospace",
                    background: aspectRatio === r.value ? 'rgba(139,92,246,0.2)' : 'rgba(255,255,255,0.04)',
                    border: `1px solid ${aspectRatio === r.value ? 'rgba(139,92,246,0.5)' : 'rgba(255,255,255,0.08)'}`,
                    color: aspectRatio === r.value ? '#a78bfa' : '#666',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* Resolution */}
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, color: '#555', fontFamily: "'Inter', system-ui, sans-serif", marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Resolution
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {RESOLUTIONS.map(r => (
                <button
                  key={r.value}
                  onClick={() => setResolution(r.value)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: 8,
                    fontSize: 11,
                    fontFamily: "'JetBrains Mono', monospace",
                    background: resolution === r.value ? 'rgba(139,92,246,0.2)' : 'rgba(255,255,255,0.04)',
                    border: `1px solid ${resolution === r.value ? 'rgba(139,92,246,0.5)' : 'rgba(255,255,255,0.08)'}`,
                    color: resolution === r.value ? '#a78bfa' : '#666',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {r.value}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div style={{
            background: 'rgba(239,68,68,0.1)',
            border: '1px solid rgba(239,68,68,0.3)',
            borderRadius: 10,
            padding: '10px 14px',
            fontSize: 12,
            color: '#fca5a5',
            fontFamily: "'Inter', system-ui, sans-serif",
          }}>
            {error}
          </div>
        )}

        {/* No API key warning */}
        {!wavespeedApiKey && (
          <div style={{
            background: 'rgba(251,191,36,0.08)',
            border: '1px solid rgba(251,191,36,0.2)',
            borderRadius: 10,
            padding: '10px 14px',
            fontSize: 12,
            color: '#fbbf24',
            fontFamily: "'Inter', system-ui, sans-serif",
          }}>
            Add your WaveSpeed API key in Settings to generate images.
          </div>
        )}

        {/* Generate button */}
        <button
          onClick={handleGenerate}
          disabled={isGenerating || !prompt.trim()}
          style={{
            width: '100%',
            padding: '13px',
            borderRadius: 12,
            fontSize: 13,
            fontFamily: "'Inter', system-ui, sans-serif",
            fontWeight: 600,
            background: isGenerating || !prompt.trim()
              ? 'rgba(255,255,255,0.06)'
              : 'linear-gradient(135deg, rgba(139,92,246,0.8), rgba(59,130,246,0.8))',
            border: isGenerating || !prompt.trim()
              ? '1px solid rgba(255,255,255,0.1)'
              : '1px solid rgba(139,92,246,0.5)',
            color: isGenerating || !prompt.trim() ? '#555' : '#fff',
            cursor: isGenerating || !prompt.trim() ? 'not-allowed' : 'pointer',
            transition: 'all 0.2s ease',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          {isGenerating ? (
            <>
              <span style={{
                width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)',
                borderTopColor: '#fff', borderRadius: '50%',
                display: 'inline-block',
                animation: 'spin 0.8s linear infinite',
              }} />
              Generating…
            </>
          ) : (
            <>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/>
              </svg>
              Generate Image
            </>
          )}
        </button>

        {generatedCount > 0 && (
          <div style={{ textAlign: 'center', fontSize: 11, color: '#4ade80', fontFamily: "'Inter', system-ui, sans-serif" }}>
            {generatedCount} image{generatedCount > 1 ? 's' : ''} added to board
          </div>
        )}
      </div>
    </div>
  );
}
