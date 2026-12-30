import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Hash,
  Info,
  Library,
  Loader2,
  PenLine,
  Plus,
  Search,
  Scissors,
  Trash2,
  X,
} from 'lucide-react';
import { normalizeArabic } from '../data/shiaBooks';
import { ShiaBook, ShiaBookCategory, ShiaHadith } from '../types/studio';

interface LiveBookMeta {
  bookId: string;
  arabicName: string;
  shortName: string;
  authorArabic: string;
  category: ShiaBookCategory;
  volume: number;
  totalHadiths: number;
  englishName: string;
  description: string;
}

interface LiveBookResponse {
  bookId: string;
  totalBookHadiths: number;
  filteredTotal: number;
  page: number;
  totalPages: number;
  limit: number;
  categories: Array<{ name: string; count: number }>;
  hadiths: ShiaHadith[];
}

interface LiveSearchResponse {
  total: number;
  page: number;
  totalPages: number;
  limit: number;
  hadiths: ShiaHadith[];
}

interface HadithSelectorProps {
  books: ShiaBook[];
  selectedBook: ShiaBook;
  selectedHadith: ShiaHadith;
  selectedExcerpt: string | null;
  onSelectBook: (book: ShiaBook) => void;
  onSelectHadith: (hadith: ShiaHadith, excerpt?: string | null) => void;
  onAddCustomHadith: (hadith: Omit<ShiaHadith, 'id' | 'bookId' | 'hadithNumber'>) => void;
  onDeleteCustomHadith?: (hadithId: string) => void;
  customHadiths: ShiaHadith[];
  contentMode?: 'hadith' | 'freeText';
  onSwitchContentMode?: (mode: 'hadith' | 'freeText') => void;
  freeTextValue?: string;
  onChangeFreeText?: (text: string) => void;
}

const BOOK_CATEGORIES: readonly ('الكل' | ShiaBookCategory)[] = [
  'الكل',
  'الكتب الأربعة',
  'التراث المعصوم والأدعية',
  'أمهات الحديث المتقدمة',
  'الموسوعات والجوامع الكبرى',
];

const LOCAL_TO_LIVE_VOLUMES: Record<string, string[]> = {
  alkafi: [
    'Al-Kafi-Volume-1-Kulayni',
    'Al-Kafi-Volume-2-Kulayni',
    'Al-Kafi-Volume-3-Kulayni',
    'Al-Kafi-Volume-4-Kulayni',
    'Al-Kafi-Volume-5-Kulayni',
    'Al-Kafi-Volume-6-Kulayni',
    'Al-Kafi-Volume-7-Kulayni',
    'Al-Kafi-Volume-8-Kulayni',
  ],
  alfaqih: [
    'Man-La-Yahduruh-al-Faqih-Volume-1-Saduq',
    'Man-La-Yahduruh-al-Faqih-Volume-2-Saduq',
    'Man-La-Yahduruh-al-Faqih-Volume-3-Saduq',
    'Man-La-Yahduruh-al-Faqih-Volume-4-Saduq',
    'Man-La-Yahduruh-al-Faqih-Volume-5-Saduq',
  ],
  tahdhib: [
    'Tahdhib-al-Ahkam-Volume-1-Tusi',
    'Tahdhib-al-Ahkam-Volume-2-Tusi',
    'Tahdhib-al-Ahkam-Volume-3-Tusi',
    'Tahdhib-al-Ahkam-Volume-4-Tusi',
    'Tahdhib-al-Ahkam-Volume-5-Tusi',
  ],
  nahj: ['Nahj-al-Balagha-Radi'],
  uyun: [
    'Uyun-akhbar-al-Rida-Volume-1-Saduq',
    'Uyun-akhbar-al-Rida-Volume-2-Saduq',
  ],
  khisal: ['Al-Khisal-Saduq'],
  'amali-saduq': ['Al-Amali-Saduq'],
};

const GRADING_OPTIONS = ['الكل', 'صحيح', 'حسن', 'موثق', 'ضعيف'] as const;

export const HadithSelector: React.FC<HadithSelectorProps> = ({
  books,
  selectedBook,
  selectedHadith,
  selectedExcerpt,
  onSelectBook,
  onSelectHadith,
  onAddCustomHadith,
  onDeleteCustomHadith,
  customHadiths,
  contentMode = 'hadith',
  onSwitchContentMode,
  freeTextValue = '',
  onChangeFreeText,
}) => {
  const [libraryMode, setLibraryMode] = useState<'live' | 'catalog'>('live');
  const [categoryFilter, setCategoryFilter] = useState<'الكل' | ShiaBookCategory>('الكل');
  const [sourcesExpanded, setSourcesExpanded] = useState(true);

  // Live API library state
  const [liveBooks, setLiveBooks] = useState<LiveBookMeta[]>([]);
  const [liveBooksLoading, setLiveBooksLoading] = useState(false);
  const [liveBooksError, setLiveBooksError] = useState<string | null>(null);

  // Global search state (searches ALL 40 live volumes + local curated + custom hadiths)
  const [globalSearchInput, setGlobalSearchInput] = useState('');
  const [activeGlobalQuery, setActiveGlobalQuery] = useState('');
  const [globalPage, setGlobalPage] = useState(1);
  const [globalLoading, setGlobalLoading] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [globalRemoteResults, setGlobalRemoteResults] = useState<LiveSearchResponse | null>(null);

  // Browser modal state
  const [browserOpen, setBrowserOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'details'>('list');
  const [browserMode, setBrowserMode] = useState<'live' | 'local'>('live');

  // Active live book inside browser modal
  const [activeLiveBookId, setActiveLiveBookId] = useState<string>('');
  const [activeLiveVolumes, setActiveLiveVolumes] = useState<string[]>([]);
  const [liveBookTitle, setLiveBookTitle] = useState('');
  const [liveBookSubtitle, setLiveBookSubtitle] = useState('');
  const [liveBookSearchInput, setLiveBookSearchInput] = useState('');
  const [liveBookQuery, setLiveBookQuery] = useState('');
  const [liveBookCategory, setLiveBookCategory] = useState('الكل');
  const [liveBookGrading, setLiveBookGrading] = useState('الكل');
  const [liveBookPage, setLiveBookPage] = useState(1);
  const [liveBookJumpInput, setLiveBookJumpInput] = useState('1');
  const [liveBookData, setLiveBookData] = useState<LiveBookResponse | null>(null);
  const [liveBookLoading, setLiveBookLoading] = useState(false);
  const [liveBookError, setLiveBookError] = useState<string | null>(null);

  // Local book browser search
  const [bookSearchQuery, setBookSearchQuery] = useState('');

  // Hadith detail / excerpt editor
  const [draftHadith, setDraftHadith] = useState<ShiaHadith | null>(null);
  const [draftExcerpt, setDraftExcerpt] = useState<string>('');

  // Modals
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [bookInfoTarget, setBookInfoTarget] = useState<ShiaBook | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);
  const bookAbortRef = useRef<AbortController | null>(null);

  // Custom hadith form state
  const [customForm, setCustomForm] = useState({
    bookName: 'الكافي',
    chapterTitle: '',
    topic: '',
    chain: '',
    narrator: 'قَالَ أَمِيرُ المُؤْمِنِينَ عَلِيٌّ (عَلَيْهِ السَّلَامُ)',
    arabicText: '',
    englishText: '',
    reference: '',
    authenticity: '',
    commentary: '',
  });

  // Load list of all 40 live Shia books on mount
  useEffect(() => {
    let active = true;
    const loadBooks = async () => {
      setLiveBooksLoading(true);
      setLiveBooksError(null);
      try {
        const res = await fetch('/api/hadith/books');
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error || 'تعذر جلب المصادر الكاملة');
        if (active && Array.isArray(json.books)) {
          setLiveBooks(json.books);
        }
      } catch (err) {
        if (active) {
          setLiveBooksError(
            err instanceof Error ? err.message : 'تعذر الاتصال بالمكتبة الكاملة حالياً'
          );
        }
      } finally {
        if (active) setLiveBooksLoading(false);
      }
    };
    void loadBooks();
    return () => {
      active = false;
    };
  }, []);

  const totalLiveHadiths = useMemo(
    () => liveBooks.reduce((sum, b) => sum + b.totalHadiths, 0),
    [liveBooks]
  );

  const filteredLiveBooks = useMemo(() => {
    if (categoryFilter === 'الكل') return liveBooks;
    return liveBooks.filter((b) => b.category === categoryFilter);
  }, [liveBooks, categoryFilter]);

  const filteredCatalogBooks = useMemo(() => {
    if (categoryFilter === 'الكل') return books;
    return books.filter((b) => b.category === categoryFilter);
  }, [books, categoryFilter]);

  const matchesLocalQuery = useCallback((h: ShiaHadith, rawQuery: string, normQuery: string) => {
    const tokens = normQuery.split(' ').filter(Boolean);
    const hay = normalizeArabic(
      `${h.arabicText} ${h.chapterTitle} ${h.topic || ''} ${h.narrator} ${h.chain || ''} ${h.reference} ${h.bookName} ${h.authenticity || ''} ${h.commentary || ''}`
    );
    const engLower = h.englishText.toLowerCase();
    const rawLower = rawQuery.toLowerCase();
    return tokens.every((tk) => hay.includes(tk) || engLower.includes(rawLower));
  }, []);

  // Local instant matches (for curated 18 books + custom hadiths)
  const localGlobalMatches = useMemo(() => {
    const raw = activeGlobalQuery.trim();
    const q = normalizeArabic(raw);
    if (!q) return [];
    const results: ShiaHadith[] = [];
    for (const h of customHadiths) {
      if (matchesLocalQuery(h, raw, q)) results.push(h);
    }
    for (const book of books) {
      for (const h of book.hadiths) {
        if (matchesLocalQuery(h, raw, q)) results.push(h);
      }
    }
    return results;
  }, [activeGlobalQuery, books, customHadiths, matchesLocalQuery]);

  // Execute live backend search across ALL 40 Shia books
  const runGlobalSearch = useCallback(async (queryText: string, page = 1) => {
    const q = queryText.trim();
    if (!q || q.length < 2) {
      setActiveGlobalQuery('');
      setGlobalRemoteResults(null);
      setGlobalError(null);
      return;
    }

    searchAbortRef.current?.abort();
    const controller = new AbortController();
    searchAbortRef.current = controller;

    setActiveGlobalQuery(q);
    setGlobalPage(page);
    setGlobalLoading(true);
    setGlobalError(null);

    try {
      const res = await fetch(
        `/api/hadith/search?q=${encodeURIComponent(q)}&page=${page}&limit=25`,
        { signal: controller.signal }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'تعذر البحث في المكتبة الكاملة');
      setGlobalRemoteResults(json as LiveSearchResponse);
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      setGlobalError(err instanceof Error ? err.message : 'تعذر البحث في المكتبة الكاملة');
    } finally {
      if (searchAbortRef.current === controller) {
        setGlobalLoading(false);
      }
    }
  }, []);

  // Load a page of a full live book volume inside the modal
  const fetchLiveBookPage = useCallback(
    async (opts: {
      bookId: string;
      page: number;
      q: string;
      category: string;
      grading: string;
    }) => {
      if (!opts.bookId) return;
      bookAbortRef.current?.abort();
      const controller = new AbortController();
      bookAbortRef.current = controller;

      setLiveBookLoading(true);
      setLiveBookError(null);
      try {
        const qs = new URLSearchParams({
          page: String(opts.page),
          limit: '25',
        });
        if (opts.q.trim()) qs.set('q', opts.q.trim());
        if (opts.category && opts.category !== 'الكل') qs.set('category', opts.category);
        if (opts.grading && opts.grading !== 'الكل') qs.set('grading', opts.grading);

        const res = await fetch(
          `/api/hadith/book/${encodeURIComponent(opts.bookId)}?${qs.toString()}`,
          { signal: controller.signal }
        );
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error || 'تعذر تحميل أحاديث الكتاب');
        setLiveBookData(json as LiveBookResponse);
        setLiveBookJumpInput(String((json as LiveBookResponse).page));
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        setLiveBookError(err instanceof Error ? err.message : 'تعذر تحميل أحاديث الكتاب');
      } finally {
        if (bookAbortRef.current === controller) {
          setLiveBookLoading(false);
        }
      }
    },
    []
  );

  // Trigger fetch whenever live modal parameters change
  useEffect(() => {
    if (!browserOpen || browserMode !== 'live' || viewMode !== 'list' || !activeLiveBookId) {
      return;
    }
    void fetchLiveBookPage({
      bookId: activeLiveBookId,
      page: liveBookPage,
      q: liveBookQuery,
      category: liveBookCategory,
      grading: liveBookGrading,
    });
  }, [
    browserOpen,
    browserMode,
    viewMode,
    activeLiveBookId,
    liveBookPage,
    liveBookQuery,
    liveBookCategory,
    liveBookGrading,
    fetchLiveBookPage,
  ]);

  const openLiveVolume = (bookId: string, volumeGroup: string[] = [], fallbackName?: string, fallbackAuthor?: string) => {
    const meta = liveBooks.find((b) => b.bookId === bookId);
    setBrowserMode('live');
    setActiveLiveBookId(bookId);
    setActiveLiveVolumes(volumeGroup.length > 0 ? volumeGroup : [bookId]);
    setLiveBookTitle(meta?.arabicName || fallbackName || bookId);
    setLiveBookSubtitle(
      meta
        ? `${meta.authorArabic} · ${meta.totalHadiths.toLocaleString('ar-EG')} حديث تقريباً`
        : fallbackAuthor || 'المكتبة الشيعية الكاملة'
    );
    setLiveBookSearchInput('');
    setLiveBookQuery('');
    setLiveBookCategory('الكل');
    setLiveBookGrading('الكل');
    setLiveBookPage(1);
    setLiveBookJumpInput('1');
    setLiveBookData(null);
    setDraftHadith(null);
    setDraftExcerpt('');
    setViewMode('list');
    setBrowserOpen(true);
  };

  const openLocalBook = (book: ShiaBook, goToDetails = false) => {
    onSelectBook(book);
    if (goToDetails) {
      setBrowserMode('local');
      setDraftHadith(selectedHadith);
      setDraftExcerpt(selectedExcerpt || '');
      setViewMode('details');
      setBrowserOpen(true);
      return;
    }
    const mapped = LOCAL_TO_LIVE_VOLUMES[book.id];
    if (mapped && mapped.length > 0) {
      openLiveVolume(mapped[0], mapped, book.name, book.author);
      return;
    }
    setBrowserMode('local');
    setBookSearchQuery('');
    setDraftHadith(null);
    setDraftExcerpt('');
    setViewMode('list');
    setBrowserOpen(true);
  };

  const handleOpenDetails = (hadith: ShiaHadith) => {
    setDraftHadith(hadith);
    setDraftExcerpt(hadith.id === selectedHadith.id && selectedExcerpt ? selectedExcerpt : '');
    setViewMode('details');
  };

  const handleCaptureMouseSelection = () => {
    const sel = window.getSelection()?.toString().trim();
    if (sel && sel.length >= 6) {
      setDraftExcerpt(sel);
    }
  };

  const handleConfirmHadith = () => {
    if (!draftHadith) return;
    onSelectHadith(draftHadith, draftExcerpt.trim() || null);
    setBrowserOpen(false);
  };

  const handleSaveCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customForm.arabicText.trim()) return;
    onAddCustomHadith({
      bookName: customForm.bookName.trim() || 'مصدر شيعي',
      chapterTitle: customForm.chapterTitle.trim() || 'حديث مضاف يدوياً',
      topic: customForm.topic.trim() || undefined,
      chain: customForm.chain.trim() || undefined,
      narrator: customForm.narrator.trim() || 'عَنِ الإِمَامِ (عَلَيْهِ السَّلَامُ)',
      arabicText: customForm.arabicText.trim(),
      englishText: customForm.englishText.trim(),
      reference: customForm.reference.trim() || customForm.bookName.trim() || 'مصدر مخصص',
      authenticity: customForm.authenticity.trim() || undefined,
      commentary: customForm.commentary.trim() || undefined,
      isCustom: true,
    });
    setCustomForm({
      bookName: 'الكافي',
      chapterTitle: '',
      topic: '',
      chain: '',
      narrator: 'قَالَ أَمِيرُ المُؤْمِنِينَ عَلِيٌّ (عَلَيْهِ السَّلَامُ)',
      arabicText: '',
      englishText: '',
      reference: '',
      authenticity: '',
      commentary: '',
    });
    setCustomModalOpen(false);
  };

  // Local fallback chapters grouping
  const combinedLocalHadiths = useMemo(() => {
    const bookCustom = customHadiths.filter((h) => h.bookId === selectedBook.id);
    return [...bookCustom, ...selectedBook.hadiths];
  }, [selectedBook, customHadiths]);

  const filteredLocalHadiths = useMemo(() => {
    const raw = bookSearchQuery.trim();
    const q = normalizeArabic(raw);
    if (!q) return combinedLocalHadiths;
    return combinedLocalHadiths.filter((h) => matchesLocalQuery(h, raw, q));
  }, [combinedLocalHadiths, bookSearchQuery, matchesLocalQuery]);

  const groupedLocalChapters = useMemo(() => {
    const map = new Map<string, ShiaHadith[]>();
    for (const h of filteredLocalHadiths) {
      const ch = h.chapterTitle || 'أحاديث مختارة';
      const arr = map.get(ch) || [];
      arr.push(h);
      map.set(ch, arr);
    }
    return Array.from(map.entries());
  }, [filteredLocalHadiths]);

  const getShortVolLabel = (bookId: string, idx: number) => {
    const m = bookId.match(/Volume-(\d+)/i);
    return m ? `ج ${m[1]}` : `ج ${idx + 1}`;
  };

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runGlobalSearch(globalSearchInput, 1);
  };

  const handleLiveBookSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLiveBookPage(1);
    setLiveBookQuery(liveBookSearchInput.trim());
  };

  const handleJumpPageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const maxP = liveBookData?.totalPages || 1;
    const p = Math.max(1, Math.min(maxP, parseInt(liveBookJumpInput, 10) || 1));
    setLiveBookPage(p);
  };

  const freeTextWords = freeTextValue.trim()
    ? freeTextValue.trim().split(/\s+/).length
    : 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Primary Content Mode Switcher: Hadith Library vs Completely Free Text */}
      {onSwitchContentMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
          <div className="flex flex-1 min-w-[260px] items-center gap-1 rounded-lg bg-[var(--bg-muted)] p-1">
            <button
              type="button"
              onClick={() => onSwitchContentMode('hadith')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                contentMode === 'hadith'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Library className="h-3.5 w-3.5 text-[var(--gold)]" />
              <span>من مصادر الحديث</span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchContentMode('freeText')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                contentMode === 'freeText'
                  ? 'bg-[var(--gold)] text-white dark:text-slate-950 shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <PenLine className="h-3.5 w-3.5" />
              <span>نص حر بالكامل</span>
            </button>
          </div>
          <p className="text-[11px] text-[var(--text-muted)] px-1">
            {contentMode === 'freeText'
              ? 'فيديو بنصك الخاص فقط — بدون اسم كتاب أو راوي أو مرجع أو أقواس اقتباس'
              : 'اختر حديثاً من المصادر الشاملة أو بدّل إلى «نص حر بالكامل»'}
          </p>
        </div>
      )}

      {contentMode === 'freeText' ? (
        <div className="flex flex-col gap-4 rounded-xl border border-[var(--gold)]/45 bg-[var(--bg-surface)] p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                محرر النص الحر الكامل
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                اكتب أي نص تريده (دعاء، حكمة، بيت شعر، تهنئة، إعلان، رسالة...) وسيظهر وحده مباشرة على الفيديو ويمكن قراءته بالأصوات الذكية.
              </p>
            </div>
            {freeTextValue.trim() && (
              <button
                type="button"
                onClick={() => onChangeFreeText?.('')}
                className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--danger)] hover:bg-red-500/10 transition-colors"
              >
                <X className="h-3.5 w-3.5" />
                <span>مسح النص</span>
              </button>
            )}
          </div>

          <textarea
            rows={6}
            dir="rtl"
            value={freeTextValue}
            onChange={(e) => onChangeFreeText?.(e.target.value)}
            placeholder="اكتب أو الصق النص الحر بالكامل هنا... (يمكنك استخدام Enter لإضافة أسطر جديدة)"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 font-amiri text-xl leading-relaxed text-[var(--text-primary)] placeholder:font-sans placeholder:text-sm placeholder:text-[var(--text-muted)] focus:border-[var(--gold)] focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
            <div className="flex items-center gap-3 tabular-nums">
              <span>{freeTextWords} كلمة</span>
              <span aria-hidden="true">·</span>
              <span>{freeTextValue.length} حرفاً</span>
            </div>
            <span>يُحدَّث الفيديو مباشرةً أثناء الكتابة</span>
          </div>

          <div className="flex flex-col gap-1.5 border-t border-[var(--border-subtle)] pt-3">
            <span className="text-[11px] font-bold text-[var(--text-secondary)]">
              نصوص سريعة للبداية
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                {
                  label: 'دعاء الفرج',
                  text: 'اللَّهُمَّ كُنْ لِوَلِيِّكَ الحُجَّةِ بْنِ الحَسَنِ\nصَلَوَاتُكَ عَلَيْهِ وَعَلَى آبَائِهِ\nفِي هَذِهِ السَّاعَةِ وَفِي كُلِّ سَاعَةٍ',
                },
                {
                  label: 'صلوات',
                  text: 'اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَآلِ مُحَمَّدٍ\nوَعَجِّلْ فَرَجَهُمْ',
                },
                {
                  label: 'حكمة قصيرة',
                  text: 'مَنْ صَبَرَ عَلَى المِحْنَةِ نَالَ العَظَمَةَ\nوَالثِّقَةُ بِاللَّهِ مِفْتَاحُ كُلِّ فَرَجٍ',
                },
                {
                  label: 'رسالة تذكير',
                  text: 'لا تنسَ قراءة سورة الفاتحة\nوأهدِ ثوابها لأرواح المؤمنين والمؤمنات',
                },
                {
                  label: 'تهنئة مباركة',
                  text: 'مُبَارَكٌ لَكُم هَذِهِ المُنَاسَبَةُ السَّعِيدَةُ\nأَعَادَهَا اللَّهُ عَلَيْكُمْ بِالخَيْرِ وَاليُمْنِ وَالبَرَكَاتِ',
                },
              ].map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => onChangeFreeText?.(tpl.text)}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--gold)] hover:text-[var(--gold)] transition-colors"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
      {/* Selected Hadith Summary Card */}
      <div className="rounded-xl border border-[var(--gold)]/40 bg-[var(--gold-soft)] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
              <span className="font-semibold text-[var(--gold)]">{selectedHadith.bookName}</span>
              <span aria-hidden="true">·</span>
              <span>{selectedHadith.chapterTitle}</span>
              {selectedHadith.authenticity && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[var(--teal)]">{selectedHadith.authenticity}</span>
                </>
              )}
              {selectedExcerpt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[var(--gold)]">مقتطف مخصص</span>
                </>
              )}
            </div>
            <p className="text-xs font-medium text-[var(--text-secondary)] mb-1">
              {selectedHadith.narrator}
            </p>
            <p className="font-amiri text-lg leading-relaxed text-[var(--text-primary)] line-clamp-3">
              « {selectedExcerpt || selectedHadith.arabicText} »
            </p>
            <p className="mt-1.5 text-xs text-[var(--text-muted)] tabular-nums">
              المرجع: {selectedHadith.reference}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              onClick={() => openLocalBook(selectedBook, true)}
              className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--gold)] hover:text-[var(--gold)] transition-colors whitespace-nowrap"
            >
              <Scissors className="h-3.5 w-3.5" />
              <span>تحديد جزء وتفاصيل</span>
            </button>
            <button
              type="button"
              onClick={() => openLiveVolume('Al-Kafi-Volume-1-Kulayni', LOCAL_TO_LIVE_VOLUMES.alkafi)}
              className="flex items-center gap-1.5 rounded-lg bg-[var(--gold)] px-3.5 py-2 text-xs font-bold text-white dark:text-slate-950 hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>تصفح الكافي كاملاً</span>
            </button>
            <button
              type="button"
              onClick={() => setSourcesExpanded((prev) => !prev)}
              className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--gold)] hover:text-[var(--gold)] transition-colors whitespace-nowrap"
              aria-expanded={sourcesExpanded}
            >
              {sourcesExpanded ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  <span>طيّ المصادر</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  <span>إظهار المصادر</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Collapsible Sources Container */}
      <div className="flex flex-col gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <button
          type="button"
          onClick={() => setSourcesExpanded((prev) => !prev)}
          className="flex w-full flex-wrap items-center justify-between gap-2 text-right"
          aria-expanded={sourcesExpanded}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Library className="h-4 w-4 shrink-0 text-[var(--gold)]" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                مصادر الحديث والبحث الشامل
              </h2>
              <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                {liveBooks.length > 0
                  ? `${liveBooks.length} مجلداً كاملاً · ${totalLiveHadiths.toLocaleString('ar-EG')} رواية · ${books.length} كتاباً في الدليل`
                  : `${books.length} مصدراً شيعياً موثقاً`}
              </p>
            </div>
          </div>
          <span className="flex items-center gap-1 text-xs font-semibold text-[var(--gold)] shrink-0">
            <span>{sourcesExpanded ? 'إخفاء القائمة' : 'فتح المصادر'}</span>
            {sourcesExpanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </span>
        </button>

        {sourcesExpanded && (
          <div className="flex flex-col gap-4 border-t border-[var(--border-subtle)] pt-4">

      {/* Live Full-Text Global Search Bar across ALL 40 Shia Books */}
      <div className="flex flex-col gap-2.5">
        <form onSubmit={handleGlobalSearchSubmit} className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={globalSearchInput}
              onChange={(e) => setGlobalSearchInput(e.target.value)}
              placeholder={
                totalLiveHadiths > 0
                  ? `ابحث في أكثر من ${totalLiveHadiths.toLocaleString('ar-EG')} حديثاً حقيقياً (مثال: الصبر، الصلاة، الوالدين، العلم)...`
                  : 'ابحث في جميع مصادر الحديث الشيعية (مثال: الصبر، الصلاة، العلم، التوبة)...'
              }
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2.5 pr-10 pl-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--gold)] focus:outline-none"
            />
            {(globalSearchInput || activeGlobalQuery) && (
              <button
                type="button"
                onClick={() => {
                  setGlobalSearchInput('');
                  setActiveGlobalQuery('');
                  setGlobalRemoteResults(null);
                  setGlobalError(null);
                }}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                aria-label="مسح البحث"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={globalLoading || globalSearchInput.trim().length < 2}
            className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[var(--gold)] px-4 py-2.5 text-xs font-bold text-white dark:text-slate-950 hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap"
          >
            {globalLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            <span>بحث شامل</span>
          </button>
        </form>

        {/* Global Search Quick Suggestions */}
        {!activeGlobalQuery && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <span>اقتراحات سريعة:</span>
            {['الصلاة', 'الصبر', 'الوالدين', 'التوبة', 'الرزق', 'الصدق', 'العلم'].map((kw) => (
              <button
                key={kw}
                type="button"
                onClick={() => {
                  setGlobalSearchInput(kw);
                  void runGlobalSearch(kw, 1);
                }}
                className="text-[var(--gold)] hover:underline px-1"
              >
                {kw}
              </button>
            ))}
          </div>
        )}

        {/* Global Search Results Panel */}
        {activeGlobalQuery && (
          <div className="rounded-xl border border-[var(--gold)]/40 bg-[var(--bg-elevated)] p-3.5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
              <div className="flex flex-wrap items-center gap-2">
                <span>
                  نتائج البحث عن{' '}
                  <strong className="text-[var(--text-primary)]">«{activeGlobalQuery}»</strong>
                </span>
                {!globalLoading && globalRemoteResults && (
                  <span className="tabular-nums">
                    · <strong className="text-[var(--gold)]">{globalRemoteResults.total}</strong> من
                    المكتبة الكاملة
                  </span>
                )}
                {localGlobalMatches.length > 0 && (
                  <span className="tabular-nums">
                    · {localGlobalMatches.length} من المختارات المحلية
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveGlobalQuery('');
                  setGlobalRemoteResults(null);
                }}
                className="text-[var(--gold)] hover:underline"
              >
                إغلاق النتائج
              </button>
            </div>

            {globalError && (
              <p className="mb-2 text-xs text-[var(--danger)]">{globalError}</p>
            )}

            {globalLoading ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-[var(--text-secondary)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--gold)]" />
                <span>جاري البحث في آلاف الأحاديث داخل المصادر الشاملة...</span>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {/* Local matches on page 1 */}
                {globalPage === 1 && localGlobalMatches.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <p className="text-[11px] font-bold text-[var(--gold)]">
                      من المختارات الموثقة وأحاديثك المضافة ({localGlobalMatches.length})
                    </p>
                    {localGlobalMatches.slice(0, 6).map((h) => (
                      <button
                        key={`loc-${h.id}`}
                        type="button"
                        onClick={() => {
                          setBrowserMode('local');
                          setDraftHadith(h);
                          setDraftExcerpt('');
                          setViewMode('details');
                          setBrowserOpen(true);
                        }}
                        className="flex flex-col gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-right hover:border-[var(--gold)] transition-colors"
                      >
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                          <span className="font-semibold text-[var(--gold)]">{h.bookName}</span>
                          <span>·</span>
                          <span>{h.chapterTitle}</span>
                          {h.authenticity && (
                            <>
                              <span>·</span>
                              <span className="text-[var(--teal)]">{h.authenticity}</span>
                            </>
                          )}
                        </div>
                        <p className="font-amiri text-base leading-relaxed text-[var(--text-primary)] line-clamp-2">
                          « {h.arabicText} »
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">{h.reference}</p>
                      </button>
                    ))}
                  </div>
                )}

                {/* Remote full-library matches */}
                {globalRemoteResults && globalRemoteResults.hadiths.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    <p className="text-[11px] font-bold text-[var(--text-secondary)]">
                      من المكتبة الشاملة (صفحة {globalRemoteResults.page} من{' '}
                      {globalRemoteResults.totalPages})
                    </p>
                    <div className="flex max-h-96 flex-col gap-2 overflow-y-auto pl-1">
                      {globalRemoteResults.hadiths.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => {
                            setBrowserMode('live');
                            setDraftHadith(h);
                            setDraftExcerpt('');
                            setViewMode('details');
                            setBrowserOpen(true);
                          }}
                          className="flex flex-col gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-right hover:border-[var(--gold)] transition-colors"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                            <span className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-[var(--gold)]">{h.bookName}</span>
                              <span>·</span>
                              <span className="truncate max-w-[260px]">{h.chapterTitle}</span>
                              {h.authenticity && (
                                <>
                                  <span>·</span>
                                  <span className="text-[var(--teal)]">{h.authenticity}</span>
                                </>
                              )}
                            </span>
                            <span className="tabular-nums shrink-0">ح {h.hadithNumber}</span>
                          </div>
                          <p className="font-amiri text-base leading-relaxed text-[var(--text-primary)] line-clamp-3">
                            « {h.arabicText} »
                          </p>
                        </button>
                      ))}
                    </div>

                    {globalRemoteResults.totalPages > 1 && (
                      <div className="flex items-center justify-center gap-3 pt-2 text-xs">
                        <button
                          type="button"
                          disabled={globalPage <= 1 || globalLoading}
                          onClick={() => void runGlobalSearch(activeGlobalQuery, globalPage - 1)}
                          className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-medium text-[var(--text-primary)] disabled:opacity-40"
                        >
                          <ChevronRight className="h-3.5 w-3.5" />
                          <span>السابق</span>
                        </button>
                        <span className="tabular-nums text-[var(--text-secondary)]">
                          صفحة {globalRemoteResults.page} من {globalRemoteResults.totalPages}
                        </span>
                        <button
                          type="button"
                          disabled={globalPage >= globalRemoteResults.totalPages || globalLoading}
                          onClick={() => void runGlobalSearch(activeGlobalQuery, globalPage + 1)}
                          className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-medium text-[var(--text-primary)] disabled:opacity-40"
                        >
                          <span>التالي</span>
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  localGlobalMatches.length === 0 && (
                    <div className="py-8 text-center text-xs text-[var(--text-muted)]">
                      <p>لا توجد نتائج مطابقة تماماً لعبارة «{activeGlobalQuery}».</p>
                      <p className="mt-1">
                        جرّب البحث بكلمة مفردة (مثل: الصلاة، الصبر، العدل، التوبة) أو افتح الكتاب المطلوب وابحث داخله بدون تشكيل.
                      </p>
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mode Switcher: Full Live Library (40 vols) vs Scholarly Guide (18 books) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[var(--bg-muted)] p-1">
          <button
            type="button"
            onClick={() => setLibraryMode('live')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              libraryMode === 'live'
                ? 'bg-[var(--gold)] text-white dark:text-slate-950 font-bold shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Library className="h-3.5 w-3.5" />
            <span>
              المكتبة الكاملة{' '}
              {liveBooks.length > 0 ? `(${liveBooks.length} مجلداً)` : ''}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setLibraryMode('catalog')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              libraryMode === 'catalog'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-bold shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>دليل المصادر ({books.length} كتاباً)</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setCustomModalOpen(true)}
          className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--gold)] hover:text-[var(--gold)] transition-colors whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>إضافة حديث مخصص</span>
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[var(--bg-muted)] p-1 w-fit">
        {BOOK_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              categoryFilter === cat
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Live Library Grid (ALL 40 volumes / ~37,000+ real hadiths!) */}
      {libraryMode === 'live' && (
        <div className="flex flex-col gap-3">
          {liveBooksError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-[var(--danger)]">
              {liveBooksError} — يمكنك التبديل إلى تبويب «دليل المصادر» مؤقتاً.
            </div>
          )}

          {liveBooksLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-12 text-xs text-[var(--text-secondary)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--gold)]" />
              <span>جاري تحميل فهرس الكتب والمجلدات الكاملة...</span>
            </div>
          ) : (
            <>
              <p className="text-xs text-[var(--text-muted)]">
                إجمالي الروايات المتاحة للتصفح الكامل والبحث:{' '}
                <strong className="text-[var(--text-primary)] tabular-nums">
                  {totalLiveHadiths.toLocaleString('ar-EG')}
                </strong>{' '}
                رواية عبر <span className="tabular-nums">{liveBooks.length}</span> مجلداً شيعياً موثقاً ·
                اضغط على أي مجلد لتصفح جميع أحاديثه وأبوابه مع بحث بدون تشكيل.
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredLiveBooks.map((lb) => (
                  <button
                    key={lb.bookId}
                    type="button"
                    onClick={() => openLiveVolume(lb.bookId)}
                    className="group flex flex-col gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-right transition-all hover:border-[var(--gold)] hover:bg-[var(--bg-elevated)]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--gold-soft)] font-kufi text-sm font-bold text-[var(--gold)] group-hover:bg-[var(--gold)] group-hover:text-white dark:group-hover:text-slate-950 transition-colors">
                        {lb.shortName}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-sm font-bold text-[var(--text-primary)]">
                          {lb.arabicName}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                          {lb.category} ·{' '}
                          <span className="font-semibold text-[var(--gold)] tabular-nums">
                            {lb.totalHadiths.toLocaleString('ar-EG')}
                          </span>{' '}
                          حديث
                        </p>
                      </div>
                    </div>
                    <p className="line-clamp-1 text-xs text-[var(--text-secondary)]">
                      {lb.authorArabic}
                    </p>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Curated Scholarly Guide Grid (18 Books with full scholarly metadata) */}
      {libraryMode === 'catalog' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCatalogBooks.map((book) => {
            const isActive = book.id === selectedBook.id;
            const liveVols = LOCAL_TO_LIVE_VOLUMES[book.id];
            const hasFullBook = Boolean(liveVols && liveVols.length > 0);
            const totalLocalCount =
              book.hadiths.length + customHadiths.filter((h) => h.bookId === book.id).length;

            return (
              <div
                key={book.id}
                className={`group flex flex-col justify-between gap-3 rounded-xl border p-4 text-right transition-all ${
                  isActive
                    ? 'border-[var(--gold)] bg-[var(--bg-elevated)] shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--gold)]/60 hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => openLocalBook(book, false)}
                  className="flex flex-col gap-2 text-right w-full"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg font-kufi text-base font-bold transition-colors ${
                          isActive
                            ? 'bg-[var(--gold)] text-white dark:text-slate-950'
                            : 'bg-[var(--gold-soft)] text-[var(--gold)] group-hover:bg-[var(--gold)] group-hover:text-white dark:group-hover:text-slate-950'
                        }`}
                      >
                        {book.shortName}
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-[var(--text-primary)]">
                          {book.name}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                          {book.category} ·{' '}
                          {hasFullBook ? (
                            <span className="font-semibold text-[var(--teal)]">
                              الكتاب الكامل متاح ({liveVols.length}{' '}
                              {liveVols.length === 1 ? 'مجلد' : 'مجلدات'})
                            </span>
                          ) : (
                            <span>
                              <span className="tabular-nums">{totalLocalCount}</span> مختارات
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                  <p className="line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {book.author}
                  </p>
                  {(book.era || book.volumes) && (
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {[book.era, book.volumes].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </button>

                <div className="flex items-center justify-between border-t border-[var(--border-subtle)]/70 pt-2.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => openLocalBook(book, false)}
                    className="font-semibold text-[var(--gold)] hover:underline"
                  >
                    {hasFullBook ? 'تصفح الكتاب الكامل' : 'تصفح المختارات'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookInfoTarget(book)}
                    className="flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    <Info className="h-3.5 w-3.5" />
                    <span>تفاصيل المصدر</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Custom Hadiths List */}
      {customHadiths.length > 0 && (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <h4 className="mb-3 text-sm font-bold text-[var(--text-primary)]">
            أحاديثك المضافة يدوياً ({customHadiths.length})
          </h4>
          <div className="flex flex-col divide-y divide-[var(--border-subtle)]">
            {customHadiths.map((h) => (
              <div key={h.id} className="flex items-center justify-between gap-3 py-2.5">
                <button
                  type="button"
                  onClick={() => onSelectHadith(h, null)}
                  className="min-w-0 flex-1 text-right hover:text-[var(--gold)] transition-colors"
                >
                  <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                    {h.arabicText}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {[h.bookName, h.topic, h.authenticity, h.reference].filter(Boolean).join(' · ')}
                  </p>
                </button>
                {onDeleteCustomHadith && (
                  <button
                    type="button"
                    onClick={() => onDeleteCustomHadith(h.id)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-red-500/10 hover:text-[var(--danger)] transition-colors"
                    title="حذف الحديث المخصص"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
          </div>
        )}
      </div>
        </>
      )}

      {/* Book Scholarly Details Modal */}
      {bookInfoTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={`تفاصيل كتاب ${bookInfoTarget.name}`}
        >
          <div className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--gold)] font-kufi text-base font-bold text-white dark:text-slate-950">
                  {bookInfoTarget.shortName}
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-base font-bold text-[var(--text-primary)]">
                    {bookInfoTarget.name}
                  </h3>
                  <p className="truncate text-xs text-[var(--text-muted)]">
                    {bookInfoTarget.category}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBookInfoTarget(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)] transition-colors"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5 text-sm">
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] font-semibold text-[var(--text-muted)]">المؤلف / الجامع</p>
                  <p className="mt-0.5 text-xs font-medium text-[var(--text-primary)]">
                    {bookInfoTarget.author}
                  </p>
                </div>
                {bookInfoTarget.era && (
                  <div>
                    <p className="text-[11px] font-semibold text-[var(--text-muted)]">العصر وتاريخ التأليف</p>
                    <p className="mt-0.5 text-xs font-medium text-[var(--text-primary)]">
                      {bookInfoTarget.era}
                    </p>
                  </div>
                )}
                {bookInfoTarget.volumes && (
                  <div>
                    <p className="text-[11px] font-semibold text-[var(--text-muted)]">عدد المجلدات / الأقسام</p>
                    <p className="mt-0.5 text-xs font-medium text-[var(--text-primary)]">
                      {bookInfoTarget.volumes}
                    </p>
                  </div>
                )}
                {bookInfoTarget.hadithCountNote && (
                  <div>
                    <p className="text-[11px] font-semibold text-[var(--text-muted)]">عدد الروايات</p>
                    <p className="mt-0.5 text-xs font-medium text-[var(--text-primary)]">
                      {bookInfoTarget.hadithCountNote}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <h4 className="text-xs font-bold text-[var(--gold)]">نبذة تعريفية</h4>
                <p className="leading-relaxed text-[var(--text-secondary)]">
                  {bookInfoTarget.description}
                </p>
              </div>

              {bookInfoTarget.methodology && (
                <div className="flex flex-col gap-1.5">
                  <h4 className="text-xs font-bold text-[var(--gold)]">المنهج والتبويب</h4>
                  <p className="leading-relaxed text-[var(--text-secondary)]">
                    {bookInfoTarget.methodology}
                  </p>
                </div>
              )}

              {bookInfoTarget.significance && (
                <div className="flex flex-col gap-1.5">
                  <h4 className="text-xs font-bold text-[var(--gold)]">المكانة العلمية</h4>
                  <p className="leading-relaxed text-[var(--text-secondary)]">
                    {bookInfoTarget.significance}
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setBookInfoTarget(null)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                إغلاق
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = bookInfoTarget;
                  setBookInfoTarget(null);
                  openLocalBook(target, false);
                }}
                className="flex items-center gap-1.5 rounded-lg bg-[var(--gold)] px-4 py-2 text-xs font-bold text-white dark:text-slate-950 hover:opacity-90"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>تصفح أحاديث {bookInfoTarget.name}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Book Browser & Detail Selection Modal */}
      {browserOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-5 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="تصفح أحاديث الكتاب"
        >
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3.5">
              <div className="flex items-center gap-3 min-w-0">
                {viewMode === 'details' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (browserMode === 'live' && !liveBookData && !activeLiveBookId) {
                        setBrowserOpen(false);
                      } else {
                        setViewMode('list');
                      }
                    }}
                    className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--gold)] transition-colors whitespace-nowrap"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                    <span>رجوع</span>
                  </button>
                )}
                <div className="min-w-0">
                  <h3 className="truncate text-base font-bold text-[var(--text-primary)]">
                    {viewMode === 'details'
                      ? 'تفاصيل الحديث الشريف وتحديد النص'
                      : browserMode === 'live'
                      ? liveBookTitle
                      : `مختارات ${selectedBook.name}`}
                  </h3>
                  <p className="truncate text-xs text-[var(--text-muted)]">
                    {browserMode === 'live'
                      ? liveBookSubtitle
                      : [selectedBook.author, selectedBook.volumes].filter(Boolean).join(' · ')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBrowserOpen(false)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)] transition-colors"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            {viewMode === 'list' ? (
              browserMode === 'live' ? (
                <div className="flex flex-1 flex-col overflow-hidden">
                  {/* Volume Tabs + Search + Chapter + Grading Filters */}
                  <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 p-4">
                    {activeLiveVolumes.length > 1 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-bold text-[var(--text-secondary)] ml-1">
                          المجلد:
                        </span>
                        {activeLiveVolumes.map((volId, idx) => {
                          const active = volId === activeLiveBookId;
                          const volMeta = liveBooks.find((b) => b.bookId === volId);
                          return (
                            <button
                              key={volId}
                              type="button"
                              onClick={() => {
                                setActiveLiveBookId(volId);
                                if (volMeta) {
                                  setLiveBookTitle(volMeta.arabicName);
                                  setLiveBookSubtitle(
                                    `${volMeta.authorArabic} · ${volMeta.totalHadiths.toLocaleString('ar-EG')} حديث تقريباً`
                                  );
                                }
                                setLiveBookCategory('الكل');
                                setLiveBookPage(1);
                              }}
                              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors tabular-nums ${
                                active
                                  ? 'border-[var(--gold)] bg-[var(--gold)] text-white dark:text-slate-950 font-bold'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--gold)]'
                              }`}
                            >
                              {getShortVolLabel(volId, idx)}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <form onSubmit={handleLiveBookSearchSubmit} className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                        <input
                          type="text"
                          value={liveBookSearchInput}
                          onChange={(e) => setLiveBookSearchInput(e.target.value)}
                          placeholder="ابحث داخل الكتاب بالكامل (بدون تشكيل) أو رقم الحديث..."
                          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 pr-9 pl-8 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--gold)] focus:outline-none"
                        />
                        {(liveBookSearchInput || liveBookQuery) && (
                          <button
                            type="button"
                            onClick={() => {
                              setLiveBookSearchInput('');
                              setLiveBookQuery('');
                              setLiveBookPage(1);
                            }}
                            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                      <button
                        type="submit"
                        className="rounded-xl bg-[var(--gold)] px-4 py-2 text-xs font-bold text-white dark:text-slate-950 hover:opacity-90 whitespace-nowrap"
                      >
                        بحث بالكتاب
                      </button>
                    </form>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <select
                        value={liveBookCategory}
                        onChange={(e) => {
                          setLiveBookCategory(e.target.value);
                          setLiveBookPage(1);
                        }}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
                      >
                        <option value="الكل">
                          جميع أبواب الكتاب ({liveBookData?.totalBookHadiths?.toLocaleString('ar-EG') || '...'})
                        </option>
                        {liveBookData?.categories?.map((cat) => (
                          <option key={cat.name} value={cat.name}>
                            {cat.name} ({cat.count})
                          </option>
                        ))}
                      </select>

                      <select
                        value={liveBookGrading}
                        onChange={(e) => {
                          setLiveBookGrading(e.target.value);
                          setLiveBookPage(1);
                        }}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
                      >
                        {GRADING_OPTIONS.map((g) => (
                          <option key={g} value={g}>
                            {g === 'الكل' ? 'جميع درجات السند' : `درجة السند تحتوي: ${g}`}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Full Book Hadiths List */}
                  <div className="flex-1 overflow-y-auto p-4">
                    {liveBookLoading ? (
                      <div className="flex flex-col items-center justify-center gap-2 py-16 text-xs text-[var(--text-secondary)]">
                        <Loader2 className="h-6 w-6 animate-spin text-[var(--gold)]" />
                        <span>جاري تحميل جميع أحاديث المجلد... (يُحفظ في الذاكرة لتصفح وبحث فوري)</span>
                      </div>
                    ) : liveBookError ? (
                      <div className="py-12 text-center">
                        <p className="text-sm text-[var(--danger)]">{liveBookError}</p>
                        <button
                          type="button"
                          onClick={() =>
                            void fetchLiveBookPage({
                              bookId: activeLiveBookId,
                              page: liveBookPage,
                              q: liveBookQuery,
                              category: liveBookCategory,
                              grading: liveBookGrading,
                            })
                          }
                          className="mt-3 rounded-lg bg-[var(--gold)] px-4 py-1.5 text-xs font-bold text-white dark:text-slate-950"
                        >
                          إعادة المحاولة
                        </button>
                      </div>
                    ) : !liveBookData || liveBookData.hadiths.length === 0 ? (
                      <div className="py-12 text-center">
                        <p className="text-sm font-medium text-[var(--text-secondary)]">
                          لا توجد نتائج مطابقة داخل هذا المجلد
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setLiveBookSearchInput('');
                            setLiveBookQuery('');
                            setLiveBookCategory('الكل');
                            setLiveBookGrading('الكل');
                            setLiveBookPage(1);
                          }}
                          className="mt-3 text-xs font-medium text-[var(--gold)] hover:underline"
                        >
                          إلغاء جميع الفلاتر وعرض الكتاب بالكامل
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2.5">
                        <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                          عرض {liveBookData.hadiths.length} من أصل{' '}
                          <strong className="text-[var(--text-primary)]">
                            {liveBookData.filteredTotal.toLocaleString('ar-EG')}
                          </strong>{' '}
                          حديث مطابق (إجمالي المجلد:{' '}
                          {liveBookData.totalBookHadiths.toLocaleString('ar-EG')})
                        </p>
                        {liveBookData.hadiths.map((h) => {
                          const isCurrent = h.id === selectedHadith.id;
                          return (
                            <button
                              key={h.id}
                              type="button"
                              onClick={() => handleOpenDetails(h)}
                              className={`flex flex-col gap-1.5 rounded-xl border p-3.5 text-right transition-colors ${
                                isCurrent
                                  ? 'border-[var(--gold)] bg-[var(--gold-soft)]'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--gold)]/60 hover:bg-[var(--bg-elevated)]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                                <span className="truncate font-medium text-[var(--text-secondary)]">
                                  {h.chapterTitle}
                                </span>
                                <span className="flex items-center gap-1 tabular-nums shrink-0 font-bold text-[var(--gold)]">
                                  <Hash className="h-3 w-3" />
                                  {h.hadithNumber}
                                </span>
                              </div>
                              <p className="font-amiri text-lg leading-relaxed text-[var(--text-primary)] line-clamp-4">
                                « {h.arabicText} »
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)]">
                                {[h.authenticity, h.reference].filter(Boolean).join(' · ')}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Pagination Footer */}
                  {liveBookData && liveBookData.totalPages > 1 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-xs">
                      <button
                        type="button"
                        disabled={liveBookData.page <= 1 || liveBookLoading}
                        onClick={() => setLiveBookPage((p) => Math.max(1, p - 1))}
                        className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 font-medium text-[var(--text-primary)] disabled:opacity-40"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                        <span>السابق</span>
                      </button>

                      <form onSubmit={handleJumpPageSubmit} className="flex items-center gap-2">
                        <span className="text-[var(--text-muted)]">صفحة</span>
                        <input
                          type="number"
                          min={1}
                          max={liveBookData.totalPages}
                          value={liveBookJumpInput}
                          onChange={(e) => setLiveBookJumpInput(e.target.value)}
                          className="w-16 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-center text-xs text-[var(--text-primary)] tabular-nums"
                        />
                        <span className="text-[var(--text-muted)] tabular-nums">
                          من {liveBookData.totalPages}
                        </span>
                        <button
                          type="submit"
                          className="rounded-md bg-[var(--gold-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--gold)]"
                        >
                          انتقال
                        </button>
                      </form>

                      <button
                        type="button"
                        disabled={liveBookData.page >= liveBookData.totalPages || liveBookLoading}
                        onClick={() =>
                          setLiveBookPage((p) => Math.min(liveBookData.totalPages, p + 1))
                        }
                        className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 font-medium text-[var(--text-primary)] disabled:opacity-40"
                      >
                        <span>التالي</span>
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                /* Local Curated Fallback Browser */
                <div className="flex flex-1 flex-col overflow-hidden">
                  <div className="border-b border-[var(--border-subtle)] p-4">
                    <div className="relative">
                      <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                      <input
                        type="text"
                        value={bookSearchQuery}
                        onChange={(e) => setBookSearchQuery(e.target.value)}
                        placeholder="ابحث في كلمات الحديث أو الباب أو السند أو اسم الإمام..."
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2.5 pr-10 pl-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--gold)] focus:outline-none"
                      />
                      {bookSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setBookSearchQuery('')}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4">
                    {groupedLocalChapters.length === 0 ? (
                      <div className="py-12 text-center">
                        <p className="text-sm font-medium text-[var(--text-secondary)]">
                          لا توجد نتائج مطابقة في مختارات {selectedBook.name}
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-5">
                        {groupedLocalChapters.map(([chapter, list]) => (
                          <div key={chapter} className="flex flex-col gap-2">
                            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-1.5">
                              <h4 className="text-xs font-bold text-[var(--gold)]">{chapter}</h4>
                              <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                                {list.length} {list.length === 1 ? 'حديث' : 'أحاديث'}
                              </span>
                            </div>
                            {list.map((h) => (
                              <button
                                key={h.id}
                                type="button"
                                onClick={() => handleOpenDetails(h)}
                                className="flex flex-col gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-right hover:border-[var(--gold)]/60 hover:bg-[var(--bg-elevated)] transition-colors"
                              >
                                <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                                  <span className="font-medium text-[var(--text-secondary)]">
                                    {h.narrator}
                                  </span>
                                  <span className="flex items-center gap-1 tabular-nums">
                                    <Hash className="h-3 w-3" />
                                    {h.hadithNumber}
                                  </span>
                                </div>
                                <p className="font-amiri text-lg leading-relaxed text-[var(--text-primary)]">
                                  « {h.arabicText} »
                                </p>
                                <p className="text-[11px] text-[var(--text-muted)]">
                                  {[h.topic, h.authenticity, h.reference].filter(Boolean).join(' · ')}
                                </p>
                              </button>
                            ))}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )
            ) : (
              draftHadith && (
                <div className="flex flex-1 flex-col overflow-y-auto p-5 gap-4">
                  <div className="text-xs text-[var(--text-muted)] flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[var(--gold)]">{draftHadith.bookName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{draftHadith.chapterTitle}</span>
                    {draftHadith.authenticity && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[var(--teal)]">
                          {draftHadith.authenticity}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{draftHadith.reference}</span>
                  </div>

                  {draftHadith.chain && (
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
                      <p className="mb-1 text-[11px] font-bold text-[var(--text-muted)]">السند</p>
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        {draftHadith.chain}
                      </p>
                    </div>
                  )}

                  <p className="text-sm font-semibold text-[var(--text-secondary)]">
                    {draftHadith.narrator}
                  </p>

                  <div
                    onMouseUp={handleCaptureMouseSelection}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
                  >
                    <p className="font-amiri text-2xl leading-[2] text-[var(--text-primary)] select-text whitespace-pre-line">
                      {draftHadith.arabicText}
                    </p>
                  </div>

                  <p className="text-xs text-[var(--text-muted)]">
                    للأحاديث الطويلة، ظلّل الجملة المطلوبة بالماوس أعلاه أو اكتب المقتطف أدناه لإظهاره بشكل مثالي في الفيديو.
                  </p>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-[var(--text-primary)]">
                        المقتطف المخصص (اختياري)
                      </label>
                      {draftExcerpt && (
                        <button
                          type="button"
                          onClick={() => setDraftExcerpt('')}
                          className="text-xs text-[var(--danger)] hover:underline"
                        >
                          استخدام النص الكامل
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={2}
                      value={draftExcerpt}
                      onChange={(e) => setDraftExcerpt(e.target.value)}
                      placeholder="اتركه فارغاً لاعتماد الحديث بالكامل..."
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 font-amiri text-base text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
                    />
                  </div>

                  {draftHadith.commentary && (
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                      <p className="mb-1 text-[11px] font-bold text-[var(--gold)]">
                        التوثيق والشرح
                      </p>
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)] break-all">
                        {draftHadith.commentary}
                      </p>
                    </div>
                  )}

                  {draftHadith.englishText && (
                    <div
                      dir="ltr"
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left"
                    >
                      <p className="mb-1 text-[11px] font-semibold text-[var(--text-muted)]">
                        English Translation
                      </p>
                      <p className="text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
                        {draftHadith.englishText}
                      </p>
                    </div>
                  )}

                  <div className="mt-2 flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-4">
                    <button
                      type="button"
                      onClick={() => setViewMode('list')}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                    >
                      تغيير الحديث
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmHadith}
                      className="flex items-center gap-1.5 rounded-lg bg-[var(--gold)] px-5 py-2 text-xs font-bold text-white dark:text-slate-950 hover:opacity-90 transition-opacity"
                    >
                      <Check className="h-4 w-4" />
                      <span>تأكيد اختيار الحديث</span>
                    </button>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* Add Custom Hadith Modal */}
      {customModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="إضافة حديث مخصص"
        >
          <form
            onSubmit={handleSaveCustom}
            className="flex max-h-[90vh] w-full max-w-lg flex-col gap-3.5 overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                إضافة حديث من مصدر شيعي
              </h3>
              <button
                type="button"
                onClick={() => setCustomModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-muted)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-[var(--text-secondary)]">اسم الكتاب / المصدر</label>
                <input
                  type="text"
                  value={customForm.bookName}
                  onChange={(e) => setCustomForm((p) => ({ ...p, bookName: e.target.value }))}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
                  placeholder="مثال: الكافي، بحار الأنوار..."
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-[var(--text-secondary)]">الباب / الفصل</label>
                <input
                  type="text"
                  value={customForm.chapterTitle}
                  onChange={(e) => setCustomForm((p) => ({ ...p, chapterTitle: e.target.value }))}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
                  placeholder="مثال: باب الأخلاق"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-[var(--text-secondary)]">الموضوع (اختياري)</label>
                <input
                  type="text"
                  value={customForm.topic}
                  onChange={(e) => setCustomForm((p) => ({ ...p, topic: e.target.value }))}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
                  placeholder="مثال: الصبر، بر الوالدين..."
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-[var(--text-secondary)]">درجة السند (اختياري)</label>
                <input
                  type="text"
                  value={customForm.authenticity}
                  onChange={(e) => setCustomForm((p) => ({ ...p, authenticity: e.target.value }))}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
                  placeholder="مثال: صحيح / حسن / موثق..."
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">نسبة القول (المعصوم عليه السلام)</label>
              <input
                type="text"
                value={customForm.narrator}
                onChange={(e) => setCustomForm((p) => ({ ...p, narrator: e.target.value }))}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">السند الكامل (اختياري)</label>
              <input
                type="text"
                value={customForm.chain}
                onChange={(e) => setCustomForm((p) => ({ ...p, chain: e.target.value }))}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
                placeholder="مثال: عن محمد بن يعقوب، عن علي بن إبراهيم..."
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">نص الحديث الشريف *</label>
              <textarea
                required
                rows={3}
                value={customForm.arabicText}
                onChange={(e) => setCustomForm((p) => ({ ...p, arabicText: e.target.value }))}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 font-amiri text-base text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
                placeholder="اكتب متن الحديث هنا مع أو بدون تشكيل..."
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">المرجع الدقيق (الجزء / الصفحة / الحديث)</label>
              <input
                type="text"
                value={customForm.reference}
                onChange={(e) => setCustomForm((p) => ({ ...p, reference: e.target.value }))}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
                placeholder="مثال: أصول الكافي، ج ٢، ص ١٠١، ح ١"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">الشرح والدلالة (اختياري)</label>
              <input
                type="text"
                value={customForm.commentary}
                onChange={(e) => setCustomForm((p) => ({ ...p, commentary: e.target.value }))}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
                placeholder="ملاحظة أو شرح موجز لمعنى الحديث..."
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">الترجمة الإنجليزية (اختياري)</label>
              <input
                type="text"
                dir="ltr"
                value={customForm.englishText}
                onChange={(e) => setCustomForm((p) => ({ ...p, englishText: e.target.value }))}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--gold)] focus:outline-none"
                placeholder="Optional English translation..."
              />
            </div>

            <div className="mt-1 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCustomModalOpen(false)}
                className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[var(--gold)] px-5 py-2 text-xs font-bold text-white dark:text-slate-950 hover:opacity-90"
              >
                إضافة واعتماد الحديث
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
