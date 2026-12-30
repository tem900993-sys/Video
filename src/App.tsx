import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  Eye,
  EyeOff,
  FolderOpen,
  Moon,
  Plus,
  Sun,
} from 'lucide-react';
import { AudioPanel } from './components/AudioPanel';
import { DesignPanel, DesignTab } from './components/DesignPanel';
import { DraftsModal } from './components/DraftsModal';
import { ExportPanel } from './components/ExportPanel';
import { HadithSelector } from './components/HadithSelector';
import { VideoPreview } from './components/VideoPreview';
import {
  DEFAULT_AUDIO_SETTINGS,
  DEFAULT_DESIGN_SETTINGS,
  DEFAULT_EXPORT_SETTINGS,
  createCustomTextLayer,
  mergeDesignWithDefaults,
} from './data/presets';
import { SHIA_BOOKS } from './data/shiaBooks';
import {
  ExportVideoResult,
  exportStudioVideo,
} from './engine/videoExporter';
import {
  AudioSettings,
  ExportSettings,
  ShiaBook,
  ShiaHadith,
  StudioDesignSettings,
  StudioDraft,
  StudioStep,
} from './types/studio';

const STORAGE_DRAFTS_KEY = 'vq-shia-drafts-v1';
const STORAGE_CUSTOM_HADITHS_KEY = 'vq-shia-custom-hadiths-v1';
const STORAGE_THEME_KEY = 'vq-shia-theme';
const STORAGE_FREE_TEXT_KEY = 'vq-shia-free-text-v1';

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  // Theme state (Light parchment default matching the reference studio)
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      try {
        localStorage.setItem(STORAGE_THEME_KEY, 'dark');
      } catch {
        // ignore
      }
    } else {
      root.classList.remove('dark');
      try {
        localStorage.setItem(STORAGE_THEME_KEY, 'light');
      } catch {
        // ignore
      }
    }
  }, [isDark]);

  // Step & Content Mode (Hadith Library vs Completely Free Text)
  const [step, setStep] = useState<StudioStep>(1);
  const [contentMode, setContentMode] = useState<'hadith' | 'freeText'>('hadith');
  const [freeTextContent, setFreeTextContent] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_FREE_TEXT_KEY) || '';
    } catch {
      return '';
    }
  });
  const [selectedBook, setSelectedBook] = useState<ShiaBook>(SHIA_BOOKS[0]);
  const [selectedHadith, setSelectedHadith] = useState<ShiaHadith>(SHIA_BOOKS[0].hadiths[2]);
  const [selectedExcerpt, setSelectedExcerpt] = useState<string | null>(null);
  const [customHadiths, setCustomHadiths] = useState<ShiaHadith[]>(() =>
    loadFromStorage<ShiaHadith[]>(STORAGE_CUSTOM_HADITHS_KEY, [])
  );

  const activeContent = useMemo<ShiaHadith>(() => {
    if (contentMode === 'freeText') {
      return {
        id: 'free-text-mode',
        bookId: 'free-text',
        bookName: '',
        chapterTitle: '',
        narrator: '',
        arabicText: freeTextContent,
        englishText: '',
        reference: '',
        hadithNumber: 0,
        isFreeText: true,
      };
    }
    return selectedHadith;
  }, [contentMode, freeTextContent, selectedHadith]);

  const activeExcerpt = contentMode === 'freeText' ? null : selectedExcerpt;

  // Studio Settings
  const [design, setDesign] = useState<StudioDesignSettings>(DEFAULT_DESIGN_SETTINGS);
  const [audio, setAudio] = useState<AudioSettings>(DEFAULT_AUDIO_SETTINGS);
  const [exportSettings, setExportSettings] = useState<ExportSettings>(DEFAULT_EXPORT_SETTINGS);

  // Drafts & Compare & Toast
  const [drafts, setDrafts] = useState<StudioDraft[]>(() =>
    loadFromStorage<StudioDraft[]>(STORAGE_DRAFTS_KEY, [])
  );
  const [draftsOpen, setDraftsOpen] = useState(false);
  const [compareOriginal, setCompareOriginal] = useState(false);
  const [floatingPreviewOpen, setFloatingPreviewOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedFreeTextId, setSelectedFreeTextId] = useState<string | null>(null);
  const [previewOutroMode, setPreviewOutroMode] = useState(false);
  const [playPreviewSignal, setPlayPreviewSignal] = useState(0);
  const [focusTabSignal, setFocusTabSignal] = useState<{
    tab: DesignTab;
    nonce: number;
  } | null>(null);

  useEffect(() => {
    if (step !== 2) {
      setPreviewOutroMode(false);
    }
  }, [step]);

  // Export state
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStage, setExportStage] = useState('');
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportedVideo, setExportedVideo] = useState<ExportVideoResult | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DRAFTS_KEY, JSON.stringify(drafts));
    } catch {
      // ignore
    }
  }, [drafts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CUSTOM_HADITHS_KEY, JSON.stringify(customHadiths));
    } catch {
      // ignore
    }
  }, [customHadiths]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FREE_TEXT_KEY, freeTextContent);
    } catch {
      // ignore
    }
  }, [freeTextContent]);

  // Cleanup previous exported video URL
  useEffect(() => {
    return () => {
      if (exportedVideo?.url) {
        URL.revokeObjectURL(exportedVideo.url);
      }
    };
  }, [exportedVideo]);

  const handleDesignPatch = (patch: Partial<StudioDesignSettings>) => {
    setCompareOriginal(false);
    setDesign((prev) => ({ ...prev, ...patch }));
  };

  const handleQuickAddFreeText = () => {
    const newLayer = createCustomTextLayer('اكتب النص الحر هنا', 'free');
    setCompareOriginal(false);
    setDesign((prev) => ({ ...prev, customTexts: [...prev.customTexts, newLayer] }));
    setSelectedFreeTextId(newLayer.id);
    setStep(2);
    setFocusTabSignal({ tab: 'customTexts', nonce: Date.now() });
    showToast('تمت إضافة نص حر — اسحبه مباشرة داخل المعاينة');
  };

  const handleSelectFreeTextFromCanvas = (id: string) => {
    setSelectedFreeTextId(id);
    if (step === 2) {
      setFocusTabSignal({ tab: 'customTexts', nonce: Date.now() });
    }
  };

  const handleMoveFreeText = (id: string, offsetX: number, offsetY: number) => {
    setDesign((prev) => ({
      ...prev,
      customTexts: prev.customTexts.map((ct) =>
        ct.id === id ? { ...ct, offsetX, offsetY } : ct
      ),
    }));
  };

  const handleAudioPatch = (patch: Partial<AudioSettings>) => {
    setAudio((prev) => ({ ...prev, ...patch }));
  };

  const handleExportPatch = (patch: Partial<ExportSettings>) => {
    setExportSettings((prev) => ({ ...prev, ...patch }));
  };

  const clearContentOverrides = (prev: StudioDesignSettings): StudioDesignSettings => ({
    ...prev,
    hadithStyle: prev.hadithStyle.customText ? { ...prev.hadithStyle, customText: '' } : prev.hadithStyle,
    sourceStyle: prev.sourceStyle.customText ? { ...prev.sourceStyle, customText: '' } : prev.sourceStyle,
    narratorStyle: prev.narratorStyle.customText ? { ...prev.narratorStyle, customText: '' } : prev.narratorStyle,
    translationStyle: prev.translationStyle.customText
      ? { ...prev.translationStyle, customText: '' }
      : prev.translationStyle,
    referenceStyle: prev.referenceStyle.customText
      ? { ...prev.referenceStyle, customText: '' }
      : prev.referenceStyle,
  });

  const handleSwitchContentMode = (mode: 'hadith' | 'freeText') => {
    setContentMode(mode);
    setDesign((prev) => clearContentOverrides(prev));
  };

  const handleSelectHadith = (hadith: ShiaHadith, excerpt?: string | null) => {
    setSelectedHadith(hadith);
    setSelectedExcerpt(excerpt ?? null);
    setDesign((prev) => clearContentOverrides(prev));
    const book = SHIA_BOOKS.find((b) => b.id === hadith.bookId);
    if (book) setSelectedBook(book);
    showToast(excerpt ? 'تم اعتماد المقتطف المخصص من الحديث' : 'تم تحديث الحديث الشريف في المعاينة');
  };

  const handleAddCustomHadith = (payload: Omit<ShiaHadith, 'id' | 'bookId' | 'hadithNumber'>) => {
    const newHadith: ShiaHadith = {
      ...payload,
      id: `custom-${Date.now()}`,
      bookId: selectedBook.id,
      hadithNumber: customHadiths.length + 1,
      isCustom: true,
    };
    setCustomHadiths((prev) => [newHadith, ...prev]);
    setSelectedHadith(newHadith);
    setSelectedExcerpt(null);
    setDesign((prev) => clearContentOverrides(prev));
    showToast('تمت إضافة الحديث المخصص واعتماده في المعاينة');
  };

  const handleDeleteCustomHadith = (id: string) => {
    setCustomHadiths((prev) => prev.filter((h) => h.id !== id));
    if (selectedHadith.id === id) {
      setSelectedHadith(SHIA_BOOKS[0].hadiths[0]);
      setSelectedBook(SHIA_BOOKS[0]);
    }
    showToast('تم حذف الحديث المخصص');
  };

  const handleSaveDraft = (name: string) => {
    const newDraft: StudioDraft = {
      id: `draft-${Date.now()}`,
      name,
      savedAt: new Date().toISOString(),
      bookId: selectedBook.id,
      hadithId: selectedHadith.id,
      selectedExcerpt,
      design,
      exportSettings,
    };
    setDrafts((prev) => [newDraft, ...prev]);
    showToast('تم حفظ المسودة بنجاح');
  };

  const handleLoadDraft = (draft: StudioDraft) => {
    setDesign(mergeDesignWithDefaults(draft.design));
    setExportSettings(draft.exportSettings);
    setSelectedExcerpt(draft.selectedExcerpt);
    const book = SHIA_BOOKS.find((b) => b.id === draft.bookId) || SHIA_BOOKS[0];
    setSelectedBook(book);
    const allHadiths = [...customHadiths, ...book.hadiths];
    const found = allHadiths.find((h) => h.id === draft.hadithId);
    if (found) setSelectedHadith(found);
    showToast(`تم تحميل المسودة: ${draft.name}`);
  };

  const handleDeleteDraft = (id: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== id));
    showToast('تم حذف المسودة');
  };

  const handleStartExport = async () => {
    if (isExporting) return;
    setStep(3);
    setExportError(null);
    if (exportedVideo?.url) {
      URL.revokeObjectURL(exportedVideo.url);
    }
    setExportedVideo(null);
    setIsExporting(true);
    setExportProgress(2);
    setExportStage('جاري تهيئة الاستوديو...');

    const controller = new AbortController();
    exportAbortRef.current = controller;

    try {
      const result = await exportStudioVideo({
        hadith: activeContent,
        selectedExcerpt: activeExcerpt,
        design,
        audio,
        exportSettings,
        signal: controller.signal,
        onProgress: (pct, stageText) => {
          setExportProgress(pct);
          setExportStage(stageText);
        },
      });
      setExportedVideo(result);
      showToast('اكتمل تصدير الفيديو بنجاح!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'حدث خطأ غير متوقع أثناء التصدير';
      setExportError(msg);
    } finally {
      setIsExporting(false);
      exportAbortRef.current = null;
    }
  };

  const handleCancelExport = () => {
    exportAbortRef.current?.abort();
  };

  const stepsMeta: { id: StudioStep; label: string }[] = [
    { id: 1, label: 'الحديث والصوت' },
    { id: 2, label: 'التصميم والخطوط' },
    { id: 3, label: 'التصدير' },
  ];

  const handleNextStep = () => {
    if (step === 1) setStep(2);
    else if (step === 2) setStep(3);
    else void handleStartExport();
  };

  const handlePrevStep = () => {
    if (step === 3) setStep(2);
    else if (step === 2) setStep(1);
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-200">
      {/* Top Bar Contract: Brand wordmark — 3 clean step nav links — 1 primary action (+ quiet utility icons) */}
      <header className="sticky top-0 lg:static shrink-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-4 px-4 sm:px-6">
          {/* Zone 1: Single-line brand title */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setStep(1);
            }}
            className="font-amiri text-xl font-bold tracking-tight text-[var(--gold)] whitespace-nowrap shrink-0"
          >
            منصة فيديوهات الحديث
          </a>

          {/* Zone 2: Clean 3-step text navigation */}
          <nav
            aria-label="خطوات التحرير"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {stepsMeta.map((s) => {
              const active = step === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStep(s.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'font-bold text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="tabular-nums ml-1 text-xs text-[var(--gold)]">{s.id}.</span>
                  {s.label}
                  {active && (
                    <span className="absolute right-0 left-0 -bottom-[19px] h-0.5 bg-[var(--gold)]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme + Drafts + Primary Export Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDraftsOpen(true)}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--gold)] hover:text-[var(--gold)] transition-colors whitespace-nowrap"
              title="المسودات المحفوظة"
            >
              <FolderOpen className="h-4 w-4" />
              <span className="hidden sm:inline">المسودات</span>
              {drafts.length > 0 && (
                <span className="text-[11px] font-bold text-[var(--gold)] tabular-nums">
                  {drafts.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--gold)] hover:text-[var(--gold)] transition-colors"
              title={isDark ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الداكن'}
              aria-label={isDark ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الداكن'}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setStep(3)}
              className="rounded-lg bg-[var(--gold)] px-4 py-2 text-xs font-bold text-white dark:text-slate-950 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              تصدير الفيديو
            </button>
          </div>
        </div>
      </header>

      {/* Main Studio Workspace — locked height split-pane on desktop */}
      <main
        id="top"
        className="mx-auto w-full max-w-[1380px] flex-1 px-4 pt-4 pb-24 sm:px-6 lg:min-h-0 lg:flex lg:flex-col lg:overflow-hidden lg:pb-4"
      >
        {/* Compact Intro Heading */}
        <div className="mb-4 shrink-0 flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <p className="text-[11px] font-medium text-[var(--gold)] mb-0.5">
              مكتبة أهل البيت (عليهم السلام) · الكتب الأربعة والتراث الشيعي الأصيل
            </p>
            <h1 className="font-amiri text-xl sm:text-2xl font-bold text-[var(--text-primary)] leading-snug">
              صانع ريلز وفيديوهات الحديث الشريف
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mobile step switcher */}
            <div className="flex md:hidden items-center gap-1 rounded-lg bg-[var(--bg-muted)] p-1">
              {stepsMeta.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStep(s.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                    step === s.id
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {s.id}. {s.label.split(' ')[0]}
                </button>
              ))}
            </div>

            {step === 2 && (
              <>
                <button
                  type="button"
                  onClick={handleQuickAddFreeText}
                  className="flex items-center gap-1.5 rounded-lg border border-[var(--gold)] bg-[var(--gold-soft)] px-3 py-2 text-xs font-bold text-[var(--gold)] hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>إضافة نص حر</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCompareOriginal((c) => {
                      const next = !c;
                      if (next) setPreviewOutroMode(false);
                      return next;
                    });
                  }}
                  className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    compareOriginal
                      ? 'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--gold)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Columns2 className="h-3.5 w-3.5" />
                  <span>{compareOriginal ? 'العودة لإعداداتي' : 'مقارنة بالافتراضي'}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setFloatingPreviewOpen((v) => !v)}
              className="lg:hidden flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)]"
            >
              {floatingPreviewOpen ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span>{floatingPreviewOpen ? 'إخفاء المعاينة العائمة' : 'معاينة عائمة'}</span>
            </button>
          </div>
        </div>

        {/* 2-Column Studio Grid: Independently scrollable controls + rigidly locked live preview */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:flex-1 lg:min-h-0 lg:overflow-hidden">
          {/* Controls Column (Right side in RTL) — ONLY this column scrolls on desktop */}
          <div className="flex flex-col gap-6 lg:col-span-7 xl:col-span-8 lg:h-full lg:overflow-y-auto lg:pl-2 lg:pb-4">
            {step === 1 && (
              <>
                <HadithSelector
                  books={SHIA_BOOKS}
                  selectedBook={selectedBook}
                  selectedHadith={selectedHadith}
                  selectedExcerpt={selectedExcerpt}
                  onSelectBook={setSelectedBook}
                  onSelectHadith={(h, ex) => {
                    setContentMode('hadith');
                    handleSelectHadith(h, ex);
                  }}
                  onAddCustomHadith={(payload) => {
                    setContentMode('hadith');
                    handleAddCustomHadith(payload);
                  }}
                  onDeleteCustomHadith={handleDeleteCustomHadith}
                  customHadiths={customHadiths}
                  contentMode={contentMode}
                  onSwitchContentMode={handleSwitchContentMode}
                  freeTextValue={freeTextContent}
                  onChangeFreeText={setFreeTextContent}
                />
                <AudioPanel
                  audio={audio}
                  hadith={activeContent}
                  selectedExcerpt={activeExcerpt}
                  onChange={handleAudioPatch}
                  onDurationSuggested={(sec) =>
                    setExportSettings((prev) => ({
                      ...prev,
                      durationSec: Math.min(60, Math.max(5, sec)),
                    }))
                  }
                />
              </>
            )}

            {step === 2 && (
              <DesignPanel
                design={design}
                onChange={handleDesignPatch}
                onResetDesign={() => {
                  setDesign(DEFAULT_DESIGN_SETTINGS);
                  setSelectedFreeTextId(null);
                  setCompareOriginal(false);
                  setPreviewOutroMode(false);
                  showToast('تمت استعادة إعدادات التصميم الافتراضية');
                }}
                hasEnglishTranslation={Boolean(activeContent.englishText)}
                selectedFreeTextId={selectedFreeTextId}
                onSelectFreeText={setSelectedFreeTextId}
                focusTabSignal={focusTabSignal}
                durationSec={exportSettings.durationSec}
                previewOutroMode={previewOutroMode}
                onTogglePreviewOutro={() => {
                  setCompareOriginal(false);
                  setPreviewOutroMode((v) => !v);
                }}
                onExtendDuration={(extraSec) => {
                  setExportSettings((prev) => {
                    const next = Math.min(60, prev.durationSec + extraSec);
                    return { ...prev, durationSec: next };
                  });
                  showToast(`تم تمديد مدة الفيديو (+${extraSec} ث)`);
                }}
                contentMode={contentMode}
                freeTextValue={freeTextContent}
                onChangeFreeText={setFreeTextContent}
                activeHadith={activeContent}
                activeExcerpt={activeExcerpt}
                onPlayPreview={() => {
                  setCompareOriginal(false);
                  setPreviewOutroMode(false);
                  setPlayPreviewSignal((n) => n + 1);
                }}
              />
            )}

            {step === 3 && (
              <ExportPanel
                hadith={activeContent}
                design={design}
                audio={audio}
                exportSettings={exportSettings}
                onChange={handleExportPatch}
                isExporting={isExporting}
                exportProgress={exportProgress}
                exportStage={exportStage}
                exportError={exportError}
                exportedVideo={exportedVideo}
                onStartExport={handleStartExport}
                onCancelExport={handleCancelExport}
              />
            )}
          </div>

          {/* Completely Locked Live Video Preview Column (Left side in RTL) */}
          <aside className="lg:col-span-5 xl:col-span-4 lg:h-full lg:overflow-hidden flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 shadow-sm">
            <div className="mb-2 shrink-0 flex items-center justify-between px-0.5 text-xs">
              <span className="font-bold text-[var(--text-primary)]">معاينة الفيديو الحية</span>
              <span className="text-[var(--text-muted)] tabular-nums">
                {design.aspectRatio} · {exportSettings.durationSec}ث
              </span>
            </div>
            <VideoPreview
              hadith={activeContent}
              selectedExcerpt={activeExcerpt}
              design={design}
              audio={audio}
              durationSec={exportSettings.durationSec}
              showCompareOriginal={compareOriginal}
              compareDesign={DEFAULT_DESIGN_SETTINGS}
              selectedFreeTextId={step === 2 ? selectedFreeTextId : null}
              onSelectFreeText={handleSelectFreeTextFromCanvas}
              onMoveFreeText={handleMoveFreeText}
              previewOutroMode={step === 2 && previewOutroMode}
              onExitOutroPreview={() => setPreviewOutroMode(false)}
              playSignal={playPreviewSignal}
            />
          </aside>
        </div>
      </main>

      {/* Floating Compact Preview Card for Mobile/Tablet */}
      {floatingPreviewOpen && (
        <div className="fixed bottom-20 left-4 z-40 w-52 rounded-2xl border border-[var(--gold)]/60 bg-[var(--bg-elevated)] p-2 shadow-2xl lg:hidden">
          <div className="mb-1 flex items-center justify-between px-1">
            <span className="text-[11px] font-bold text-[var(--text-primary)]">معاينة</span>
            <button
              type="button"
              onClick={() => setFloatingPreviewOpen(false)}
              className="text-[11px] text-[var(--text-muted)] hover:text-[var(--danger)]"
            >
              إخفاء
            </button>
          </div>
          <VideoPreview
            hadith={activeContent}
            selectedExcerpt={activeExcerpt}
            design={design}
            audio={audio}
            durationSec={exportSettings.durationSec}
            compact
          />
        </div>
      )}

      {/* Bottom Studio Stepper Bar (fixed on mobile, locked footer on desktop) */}
      <footer className="fixed right-0 bottom-0 left-0 lg:static shrink-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-3 px-4 sm:px-6">
          <button
            type="button"
            disabled={step === 1}
            onClick={handlePrevStep}
            className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--gold)] disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <ChevronRight className="h-4 w-4" />
            <span>السابق</span>
          </button>

          <div className="flex flex-col items-center min-w-0 text-center">
            <span className="text-xs font-bold text-[var(--text-primary)] tabular-nums">
              الخطوة {step} من 3 — {stepsMeta[step - 1].label}
            </span>
            <span className="truncate max-w-[200px] sm:max-w-xs text-[11px] text-[var(--text-muted)]">
              {contentMode === 'freeText'
                ? 'وضع النص الحر بالكامل'
                : `${selectedHadith.bookName} · ${selectedHadith.chapterTitle}`}
            </span>
          </div>

          <button
            type="button"
            disabled={isExporting}
            onClick={handleNextStep}
            className="flex items-center gap-1 rounded-lg bg-[var(--gold)] px-4 py-2 text-xs font-bold text-white dark:text-slate-950 hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap"
          >
            <span>
              {step === 1
                ? 'التالي: التصميم'
                : step === 2
                ? 'التالي: التصدير'
                : isExporting
                ? 'جاري التصدير...'
                : 'تصدير الآن'}
            </span>
            {step < 3 && <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
      </footer>

      {/* Drafts Modal */}
      <DraftsModal
        open={draftsOpen}
        onClose={() => setDraftsOpen(false)}
        drafts={drafts}
        onSaveDraft={handleSaveDraft}
        onLoadDraft={handleLoadDraft}
        onDeleteDraft={handleDeleteDraft}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed top-20 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-[var(--gold)]/40 bg-[var(--bg-elevated)] px-5 py-2.5 text-xs font-bold text-[var(--text-primary)] shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
