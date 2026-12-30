import React, { useRef } from 'react';
import {
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { DEFAULT_LOGO_SETTINGS } from '../data/presets';
import {
  LogoAnchor,
  LogoAnimation,
  LogoFilter,
  LogoSettings,
  LogoShape,
} from '../types/studio';
import { CollapsibleSection } from './CollapsibleSection';

interface LogoPanelProps {
  logo: LogoSettings;
  onChange: (patch: Partial<LogoSettings>) => void;
}

const ANCHOR_GRID: { id: LogoAnchor; label: string }[] = [
  { id: 'top-right', label: 'أعلى يمين' },
  { id: 'top-center', label: 'أعلى وسط' },
  { id: 'top-left', label: 'أعلى يسار' },
  { id: 'middle-right', label: 'وسط يمين' },
  { id: 'center', label: 'المنتصف' },
  { id: 'middle-left', label: 'وسط يسار' },
  { id: 'bottom-right', label: 'أسفل يمين' },
  { id: 'bottom-center', label: 'أسفل وسط' },
  { id: 'bottom-left', label: 'أسفل يسار' },
];

const SHAPE_OPTIONS: { id: LogoShape; label: string }[] = [
  { id: 'original', label: 'أصلي' },
  { id: 'circle', label: 'دائري' },
  { id: 'rounded', label: 'مدوّر' },
  { id: 'square', label: 'مربع' },
];

const FILTER_OPTIONS: { id: LogoFilter; label: string }[] = [
  { id: 'none', label: 'الألوان الأصلية' },
  { id: 'brightWhite', label: 'أبيض نقي' },
  { id: 'gold', label: 'تذهيب دافئ' },
  { id: 'grayscale', label: 'أبيض وأسود' },
  { id: 'invert', label: 'عكس الألوان' },
];

const ANIMATION_OPTIONS: { id: LogoAnimation; label: string }[] = [
  { id: 'none', label: 'ثابت' },
  { id: 'fade', label: 'تلاشي بالبداية' },
  { id: 'pulse', label: 'نبض هادئ' },
];

export const LogoPanel: React.FC<LogoPanelProps> = ({ logo, onChange }) => {
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleUploadLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({
          imageUrl: reader.result,
          fileName: file.name,
          enabled: true,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveLogo = () => {
    onChange({
      imageUrl: null,
      fileName: '',
    });
  };

  const handleResetLogo = () => {
    onChange({
      ...DEFAULT_LOGO_SETTINGS,
      imageUrl: logo.imageUrl,
      fileName: logo.fileName,
      enabled: Boolean(logo.imageUrl),
    });
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Header & Upload */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
        <div className="flex items-center gap-3 min-w-0">
          {logo.imageUrl ? (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-1">
              <img
                src={logo.imageUrl}
                alt="معاينة الشعار"
                referrerPolicy="no-referrer"
                className="max-h-full max-w-full object-contain"
              />
            </div>
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[10px] text-[var(--text-muted)] text-center px-1">
              لا يوجد شعار
            </div>
          )}
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              الشعار واللوكو (Logo)
            </h3>
            <p className="truncate text-xs text-[var(--text-muted)]">
              {logo.fileName || 'ارفع شعار قناتك (PNG شفاف، SVG، JPG، أو WebP)'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleUploadLogo}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-1.5 rounded-lg bg-[var(--gold)] px-4 py-2 text-xs font-bold text-white dark:text-slate-950 hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{logo.imageUrl ? 'تغيير الشعار' : 'رفع شعار / لوكو'}</span>
          </button>

          {logo.imageUrl && (
            <button
              type="button"
              onClick={handleRemoveLogo}
              className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--danger)] hover:bg-red-500/10 transition-colors"
              title="حذف الشعار"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>حذف</span>
            </button>
          )}
        </div>
      </div>

      {!logo.imageUrl ? (
        <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-10 px-4 text-center">
          <p className="text-sm font-medium text-[var(--text-secondary)]">
            لم يتم رفع شعار بعد
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            بعد رفع الشعار ستظهر لك جميع أدوات التحكم: الموضع من 9 نقاط، الإزاحة الدقيقة، الحجم، الشفافية، الدوران، الشكل والقص، الإطار، الظل، الخلفية، الألوان (تذهيب أو أبيض نقي)، والحركة.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
          {/* Enable / Behind Text / Reset */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-primary)]">
              <label className="flex cursor-pointer items-center gap-2 font-bold">
                <input
                  type="checkbox"
                  checked={logo.enabled}
                  onChange={(e) => onChange({ enabled: e.target.checked })}
                  className="accent-[var(--gold)]"
                />
                <span>إظهار الشعار على الفيديو</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={logo.behindText}
                  onChange={(e) => onChange({ behindText: e.target.checked })}
                  className="accent-[var(--gold)]"
                />
                <span>وضع الشعار خلف النصوص (كعلامة مائية)</span>
              </label>
            </div>

            <button
              type="button"
              onClick={handleResetLogo}
              className="flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--gold)] transition-colors"
            >
              <RotateCcw className="h-3 w-3" />
              <span>إعادة ضبط الشعار</span>
            </button>
          </div>

          {/* Position, Size, Opacity & Rotation */}
          <CollapsibleSection
            title="الموضع السريع، الحجم، والتدوير"
            subtitle="شبكة 9 نقاط ارتكاز مع إزاحة دقيقة X / Y"
            defaultOpen={true}
            badge={`${logo.size}px`}
          >
          {/* 9-Point Position Anchor */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-[var(--text-primary)]">
              الموضع السريع (9 نقاط ارتكاز)
            </label>
            <div className="grid grid-cols-3 gap-1.5 max-w-md">
              {ANCHOR_GRID.map((pos) => (
                <button
                  key={pos.id}
                  type="button"
                  onClick={() => onChange({ anchor: pos.id, offsetX: 0, offsetY: 0 })}
                  className={`rounded-lg border py-2 text-[11px] font-medium transition-colors ${
                    logo.anchor === pos.id
                      ? 'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--text-primary)] font-bold'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--gold)]/50'
                  }`}
                >
                  {pos.label}
                </button>
              ))}
            </div>
          </div>

          {/* Size, Opacity, Rotation */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-secondary)]">حجم الشعار</span>
                <span className="font-bold text-[var(--text-primary)] tabular-nums">{logo.size}px</span>
              </div>
              <input
                type="range"
                min={36}
                max={480}
                step={4}
                value={logo.size}
                onChange={(e) => onChange({ size: parseInt(e.target.value, 10) })}
                className="studio-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-secondary)]">الشفافية</span>
                <span className="font-bold text-[var(--text-primary)] tabular-nums">
                  {Math.round(logo.opacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                value={logo.opacity}
                onChange={(e) => onChange({ opacity: parseFloat(e.target.value) })}
                className="studio-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-secondary)]">زاوية الدوران</span>
                <span className="font-bold text-[var(--text-primary)] tabular-nums">
                  {logo.rotation}°
                </span>
              </div>
              <input
                type="range"
                min={-180}
                max={180}
                step={1}
                value={logo.rotation}
                onChange={(e) => onChange({ rotation: parseInt(e.target.value, 10) })}
                className="studio-slider"
              />
            </div>
          </div>

          {/* Fine Offset X / Y */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-secondary)]">إزاحة أفقية دقيقة (X)</span>
                <span className="font-bold text-[var(--text-primary)] tabular-nums">{logo.offsetX}</span>
              </div>
              <input
                type="range"
                min={-380}
                max={380}
                step={4}
                value={logo.offsetX}
                onChange={(e) => onChange({ offsetX: parseInt(e.target.value, 10) })}
                className="studio-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-secondary)]">إزاحة عمودية دقيقة (Y)</span>
                <span className="font-bold text-[var(--text-primary)] tabular-nums">{logo.offsetY}</span>
              </div>
              <input
                type="range"
                min={-480}
                max={480}
                step={4}
                value={logo.offsetY}
                onChange={(e) => onChange({ offsetY: parseInt(e.target.value, 10) })}
                className="studio-slider"
              />
            </div>
          </div>
          </CollapsibleSection>

          <CollapsibleSection
            title="شكل وقص الشعار وفلتر الألوان"
            subtitle="دائري، مربع، ناعم الزوايا، أو تحويل لوني ذهبي/أبيض"
            defaultOpen={false}
          >
          {/* Shape / Clipping & Radius */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[var(--text-primary)]">شكل وقص الشعار</span>
              <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-muted)] p-1">
                {SHAPE_OPTIONS.map((sh) => (
                  <button
                    key={sh.id}
                    type="button"
                    onClick={() => onChange({ shape: sh.id })}
                    className={`flex-1 rounded-md py-1.5 text-[11px] font-medium transition-colors ${
                      logo.shape === sh.id
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {sh.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[var(--text-primary)]">حركة الشعار</span>
              <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-muted)] p-1">
                {ANIMATION_OPTIONS.map((an) => (
                  <button
                    key={an.id}
                    type="button"
                    onClick={() => onChange({ animation: an.id })}
                    className={`flex-1 rounded-md py-1.5 text-[11px] font-medium transition-colors ${
                      logo.animation === an.id
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {an.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {logo.shape === 'rounded' && (
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-secondary)]">درجة تدوير الحواف</span>
                <span className="font-bold text-[var(--text-primary)] tabular-nums">
                  {logo.borderRadius}px
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={80}
                step={2}
                value={logo.borderRadius}
                onChange={(e) => onChange({ borderRadius: parseInt(e.target.value, 10) })}
                className="studio-slider"
              />
            </div>
          )}

          {/* Color Filter for Logo */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold text-[var(--text-primary)]">
              تأثير لوني على الشعار (مفيد للشعارات الداكنة أو الفاتحة)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {FILTER_OPTIONS.map((fl) => (
                <button
                  key={fl.id}
                  type="button"
                  onClick={() => onChange({ filter: fl.id })}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    logo.filter === fl.id
                      ? 'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  {fl.label}
                </button>
              ))}
            </div>
          </div>
          </CollapsibleSection>

          <CollapsibleSection
            title="الإطار والظل وخلفية الشعار"
            subtitle="حدود ملونة، ظل ناعم، وقاعدة خلفية خلف اللوكو"
            defaultOpen={false}
          >
          {/* Border & Shadow */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[var(--text-secondary)]">إطار حول الشعار</span>
                <div className="flex items-center gap-1.5">
                  <span className="tabular-nums text-[var(--text-primary)]">{logo.borderWidth}px</span>
                  <input
                    type="color"
                    value={logo.borderColor}
                    onChange={(e) => onChange({ borderColor: e.target.value })}
                    className="h-5 w-6 cursor-pointer border-0 bg-transparent"
                  />
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                step={1}
                value={logo.borderWidth}
                onChange={(e) => onChange({ borderWidth: parseInt(e.target.value, 10) })}
                className="studio-slider"
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs">
                <label className="flex cursor-pointer items-center gap-1.5 font-bold text-[var(--text-secondary)]">
                  <input
                    type="checkbox"
                    checked={logo.shadowEnabled}
                    onChange={(e) => onChange({ shadowEnabled: e.target.checked })}
                    className="accent-[var(--gold)]"
                  />
                  <span>ظل الشعار</span>
                </label>
                <div className="flex items-center gap-1.5">
                  <span className="tabular-nums text-[var(--text-primary)]">{logo.shadowBlur}px</span>
                  <input
                    type="color"
                    value={logo.shadowColor.startsWith('#') ? logo.shadowColor : '#000000'}
                    onChange={(e) => onChange({ shadowColor: e.target.value })}
                    className="h-5 w-6 cursor-pointer border-0 bg-transparent"
                  />
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={36}
                step={1}
                disabled={!logo.shadowEnabled}
                value={logo.shadowBlur}
                onChange={(e) => onChange({ shadowBlur: parseInt(e.target.value, 10) })}
                className="studio-slider disabled:opacity-40"
              />
            </div>
          </div>

          {/* Translucent Background Card behind Logo */}
          <div className="flex flex-col gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
            <div className="flex items-center justify-between">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={logo.bgEnabled}
                  onChange={(e) => onChange({ bgEnabled: e.target.checked })}
                  className="accent-[var(--gold)]"
                />
                <span>خلفية / قاعدة ملونة تحت الشعار</span>
              </label>
              {logo.bgEnabled && (
                <input
                  type="color"
                  value={logo.bgColor}
                  onChange={(e) => onChange({ bgColor: e.target.value })}
                  className="h-6 w-7 cursor-pointer border-0 bg-transparent"
                />
              )}
            </div>
            {logo.bgEnabled && (
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[10px] text-[var(--text-muted)]">
                    <span>شفافية الخلفية</span>
                    <span className="tabular-nums">{Math.round(logo.bgOpacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={logo.bgOpacity}
                    onChange={(e) => onChange({ bgOpacity: parseFloat(e.target.value) })}
                    className="studio-slider"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[10px] text-[var(--text-muted)]">
                    <span>هامش حول الشعار</span>
                    <span className="tabular-nums">{logo.bgPadding}px</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={48}
                    step={2}
                    value={logo.bgPadding}
                    onChange={(e) => onChange({ bgPadding: parseInt(e.target.value, 10) })}
                    className="studio-slider"
                  />
                </div>
              </div>
            )}
          </div>
          </CollapsibleSection>
        </div>
      )}
    </div>
  );
};
