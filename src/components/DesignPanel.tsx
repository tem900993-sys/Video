import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clapperboard,
  Copy,
  Eye,
  EyeOff,
  Frame,
  Image as ImageIcon,
  ImagePlus,
  Layers,
  Palette,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import {
  ASPECT_RATIOS,
  BACKGROUND_PRESETS,
  COLOR_FILTERS,
  DEFAULT_HADITH_STYLE,
  DEFAULT_NARRATOR_STYLE,
  DEFAULT_REFERENCE_STYLE,
  DEFAULT_SOURCE_STYLE,
  DEFAULT_TRANSLATION_STYLE,
  DEFAULT_WATERMARK_STYLE,
  FRAME_STYLES,
  FREE_TEXT_TEMPLATES,
  PARTICLE_EFFECTS,
  STUDIO_THEME_PRESETS,
  TEXT_ANIMATIONS,
  createCustomTextLayer,
} from '../data/presets';
import {
  AspectRatio,
  BackgroundPreset,
  BracketStyle,
  CustomTextLayer,
  DividerStyle,
  QuoteStyle,
  ShiaHadith,
  StudioDesignSettings,
  TextLayerStyle,
  WatermarkPosition,
} from '../types/studio';
import { CollapsibleSection } from './CollapsibleSection';
import { LogoPanel } from './LogoPanel';
import { OutroPanel } from './OutroPanel';
import { EditableTextStyle, TextStyleControls } from './TextStyleControls';

interface DesignPanelProps {
  design: StudioDesignSettings;
  onChange: (patch: Partial<StudioDesignSettings>) => void;
  onResetDesign: () => void;
  hasEnglishTranslation: boolean;
  selectedFreeTextId?: string | null;
  onSelectFreeText?: (id: string | null) => void;
  focusTabSignal?: { tab: DesignTab; nonce: number } | null;
  durationSec?: number;
  previewOutroMode?: boolean;
  onTogglePreviewOutro?: () => void;
  onEnsureOutroPreview?: () => void;
  onExtendDuration?: (extraSec: number) => void;
  contentMode?: 'hadith' | 'freeText';
  freeTextValue?: string;
  onChangeFreeText?: (text: string) => void;
  activeHadith?: ShiaHadith | null;
  activeExcerpt?: string | null;
  onPlayPreview?: () => void;
}

export type DesignTab = 'background' | 'texts' | 'effects' | 'customTexts' | 'logo' | 'outro';
type TextLayerKey =
  | 'hadith'
  | 'source'
  | 'narrator'
  | 'translation'
  | 'reference'
  | 'watermark'
  | 'freeText';

const WATERMARK_POSITIONS: { id: WatermarkPosition; label: string }[] = [
  { id: 'bottom-center', label: 'أسفل الوسط' },
  { id: 'bottom-right', label: 'أسفل اليمين' },
  { id: 'bottom-left', label: 'أسفل اليسار' },
  { id: 'top-center', label: 'أعلى الوسط' },
  { id: 'top-right', label: 'أعلى اليمين' },
  { id: 'top-left', label: 'أعلى اليسار' },
];

const CUSTOM_POSITION_OPTIONS: { id: CustomTextLayer['position']; label: string }[] = [
  { id: 'top', label: 'أعلى الشاشة' },
  { id: 'above-hadith', label: 'فوق الحديث' },
  { id: 'below-hadith', label: 'تحت الحديث' },
  { id: 'bottom', label: 'أسفل الشاشة' },
  { id: 'free', label: 'موضع حر (X / Y)' },
];

export const DesignPanel: React.FC<DesignPanelProps> = ({
  design,
  onChange,
  onResetDesign,
  hasEnglishTranslation,
  selectedFreeTextId,
  onSelectFreeText,
  focusTabSignal,
  durationSec = 12,
  previewOutroMode = false,
  onTogglePreviewOutro,
  onEnsureOutroPreview,
  onExtendDuration,
  contentMode = 'hadith',
  freeTextValue = '',
  onChangeFreeText,
  activeHadith = null,
  activeExcerpt = null,
  onPlayPreview,
}) => {
  const isFreeContentMode = contentMode === 'freeText';
  const [activeTab, setActiveTab] = useState<DesignTab>('texts');
  const [activeTextKey, setActiveTextKey] = useState<TextLayerKey>('hadith');
  const [localSelectedCustomId, setLocalSelectedCustomId] = useState<string | null>(null);
  const [activeThemeId, setActiveThemeId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    setActiveTextKey('hadith');
  }, [contentMode, activeHadith?.id]);

  const selectedCustomId =
    selectedFreeTextId !== undefined ? selectedFreeTextId : localSelectedCustomId;
  const setSelectedCustomId = (id: string | null) => {
    setLocalSelectedCustomId(id);
    onSelectFreeText?.(id);
  };

  React.useEffect(() => {
    if (!focusTabSignal) return;
    setActiveTab(focusTabSignal.tab);
  }, [focusTabSignal]);

  const applyPreset = (preset: BackgroundPreset) => {
    const isLight =
      preset.recommendedTextColor === '#241d11' || preset.recommendedTextColor === '#231c10';
    onChange({
      backgroundType: 'preset',
      backgroundPresetId: preset.id,
      textColor: preset.recommendedTextColor,
      accentColor: preset.recommendedAccentColor,
      frameColor: preset.recommendedFrameColor,
      dividerColor: preset.recommendedAccentColor,
      overlayOpacity: preset.recommendedOverlayOpacity,
      hadithStyle: {
        ...design.hadithStyle,
        color: preset.recommendedTextColor,
        shadowEnabled: !isLight,
      },
      sourceStyle: {
        ...design.sourceStyle,
        color: preset.recommendedAccentColor,
        shadowEnabled: !isLight,
      },
      narratorStyle: {
        ...design.narratorStyle,
        color: preset.recommendedAccentColor,
        shadowEnabled: !isLight,
      },
      referenceStyle: {
        ...design.referenceStyle,
        color: preset.recommendedTextColor,
        shadowEnabled: !isLight,
      },
      translationStyle: {
        ...design.translationStyle,
        color: isLight ? '#4d4129' : '#dfd6be',
        shadowEnabled: !isLight,
      },
      watermarkStyle: {
        ...design.watermarkStyle,
        color: preset.recommendedTextColor,
        shadowEnabled: !isLight,
      },
    });
  };

  const handleUploadBg = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({
          backgroundType: 'customImage',
          customImageUrl: reader.result,
          overlayOpacity: Math.max(0.35, design.overlayOpacity),
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Helpers to update a single named text layer
  const updateLayer = (
    key: TextLayerKey,
    patch: Partial<TextLayerStyle>
  ) => {
    if (key === 'freeText') return;
    const fieldMap: Record<Exclude<TextLayerKey, 'freeText'>, keyof StudioDesignSettings> = {
      hadith: 'hadithStyle',
      source: 'sourceStyle',
      narrator: 'narratorStyle',
      translation: 'translationStyle',
      reference: 'referenceStyle',
      watermark: 'watermarkStyle',
    };
    const field = fieldMap[key];
    const current = design[field] as TextLayerStyle;
    const next = { ...current, ...patch };
    const extra: Partial<StudioDesignSettings> = { [field]: next };
    if (key === 'hadith') {
      if (patch.fontFamily !== undefined) extra.fontFamily = patch.fontFamily;
      if (patch.fontSize !== undefined) extra.fontSize = patch.fontSize;
      if (patch.fontWeight !== undefined) extra.fontWeight = patch.fontWeight;
      if (patch.color !== undefined) extra.textColor = patch.color;
      if (patch.lineHeight !== undefined) extra.lineHeight = patch.lineHeight;
      if (patch.shadowEnabled !== undefined) extra.textShadow = patch.shadowEnabled;
      if (patch.align !== undefined) extra.textAlign = patch.align;
    }
    onChange(extra);
  };

  const getCurrentLayerConfig = (key: TextLayerKey) => {
    switch (key) {
      case 'hadith':
        return {
          style: design.hadithStyle,
          defaults: DEFAULT_HADITH_STYLE,
          label: isFreeContentMode ? 'النص الحر الكامل' : 'نص الحديث',
          min: 24,
          max: 96,
          visible: true,
          onToggleVisible: undefined,
          overridePlaceholder: isFreeContentMode
            ? 'اكتب النص الحر بالكامل هنا...'
            : 'اتركه فارغاً لاستخدام نص الحديث المختار...',
          isEnglish: false,
        };
      case 'freeText':
        return {
          style: design.hadithStyle,
          defaults: DEFAULT_HADITH_STYLE,
          label: isFreeContentMode ? 'نصوص حرة إضافية' : 'النص الحر المضاف',
          min: 14,
          max: 96,
          visible: true,
          onToggleVisible: undefined,
          overridePlaceholder: 'اكتب النص الحر هنا...',
          isEnglish: false,
        };
      case 'source':
        return {
          style: design.sourceStyle,
          defaults: DEFAULT_SOURCE_STYLE,
          label: 'اسم المصدر والباب',
          min: 14,
          max: 52,
          visible: design.showSourceBadge,
          onToggleVisible: (v: boolean) => onChange({ showSourceBadge: v }),
          overridePlaceholder: 'تعديل النص المعروض بدلاً من (اسم الكتاب • الباب)...',
          isEnglish: false,
        };
      case 'narrator':
        return {
          style: design.narratorStyle,
          defaults: DEFAULT_NARRATOR_STYLE,
          label: 'نسبة القول (المعصوم ع)',
          min: 16,
          max: 58,
          visible: design.showNarrator,
          onToggleVisible: (v: boolean) => onChange({ showNarrator: v }),
          overridePlaceholder: 'تعديل عبارة الراوي / المعصوم...',
          isEnglish: false,
        };
      case 'translation':
        return {
          style: design.translationStyle,
          defaults: DEFAULT_TRANSLATION_STYLE,
          label: 'الترجمة الإنجليزية',
          min: 14,
          max: 50,
          visible: design.showTranslation,
          onToggleVisible: (v: boolean) => onChange({ showTranslation: v }),
          overridePlaceholder: 'Custom English translation override...',
          isEnglish: true,
        };
      case 'reference':
        return {
          style: design.referenceStyle,
          defaults: DEFAULT_REFERENCE_STYLE,
          label: 'المرجع والتخريج',
          min: 14,
          max: 48,
          visible: design.showReference,
          onToggleVisible: (v: boolean) => onChange({ showReference: v }),
          overridePlaceholder: 'تعديل نص المرجع (الجزء / الصفحة / الحديث)...',
          isEnglish: false,
        };
      case 'watermark':
        return {
          style: design.watermarkStyle,
          defaults: DEFAULT_WATERMARK_STYLE,
          label: 'التوقيع واسم القناة',
          min: 12,
          max: 46,
          visible: design.showWatermark,
          onToggleVisible: (v: boolean) => onChange({ showWatermark: v }),
          overridePlaceholder: '@اسم_القناة',
          isEnglish: false,
        };
    }
  };

  // Custom text layers CRUD
  const addCustomText = (
    text = 'اكتب النص الحر هنا',
    position: CustomTextLayer['position'] = 'free',
    overrides: Partial<CustomTextLayer> = {}
  ) => {
    const layer = createCustomTextLayer(text, position, overrides);
    onChange({ customTexts: [...design.customTexts, layer] });
    setSelectedCustomId(layer.id);
    setActiveTab('customTexts');
  };

  const updateCustomText = (id: string, patch: Partial<CustomTextLayer>) => {
    onChange({
      customTexts: design.customTexts.map((ct) => (ct.id === id ? { ...ct, ...patch } : ct)),
    });
  };

  const moveCustomText = (id: string, dir: 'up' | 'down') => {
    const idx = design.customTexts.findIndex((c) => c.id === id);
    if (idx === -1) return;
    const targetIdx = dir === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= design.customTexts.length) return;
    const next = [...design.customTexts];
    const [item] = next.splice(idx, 1);
    next.splice(targetIdx, 0, item);
    onChange({ customTexts: next });
  };

  const duplicateCustomText = (ct: CustomTextLayer) => {
    const copy: CustomTextLayer = {
      ...ct,
      id: `txt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      offsetX: ct.offsetX + (ct.position === 'free' ? 24 : 0),
      offsetY: ct.offsetY + 40,
    };
    onChange({ customTexts: [...design.customTexts, copy] });
    setSelectedCustomId(copy.id);
  };

  const deleteCustomText = (id: string) => {
    const next = design.customTexts.filter((ct) => ct.id !== id);
    onChange({ customTexts: next });
    if (selectedCustomId === id) {
      setSelectedCustomId(next[0]?.id ?? null);
    }
  };

  const tabs: { id: DesignTab; label: string; icon: React.ReactNode }[] = [
    { id: 'texts', label: 'تحكم النصوص', icon: <Type className="h-3.5 w-3.5" /> },
    {
      id: 'customTexts',
      label: `النص الحر (${design.customTexts.length})`,
      icon: <Layers className="h-3.5 w-3.5" />,
    },
    { id: 'logo', label: 'الشعار واللوكو', icon: <ImagePlus className="h-3.5 w-3.5" /> },
    { id: 'outro', label: 'الخاتمة', icon: <Clapperboard className="h-3.5 w-3.5" /> },
    { id: 'background', label: 'الخلفية والأبعاد', icon: <ImageIcon className="h-3.5 w-3.5" /> },
    { id: 'effects', label: 'المؤثرات والإطار', icon: <Sparkles className="h-3.5 w-3.5" /> },
  ];

  const layerTabs: { key: TextLayerKey; label: string }[] = isFreeContentMode
    ? [
        { key: 'hadith', label: 'النص الحر' },
        {
          key: 'freeText',
          label:
            design.customTexts.length > 0
              ? `نصوص إضافية (${design.customTexts.length})`
              : 'نصوص إضافية',
        },
        { key: 'watermark', label: 'التوقيع' },
        { key: 'source', label: 'المصدر' },
        { key: 'narrator', label: 'الراوي' },
        { key: 'translation', label: 'الترجمة' },
        { key: 'reference', label: 'المرجع' },
      ]
    : [
        { key: 'hadith', label: 'الحديث' },
        {
          key: 'freeText',
          label:
            design.customTexts.length > 0
              ? `النص الحر (${design.customTexts.length})`
              : 'النص الحر',
        },
        { key: 'source', label: 'المصدر' },
        { key: 'narrator', label: 'الراوي' },
        { key: 'translation', label: 'الترجمة' },
        { key: 'reference', label: 'المرجع' },
        { key: 'watermark', label: 'التوقيع' },
      ];

  const activeLayer = getCurrentLayerConfig(activeTextKey);
  const selectedCustom = design.customTexts.find((c) => c.id === selectedCustomId) || design.customTexts[0] || null;

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 shadow-sm">
      {/* One-Click Cohesive Theme Presets */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
            <Palette className="h-3.5 w-3.5 text-[var(--gold)]" />
            <span>قوالب تصميم جاهزة بنقرة واحدة</span>
          </span>
          <button
            type="button"
            onClick={() => {
              setActiveThemeId(null);
              onResetDesign();
            }}
            className="flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--gold)] transition-colors whitespace-nowrap"
          >
            <RotateCcw className="h-3 w-3" />
            <span>استعادة الافتراضي</span>
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {STUDIO_THEME_PRESETS.map((theme) => {
            const isSelected = activeThemeId === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                title={theme.desc}
                onClick={() => {
                  setActiveThemeId(theme.id);
                  onChange(theme.patch);
                  onPlayPreview?.();
                }}
                className={`group flex flex-col items-center gap-1.5 rounded-xl border p-2 text-center transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[var(--gold)] bg-[var(--gold-soft)] shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--gold)]/60'
                }`}
              >
                <div className="flex h-6 w-full overflow-hidden rounded-md border border-black/10">
                  <span className="flex-1" style={{ backgroundColor: theme.swatchColors[0] }} />
                  <span className="w-3" style={{ backgroundColor: theme.swatchColors[1] }} />
                  <span className="w-3" style={{ backgroundColor: theme.swatchColors[2] }} />
                </div>
                <span className="text-[11px] font-bold text-[var(--text-primary)] leading-tight">
                  {theme.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Prominent Main Design Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-y border-[var(--border-subtle)] py-3">
        {tabs.map((t) => {
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTab(t.id);
                if (t.id === 'outro') {
                  onEnsureOutroPreview?.();
                } else if (previewOutroMode) {
                  onTogglePreviewOutro?.();
                }
              }}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'border-[var(--gold)] bg-[var(--gold)] text-white dark:text-slate-950 shadow-sm'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--gold)]/60 hover:text-[var(--text-primary)]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Full Per-Layer Typography & Layout Control */}
      {activeTab === 'texts' && (
        <div className="flex flex-col gap-4">
          {/* Global Block Layout Controls */}
          <div className="grid grid-cols-1 gap-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-[var(--text-secondary)]">موقع كتلة النصوص عمودياً</span>
                <span className="font-bold text-[var(--text-primary)] tabular-nums">
                  {design.globalTextOffsetY}
                </span>
              </div>
              <input
                type="range"
                min={-320}
                max={320}
                step={4}
                value={design.globalTextOffsetY}
                onChange={(e) => onChange({ globalTextOffsetY: parseInt(e.target.value, 10) })}
                className="studio-slider"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-[var(--text-secondary)]">عرض مساحة الكتابة (%)</span>
                <span className="font-bold text-[var(--text-primary)] tabular-nums">
                  {design.globalTextMaxWidth}%
                </span>
              </div>
              <input
                type="range"
                min={50}
                max={92}
                step={1}
                value={design.globalTextMaxWidth}
                onChange={(e) => onChange({ globalTextMaxWidth: parseInt(e.target.value, 10) })}
                className="studio-slider"
              />
            </div>
          </div>

          {/* Per-Layer Picker */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[var(--bg-muted)] p-1">
            {layerTabs.map((lt) => {
              const isActive = activeTextKey === lt.key;
              return (
                <button
                  key={lt.key}
                  type="button"
                  onClick={() => setActiveTextKey(lt.key)}
                  className={`flex-1 min-w-[68px] rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[var(--gold)] text-white dark:text-slate-950 font-bold shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {lt.label}
                </button>
              );
            })}
          </div>

          {/* Active Layer Editor Box */}
          {activeTextKey === 'freeText' ? (
            <div className="flex flex-col gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">
                    تخصيص: {activeLayer.label}
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    تحكم مباشرةً بالنص الحر المضاف أو أضف نصاً جديداً مع السحب داخل المعاينة
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => addCustomText('اكتب النص الحر هنا', 'free')}
                    className="flex items-center gap-1 rounded-lg bg-[var(--gold)] px-3 py-1.5 text-xs font-bold text-white dark:text-slate-950 hover:opacity-90 whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>إضافة نص حر</span>
                  </button>
                  {design.customTexts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('customTexts')}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--gold)] hover:text-[var(--gold)] whitespace-nowrap"
                    >
                      كل الخيارات
                    </button>
                  )}
                </div>
              </div>

              {design.customTexts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] py-8 px-4 text-center">
                  <p className="text-xs font-medium text-[var(--text-secondary)]">
                    لا توجد نصوص حرة مضافة بعد
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const layer = createCustomTextLayer('اكتب النص الحر هنا', 'free');
                      onChange({ customTexts: [...design.customTexts, layer] });
                      setSelectedCustomId(layer.id);
                    }}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--gold)] bg-[var(--gold-soft)] px-4 py-2 text-xs font-bold text-[var(--gold)]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>إضافة أول نص حر الآن</span>
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {design.customTexts.map((ct, idx) => {
                      const isSel = selectedCustom?.id === ct.id;
                      return (
                        <button
                          key={ct.id}
                          type="button"
                          onClick={() => setSelectedCustomId(ct.id)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors max-w-[200px] truncate ${
                            isSel
                              ? 'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--text-primary)] font-bold'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {idx + 1}. {ct.text || 'نص فارغ'}
                        </button>
                      );
                    })}
                  </div>

                  {selectedCustom && (
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-[11px] font-bold text-[var(--text-secondary)]">
                            محتوى النص الحر
                          </label>
                          <div className="flex items-center gap-2">
                            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                              <input
                                type="checkbox"
                                checked={selectedCustom.visible}
                                onChange={(e) =>
                                  updateCustomText(selectedCustom.id, { visible: e.target.checked })
                                }
                                className="accent-[var(--gold)]"
                              />
                              <span>{selectedCustom.visible ? 'ظاهر' : 'مخفي'}</span>
                            </label>
                            <button
                              type="button"
                              onClick={() => deleteCustomText(selectedCustom.id)}
                              className="text-[11px] text-[var(--danger)] hover:underline"
                            >
                              حذف
                            </button>
                          </div>
                        </div>
                        <textarea
                          rows={2}
                          dir={selectedCustom.direction ?? 'rtl'}
                          value={selectedCustom.text}
                          onChange={(e) =>
                            updateCustomText(selectedCustom.id, { text: e.target.value })
                          }
                          placeholder="اكتب النص الحر هنا..."
                          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
                        />
                      </div>

                      <TextStyleControls
                        style={selectedCustom}
                        onChange={(patch) => updateCustomText(selectedCustom.id, patch)}
                        isEnglish={selectedCustom.direction === 'ltr'}
                        minFontSize={14}
                        maxFontSize={96}
                        showSpacingAfter={false}
                        showAlign={true}
                        offsetXRange={selectedCustom.position === 'free' ? 520 : 300}
                        offsetYRange={selectedCustom.position === 'free' ? 920 : 360}
                      />
                    </div>
                  )}
                </>
              )}
            </div>
          ) : (
          <div className="flex flex-col gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
            {/* Layer title + visibility toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                تخصيص: {activeLayer.label}
              </h3>
              {activeLayer.onToggleVisible && (
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={activeLayer.visible}
                    disabled={activeTextKey === 'translation' && !hasEnglishTranslation}
                    onChange={(e) => activeLayer.onToggleVisible?.(e.target.checked)}
                    className="accent-[var(--gold)]"
                  />
                  <span>{activeLayer.visible ? 'ظاهر على الفيديو' : 'مخفي'}</span>
                </label>
              )}
            </div>

            {/* Editable text content field for every layer */}
            {activeTextKey === 'watermark' ? (
              <div className="flex flex-col gap-2">
                <label className="text-[11px] font-bold text-[var(--text-secondary)]">
                  نص التوقيع / اسم القناة
                </label>
                <input
                  type="text"
                  value={design.watermarkText}
                  onChange={(e) => onChange({ watermarkText: e.target.value })}
                  placeholder="@اسم_القناة"
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
                />
                <div className="flex flex-col gap-1.5 pt-1">
                  <span className="text-[11px] font-bold text-[var(--text-secondary)]">
                    مكان التوقيع
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {WATERMARK_POSITIONS.map((pos) => (
                      <button
                        key={pos.id}
                        type="button"
                        onClick={() => onChange({ watermarkPosition: pos.id })}
                        className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                          design.watermarkPosition === pos.id
                            ? 'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--text-primary)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : activeTextKey === 'hadith' && isFreeContentMode && onChangeFreeText ? (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-[var(--text-secondary)]">
                    محتوى النص الحر الكامل
                  </label>
                  {freeTextValue.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        onChangeFreeText('');
                        if (design.hadithStyle.customText) {
                          updateLayer('hadith', { customText: '' });
                        }
                      }}
                      className="text-[11px] text-[var(--danger)] hover:underline"
                    >
                      مسح النص
                    </button>
                  )}
                </div>
                <textarea
                  rows={3}
                  dir="rtl"
                  value={freeTextValue}
                  onChange={(e) => {
                    onChangeFreeText(e.target.value);
                    if (design.hadithStyle.customText) {
                      updateLayer('hadith', { customText: '' });
                    }
                  }}
                  placeholder="اكتب النص الحر بالكامل هنا..."
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--gold)] focus:outline-none"
                />
              </div>
            ) : (
              (() => {
                const defaultLayerText =
                  activeTextKey === 'hadith'
                    ? activeExcerpt?.trim() || activeHadith?.arabicText || ''
                    : activeTextKey === 'source'
                    ? activeHadith?.bookName
                      ? `${activeHadith.bookName}${
                          activeHadith.chapterTitle ? `  •  ${activeHadith.chapterTitle}` : ''
                        }`
                      : ''
                    : activeTextKey === 'narrator'
                    ? activeHadith?.narrator || ''
                    : activeTextKey === 'translation'
                    ? activeHadith?.englishText || ''
                    : activeTextKey === 'reference'
                    ? activeHadith?.reference || ''
                    : '';
                const hasOverride = activeLayer.style.customText.trim().length > 0;
                const displayedText = hasOverride ? activeLayer.style.customText : defaultLayerText;

                return (
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold text-[var(--text-secondary)]">
                        {hasOverride ? 'النص المعروض (معدّل يدوياً)' : 'النص المدرج تلقائياً (يمكنك تعديله)'}
                      </label>
                      {hasOverride && (
                        <button
                          type="button"
                          onClick={() => updateLayer(activeTextKey, { customText: '' })}
                          className="text-[11px] text-[var(--danger)] hover:underline"
                        >
                          العودة للنص الأصلي
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={activeTextKey === 'hadith' || activeTextKey === 'translation' ? 3 : 1}
                      dir={activeLayer.isEnglish ? 'ltr' : 'rtl'}
                      value={displayedText}
                      onChange={(e) => updateLayer(activeTextKey, { customText: e.target.value })}
                      placeholder={activeLayer.overridePlaceholder}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--gold)] focus:outline-none"
                    />
                  </div>
                );
              })()
            )}

            {/* Extra Layer-Specific Options */}
            {activeTextKey === 'hadith' && (
              <div
                className={`grid grid-cols-1 gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 ${
                  isFreeContentMode ? '' : 'sm:grid-cols-2'
                }`}
              >
                {!isFreeContentMode && (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-bold text-[var(--text-secondary)]">علامات الاقتباس</span>
                    <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-muted)] p-1">
                      {(
                        [
                          { id: 'guillemets', label: '« »' },
                          { id: 'curly', label: '“ ”' },
                          { id: 'none', label: 'بدون' },
                        ] as { id: QuoteStyle; label: string }[]
                      ).map((q) => (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => onChange({ quoteStyle: q.id })}
                          className={`flex-1 rounded-md py-1 text-xs font-medium ${
                            design.quoteStyle === q.id
                              ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                              : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          {q.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-bold text-[var(--text-secondary)]">حركة دخول النص</span>
                  <select
                    value={design.textAnimation}
                    onChange={(e) =>
                      onChange({ textAnimation: e.target.value as StudioDesignSettings['textAnimation'] })
                    }
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
                  >
                    {TEXT_ANIMATIONS.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {activeTextKey === 'reference' && (
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-bold text-[var(--text-secondary)]">نمط أقواس المرجع</span>
                <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-muted)] p-1 max-w-xs">
                  {(
                    [
                      { id: 'square', label: '[ المرجع ]' },
                      { id: 'round', label: '( المرجع )' },
                      { id: 'none', label: 'بدون أقواس' },
                    ] as { id: BracketStyle; label: string }[]
                  ).map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => onChange({ referenceBracketStyle: b.id })}
                      className={`flex-1 rounded-md py-1 text-xs font-medium ${
                        design.referenceBracketStyle === b.id
                          ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Shared Full Text Style Controls */}
            <TextStyleControls
              style={activeLayer.style}
              onChange={(patch: Partial<EditableTextStyle>) => updateLayer(activeTextKey, patch)}
              onReset={() =>
                updateLayer(activeTextKey, {
                  ...activeLayer.defaults,
                  customText: activeLayer.style.customText,
                })
              }
              isEnglish={activeLayer.isEnglish}
              minFontSize={activeLayer.min}
              maxFontSize={activeLayer.max}
              showSpacingAfter={activeTextKey !== 'watermark'}
              showAlign={activeTextKey !== 'watermark'}
            />
          </div>
          )}

          {/* Ornamental Divider Controls */}
          <div className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                الفاصل الزخرفي بين الراوي والحديث
              </span>
              <input
                type="color"
                value={design.dividerColor || design.accentColor}
                onChange={(e) => onChange({ dividerColor: e.target.value })}
                className="h-6 w-7 cursor-pointer border-0 bg-transparent"
                title="لون الفاصل"
              />
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'diamond', label: 'معيّن إسلامي' },
                  { id: 'line', label: 'خط ناعم' },
                  { id: 'dots', label: 'نقاط' },
                  { id: 'none', label: 'إخفاء' },
                ] as { id: DividerStyle; label: string }[]
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onChange({ dividerStyle: d.id })}
                  className={`rounded-md border py-1.5 text-[11px] font-medium ${
                    design.dividerStyle === d.id
                      ? 'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
            {design.dividerStyle !== 'none' && (
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
                    <span>عرض الفاصل</span>
                    <span className="tabular-nums">{design.dividerWidth}px</span>
                  </div>
                  <input
                    type="range"
                    min={60}
                    max={360}
                    step={10}
                    value={design.dividerWidth}
                    onChange={(e) => onChange({ dividerWidth: parseInt(e.target.value, 10) })}
                    className="studio-slider"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
                    <span>المسافة حوله</span>
                    <span className="tabular-nums">{design.dividerSpacing}px</span>
                  </div>
                  <input
                    type="range"
                    min={16}
                    max={72}
                    step={2}
                    value={design.dividerSpacing}
                    onChange={(e) => onChange({ dividerSpacing: parseInt(e.target.value, 10) })}
                    className="studio-slider"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-[var(--gold)]/45 bg-[var(--gold-soft)] px-4 py-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--text-primary)]">
                هل تريد إضافة عنوان أو دعاء أو ملاحظة بمكان حر؟
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                يمكنك إضافة أي عدد من النصوص الحرة وسحبها مباشرة داخل المعاينة.
              </p>
            </div>
            <button
              type="button"
              onClick={() => addCustomText('اكتب النص الحر هنا', 'free')}
              className="flex items-center gap-1.5 rounded-lg bg-[var(--gold)] px-3.5 py-2 text-xs font-bold text-white dark:text-slate-950 hover:opacity-90 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>إضافة نص حر</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: Unlimited Free Text Studio */}
      {activeTab === 'customTexts' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                النص الحر والنصوص الإضافية
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                أضف أي نص حر واسحبه مباشرة بالماوس أو اللمس داخل المعاينة مع تحكم كامل بالدوران والتوقيت والتنسيق
              </p>
            </div>
            <button
              type="button"
              onClick={() => addCustomText('اكتب النص الحر هنا', 'free')}
              className="flex items-center gap-1.5 rounded-lg bg-[var(--gold)] px-4 py-2 text-xs font-bold text-white dark:text-slate-950 hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>إضافة نص حر</span>
            </button>
          </div>

          {/* Quick Templates */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-bold text-[var(--text-secondary)]">
              إضافة سريعة من القوالب الجاهزة
            </span>
            <div className="flex flex-wrap gap-1.5">
              {FREE_TEXT_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() =>
                    addCustomText(tpl.text, 'free', {
                      fontSize: tpl.fontSize ?? 34,
                      color: tpl.color ?? '#d4a84b',
                      fontFamily: tpl.fontFamily ?? 'Amiri',
                      offsetY: tpl.offsetY ?? -300,
                    })
                  }
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--gold)] hover:text-[var(--gold)] transition-colors"
                >
                  + {tpl.label}
                </button>
              ))}
            </div>
          </div>

          {design.customTexts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-10 px-4 text-center">
              <p className="text-sm font-medium text-[var(--text-secondary)]">
                لا توجد نصوص حرة مضافة بعد
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                اضغط على «إضافة نص حر» أو اختر قالباً جاهزاً أعلاه لتضعه في أي مكان على الفيديو.
              </p>
              <button
                type="button"
                onClick={() => addCustomText('اكتب النص الحر هنا', 'free')}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[var(--gold)] bg-[var(--gold-soft)] px-4 py-2 text-xs font-bold text-[var(--gold)]"
              >
                <Plus className="h-4 w-4" />
                <span>إضافة أول نص حر</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {/* List of added layers */}
              <div className="flex flex-col gap-2">
                {design.customTexts.map((ct, idx) => {
                  const isSel = selectedCustom?.id === ct.id;
                  return (
                    <div
                      key={ct.id}
                      onClick={() => setSelectedCustomId(ct.id)}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 transition-colors ${
                        isSel
                          ? 'border-[var(--gold)] bg-[var(--gold-soft)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--gold)]/50'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                          {idx + 1}. {ct.text || 'نص فارغ'}
                        </p>
                        <p className="text-[10px] text-[var(--text-muted)]">
                          {CUSTOM_POSITION_OPTIONS.find((p) => p.id === ct.position)?.label} ·{' '}
                          {ct.fontFamily} · {ct.fontSize}px
                          {(ct.rotation ?? 0) !== 0 ? ` · ${ct.rotation}°` : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            moveCustomText(ct.id, 'up');
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] disabled:opacity-30"
                          title="تحريك الطبقة لأعلى"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === design.customTexts.length - 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            moveCustomText(ct.id, 'down');
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] disabled:opacity-30"
                          title="تحريك الطبقة لأسفل"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateCustomText(ct.id, { visible: !ct.visible });
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
                          title={ct.visible ? 'إخفاء' : 'إظهار'}
                        >
                          {ct.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            duplicateCustomText(ct);
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
                          title="تكرار النص"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteCustomText(ct.id);
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--danger)] hover:bg-red-500/10"
                          title="حذف النص"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Editor for selected custom text layer */}
              {selectedCustom && (
                <div className="flex flex-col gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-bold text-[var(--text-primary)]">
                        محتوى النص الحر
                      </label>
                      <div className="flex items-center gap-1 rounded-md bg-[var(--bg-muted)] p-0.5 text-[10px]">
                        <button
                          type="button"
                          onClick={() => updateCustomText(selectedCustom.id, { direction: 'rtl' })}
                          className={`rounded px-2 py-0.5 font-medium ${
                            (selectedCustom.direction ?? 'rtl') === 'rtl'
                              ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                              : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          عربي RTL
                        </button>
                        <button
                          type="button"
                          onClick={() => updateCustomText(selectedCustom.id, { direction: 'ltr' })}
                          className={`rounded px-2 py-0.5 font-medium ${
                            selectedCustom.direction === 'ltr'
                              ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                              : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          إنجليزي LTR
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      dir={selectedCustom.direction ?? 'rtl'}
                      value={selectedCustom.text}
                      onChange={(e) => updateCustomText(selectedCustom.id, { text: e.target.value })}
                      placeholder="اكتب النص المراد إضافته..."
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
                    />
                  </div>

                  {/* Placement Mode & Quick Position */}
                  <div className="flex flex-col gap-2">
                    <span className="text-[11px] font-bold text-[var(--text-secondary)]">
                      وضع النص على الشاشة
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {CUSTOM_POSITION_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            updateCustomText(selectedCustom.id, {
                              position: opt.id,
                              offsetX: opt.id === 'free' ? selectedCustom.offsetX : 0,
                              offsetY: opt.id === 'free' ? selectedCustom.offsetY : 0,
                            })
                          }
                          className={`rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                            selectedCustom.position === opt.id
                              ? 'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--text-primary)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {selectedCustom.position === 'free' && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap gap-1.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() =>
                              updateCustomText(selectedCustom.id, { offsetX: 0, offsetY: 0 })
                            }
                            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[var(--text-secondary)] hover:border-[var(--gold)] hover:text-[var(--gold)]"
                          >
                            توسيط كامل
                          </button>
                          <button
                            type="button"
                            onClick={() => updateCustomText(selectedCustom.id, { offsetY: -480 })}
                            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[var(--text-secondary)] hover:border-[var(--gold)] hover:text-[var(--gold)]"
                          >
                            أعلى
                          </button>
                          <button
                            type="button"
                            onClick={() => updateCustomText(selectedCustom.id, { offsetY: 460 })}
                            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[var(--text-secondary)] hover:border-[var(--gold)] hover:text-[var(--gold)]"
                          >
                            أسفل
                          </button>
                        </div>

                        <div className="flex items-center gap-1 rounded-md bg-[var(--bg-muted)] p-0.5 text-[10px]">
                          <button
                            type="button"
                            onClick={() => updateCustomText(selectedCustom.id, { layerOrder: 'front' })}
                            className={`rounded px-2 py-1 font-medium ${
                              (selectedCustom.layerOrder ?? 'front') === 'front'
                                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                                : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            أمام الحديث
                          </button>
                          <button
                            type="button"
                            onClick={() => updateCustomText(selectedCustom.id, { layerOrder: 'behind' })}
                            className={`rounded px-2 py-1 font-medium ${
                              selectedCustom.layerOrder === 'behind'
                                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                                : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            خلف الحديث
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Extra Free Text Controls: Width, Rotation, Animation, Timing */}
                  <div className="grid grid-cols-1 gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[var(--text-secondary)]">عرض مربع النص (%)</span>
                        <span className="font-bold text-[var(--text-primary)] tabular-nums">
                          {selectedCustom.maxWidthPct ?? 80}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={30}
                        max={95}
                        step={1}
                        value={selectedCustom.maxWidthPct ?? 80}
                        onChange={(e) =>
                          updateCustomText(selectedCustom.id, {
                            maxWidthPct: parseInt(e.target.value, 10),
                          })
                        }
                        className="studio-slider"
                      />
                    </div>

                    {selectedCustom.position === 'free' && (
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[var(--text-secondary)]">زاوية الدوران</span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-[var(--text-primary)] tabular-nums">
                              {selectedCustom.rotation ?? 0}°
                            </span>
                            {(selectedCustom.rotation ?? 0) !== 0 && (
                              <button
                                type="button"
                                onClick={() => updateCustomText(selectedCustom.id, { rotation: 0 })}
                                className="text-[10px] text-[var(--gold)] hover:underline"
                              >
                                تصفير
                              </button>
                            )}
                          </div>
                        </div>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          step={1}
                          value={selectedCustom.rotation ?? 0}
                          onChange={(e) =>
                            updateCustomText(selectedCustom.id, {
                              rotation: parseInt(e.target.value, 10),
                            })
                          }
                          className="studio-slider"
                        />
                      </div>
                    )}

                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] text-[var(--text-secondary)]">حركة دخول النص</label>
                      <select
                        value={selectedCustom.animation ?? 'none'}
                        onChange={(e) =>
                          updateCustomText(selectedCustom.id, {
                            animation: e.target.value as CustomTextLayer['animation'],
                          })
                        }
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
                      >
                        {TEXT_ANIMATIONS.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-[var(--text-secondary)]">يظهر من (ث)</label>
                        <input
                          type="number"
                          min={0}
                          max={Math.max(1, durationSec)}
                          step={0.5}
                          value={selectedCustom.startTimeSec ?? 0}
                          onChange={(e) =>
                            updateCustomText(selectedCustom.id, {
                              startTimeSec: Math.max(0, parseFloat(e.target.value) || 0),
                            })
                          }
                          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-xs text-[var(--text-primary)] tabular-nums focus:border-[var(--gold)] focus:outline-none"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-[var(--text-secondary)]">يختفي عند (ث)</label>
                        <input
                          type="number"
                          min={0}
                          max={Math.max(1, durationSec)}
                          step={0.5}
                          value={selectedCustom.endTimeSec ?? ''}
                          placeholder={`النهاية (${durationSec})`}
                          onChange={(e) => {
                            const val = e.target.value.trim();
                            updateCustomText(selectedCustom.id, {
                              endTimeSec: val ? Math.max(0.5, parseFloat(val) || 0) : null,
                            });
                          }}
                          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-xs text-[var(--text-primary)] tabular-nums placeholder:text-[var(--text-muted)] focus:border-[var(--gold)] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <TextStyleControls
                    style={selectedCustom}
                    onChange={(patch) => updateCustomText(selectedCustom.id, patch)}
                    isEnglish={selectedCustom.direction === 'ltr'}
                    minFontSize={14}
                    maxFontSize={96}
                    showSpacingAfter={false}
                    showAlign={true}
                    offsetXRange={selectedCustom.position === 'free' ? 520 : 300}
                    offsetYRange={selectedCustom.position === 'free' ? 920 : 360}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2.5: Logo & Branding Studio */}
      {activeTab === 'logo' && (
        <LogoPanel
          logo={design.logo}
          onChange={(patch) => onChange({ logo: { ...design.logo, ...patch } })}
        />
      )}

      {/* TAB 2.6: Video Outro / Ending Screen */}
      {activeTab === 'outro' && (
        <OutroPanel
          outro={design.outro}
          logo={design.logo}
          durationSec={durationSec}
          previewOutroMode={previewOutroMode}
          onChange={(patch) => {
            onEnsureOutroPreview?.();
            onChange({ outro: { ...design.outro, ...patch } });
          }}
          onLogoChange={(patch) => {
            onEnsureOutroPreview?.();
            onChange({ logo: { ...design.logo, ...patch } });
          }}
          onTogglePreviewOutro={() => onTogglePreviewOutro?.()}
          onExtendDuration={(extra) => onExtendDuration?.(extra)}
        />
      )}

      {/* TAB 3: Background & Aspect Ratio */}
      {activeTab === 'background' && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-[var(--text-primary)]">أبعاد الفيديو</label>
            <div className="grid grid-cols-3 gap-2">
              {ASPECT_RATIOS.map((ar) => {
                const active = design.aspectRatio === ar.id;
                return (
                  <button
                    key={ar.id}
                    type="button"
                    onClick={() => onChange({ aspectRatio: ar.id as AspectRatio })}
                    className={`rounded-lg border p-2.5 text-center transition-colors ${
                      active
                        ? 'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--gold)]/50'
                    }`}
                  >
                    <p className="text-xs font-bold tabular-nums">{ar.label}</p>
                    <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">{ar.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-[var(--text-primary)]">
                الخلفيات الجاهزة (صور إسلامية وتدرجات)
              </label>
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadBg}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--gold)] hover:text-[var(--gold)] transition-colors"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>رفع صورة من جهازك</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
              {BACKGROUND_PRESETS.map((preset) => {
                const isSelected =
                  design.backgroundType === 'preset' && design.backgroundPresetId === preset.id;
                const bgStyle: React.CSSProperties = preset.gradientColors
                  ? {
                      background: `linear-gradient(${preset.gradientAngle || 155}deg, ${preset.gradientColors.join(', ')})`,
                    }
                  : {};
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`group flex flex-col overflow-hidden rounded-lg border text-right transition-all ${
                      isSelected
                        ? 'border-[var(--gold)] ring-2 ring-[var(--gold)]/30'
                        : 'border-[var(--border-subtle)] hover:border-[var(--gold)]/60'
                    }`}
                  >
                    <div className="relative h-20 w-full overflow-hidden bg-slate-900" style={bgStyle}>
                      {preset.imageUrl && (
                        <img
                          src={preset.imageUrl}
                          alt={preset.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      )}
                    </div>
                    <div className="bg-[var(--bg-elevated)] px-2 py-1.5">
                      <p className="truncate text-[11px] font-medium text-[var(--text-primary)]">
                        {preset.name}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                <Palette className="h-3.5 w-3.5 text-[var(--gold)]" />
                <span>تدرج لوني مخصص</span>
              </div>
              <button
                type="button"
                onClick={() => onChange({ backgroundType: 'gradient' })}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  design.backgroundType === 'gradient'
                    ? 'bg-[var(--gold)] text-white dark:text-slate-950'
                    : 'bg-[var(--bg-muted)] text-[var(--text-secondary)]'
                }`}
              >
                {design.backgroundType === 'gradient' ? 'مُفعّل الآن' : 'تفعيل التدرج'}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <label className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs">
                <span className="text-[var(--text-secondary)]">اللون 1</span>
                <input
                  type="color"
                  value={design.gradientColor1}
                  onChange={(e) =>
                    onChange({ backgroundType: 'gradient', gradientColor1: e.target.value })
                  }
                  className="h-6 w-8 cursor-pointer border-0 bg-transparent"
                />
              </label>
              <label className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs">
                <span className="text-[var(--text-secondary)]">اللون 2</span>
                <input
                  type="color"
                  value={design.gradientColor2}
                  onChange={(e) =>
                    onChange({ backgroundType: 'gradient', gradientColor2: e.target.value })
                  }
                  className="h-6 w-8 cursor-pointer border-0 bg-transparent"
                />
              </label>
              <div className="flex flex-col justify-center gap-1">
                <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                  <span>الزاوية</span>
                  <span className="tabular-nums">{design.gradientAngle}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={design.gradientAngle}
                  onChange={(e) =>
                    onChange({
                      backgroundType: 'gradient',
                      gradientAngle: parseInt(e.target.value, 10),
                    })
                  }
                  className="studio-slider"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--text-secondary)]">تعتيم الخلفية (لإبراز النص)</span>
                <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                  {Math.round(design.overlayOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={0.85}
                step={0.02}
                value={design.overlayOpacity}
                onChange={(e) => onChange({ overlayOpacity: parseFloat(e.target.value) })}
                className="studio-slider"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--text-secondary)]">ضبابية الخلفية</span>
                <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                  {design.blurAmount}px
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={24}
                step={1}
                value={design.blurAmount}
                onChange={(e) => onChange({ blurAmount: parseInt(e.target.value, 10) })}
                className="studio-slider"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={design.kenBurns}
              onChange={(e) => onChange({ kenBurns: e.target.checked })}
              className="accent-[var(--gold)]"
            />
            <span>حركة تقريب سينمائية هادئة للخلفية (Ken Burns)</span>
          </label>
        </div>
      )}

      {/* TAB 4: Effects, Filters & Ornamental Frames */}
      {activeTab === 'effects' && (
        <div className="flex flex-col gap-3">
          <CollapsibleSection
            title="المؤثرات المتحركة"
            subtitle="تظهر مباشرة في المعاينة وفي الفيديو المُصدَّر"
            icon={<Sparkles className="h-3.5 w-3.5" />}
            badge={`${PARTICLE_EFFECTS.length - 1} مؤثر`}
            defaultOpen={true}
            headerExtra={
              onPlayPreview ? (
                <button
                  type="button"
                  onClick={onPlayPreview}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--gold)]/60 bg-[var(--gold-soft)] px-2 py-1 text-[11px] font-bold text-[var(--text-primary)] transition-opacity hover:opacity-90"
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>تشغيل</span>
                </button>
              ) : undefined
            }
          >
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {PARTICLE_EFFECTS.map((ef) => (
                <button
                  key={ef.id}
                  type="button"
                  onClick={() => {
                    onChange({ particleEffect: ef.id });
                    if (ef.id !== 'none') onPlayPreview?.();
                  }}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    design.particleEffect === ef.id
                      ? 'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--gold)]/50'
                  }`}
                >
                  {ef.name}
                </button>
              ))}
            </div>
            {design.particleEffect !== 'none' && (
              <div className="mt-2 grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--text-secondary)]">كثافة المؤثر</span>
                    <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                      {Math.round(design.particleIntensity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.15}
                    max={1}
                    step={0.05}
                    value={design.particleIntensity}
                    onChange={(e) => onChange({ particleIntensity: parseFloat(e.target.value) })}
                    className="studio-slider"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--text-secondary)]">سرعة حركة المؤثر</span>
                    <span className="font-semibold text-[var(--text-primary)] tabular-nums" dir="ltr">
                      {(design.particleSpeed ?? 1).toFixed(1)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.3}
                    max={2.5}
                    step={0.1}
                    value={design.particleSpeed ?? 1}
                    onChange={(e) => onChange({ particleSpeed: parseFloat(e.target.value) })}
                    className="studio-slider"
                  />
                </div>
              </div>
            )}
          </CollapsibleSection>

          <CollapsibleSection
            title="فلاتر الألوان السينمائية"
            subtitle="تلوين درامي أو روحاني متوازن للصورة والخلفية"
            icon={<Palette className="h-3.5 w-3.5" />}
            badge={`${COLOR_FILTERS.length - 1} فلاتر`}
            defaultOpen={false}
          >
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {COLOR_FILTERS.map((fl) => (
                <button
                  key={fl.id}
                  type="button"
                  onClick={() => onChange({ colorFilter: fl.id })}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    design.colorFilter === fl.id
                      ? 'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--gold)]/50'
                  }`}
                >
                  {fl.name}
                </button>
              ))}
            </div>
          </CollapsibleSection>

          <CollapsibleSection
            title="الإطار الإسلامي المزخرف والحركات"
            subtitle="أنماط الإطارات، البريق المتحرك، الفاصل، وتأثيرات السينما"
            icon={<Frame className="h-3.5 w-3.5" />}
            defaultOpen={false}
            headerExtra={
              <input
                type="color"
                value={design.frameColor}
                onChange={(e) => onChange({ frameColor: e.target.value })}
                className="h-6 w-7 cursor-pointer border-0 bg-transparent"
                title="لون الإطار"
              />
            }
          >
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {FRAME_STYLES.map((fr) => (
                <button
                  key={fr.id}
                  type="button"
                  onClick={() => onChange({ frameStyle: fr.id })}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    design.frameStyle === fr.id
                      ? 'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--gold)]/50'
                  }`}
                >
                  {fr.name}
                </button>
              ))}
            </div>
            {design.frameStyle !== 'none' && (
              <div className="mt-1 flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">شفافية الإطار</span>
                  <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                    {Math.round(design.frameOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={1}
                  step={0.05}
                  value={design.frameOpacity}
                  onChange={(e) => onChange({ frameOpacity: parseFloat(e.target.value) })}
                  className="studio-slider"
                />
              </div>
            )}

          <div className="flex flex-wrap gap-x-5 gap-y-2.5 pt-1 text-xs text-[var(--text-secondary)]">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={design.frameShimmer !== false}
                onChange={(e) => {
                  onChange({ frameShimmer: e.target.checked });
                  if (e.target.checked) onPlayPreview?.();
                }}
                className="accent-[var(--gold)]"
              />
              <span>بريق ذهبي متحرك على الإطار</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={design.animateDivider !== false}
                onChange={(e) => {
                  onChange({ animateDivider: e.target.checked });
                  if (e.target.checked) onPlayPreview?.();
                }}
                className="accent-[var(--gold)]"
              />
              <span>تمدد تدريجي متحرك للفاصل</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={design.vignette}
                onChange={(e) => onChange({ vignette: e.target.checked })}
                className="accent-[var(--gold)]"
              />
              <span>تعتيم الأطراف (Vignette)</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={design.cinemaBars}
                onChange={(e) => onChange({ cinemaBars: e.target.checked })}
                className="accent-[var(--gold)]"
              />
              <span>شريط سينمائي علوي وسفلي</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={design.filmGrain}
                onChange={(e) => onChange({ filmGrain: e.target.checked })}
                className="accent-[var(--gold)]"
              />
              <span>ملمس حبيبات الفيلم (Film Grain)</span>
            </label>
          </div>
          </CollapsibleSection>
        </div>
      )}
    </div>
  );
};
