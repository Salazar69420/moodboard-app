import { useEffect, useRef } from 'react';
import { useProjectStore } from '../../stores/useProjectStore';
import { useImageStore } from '../../stores/useImageStore';
import { useBoardStore } from '../../stores/useBoardStore';
import { useClipboardPaste } from '../../hooks/useClipboardPaste';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { BoardHeader } from './BoardHeader';
import { Canvas } from './Canvas';
import { NoteContextMenu } from './NoteContextMenu';
import { SettingsModal } from './SettingsModal';
import { CollabSessionModal } from '../collab/CollabSessionModal';
import { CollabJoinOverlay } from '../collab/CollabJoinOverlay';
import { ImageTransferToast } from '../collab/ImageTransferToast';
import { useCollabStore } from '../../stores/useCollabStore';
import { VoiceQuizModal } from './VoiceQuizModal';
import { TextToImagePanel } from './TextToImagePanel';
import { CinemaGridView } from './CinemaGridView';
import { useUIStore } from '../../stores/useUIStore';

export function BoardPage() {
  const currentProjectId = useProjectStore((s) => s.currentProjectId);
  const loadImages = useImageStore((s) => s.loadImages);
  const isLoaded = useImageStore((s) => s.isLoaded);
  const loadBoard = useBoardStore((s) => s.loadBoard);

  const isTextToImageOpen = useUIStore((s) => s.isTextToImageOpen);
  const setTextToImageOpen = useUIStore((s) => s.setTextToImageOpen);
  const isCinemaGridOpen = useUIStore((s) => s.isCinemaGridOpen);
  const setCinemaGridOpen = useUIStore((s) => s.setCinemaGridOpen);
  const setFocusedImage = useUIStore((s) => s.setFocusedImage);

  const canvasRef = useRef<{ focusOnImage?: (id: string) => void }>(null);

  useClipboardPaste();
  useKeyboardShortcuts();

  useEffect(() => {
    if (currentProjectId) {
      loadImages(currentProjectId);
      loadBoard(currentProjectId);
    }
  }, [currentProjectId, loadImages, loadBoard]);

  // Check ?room= param on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomId = params.get('room');
    if (roomId && !useCollabStore.getState().isConnected) {
      useCollabStore.getState().setShowSessionModal(true);
    }
  }, []);

  const handleFocusImage = (imageId: string) => {
    setFocusedImage(imageId);
    setCinemaGridOpen(false);
  };

  if (!isLoaded) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-[#555] text-sm">Loading...</div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col" style={{ position: 'relative' }}>
      <BoardHeader />
      <Canvas />
      {/* Radial context menu is now rendered inside Canvas.tsx (U9) */}
      <NoteContextMenu />
      <SettingsModal />
      <CollabSessionModal />
      <CollabJoinOverlay />
      <ImageTransferToast />
      <VoiceQuizModal />

      {/* Text to Image Panel */}
      {isTextToImageOpen && (
        <TextToImagePanel onClose={() => setTextToImageOpen(false)} />
      )}

      {/* Cinema Grid View */}
      {isCinemaGridOpen && (
        <CinemaGridView
          onClose={() => setCinemaGridOpen(false)}
          onFocusImage={handleFocusImage}
        />
      )}
    </div>
  );
}
