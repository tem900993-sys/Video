import { QUALITY_PRESETS, getCanvasDimensions } from '../data/presets';
import { AudioSettings, ExportSettings, ShiaHadith, StudioDesignSettings } from '../types/studio';
import { StudioAudioEngine } from './audioEngine';
import { getActiveBackgroundImageUrl, preloadImage, renderStudioFrame } from './canvasRenderer';

export interface ExportVideoOptions {
  hadith: ShiaHadith;
  selectedExcerpt: string | null;
  design: StudioDesignSettings;
  audio: AudioSettings;
  exportSettings: ExportSettings;
  onProgress: (percent: number, stageText: string) => void;
  signal?: AbortSignal;
}

export interface ExportVideoResult {
  blob: Blob;
  url: string;
  extension: 'mp4' | 'webm';
  mimeType: string;
  fileName: string;
}

function pickSupportedMimeType(): { mimeType: string; extension: 'mp4' | 'webm' } {
  const candidates: { mimeType: string; extension: 'mp4' | 'webm' }[] = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', extension: 'mp4' },
    { mimeType: 'video/mp4', extension: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm' },
    { mimeType: 'video/webm', extension: 'webm' },
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: 'video/webm', extension: 'webm' };
}

export async function exportCoverImage({
  hadith,
  selectedExcerpt,
  design,
  timeSec = 2.5,
  durationSec = 10,
}: {
  hadith: ShiaHadith;
  selectedExcerpt: string | null;
  design: StudioDesignSettings;
  timeSec?: number;
  durationSec?: number;
}): Promise<void> {
  const { width, height } = getCanvasDimensions(design.aspectRatio, '1080p');
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('تعذر تهيئة محرك الكانفس لتصدير الغلاف');

  // Ensure fonts, background image, and logo image are ready
  await document.fonts.ready;
  const bgUrl = getActiveBackgroundImageUrl(design);
  const logoUrl =
    (design.logo?.enabled || (design.outro?.enabled && design.outro?.showLogo)) && design.logo?.imageUrl
      ? design.logo.imageUrl
      : null;
  const assetsToLoad: Promise<unknown>[] = [];
  if (bgUrl) assetsToLoad.push(preloadImage(bgUrl));
  if (logoUrl) assetsToLoad.push(preloadImage(logoUrl));
  if (assetsToLoad.length > 0) await Promise.all(assetsToLoad);

  renderStudioFrame({
    ctx,
    width,
    height,
    hadith,
    selectedExcerpt,
    design: { ...design, textAnimation: 'none' },
    timeSec,
    durationSec,
  });

  const dataUrl = canvas.toDataURL('image/png', 1.0);
  const link = document.createElement('a');
  const safeName = hadith.bookName.replace(/\s+/g, '-');
  link.download = `غلاف-${safeName}-${hadith.hadithNumber}.png`;
  link.href = dataUrl;
  link.click();
}

export async function exportStudioVideo({
  hadith,
  selectedExcerpt,
  design,
  audio,
  exportSettings,
  onProgress,
  signal,
}: ExportVideoOptions): Promise<ExportVideoResult> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('متصفحك لا يدعم تسجيل وتصدير الفيديو مباشرة. يُرجى استخدام Chrome أو Edge أو Safari الحديث.');
  }

  onProgress(3, 'جاري تجهيز الخطوط والخلفية والشعار...');
  await document.fonts.ready;
  const bgUrl = getActiveBackgroundImageUrl(design);
  const logoUrl =
    (design.logo?.enabled || (design.outro?.enabled && design.outro?.showLogo)) && design.logo?.imageUrl
      ? design.logo.imageUrl
      : null;
  const assetsToLoad: Promise<unknown>[] = [];
  if (bgUrl) assetsToLoad.push(preloadImage(bgUrl));
  if (logoUrl) assetsToLoad.push(preloadImage(logoUrl));
  if (assetsToLoad.length > 0) await Promise.all(assetsToLoad);

  const { width, height } = getCanvasDimensions(design.aspectRatio, exportSettings.quality);
  const qualityMeta = QUALITY_PRESETS.find((q) => q.id === exportSettings.quality) || QUALITY_PRESETS[1];

  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;
  const ctx = offscreen.getContext('2d');
  if (!ctx) throw new Error('تعذر إنشاء مساحة الرسم للتصدير');

  const durationSec = Math.max(3, exportSettings.durationSec);
  const fps = exportSettings.fps;

  // Render first frame before recording starts
  renderStudioFrame({
    ctx,
    width,
    height,
    hadith,
    selectedExcerpt,
    design,
    timeSec: 0,
    durationSec,
  });

  const canvasStream = offscreen.captureStream(fps);
  const combinedStream = new MediaStream();
  canvasStream.getVideoTracks().forEach((track) => combinedStream.addTrack(track));

  // Optional Audio Engine routing into recorded MediaStream
  const hasAudio = (audio.sourceType !== 'none' && Boolean(audio.audioUrl)) || audio.ambientSound !== 'none';
  const audioEngine = new StudioAudioEngine();
  if (hasAudio) {
    audioEngine.start(audio, durationSec, 0);
    const audioStream = audioEngine.getExportAudioStream();
    if (audioStream) {
      audioStream.getAudioTracks().forEach((track) => combinedStream.addTrack(track));
    }
  }

  const { mimeType, extension } = pickSupportedMimeType();
  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: qualityMeta.bitrate,
  });

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  return new Promise<ExportVideoResult>((resolve, reject) => {
    let rafId = 0;
    let settled = false;

    const cleanup = () => {
      cancelAnimationFrame(rafId);
      audioEngine.stop();
      audioEngine.dispose();
      canvasStream.getTracks().forEach((t) => t.stop());
    };

    const handleAbort = () => {
      if (settled) return;
      settled = true;
      try {
        if (recorder.state !== 'inactive') recorder.stop();
      } catch {
        // ignore
      }
      cleanup();
      reject(new Error('تم إلغاء عملية التصدير'));
    };

    if (signal) {
      signal.addEventListener('abort', handleAbort, { once: true });
    }

    recorder.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('حدث خطأ أثناء تسجيل إطارات الفيديو'));
    };

    recorder.onstop = () => {
      if (settled) return;
      settled = true;
      cleanup();
      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const safeBook = (hadith.bookName || 'نص').replace(/\s+/g, '-');
      onProgress(100, 'اكتمل التصدير بنجاح');
      resolve({
        blob,
        url,
        extension,
        mimeType,
        fileName: hadith.isFreeText
          ? `نص-حر-${design.aspectRatio.replace(':', 'x')}.${extension}`
          : `حديث-${safeBook}-${hadith.hadithNumber}-${design.aspectRatio.replace(':', 'x')}.${extension}`,
      });
    };

    recorder.start(250);
    const startWall = performance.now();
    onProgress(5, 'جاري تسجيل الفيديو بجودة عالية...');

    const tick = (now: number) => {
      if (settled) return;
      const elapsedSec = (now - startWall) / 1000;
      const clampedSec = Math.min(durationSec, elapsedSec);

      renderStudioFrame({
        ctx,
        width,
        height,
        hadith,
        selectedExcerpt,
        design,
        timeSec: clampedSec,
        durationSec,
      });

      const pct = Math.min(97, Math.round(5 + (clampedSec / durationSec) * 92));
      onProgress(pct, `جاري التصدير... ${clampedSec.toFixed(1)}ث / ${durationSec.toFixed(1)}ث`);

      if (elapsedSec >= durationSec) {
        onProgress(98, 'جاري تجميع ملف الفيديو النهائي...');
        recorder.stop();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
  });
}
