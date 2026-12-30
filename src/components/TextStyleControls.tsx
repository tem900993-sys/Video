import React from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  RotateCcw,
} from 'lucide-react';
import { ARABIC_FONTS, ENGLISH_FONTS } from '../data/presets';
import { TextHorizontalAlign } from '../types/studio';

export interface EditableTextStyle {
  fontFamily: string;
  fontSize: number;
  fontWeight: '400' | '600' | '700';
  color: string;
  opacity: number;
  align: TextHorizontalAlign;
  lineHeight: number;
  strokeWidth: number;
  strokeColor: string;
  shadowEnabled: boolean;
  shadowBlur: number;
  shadowColor: string;
  bgEnabled: boolean;
  bgColor: string;
  bgOpacity: number;
  bgRadius: number;
  bgPadding: number;
  offsetX: number;
  offsetY: number;
  spacingAfter?: number;
}

interface TextStyleControlsProps {
  style: EditableTextStyle;
  onChange: (patch: Partial<EditableTextStyle>) => void;
  onReset?: () => void;
  isEnglish?: boolean;
  minFontSize?: number;
  maxFontSize?: number;
  showSpacingAfter?: boolean;
  showAlign?: boolean;
  offsetXRange?: number;
  offsetYRange?: number;
}

const COLOR_SWATCHES = ['#f8f2e0', '#ffffff', '#d4a84b', '#f0cf7b', '#2fa588', '#241d11', '#152238'];

export const TextStyleControls: React.FC<TextStyleControlsProps> = ({
  style,
  onChange,
  onReset,
  isEnglish = false,
  minFontSize = 14,
  maxFontSize = 96,
  showSpacingAfter = true,
  showAlign = true,
  offsetXRange = 300,
  offsetYRange = 360,
}) => {
  const fonts = isEnglish
    ? ENGLISH_FONTS.map((f) => ({ id: f.id, label: f.label }))
    : ARABIC_FONTS.map((f) => ({ id: f.id, label: f.label }));

  return (
    <div className="flex flex-col gap-4">
      {/* Header Row with Reset */}
      {onReset && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--gold)] transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
            <span>إعادة ضبط هذا النص</span>
          </button>
        </div>
      )}

      {/* Font Family & Weight & Alignment */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-bold text-[var(--text-secondary)]">نوع الخط</label>
          <select
            value={style.fontFamily}
            onChange={(e) => onChange({ fontFamily: e.target.value })}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
          >
            {fonts.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-bold text-[var(--text-secondary)]">سُمك الخط</label>
          <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-muted)] p-1">
            {(['400', '600', '700'] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => onChange({ fontWeight: w })}
                className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-colors ${
                  style.fontWeight === w
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {w === '400' ? 'عادي' : w === '600' ? 'متوسط' : 'عريض'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Size, Line Height, Opacity */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--text-secondary)]">حجم الخط</span>
            <span className="font-bold text-[var(--text-primary)] tabular-nums">{style.fontSize}px</span>
          </div>
          <input
            type="range"
            min={minFontSize}
            max={maxFontSize}
            step={1}
            value={style.fontSize}
            onChange={(e) => onChange({ fontSize: parseInt(e.target.value, 10) })}
            className="studio-slider"
          />
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--text-secondary)]">تباعد الأسطر</span>
            <span className="font-bold text-[var(--text-primary)] tabular-nums">
              {style.lineHeight.toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min={1.1}
            max={2.6}
            step={0.05}
            value={style.lineHeight}
            onChange={(e) => onChange({ lineHeight: parseFloat(e.target.value) })}
            className="studio-slider"
          />
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--text-secondary)]">الشفافية</span>
            <span className="font-bold text-[var(--text-primary)] tabular-nums">
              {Math.round(style.opacity * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={style.opacity}
            onChange={(e) => onChange({ opacity: parseFloat(e.target.value) })}
            className="studio-slider"
          />
        </div>
      </div>

      {/* Color & Alignment */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-bold text-[var(--text-secondary)]">لون النص</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {COLOR_SWATCHES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onChange({ color: c })}
                style={{ backgroundColor: c }}
                className={`h-6 w-6 rounded-full border-2 transition-transform ${
                  style.color.toLowerCase() === c.toLowerCase()
                    ? 'scale-110 border-[var(--gold)]'
                    : 'border-[var(--border-subtle)]'
                }`}
                aria-label={c}
              />
            ))}
            <input
              type="color"
              value={style.color}
              onChange={(e) => onChange({ color: e.target.value })}
              className="h-6 w-7 cursor-pointer border-0 bg-transparent"
              title="لون مخصص"
            />
          </div>
        </div>

        {showAlign && (
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-bold text-[var(--text-secondary)]">المحاذاة</span>
            <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-muted)] p-1">
              {(
                [
                  { id: 'right', icon: AlignRight, label: 'يمين' },
                  { id: 'center', icon: AlignCenter, label: 'وسط' },
                  { id: 'left', icon: AlignLeft, label: 'يسار' },
                ] as const
              ).map(({ id, icon: Icon, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChange({ align: id })}
                  className={`flex flex-1 items-center justify-center gap-1 rounded-md py-1 text-[11px] font-medium transition-colors ${
                    style.align === id
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Position Offsets & Spacing */}
      <div className={`grid grid-cols-1 gap-3.5 ${showSpacingAfter ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--text-secondary)]">إزاحة أفقية (X)</span>
            <span className="font-bold text-[var(--text-primary)] tabular-nums">{style.offsetX}</span>
          </div>
          <input
            type="range"
            min={-offsetXRange}
            max={offsetXRange}
            step={4}
            value={style.offsetX}
            onChange={(e) => onChange({ offsetX: parseInt(e.target.value, 10) })}
            className="studio-slider"
          />
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--text-secondary)]">إزاحة عمودية (Y)</span>
            <span className="font-bold text-[var(--text-primary)] tabular-nums">{style.offsetY}</span>
          </div>
          <input
            type="range"
            min={-offsetYRange}
            max={offsetYRange}
            step={4}
            value={style.offsetY}
            onChange={(e) => onChange({ offsetY: parseInt(e.target.value, 10) })}
            className="studio-slider"
          />
        </div>

        {showSpacingAfter && typeof style.spacingAfter === 'number' && (
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[var(--text-secondary)]">المسافة أسفله</span>
              <span className="font-bold text-[var(--text-primary)] tabular-nums">
                {style.spacingAfter}px
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={80}
              step={2}
              value={style.spacingAfter}
              onChange={(e) => onChange({ spacingAfter: parseInt(e.target.value, 10) })}
              className="studio-slider"
            />
          </div>
        )}
      </div>

      {/* Outline (Stroke) & Shadow */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-[var(--text-secondary)]">حد / إطار حول الأحرف</span>
            <div className="flex items-center gap-1.5">
              <span className="tabular-nums text-[var(--text-primary)]">{style.strokeWidth}px</span>
              <input
                type="color"
                value={style.strokeColor}
                onChange={(e) => onChange({ strokeColor: e.target.value })}
                className="h-5 w-6 cursor-pointer border-0 bg-transparent"
                title="لون الحد"
              />
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={6}
            step={0.5}
            value={style.strokeWidth}
            onChange={(e) => onChange({ strokeWidth: parseFloat(e.target.value) })}
            className="studio-slider"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-[11px]">
            <label className="flex cursor-pointer items-center gap-1.5 font-bold text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={style.shadowEnabled}
                onChange={(e) => onChange({ shadowEnabled: e.target.checked })}
                className="accent-[var(--gold)]"
              />
              <span>ظل النص</span>
            </label>
            <div className="flex items-center gap-1.5">
              <span className="tabular-nums text-[var(--text-primary)]">{style.shadowBlur}px</span>
              <input
                type="color"
                value={style.shadowColor.startsWith('#') ? style.shadowColor : '#000000'}
                onChange={(e) => onChange({ shadowColor: e.target.value })}
                className="h-5 w-6 cursor-pointer border-0 bg-transparent"
                title="لون الظل"
              />
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={32}
            step={1}
            disabled={!style.shadowEnabled}
            value={style.shadowBlur}
            onChange={(e) => onChange({ shadowBlur: parseInt(e.target.value, 10) })}
            className="studio-slider disabled:opacity-40"
          />
        </div>
      </div>

      {/* Translucent Background Card Behind Text */}
      <div className="flex flex-col gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
        <div className="flex items-center justify-between">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
            <input
              type="checkbox"
              checked={style.bgEnabled}
              onChange={(e) => onChange({ bgEnabled: e.target.checked })}
              className="accent-[var(--gold)]"
            />
            <span>بطاقة خلفية شفافة خلف هذا النص</span>
          </label>
          {style.bgEnabled && (
            <input
              type="color"
              value={style.bgColor}
              onChange={(e) => onChange({ bgColor: e.target.value })}
              className="h-6 w-7 cursor-pointer border-0 bg-transparent"
              title="لون خلفية النص"
            />
          )}
        </div>

        {style.bgEnabled && (
          <div className="grid grid-cols-3 gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-[10px] text-[var(--text-muted)]">
                <span>شفافية</span>
                <span className="tabular-nums">{Math.round(style.bgOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.95}
                step={0.05}
                value={style.bgOpacity}
                onChange={(e) => onChange({ bgOpacity: parseFloat(e.target.value) })}
                className="studio-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-[10px] text-[var(--text-muted)]">
                <span>تدوير</span>
                <span className="tabular-nums">{style.bgRadius}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={40}
                step={2}
                value={style.bgRadius}
                onChange={(e) => onChange({ bgRadius: parseInt(e.target.value, 10) })}
                className="studio-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-[10px] text-[var(--text-muted)]">
                <span>هامش داخلي</span>
                <span className="tabular-nums">{style.bgPadding}px</span>
              </div>
              <input
                type="range"
                min={6}
                max={54}
                step={2}
                value={style.bgPadding}
                onChange={(e) => onChange({ bgPadding: parseInt(e.target.value, 10) })}
                className="studio-slider"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
