import React from 'react';
import {
  CheckCircle2,
  Download,
  Film,
  Loader2,
  XCircle,
} from 'lucide-react';
import { QUALITY_PRESETS, getCanvasDimensions } from '../data/presets';
import { ExportVideoResult } from '../engine/videoExporter';
import {
  AudioSettings,
  ExportSettings,
  ShiaHadith,
  StudioDesignSettings,
} from '../types/studio';

interface ExportPanelProps {
  hadith: ShiaHadith;
  design: StudioDesignSettings;
  audio: AudioSettings;
  exportSettings: ExportSettings;
  onChange: (patch: Partial<ExportSettings>) => void;
  isExporting: boolean;
  exportProgress: number;
  exportStage: string;
  exportError: string | null;
  exportedVideo: ExportVideoResult | null;
  onStartExport: () => void;
  onCancelExport: () => void;
}

export const ExportPanel: React.FC<ExportPanelProps> = ({
  hadith,
  design,
  audio,
  exportSettings,
  onChange,
  isExporting,
  exportProgress,
  exportStage,
  exportError,
  exportedVideo,
  onStartExport,
  onCancelExport,
}) => {
  const dims = getCanvasDimensions(design.aspectRatio, exportSettings.quality);
  const hasVoice = audio.sourceType !== 'none' && Boolean(audio.audioUrl);

  return (
    <div className="flex flex-col gap-5">
      {/* Quality & FPS & Duration Controls */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex flex-col gap-5">
        <div>
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            إعدادات جودة وتصدير الفيديو
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            يتم توليد الفيديو مباشرة داخل المتصفح بتطابق تام مع المعاينة وبدون أي علامة مائية إجبارية
          </p>
        </div>

        {/* Quality Presets */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {QUALITY_PRESETS.map((q) => {
            const active = exportSettings.quality === q.id;
            const d = getCanvasDimensions(design.aspectRatio, q.id);
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => onChange({ quality: q.id })}
                disabled={isExporting}
                className={`rounded-xl border p-3.5 text-right transition-colors disabled:opacity-60 ${
                  active
                    ? 'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--gold)]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold tabular-nums">{q.label}</span>
                  <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
                    {d.width}×{d.height}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">{q.desc}</p>
              </button>
            );
          })}
        </div>

        {/* FPS & Duration */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-[var(--text-primary)]">
              معدل الإطارات (FPS)
            </label>
            <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-muted)] p-1">
              {([30, 60] as const).map((fps) => (
                <button
                  key={fps}
                  type="button"
                  disabled={isExporting}
                  onClick={() => onChange({ fps })}
                  className={`flex-1 rounded-md py-2 text-xs font-medium transition-colors tabular-nums ${
                    exportSettings.fps === fps
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {fps} إطار / ثانية
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-[var(--text-primary)]">
                مدة الفيديو (بالثواني)
              </label>
              <div className="flex items-center gap-2">
                {hasVoice && audio.durationSec >= 3 && (
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() =>
                      onChange({ durationSec: Math.min(90, Math.ceil(audio.durationSec)) })
                    }
                    className="text-[11px] font-medium text-[var(--gold)] hover:underline"
                  >
                    مطابقة مدة الصوت ({Math.ceil(audio.durationSec)}ث)
                  </button>
                )}
                <span className="text-xs font-bold text-[var(--text-primary)] tabular-nums">
                  {exportSettings.durationSec} ثانية
                </span>
              </div>
            </div>
            <input
              type="range"
              min={5}
              max={60}
              step={1}
              disabled={isExporting}
              value={exportSettings.durationSec}
              onChange={(e) => onChange({ durationSec: parseInt(e.target.value, 10) })}
              className="studio-slider"
            />
            <div className="flex justify-between text-[10px] text-[var(--text-muted)] tabular-nums">
              <span>5 ثوانٍ</span>
              <span>30 ثانية</span>
              <span>60 ثانية</span>
            </div>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
          <span>
            المصدر: <strong className="text-[var(--text-primary)]">{hadith.bookName}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            الأبعاد:{' '}
            <strong className="text-[var(--text-primary)] tabular-nums">
              {dims.width}×{dims.height} ({design.aspectRatio})
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            الصوت:{' '}
            <strong className="text-[var(--text-primary)]">
              {hasVoice ? audio.audioName : audio.ambientSound !== 'none' ? 'خلفية طبيعية هادئة' : 'بدون صوت'}
            </strong>
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          {!isExporting ? (
            <button
              type="button"
              onClick={onStartExport}
              className="flex flex-1 min-w-[200px] items-center justify-center gap-2 rounded-xl bg-[var(--gold)] px-6 py-3.5 text-sm font-bold text-white dark:text-slate-950 shadow-sm hover:opacity-90 transition-opacity"
            >
              <Film className="h-4 w-4" />
              <span>تصدير الفيديو الآن</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onCancelExport}
              className="flex flex-1 min-w-[200px] items-center justify-center gap-2 rounded-xl bg-[var(--danger)] px-6 py-3.5 text-sm font-bold text-white hover:opacity-90 transition-opacity"
            >
              <XCircle className="h-4 w-4" />
              <span>إلغاء التصدير</span>
            </button>
          )}
        </div>

        {/* Progress Bar */}
        {isExporting && (
          <div className="flex flex-col gap-2 rounded-xl border border-[var(--gold)]/30 bg-[var(--gold-soft)] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-[var(--text-primary)]">
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--gold)]" />
                <span>{exportStage}</span>
              </div>
              <span className="font-bold tabular-nums">{exportProgress}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
              <div
                className="h-full rounded-full bg-[var(--gold)] transition-all duration-200"
                style={{ width: `${exportProgress}%` }}
              />
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              يُرجى إبقاء هذه الصفحة مفتوحة حتى يكتمل تسجيل الفيديو وتجهيز ملف التحميل.
            </p>
          </div>
        )}

        {exportError && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-[var(--danger)]">
            {exportError}
          </div>
        )}
      </div>

      {/* Exported Video Result Card */}
      {exportedVideo && !isExporting && (
        <div className="flex flex-col gap-4 rounded-xl border border-[var(--teal)]/40 bg-[var(--teal-soft)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <CheckCircle2 className="h-5 w-5 text-[var(--teal)]" />
              <span>تم تصدير الفيديو بنجاح وجاهز للنشر!</span>
            </div>
            <span className="text-xs text-[var(--text-secondary)] tabular-nums">
              {(exportedVideo.blob.size / (1024 * 1024)).toFixed(2)} MB · {exportedVideo.extension.toUpperCase()}
            </span>
          </div>

          <div className="overflow-hidden rounded-xl bg-black border border-[var(--border-subtle)] flex items-center justify-center max-h-[380px]">
            <video
              src={exportedVideo.url}
              controls
              playsInline
              className="max-h-[380px] w-auto object-contain"
            />
          </div>

          <a
            href={exportedVideo.url}
            download={exportedVideo.fileName}
            className="flex items-center justify-center gap-2 rounded-xl bg-[var(--teal)] px-6 py-3 text-sm font-bold text-white hover:opacity-90 transition-opacity"
          >
            <Download className="h-4 w-4" />
            <span>تحميل الفيديو ({exportedVideo.fileName})</span>
          </a>
        </div>
      )}
    </div>
  );
};
