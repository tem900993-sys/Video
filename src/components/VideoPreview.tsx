import React, { useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getCanvasDimensions } from '../data/presets';
import { StudioAudioEngine } from '../engine/audioEngine';
import {
  getActiveBackgroundImageUrl,
  hitTestFreeText,
  preloadImage,
  renderStudioFrame,
} from '../engine/canvasRenderer';
import { AudioSettings, ShiaHadith, StudioDesignSettings } from '../types/studio';

interface VideoPreviewProps {
  hadith: ShiaHadith | null;
  selectedExcerpt: string | null;
  design: StudioDesignSettings;
  audio: AudioSettings;
  durationSec: number;
  compact?: boolean;
  showCompareOriginal?: boolean;
  compareDesign?: StudioDesignSettings;
  selectedFreeTextId?: string | null;
  onSelectFreeText?: (id: string) => void;
  onMoveFreeText?: (id: string, offsetX: number, offsetY: number) => void;
  previewOutroMode?: boolean;
  onExitOutroPreview?: () => void;
  playSignal?: number;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const VideoPreview: React.FC<VideoPreviewProps> = ({
  hadith,
  selectedExcerpt,
  design,
  audio,
  durationSec,
  compact = false,
  showCompareOriginal = false,
  compareDesign,
  selectedFreeTextId = null,
  onSelectFreeText,
  onMoveFreeText,
  previewOutroMode = false,
  onExitOutroPreview,
  playSignal = 0,
}) => {
  const activeDesign = showCompareOriginal && compareDesign ? compareDesign : design;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fullscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioEngineRef = useRef<StudioAudioEngine | null>(null);
  const dragStateRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    startOffsetX: number;
    startOffsetY: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(Math.min(2.2, durationSec * 0.25));
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [bgReadyTick, setBgReadyTick] = useState(0);
  const [isDraggingText, setIsDraggingText] = useState(false);

  // Preview resolution keeps rendering crisp yet super fast
  const previewScale = compact ? 0.42 : 0.62;
  const fullDims = getCanvasDimensions(activeDesign.aspectRatio, '1080p');
  const canvasW = Math.round(fullDims.width * previewScale);
  const canvasH = Math.round(fullDims.height * previewScale);

  // Preload active background and logo images and trigger repaint once loaded
  useEffect(() => {
    const urls = [
      getActiveBackgroundImageUrl(activeDesign),
      activeDesign.logo?.imageUrl || null,
    ].filter(Boolean) as string[];
    if (!urls.length) return;
    let active = true;
    void Promise.all(urls.map((u) => preloadImage(u))).then(() => {
      if (active) setBgReadyTick((t) => t + 1);
    });
    return () => {
      active = false;
    };
  }, [
    activeDesign.backgroundType,
    activeDesign.backgroundPresetId,
    activeDesign.customImageUrl,
    activeDesign.logo?.imageUrl,
  ]);

  // Also trigger repaint when fonts finish loading
  useEffect(() => {
    let active = true;
    void document.fonts.ready.then(() => {
      if (active) setBgReadyTick((t) => t + 1);
    });
    return () => {
      active = false;
    };
  }, [activeDesign.fontFamily]);

  // Draw frame to both inline and fullscreen canvases whenever state changes
  useEffect(() => {
    const targets = [canvasRef.current, isFullscreen ? fullscreenCanvasRef.current : null].filter(
      Boolean
    ) as HTMLCanvasElement[];

    for (const c of targets) {
      if (c.width !== canvasW || c.height !== canvasH) {
        c.width = canvasW;
        c.height = canvasH;
      }
      const ctx = c.getContext('2d');
      if (!ctx) continue;
      const outroDur = Math.max(2, activeDesign.outro?.durationSec || 4);
      const isOutroForced = previewOutroMode && !showCompareOriginal;
      const frameTimeSec = isOutroForced ? (currentTime % outroDur) : currentTime;
      const frameDurationSec = isOutroForced ? outroDur : durationSec;

      renderStudioFrame({
        ctx,
        width: canvasW,
        height: canvasH,
        hadith,
        selectedExcerpt,
        design: activeDesign,
        timeSec: frameTimeSec,
        durationSec: frameDurationSec,
        selectedFreeTextId: showCompareOriginal || compact || isOutroForced ? null : selectedFreeTextId,
        forceOutroPreview: isOutroForced,
      });
    }
  }, [
    hadith,
    selectedExcerpt,
    activeDesign,
    currentTime,
    durationSec,
    canvasW,
    canvasH,
    bgReadyTick,
    isFullscreen,
    selectedFreeTextId,
    showCompareOriginal,
    compact,
    previewOutroMode,
  ]);

  // Auto-play live loop when entering Outro Preview Mode
  useEffect(() => {
    if (previewOutroMode && !showCompareOriginal) {
      setCurrentTime(0.05);
      setIsPlaying(true);
    }
  }, [previewOutroMode, showCompareOriginal]);

  // Start preview playback on external trigger (e.g. selecting an animated effect)
  useEffect(() => {
    if (!playSignal || showCompareOriginal) return;
    setCurrentTime((prev) => (prev >= durationSec - 0.1 ? 0 : prev));
    setIsPlaying(true);
  }, [playSignal, showCompareOriginal, durationSec]);

  // Dispose audio engine on unmount
  useEffect(() => {
    return () => {
      audioEngineRef.current?.dispose();
    };
  }, []);

  // Playback animation loop
  useEffect(() => {
    if (!isPlaying) {
      audioEngineRef.current?.stop();
      return;
    }

    if (!isMuted) {
      if (!audioEngineRef.current) {
        audioEngineRef.current = new StudioAudioEngine();
      }
      audioEngineRef.current.start(audio, durationSec, currentTime);
    }

    let rafId = 0;
    const startWall = performance.now();
    const startOffset = currentTime;

    const tick = (now: number) => {
      const next = startOffset + (now - startWall) / 1000;
      if (next >= durationSec) {
        setCurrentTime(0);
        setIsPlaying(false);
        audioEngineRef.current?.stop();
        return;
      }
      setCurrentTime(next);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      audioEngineRef.current?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, isMuted, durationSec]);

  const togglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (currentTime >= durationSec - 0.1) {
        setCurrentTime(0);
      }
      setIsPlaying(true);
    }
  };

  const handleRestart = () => {
    setCurrentTime(0);
    setIsPlaying(true);
  };

  const handleScrub = (val: number) => {
    setCurrentTime(val);
    if (isPlaying) {
      setIsPlaying(false);
    }
  };

  const aspectContainerStyle =
    activeDesign.aspectRatio === '9:16'
      ? 'aspect-[9/16] h-full max-h-[540px] max-w-full'
      : activeDesign.aspectRatio === '16:9'
      ? 'aspect-[16/9] w-full max-h-full'
      : 'aspect-square h-full max-h-[440px] max-w-full';

  const hasAudio =
    (audio.sourceType !== 'none' && Boolean(audio.audioUrl)) || audio.ambientSound !== 'none';

  const hasFreeTexts =
    !compact &&
    !showCompareOriginal &&
    !previewOutroMode &&
    Boolean(onMoveFreeText) &&
    activeDesign.customTexts.some((ct) => ct.visible && ct.position === 'free' && ct.text.trim());

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (compact || showCompareOriginal || previewOutroMode || !onMoveFreeText) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const px = (e.clientX - rect.left) * scaleX;
    const py = (e.clientY - rect.top) * scaleY;

    const hitId = hitTestFreeText(ctx, activeDesign, canvas.width, canvas.height, px, py);
    if (!hitId) return;

    const target = activeDesign.customTexts.find((ct) => ct.id === hitId);
    if (!target) return;

    e.stopPropagation();
    canvas.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      id: hitId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startOffsetX: target.offsetX,
      startOffsetY: target.offsetY,
      moved: false,
    };
    setIsDraggingText(true);
    onSelectFreeText?.(hitId);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragStateRef.current;
    const canvas = canvasRef.current;
    if (!drag || !canvas || !onMoveFreeText) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dxClient = e.clientX - drag.startClientX;
    const dyClient = e.clientY - drag.startClientY;
    if (Math.abs(dxClient) > 2 || Math.abs(dyClient) > 2) {
      drag.moved = true;
    }

    const s = Math.min(canvas.width, canvas.height) / 1080;
    const dxCanvas = dxClient * (canvas.width / rect.width);
    const dyCanvas = dyClient * (canvas.height / rect.height);
    const nextX = Math.round(Math.max(-520, Math.min(520, drag.startOffsetX + dxCanvas / s)));
    const nextY = Math.round(Math.max(-920, Math.min(920, drag.startOffsetY + dyCanvas / s)));
    onMoveFreeText(drag.id, nextX, nextY);
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragStateRef.current;
    if (!drag) return;
    if (drag.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
    } else {
      // Single click on free text selects it without toggling playback
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
    }
    try {
      canvasRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    dragStateRef.current = null;
    setIsDraggingText(false);
  };

  const handleCanvasClick = () => {
    if (suppressClickRef.current) return;
    togglePlay();
  };

  return (
    <>
      <div className="flex flex-1 min-h-0 flex-col gap-2.5">
        {/* Canvas Stage — shrinks gracefully so playback controls are ALWAYS visible */}
        <div className="relative flex flex-1 min-h-0 w-full flex-col items-center justify-center gap-1.5 overflow-hidden rounded-xl bg-[var(--bg-muted)] p-2.5 sm:p-3 border border-[var(--border-subtle)]">
          <div
            className={`relative overflow-hidden rounded-lg shadow-lg bg-slate-950 mx-auto ${
              compact ? 'w-full aspect-[9/16] max-h-[260px]' : aspectContainerStyle
            }`}
          >
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerCancel={handleCanvasPointerUp}
              className={`block h-full w-full object-contain touch-none ${
                isDraggingText ? 'cursor-grabbing' : hasFreeTexts ? 'cursor-move' : 'cursor-pointer'
              }`}
              aria-label="معاينة إطار الفيديو"
            />
            {showCompareOriginal && (
              <div className="pointer-events-none absolute top-2 right-2 rounded bg-black/75 px-2.5 py-1 text-xs font-medium text-amber-200">
                الإعدادات الافتراضية
              </div>
            )}
            {previewOutroMode && !showCompareOriginal && (
              <div className="absolute top-2 right-2 flex items-center gap-2 rounded-md bg-black/80 px-2.5 py-1 text-[11px] font-bold text-amber-200 border border-amber-400/40">
                <span>معاينة شاشة الخاتمة</span>
                {onExitOutroPreview && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onExitOutroPreview();
                    }}
                    className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] text-white hover:bg-white/25"
                  >
                    عودة للفيديو
                  </button>
                )}
              </div>
            )}
          </div>
          {hasFreeTexts && (
            <p className="shrink-0 text-[11px] text-[var(--text-muted)] text-center">
              اسحب أي نص حر مباشرة داخل المعاينة لتغيير موضعه فوراً
            </p>
          )}
        </div>

        {/* Playback Controls — always pinned and visible below the preview */}
        <div className="shrink-0 flex flex-col gap-2 rounded-xl bg-[var(--bg-elevated)] p-2.5 border border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={togglePlay}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--gold)] text-white dark:text-slate-950 transition-opacity hover:opacity-90"
              title={isPlaying ? 'إيقاف مؤقت' : 'تشغيل المعاينة'}
              aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل المعاينة'}
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 -mr-0.5" />}
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--gold)] transition-colors"
              title="إعادة التشغيل من البداية"
              aria-label="إعادة التشغيل من البداية"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <div className="flex flex-1 flex-col gap-1 min-w-0">
              <input
                type="range"
                min={0}
                max={Math.max(1, durationSec)}
                step={0.1}
                value={currentTime}
                onChange={(e) => handleScrub(parseFloat(e.target.value))}
                className="studio-slider"
                aria-label="شريط تقدم الفيديو"
              />
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] tabular-nums">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(durationSec)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-colors ${
                hasAudio
                  ? 'text-[var(--text-secondary)] hover:text-[var(--gold)]'
                  : 'text-[var(--text-muted)]/60 hover:text-[var(--text-secondary)]'
              }`}
              title={
                !hasAudio
                  ? 'الصوت (لم يتم اختيار صوت بعد)'
                  : isMuted
                  ? 'إلغاء كتم الصوت'
                  : 'كتم الصوت'
              }
              aria-label={isMuted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            {!compact && (
              <button
                type="button"
                onClick={() => setIsFullscreen(true)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--gold)] transition-colors"
                title="تكبير المعاينة لملء الشاشة"
                aria-label="تكبير المعاينة لملء الشاشة"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Fullscreen Preview Modal */}
      {isFullscreen && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="معاينة بملء الشاشة"
        >
          <div className="mb-3 flex w-full max-w-4xl items-center justify-between text-white">
            <span className="text-sm font-medium">
              {hadith?.isFreeText
                ? 'نص حر بالكامل'
                : hadith
                ? `${hadith.bookName} — ${hadith.chapterTitle}`
                : 'معاينة الفيديو'}
            </span>
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs hover:bg-white/20 transition-colors"
            >
              <Minimize2 className="h-4 w-4" />
              <span>إغلاق</span>
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="relative flex max-h-[82vh] max-w-[92vw] items-center justify-center overflow-hidden rounded-xl shadow-2xl">
            <canvas
              ref={fullscreenCanvasRef}
              onClick={togglePlay}
              className="max-h-[82vh] max-w-[92vw] cursor-pointer object-contain"
            />
          </div>
          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={togglePlay}
              className="flex items-center gap-2 rounded-lg bg-[#d4a84b] px-5 py-2 text-sm font-bold text-slate-950 hover:bg-[#e2bd6c] transition-colors"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>{isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}</span>
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="flex items-center gap-2 rounded-lg bg-white/15 px-4 py-2 text-sm text-white hover:bg-white/25 transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
              <span>إعادة</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
