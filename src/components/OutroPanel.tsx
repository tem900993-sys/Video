import React, { useRef } from 'react';
import {
  Clock,
  Eye,
  EyeOff,
  Frame,
  ImagePlus,
  Plus,
  RotateCcw,
  Sparkles,
  Type,
  Upload,
} from 'lucide-react';
import {
  ARABIC_FONTS,
  DEFAULT_OUTRO_SETTINGS,
  FRAME_STYLES,
  OUTRO_EFFECTS,
  OUTRO_LOGO_ANIMATIONS,
  OUTRO_TEXT_TEMPLATES,
  OUTRO_TRANSITIONS,
} from '../data/presets';
import {
  LogoSettings,
  OutroBgMode,
  OutroLogoAnimation,
  OutroLogoShape,
  OutroSettings,
  OutroTransition,
} from '../types/studio';

interface OutroPanelProps {
  outro: OutroSettings;
  logo: LogoSettings;
  durationSec: number;
  previewOutroMode: boolean;
  onChange: (patch: Partial<OutroSettings>) => void;
  onLogoChange: (patch: Partial<LogoSettings>) => void;
  onTogglePreviewOutro: () => void;
  onExtendDuration: (extraSec: number) => void;
}

const BG_MODES: { id: OutroBgMode; label: string }[] = [
  { id: 'gradient', label: 'تدرج ملكي' },
  { id: 'solid', label: 'لون موحد' },
  { id: 'blurCurrent', label: 'تعتيم الخلفية' },
  { id: 'matchDark', label: 'تغشية داكنة' },
];

const LOGO_SHAPES: { id: OutroLogoShape; label: string }[] = [
  { id: 'follow', label: 'حسب اللوكو' },
  { id: 'original', label: 'أصلي' },
  { id: 'circle', label: 'دائري' },
  { id: 'rounded', label: 'زوايا ناعمة' },
  { id: 'square', label: 'مربع' },
];

const TEXT_ANIMS: { id: OutroSettings['textAnimation']; label: string }[] = [
  { id: 'rise', label: 'صعود ناعم' },
  { id: 'fade', label: 'تلاشي هادئ' },
  { id: 'zoom', label: 'تقريب لطيف' },
  { id: 'none', label: 'ثابت' },
];

export const OutroPanel: React.FC<OutroPanelProps> = ({
  outro,
  logo,
  durationSec,
  previewOutroMode,
  onChange,
  onLogoChange,
  onTogglePreviewOutro,
  onExtendDuration,
}) => {
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const effectiveOutroDur = Math.min(
    Math.max(1.5, outro.durationSec || 4),
    Math.max(1.5, durationSec - 1)
  );
  const outroStartSec = Math.max(0, durationSec - effectiveOutroDur);

  const handleUploadLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLogoChange({
          imageUrl: reader.result,
          fileName: file.name,
        });
        if (!outro.showLogo) {
          onChange({ showLogo: true });
        }
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleReset = () => {
    onChange({ ...DEFAULT_OUTRO_SETTINGS, enabled: outro.enabled });
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Header & Master Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
        <div className="flex flex-col gap-0.5 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              خاتمة الفيديو مع الشعار المرفق
            </h3>
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            أضف مشهداً ختامياً أنيقاً يظهر فيه اللوكو المرفق مع مؤثرات وانتقالات وعدادات مخصصة
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onTogglePreviewOutro}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
              previewOutroMode
                ? 'border-[var(--gold)] bg-[var(--gold)] text-white dark:text-slate-950'
                : 'border-[var(--gold)]/60 bg-[var(--gold-soft)] text-[var(--gold)] hover:bg-[var(--gold)] hover:text-white dark:hover:text-slate-950'
            }`}
          >
            {previewOutroMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{previewOutroMode ? 'إنهاء معاينة الخاتمة' : 'معاينة الخاتمة الآن'}</span>
          </button>

          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)]">
            <input
              type="checkbox"
              checked={outro.enabled}
              onChange={(e) => onChange({ enabled: e.target.checked })}
              className="accent-[var(--gold)]"
            />
            <span>{outro.enabled ? 'مفعّلة' : 'غير مفعّلة'}</span>
          </label>
        </div>
      </div>

      {/* Section 1: Duration & Timing Counters */}
      <div className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
            <Clock className="h-3.5 w-3.5 text-[var(--gold)]" />
            <span>المدة والعدادات الزمنية للخاتمة</span>
          </div>
          <span className="text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
            {outro.enabled
              ? `تظهر من الثانية ${outroStartSec.toFixed(1)} إلى ${durationSec.toFixed(1)}`
              : 'فعّل الخاتمة لإدراجها في نهاية الفيديو'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[var(--text-secondary)]">مدة شاشة الخاتمة</span>
              <span className="font-bold text-[var(--text-primary)] tabular-nums">
                {outro.durationSec.toFixed(1)} ثانية
              </span>
            </div>
            <input
              type="range"
              min={2}
              max={12}
              step={0.5}
              value={outro.durationSec}
              onChange={(e) => onChange({ durationSec: parseFloat(e.target.value) })}
              className="studio-slider"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[var(--text-secondary)]">سرعة الانتقال للدخول</span>
              <span className="font-bold text-[var(--text-primary)] tabular-nums">
                {outro.transitionDurationSec.toFixed(1)} ثانية
              </span>
            </div>
            <input
              type="range"
              min={0.3}
              max={2.2}
              step={0.1}
              value={outro.transitionDurationSec}
              onChange={(e) => onChange({ transitionDurationSec: parseFloat(e.target.value) })}
              className="studio-slider"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
          <p className="text-[11px] text-[var(--text-secondary)]">
            مدة الفيديو الإجمالية الحالية:{' '}
            <strong className="text-[var(--text-primary)] tabular-nums">{durationSec} ثانية</strong>
            {durationSec <= outro.durationSec + 2 && (
              <span className="mr-1.5 text-[var(--gold)]">
                (قصيرة نسبياً — يُنصح بتمديدها)
              </span>
            )}
          </p>
          <button
            type="button"
            onClick={() => onExtendDuration(Math.round(outro.durationSec))}
            className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-bold text-[var(--gold)] hover:border-[var(--gold)] transition-colors"
          >
            <Plus className="h-3 w-3" />
            <span>إضافة +{Math.round(outro.durationSec)} ث للفيديو</span>
          </button>
        </div>
      </div>

      {/* Section 2: Attached Logo Controls inside Outro */}
      <div className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
            <ImagePlus className="h-3.5 w-3.5 text-[var(--gold)]" />
            <span>الشعار المرفق (اللوكو) في الخاتمة</span>
          </div>
          <label className="flex cursor-pointer items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={outro.showLogo}
              onChange={(e) => onChange({ showLogo: e.target.checked })}
              className="accent-[var(--gold)]"
            />
            <span>إظهار اللوكو</span>
          </label>
        </div>

        {/* Attached logo preview + upload button */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)]">
              {logo.imageUrl ? (
                <img
                  src={logo.imageUrl}
                  alt="الشعار المرفق"
                  className="h-full w-full object-contain"
                />
              ) : (
                <ImagePlus className="h-5 w-5 text-[var(--text-muted)]" />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                {logo.imageUrl ? logo.fileName || 'الشعار المرفق جاهز للخاتمة' : 'لم يتم إرفاق لوكو بعد'}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                يتم استخدام نفس الشعار المرفوع في قسم «الشعار واللوكو» تلقائياً
              </p>
            </div>
          </div>

          <div>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadLogo}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              className="flex items-center gap-1.5 rounded-lg border border-[var(--gold)]/60 bg-[var(--gold-soft)] px-3 py-1.5 text-[11px] font-bold text-[var(--gold)] hover:bg-[var(--gold)] hover:text-white dark:hover:text-slate-950 transition-colors whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{logo.imageUrl ? 'تغيير الشعار' : 'رفع شعار الآن'}</span>
            </button>
          </div>
        </div>

        {outro.showLogo && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[var(--text-secondary)]">حجم اللوكو في الخاتمة</span>
                  <span className="font-bold text-[var(--text-primary)] tabular-nums">
                    {outro.logoSize}px
                  </span>
                </div>
                <input
                  type="range"
                  min={80}
                  max={420}
                  step={5}
                  value={outro.logoSize}
                  onChange={(e) => onChange({ logoSize: parseInt(e.target.value, 10) })}
                  className="studio-slider"
                />
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-[var(--text-secondary)]">حركة دخول اللوكو</span>
                <select
                  value={outro.logoAnimation}
                  onChange={(e) =>
                    onChange({ logoAnimation: e.target.value as OutroLogoAnimation })
                  }
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
                >
                  {OUTRO_LOGO_ANIMATIONS.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] text-[var(--text-secondary)]">شكل قص الشعار</span>
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
                {LOGO_SHAPES.map((sh) => (
                  <button
                    key={sh.id}
                    type="button"
                    onClick={() => onChange({ logoShape: sh.id })}
                    className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                      outro.logoShape === sh.id
                        ? 'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {sh.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {outro.logoShape === 'rounded' && (
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[var(--text-secondary)]">انحناء الزوايا</span>
                    <span className="font-bold tabular-nums">{outro.logoBorderRadius}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={90}
                    step={2}
                    value={outro.logoBorderRadius}
                    onChange={(e) => onChange({ logoBorderRadius: parseInt(e.target.value, 10) })}
                    className="studio-slider"
                  />
                </div>
              )}

              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[var(--text-secondary)]">سمك إطار الشعار</span>
                  <span className="font-bold tabular-nums">{outro.logoBorderWidth}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={14}
                  step={1}
                  value={outro.logoBorderWidth}
                  onChange={(e) => onChange({ logoBorderWidth: parseInt(e.target.value, 10) })}
                  className="studio-slider"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-3">
                <span className="text-[11px] text-[var(--text-secondary)]">لون الإطار</span>
                <input
                  type="color"
                  value={outro.logoBorderColor}
                  onChange={(e) => onChange({ logoBorderColor: e.target.value })}
                  className="h-7 w-9 cursor-pointer rounded border border-[var(--border-subtle)] bg-transparent"
                />
              </div>
            </div>

            {/* Glow behind logo */}
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 sm:grid-cols-3 sm:items-center">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={outro.logoGlowEnabled}
                  onChange={(e) => onChange({ logoGlowEnabled: e.target.checked })}
                  className="accent-[var(--gold)]"
                />
                <span>هالة وهج خلف الشعار</span>
              </label>

              {outro.logoGlowEnabled && (
                <>
                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[var(--text-secondary)]">شدة الوهج</span>
                      <span className="font-bold tabular-nums">
                        {Math.round(outro.logoGlowIntensity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1.4}
                      step={0.05}
                      value={outro.logoGlowIntensity}
                      onChange={(e) =>
                        onChange({ logoGlowIntensity: parseFloat(e.target.value) })
                      }
                      className="studio-slider"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <span className="text-[11px] text-[var(--text-secondary)]">لون الوهج</span>
                    <input
                      type="color"
                      value={outro.logoGlowColor}
                      onChange={(e) => onChange({ logoGlowColor: e.target.value })}
                      className="h-7 w-9 cursor-pointer rounded border border-[var(--border-subtle)] bg-transparent"
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Section 3: Transitions, Background & Special Outro Effects */}
      <div className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
          <Sparkles className="h-3.5 w-3.5 text-[var(--gold)]" />
          <span>المؤثرات الخاصة، الانتقال، والخلفية</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] text-[var(--text-secondary)]">انتقال الدخول للخاتمة</span>
            <select
              value={outro.transition}
              onChange={(e) => onChange({ transition: e.target.value as OutroTransition })}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
            >
              {OUTRO_TRANSITIONS.map((tr) => (
                <option key={tr.id} value={tr.id}>
                  {tr.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-[var(--text-secondary)]">كثافة مؤثر الخاتمة</span>
              <span className="font-bold text-[var(--text-primary)] tabular-nums">
                {Math.round(outro.effectIntensity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1.4}
              step={0.05}
              value={outro.effectIntensity}
              onChange={(e) => onChange({ effectIntensity: parseFloat(e.target.value) })}
              className="studio-slider mt-1.5"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] text-[var(--text-secondary)]">مؤثرات الخاتمة الخاصة</span>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {OUTRO_EFFECTS.map((ef) => (
              <button
                key={ef.id}
                type="button"
                onClick={() => onChange({ effect: ef.id })}
                className={`rounded-lg border px-2.5 py-2 text-[11px] font-medium transition-colors ${
                  outro.effect === ef.id
                    ? 'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--text-primary)] font-bold'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--gold)]/50'
                }`}
              >
                {ef.name}
              </button>
            ))}
          </div>
        </div>

        {/* Background Mode */}
        <div className="flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-3">
          <span className="text-[11px] font-bold text-[var(--text-secondary)]">خلفية الخاتمة</span>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {BG_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onChange({ bgMode: m.id })}
                className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                  outro.bgMode === m.id
                    ? 'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-center pt-1">
            {(outro.bgMode === 'solid' || outro.bgMode === 'gradient' || outro.bgMode === 'blurCurrent') && (
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                  <span>لون 1</span>
                  <input
                    type="color"
                    value={outro.bgColor1}
                    onChange={(e) => onChange({ bgColor1: e.target.value })}
                    className="h-6 w-8 cursor-pointer rounded border border-[var(--border-subtle)] bg-transparent"
                  />
                </label>
                {outro.bgMode === 'gradient' && (
                  <label className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                    <span>لون 2</span>
                    <input
                      type="color"
                      value={outro.bgColor2}
                      onChange={(e) => onChange({ bgColor2: e.target.value })}
                      className="h-6 w-8 cursor-pointer rounded border border-[var(--border-subtle)] bg-transparent"
                    />
                  </label>
                )}
              </div>
            )}

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[var(--text-secondary)]">تعتيم / شفافية الخلفية</span>
                <span className="font-bold tabular-nums">{Math.round(outro.bgOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={1}
                step={0.02}
                value={outro.bgOpacity}
                onChange={(e) => onChange({ bgOpacity: parseFloat(e.target.value) })}
                className="studio-slider"
              />
            </div>

            {outro.bgMode === 'blurCurrent' && (
              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[var(--text-secondary)]">ضبابية الصورة</span>
                  <span className="font-bold tabular-nums">{outro.blurAmount}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={28}
                  step={1}
                  value={outro.blurAmount}
                  onChange={(e) => onChange({ blurAmount: parseInt(e.target.value, 10) })}
                  className="studio-slider"
                />
              </div>
            )}
          </div>
        </div>

        {/* Outro Frame */}
        <div className="flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--text-secondary)]">
              <Frame className="h-3.5 w-3.5 text-[var(--gold)]" />
              <span>إطار الخاتمة</span>
            </div>
            <input
              type="color"
              value={outro.frameColor}
              onChange={(e) => onChange({ frameColor: e.target.value })}
              className="h-6 w-8 cursor-pointer border-0 bg-transparent"
              title="لون إطار الخاتمة"
            />
          </div>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {FRAME_STYLES.map((fr) => (
              <button
                key={fr.id}
                type="button"
                onClick={() => onChange({ frameStyle: fr.id })}
                className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                  outro.frameStyle === fr.id
                    ? 'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                {fr.name.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Section 4: Outro Texts & Templates */}
      <div className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
            <Type className="h-3.5 w-3.5 text-[var(--gold)]" />
            <span>نصوص وقوالب الخاتمة</span>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--gold)] transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
            <span>استعادة افتراضيات الخاتمة</span>
          </button>
        </div>

        {/* Templates */}
        <div className="flex flex-wrap gap-1.5">
          {OUTRO_TEXT_TEMPLATES.map((tpl) => (
            <button
              key={tpl.label}
              type="button"
              onClick={() =>
                onChange({
                  title: tpl.title,
                  subtitle: tpl.subtitle,
                  ctaText: tpl.ctaText,
                })
              }
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--gold)] hover:text-[var(--gold)] transition-colors"
            >
              {tpl.label}
            </button>
          ))}
        </div>

        {/* Title */}
        <div className="flex flex-col gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold text-[var(--text-secondary)]">العنوان الرئيسي</label>
            <input
              type="color"
              value={outro.titleColor}
              onChange={(e) => onChange({ titleColor: e.target.value })}
              className="h-6 w-7 cursor-pointer border-0 bg-transparent"
            />
          </div>
          <input
            type="text"
            value={outro.title}
            onChange={(e) => onChange({ title: e.target.value })}
            placeholder="مثال: اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَآلِ مُحَمَّدٍ"
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
          />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <select
              value={outro.titleFont}
              onChange={(e) => onChange({ titleFont: e.target.value })}
              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-xs text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
            >
              {ARABIC_FONTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
            <div className="flex flex-col gap-0.5">
              <div className="flex justify-between text-[10px] text-[var(--text-muted)]">
                <span>حجم العنوان</span>
                <span className="tabular-nums">{outro.titleSize}px</span>
              </div>
              <input
                type="range"
                min={26}
                max={80}
                step={2}
                value={outro.titleSize}
                onChange={(e) => onChange({ titleSize: parseInt(e.target.value, 10) })}
                className="studio-slider"
              />
            </div>
          </div>
        </div>

        {/* Subtitle */}
        <div className="flex flex-col gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold text-[var(--text-secondary)]">النص الفرعي</label>
            <input
              type="color"
              value={outro.subtitleColor}
              onChange={(e) => onChange({ subtitleColor: e.target.value })}
              className="h-6 w-7 cursor-pointer border-0 bg-transparent"
            />
          </div>
          <input
            type="text"
            value={outro.subtitle}
            onChange={(e) => onChange({ subtitle: e.target.value })}
            placeholder="مثال: شارك المقطع ليعمّ الأجر والثواب"
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
          />
          <div className="flex flex-col gap-0.5">
            <div className="flex justify-between text-[10px] text-[var(--text-muted)]">
              <span>حجم النص الفرعي</span>
              <span className="tabular-nums">{outro.subtitleSize}px</span>
            </div>
            <input
              type="range"
              min={16}
              max={50}
              step={1}
              value={outro.subtitleSize}
              onChange={(e) => onChange({ subtitleSize: parseInt(e.target.value, 10) })}
              className="studio-slider"
            />
          </div>
        </div>

        {/* CTA */}
        <div className="flex flex-col gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-[11px] font-bold text-[var(--text-secondary)]">
              دعوة المتابعة / اسم القناة
            </label>
            <div className="flex items-center gap-3">
              <label className="flex cursor-pointer items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={outro.ctaShowCard}
                  onChange={(e) => onChange({ ctaShowCard: e.target.checked })}
                  className="accent-[var(--gold)]"
                />
                <span>إطار خلفي</span>
              </label>
              <input
                type="color"
                value={outro.ctaColor}
                onChange={(e) => onChange({ ctaColor: e.target.value })}
                className="h-6 w-7 cursor-pointer border-0 bg-transparent"
                title="لون النص"
              />
              {outro.ctaShowCard && (
                <input
                  type="color"
                  value={outro.ctaCardColor}
                  onChange={(e) => onChange({ ctaCardColor: e.target.value })}
                  className="h-6 w-7 cursor-pointer border-0 bg-transparent"
                  title="لون الإطار الخلفي"
                />
              )}
            </div>
          </div>
          <input
            type="text"
            value={outro.ctaText}
            onChange={(e) => onChange({ ctaText: e.target.value })}
            placeholder="@اسم_القناة"
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
          />
          <div className="flex flex-col gap-0.5">
            <div className="flex justify-between text-[10px] text-[var(--text-muted)]">
              <span>حجم نص الدعوة</span>
              <span className="tabular-nums">{outro.ctaSize}px</span>
            </div>
            <input
              type="range"
              min={14}
              max={42}
              step={1}
              value={outro.ctaSize}
              onChange={(e) => onChange({ ctaSize: parseInt(e.target.value, 10) })}
              className="studio-slider"
            />
          </div>
        </div>

        {/* Layout & Animation Extras */}
        <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-subtle)] pt-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-[var(--text-secondary)]">إزاحة المحتوى عمودياً</span>
              <span className="font-bold tabular-nums">{outro.verticalOffset}</span>
            </div>
            <input
              type="range"
              min={-260}
              max={260}
              step={5}
              value={outro.verticalOffset}
              onChange={(e) => onChange({ verticalOffset: parseInt(e.target.value, 10) })}
              className="studio-slider"
            />
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[11px] text-[var(--text-secondary)]">حركة ظهور النصوص</span>
            <div className="grid grid-cols-4 gap-1 rounded-lg bg-[var(--bg-muted)] p-0.5">
              {TEXT_ANIMS.map((ta) => (
                <button
                  key={ta.id}
                  type="button"
                  onClick={() => onChange({ textAnimation: ta.id })}
                  className={`rounded-md py-1 text-[10px] font-medium ${
                    outro.textAnimation === ta.id
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm font-bold'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {ta.label.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={outro.showDivider}
              onChange={(e) => onChange({ showDivider: e.target.checked })}
              className="accent-[var(--gold)]"
            />
            <span>إظهار الفاصل الزخرفي بين العنوان والنص الفرعي</span>
          </label>
          {outro.showDivider && (
            <input
              type="color"
              value={outro.dividerColor}
              onChange={(e) => onChange({ dividerColor: e.target.value })}
              className="h-6 w-8 cursor-pointer border-0 bg-transparent"
              title="لون الفاصل الزخرفي"
            />
          )}
        </div>
      </div>
    </div>
  );
};
