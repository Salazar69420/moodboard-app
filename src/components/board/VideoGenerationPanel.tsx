import { useState, useCallback, useRef, useEffect } from 'react';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useBoardStore } from '../../stores/useBoardStore';
import { useProjectStore } from '../../stores/useProjectStore';
import { useUIStore } from '../../stores/useUIStore';
import { useBlobUrl } from '../../hooks/useBlobUrl';
import { generateImageToVideo } from '../../utils/wavespeed';
import type { BoardImage, VideoNode } from '../../types';
import { nanoid } from 'nanoid';

type Duration = 5 | 10;
type Resolution = '720p' | '1080p';

const CAMERA_PRESETS = [
  { label: 'Dolly In', insert: 'slow dolly push-in toward subject' },
  { label: 'Dolly Out', insert: 'dolly pull-out retreating from subject' },
  { label: 'Pan Left', insert: 'slow deliberate pan left' },
  { label: 'Pan Right', insert: 'slow deliberate pan right' },
  { label: 'Tilt Up', insert: 'tilt up revealing scale' },
  { label: 'Tilt Down', insert: 'tilt down revealing environment' },
  { label: 'Orbit', insert: 'circular orbit around subject' },
  { label: 'Crane Up', insert: 'crane shot rising upward' },
  { label: 'Handheld', insert: 'handheld observational documentary feel' },
  { label: 'FPV Drone', insert: 'FPV drone sweep low to the ground' },
  { label: 'Steadicam', insert: 'steadicam floating approach' },
  { label: 'Static', insert: 'completely static locked-off camera' },
  { label: 'Whip Pan', insert: 'whip pan snap left to right' },
  { label: 'Crash Zoom', insert: 'rapid crash zoom in' },
];

interface Props {
  image: BoardImage;
  onClose: () => void;
}

export function VideoGenerationPanel({ image, onClose }: Props) {
  const blobUrl = useBlobUrl(image.blobId);
  const [prompt, setPrompt] = useState('');
  const [duration, setDuration] = useState<Duration>(5);
  const [resolution, setResolution] = useState<Resolution>('720p');
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const wavespeedApiKey = useSettingsStore((s) => s.wavespeedApiKey);
  const toggleSettings = useSettingsStore((s) => s.toggleSettings);
  const currentProjectId = useProjectStore((s) => s.currentProjectId);
  const addVideoNode = useBoardStore((s) => s.addVideoNode);
  const showToast = useUIStore((s) => s.showToast);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const handleGenerate = useCallback(async () => {
    if (!wavespeedApiKey) {
      toggleSettings();
      return;
    }
    if (!currentProjectId || !blobUrl) return;

    setIsGenerating(true);
    setError(null);
    setProgress('Submitting to Seedance 2.0…');

    try {
      setProgress('Generating video (this takes ~60s)…');
      const result = await generateImageToVideo(
        wavespeedApiKey,
        blobUrl,
        prompt.trim(),
        duration,
      );

      const videoNode: VideoNode = {
        id: nanoid(),
        projectId: currentProjectId,
        sourceImageId: image.id,
        videoUrl: result.videoUrl,
        prompt: prompt.trim(),
        duration,
        aspectRatio: `${image.width}:${image.height}`,
        x: image.x + (image.displayWidth ?? Math.min(image.width, 350)) + 32,
        y: image.y,
        width: 320,
        createdAt: Date.now(),
        taskId: result.taskId,
      };

      await addVideoNode(videoNode);
      setProgress(null);
      setDone(true);
      showToast('Video generated and placed on canvas');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Video generation failed');
      setProgress(null);
    } finally {
      setIsGenerating(false);
    }
  }, [wavespeedApiKey, currentProjectId, blobUrl, image, prompt, duration, resolution, addVideoNode, showToast, toggleSettings]);

  const appendPreset = (insert: string) => {
    setPrompt(p => {
      const trimmed = p.trimEnd();
      if (trimmed) return trimmed + ', ' + insert;
      return insert;
    });
    textareaRef.current?.focus();
  };

  const displayWidth = image.displayWidth ?? Math.min(image.width, 350);
  const displayHeight = image.displayHeight ?? Math.round(displayWidth * (image.height / image.width));
  const previewH = Math.min(displayHeight, 160);
  const previewW = Math.round(previewH * (image.width / image.height));

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2000,
        background: 'rgba(0,0,0,0.7)',
        backdropFilter: 'blur(8px)',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        style={{
          background: 'rgba(8,8,14,0.99)',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: 20,
          padding: '24px 24px 20px',
          width: 560,
          maxWidth: '95vw',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 32px 80px rgba(0,0,0,0.85)',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 10,
              background: 'linear-gradient(135deg, rgba(239,68,68,0.25), rgba(249,115,22,0.25))',
              border: '1px solid rgba(239,68,68,0.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 16,
            }}>🎬</div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: '#e5e5e5', fontFamily: "'Inter', system-ui, sans-serif" }}>
                Image to Video
              </div>
              <div style={{ fontSize: 11, color: '#555', fontFamily: "'Inter', system-ui, sans-serif", marginTop: 1 }}>
                Seedance 2.0 Fast · WaveSpeed AI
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

        {/* Source image preview */}
        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
          <div style={{
            borderRadius: 10,
            overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.08)',
            flexShrink: 0,
            width: previewW,
            height: previewH,
            background: '#0a0a0f',
          }}>
            {blobUrl && (
              <img
                src={blobUrl}
                alt=""
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            )}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, color: '#555', fontFamily: "'Inter', system-ui, sans-serif", marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Source Image
            </div>
            <div style={{ fontSize: 12, color: '#888', fontFamily: "'Inter', system-ui, sans-serif" }}>
              {image.label || image.filename || 'Untitled'}
            </div>
            <div style={{ fontSize: 11, color: '#444', fontFamily: "'Inter', system-ui, sans-serif", marginTop: 4 }}>
              {image.width} × {image.height}px
            </div>
          </div>
        </div>

        {/* Motion prompt */}
        <div>
          <div style={{ fontSize: 11, color: '#555', fontFamily: "'Inter', system-ui, sans-serif", marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Motion Prompt (Optional)
          </div>
          <textarea
            ref={textareaRef}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleGenerate();
            }}
            placeholder="Describe the camera movement or scene motion…"
            rows={3}
            style={{
              width: '100%',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 10,
              padding: '10px 12px',
              fontSize: 13,
              color: '#e5e5e5',
              resize: 'none',
              outline: 'none',
              fontFamily: "'Inter', system-ui, sans-serif",
              lineHeight: 1.6,
              boxSizing: 'border-box',
              transition: 'border-color 0.15s ease',
            }}
            onFocus={e => (e.target.style.borderColor = 'rgba(239,68,68,0.4)')}
            onBlur={e => (e.target.style.borderColor = 'rgba(255,255,255,0.1)')}
          />
        </div>

        {/* Camera movement presets */}
        <div>
          <div style={{ fontSize: 11, color: '#555', fontFamily: "'Inter', system-ui, sans-serif", marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Camera Presets
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {CAMERA_PRESETS.map(p => (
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
                  (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.12)';
                  (e.currentTarget as HTMLElement).style.borderColor = 'rgba(239,68,68,0.3)';
                  (e.currentTarget as HTMLElement).style.color = '#fca5a5';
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

        {/* Duration + Resolution */}
        <div style={{ display: 'flex', gap: 16 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, color: '#555', fontFamily: "'Inter', system-ui, sans-serif", marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Duration
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {([5, 10] as Duration[]).map(d => (
                <button
                  key={d}
                  onClick={() => setDuration(d)}
                  style={{
                    padding: '5px 14px',
                    borderRadius: 8,
                    fontSize: 11,
                    fontFamily: "'JetBrains Mono', monospace",
                    background: duration === d ? 'rgba(239,68,68,0.15)' : 'rgba(255,255,255,0.04)',
                    border: `1px solid ${duration === d ? 'rgba(239,68,68,0.4)' : 'rgba(255,255,255,0.08)'}`,
                    color: duration === d ? '#fca5a5' : '#666',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {d}s
                </button>
              ))}
            </div>
          </div>

          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, color: '#555', fontFamily: "'Inter', system-ui, sans-serif", marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Resolution
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {(['720p', '1080p'] as Resolution[]).map(r => (
                <button
                  key={r}
                  onClick={() => setResolution(r)}
                  style={{
                    padding: '5px 14px',
                    borderRadius: 8,
                    fontSize: 11,
                    fontFamily: "'JetBrains Mono', monospace",
                    background: resolution === r ? 'rgba(239,68,68,0.15)' : 'rgba(255,255,255,0.04)',
                    border: `1px solid ${resolution === r ? 'rgba(239,68,68,0.4)' : 'rgba(255,255,255,0.08)'}`,
                    color: resolution === r ? '#fca5a5' : '#666',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Progress indicator */}
        {progress && (
          <div style={{
            background: 'rgba(249,115,22,0.08)',
            border: '1px solid rgba(249,115,22,0.2)',
            borderRadius: 10,
            padding: '10px 14px',
            fontSize: 12,
            color: '#fb923c',
            fontFamily: "'Inter', system-ui, sans-serif",
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}>
            <span style={{
              width: 12, height: 12,
              border: '2px solid rgba(249,115,22,0.3)',
              borderTopColor: '#fb923c',
              borderRadius: '50%',
              display: 'inline-block',
              animation: 'spin 0.8s linear infinite',
              flexShrink: 0,
            }} />
            {progress}
          </div>
        )}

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

        {/* Success */}
        {done && (
          <div style={{
            background: 'rgba(74,222,128,0.08)',
            border: '1px solid rgba(74,222,128,0.25)',
            borderRadius: 10,
            padding: '10px 14px',
            fontSize: 12,
            color: '#86efac',
            fontFamily: "'Inter', system-ui, sans-serif",
          }}>
            ✓ Video placed on canvas next to the source image.
          </div>
        )}

        {/* No API key */}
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
            Add your WaveSpeed API key in Settings to generate videos.
          </div>
        )}

        {/* Generate button */}
        {!done ? (
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            style={{
              width: '100%',
              padding: '13px',
              borderRadius: 12,
              fontSize: 13,
              fontFamily: "'Inter', system-ui, sans-serif",
              fontWeight: 600,
              background: isGenerating
                ? 'rgba(255,255,255,0.06)'
                : 'linear-gradient(135deg, rgba(239,68,68,0.7), rgba(249,115,22,0.7))',
              border: isGenerating
                ? '1px solid rgba(255,255,255,0.1)'
                : '1px solid rgba(239,68,68,0.4)',
              color: isGenerating ? '#555' : '#fff',
              cursor: isGenerating ? 'not-allowed' : 'pointer',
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
                  width: 14, height: 14,
                  border: '2px solid rgba(255,255,255,0.3)',
                  borderTopColor: '#fff',
                  borderRadius: '50%',
                  display: 'inline-block',
                  animation: 'spin 0.8s linear infinite',
                }} />
                Generating video…
              </>
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
                Generate Video · {duration}s · {resolution}
              </>
            )}
          </button>
        ) : (
          <button
            onClick={onClose}
            style={{
              width: '100%',
              padding: '13px',
              borderRadius: 12,
              fontSize: 13,
              fontFamily: "'Inter', system-ui, sans-serif",
              fontWeight: 600,
              background: 'rgba(74,222,128,0.12)',
              border: '1px solid rgba(74,222,128,0.3)',
              color: '#86efac',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            Done
          </button>
        )}
      </div>
    </div>
  );
}
