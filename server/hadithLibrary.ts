import type { ShiaBookCategory, ShiaHadith } from '../src/types/studio';

const THAQALAYN_BASE = 'https://www.thaqalayn-api.net/api/v2';

export interface LiveBookMeta {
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

interface RawThaqalaynBook {
  bookId: string;
  BookName: string;
  author: string;
  idRangeMin: number;
  idRangeMax: number;
  bookDescription?: string;
  englishName?: string;
  translator?: string;
  volume?: number;
}

interface RawThaqalaynHadith {
  bookId: string;
  id: number;
  book?: string;
  volume?: number;
  category?: string;
  categoryId?: string | number;
  chapter?: string;
  author?: string;
  translator?: string;
  englishText?: string;
  arabicText?: string;
  majlisiGrading?: string | null;
  behbudiGrading?: string | null;
  mohseniGrading?: string | null;
  URL?: string;
  thaqalaynSanad?: string;
  thaqalaynMatn?: string;
  gradingsFull?: Array<{
    author?: { name_ar?: string; name_en?: string };
    grade_ar?: string | null;
    grade_en?: string | null;
    reference_en?: string | null;
  }>;
}

interface NormalizedCachedEntry {
  hadith: ShiaHadith;
  rawCategory: string;
  normText: string;
  normChapter: string;
  normGrading: string;
}

interface CachedBookData {
  bookId: string;
  fetchedAt: number;
  entries: NormalizedCachedEntry[];
  categories: Array<{ name: string; count: number }>;
}

const BOOK_META_MAP: Record<
  string,
  { arabicName: string; shortName: string; authorArabic: string; category: ShiaBookCategory }
> = {
  'Al-Kafi-Volume-1-Kulayni': { arabicName: 'الكافي (ج١ — أصول الكافي)', shortName: 'كف١', authorArabic: 'الشيخ محمد بن يعقوب الكليني (ت ٣٢٩ هـ)', category: 'الكتب الأربعة' },
  'Al-Kafi-Volume-2-Kulayni': { arabicName: 'الكافي (ج٢ — أصول الكافي)', shortName: 'كف٢', authorArabic: 'الشيخ محمد بن يعقوب الكليني (ت ٣٢٩ هـ)', category: 'الكتب الأربعة' },
  'Al-Kafi-Volume-3-Kulayni': { arabicName: 'الكافي (ج٣ — فروع الكافي)', shortName: 'كف٣', authorArabic: 'الشيخ محمد بن يعقوب الكليني (ت ٣٢٩ هـ)', category: 'الكتب الأربعة' },
  'Al-Kafi-Volume-4-Kulayni': { arabicName: 'الكافي (ج٤ — فروع الكافي)', shortName: 'كف٤', authorArabic: 'الشيخ محمد بن يعقوب الكليني (ت ٣٢٩ هـ)', category: 'الكتب الأربعة' },
  'Al-Kafi-Volume-5-Kulayni': { arabicName: 'الكافي (ج٥ — فروع الكافي)', shortName: 'كف٥', authorArabic: 'الشيخ محمد بن يعقوب الكليني (ت ٣٢٩ هـ)', category: 'الكتب الأربعة' },
  'Al-Kafi-Volume-6-Kulayni': { arabicName: 'الكافي (ج٦ — فروع الكافي)', shortName: 'كف٦', authorArabic: 'الشيخ محمد بن يعقوب الكليني (ت ٣٢٩ هـ)', category: 'الكتب الأربعة' },
  'Al-Kafi-Volume-7-Kulayni': { arabicName: 'الكافي (ج٧ — فروع الكافي)', shortName: 'كف٧', authorArabic: 'الشيخ محمد بن يعقوب الكليني (ت ٣٢٩ هـ)', category: 'الكتب الأربعة' },
  'Al-Kafi-Volume-8-Kulayni': { arabicName: 'الكافي (ج٨ — روضة الكافي)', shortName: 'كف٨', authorArabic: 'الشيخ محمد بن يعقوب الكليني (ت ٣٢٩ هـ)', category: 'الكتب الأربعة' },
  'Man-La-Yahduruh-al-Faqih-Volume-1-Saduq': { arabicName: 'من لا يحضره الفقيه (ج١)', shortName: 'فق١', authorArabic: 'الشيخ الصدوق (ت ٣٨١ هـ)', category: 'الكتب الأربعة' },
  'Man-La-Yahduruh-al-Faqih-Volume-2-Saduq': { arabicName: 'من لا يحضره الفقيه (ج٢)', shortName: 'فق٢', authorArabic: 'الشيخ الصدوق (ت ٣٨١ هـ)', category: 'الكتب الأربعة' },
  'Man-La-Yahduruh-al-Faqih-Volume-3-Saduq': { arabicName: 'من لا يحضره الفقيه (ج٣)', shortName: 'فق٣', authorArabic: 'الشيخ الصدوق (ت ٣٨١ هـ)', category: 'الكتب الأربعة' },
  'Man-La-Yahduruh-al-Faqih-Volume-4-Saduq': { arabicName: 'من لا يحضره الفقيه (ج٤)', shortName: 'فق٤', authorArabic: 'الشيخ الصدوق (ت ٣٨١ هـ)', category: 'الكتب الأربعة' },
  'Man-La-Yahduruh-al-Faqih-Volume-5-Saduq': { arabicName: 'من لا يحضره الفقيه (ج٥)', shortName: 'فق٥', authorArabic: 'الشيخ الصدوق (ت ٣٨١ هـ)', category: 'الكتب الأربعة' },
  'Tahdhib-al-Ahkam-Volume-1-Tusi': { arabicName: 'تهذيب الأحكام (ج١)', shortName: 'ته١', authorArabic: 'شيخ الطائفة الطوسي (ت ٤٦٠ هـ)', category: 'الكتب الأربعة' },
  'Tahdhib-al-Ahkam-Volume-2-Tusi': { arabicName: 'تهذيب الأحكام (ج٢)', shortName: 'ته٢', authorArabic: 'شيخ الطائفة الطوسي (ت ٤٦٠ هـ)', category: 'الكتب الأربعة' },
  'Tahdhib-al-Ahkam-Volume-3-Tusi': { arabicName: 'تهذيب الأحكام (ج٣)', shortName: 'ته٣', authorArabic: 'شيخ الطائفة الطوسي (ت ٤٦٠ هـ)', category: 'الكتب الأربعة' },
  'Tahdhib-al-Ahkam-Volume-4-Tusi': { arabicName: 'تهذيب الأحكام (ج٤)', shortName: 'ته٤', authorArabic: 'شيخ الطائفة الطوسي (ت ٤٦٠ هـ)', category: 'الكتب الأربعة' },
  'Tahdhib-al-Ahkam-Volume-5-Tusi': { arabicName: 'تهذيب الأحكام (ج٥)', shortName: 'ته٥', authorArabic: 'شيخ الطائفة الطوسي (ت ٤٦٠ هـ)', category: 'الكتب الأربعة' },
  'Nahj-al-Balagha-Radi': { arabicName: 'نهج البلاغة (كامل)', shortName: 'نب', authorArabic: 'الشريف الرضي (ت ٤٠٦ هـ)', category: 'التراث المعصوم والأدعية' },
  'Risalat-al-Huquq-Abidin': { arabicName: 'رسالة الحقوق (كاملة)', shortName: 'حق', authorArabic: 'الإمام علي بن الحسين السجاد (ع)', category: 'التراث المعصوم والأدعية' },
  'Al-Khisal-Saduq': { arabicName: 'الخصال (كامل)', shortName: 'خص', authorArabic: 'الشيخ الصدوق (ت ٣٨١ هـ)', category: 'أمهات الحديث المتقدمة' },
  'Al-Amali-Saduq': { arabicName: 'الأمالي — الشيخ الصدوق', shortName: 'أمص', authorArabic: 'الشيخ الصدوق (ت ٣٨١ هـ)', category: 'أمهات الحديث المتقدمة' },
  'Al-Amali-Mufid': { arabicName: 'الأمالي — الشيخ المفيد', shortName: 'أمم', authorArabic: 'الشيخ المفيد (ت ٤١٣ هـ)', category: 'أمهات الحديث المتقدمة' },
  'Uyun-akhbar-al-Rida-Volume-1-Saduq': { arabicName: 'عيون أخبار الرضا (ج١)', shortName: 'عي١', authorArabic: 'الشيخ الصدوق (ت ٣٨١ هـ)', category: 'أمهات الحديث المتقدمة' },
  'Uyun-akhbar-al-Rida-Volume-2-Saduq': { arabicName: 'عيون أخبار الرضا (ج٢)', shortName: 'عي٢', authorArabic: 'الشيخ الصدوق (ت ٣٨١ هـ)', category: 'أمهات الحديث المتقدمة' },
  'Al-Tawhid-Saduq': { arabicName: 'التوحيد (كامل)', shortName: 'تو', authorArabic: 'الشيخ الصدوق (ت ٣٨١ هـ)', category: 'أمهات الحديث المتقدمة' },
  'Maani-al-Akhbar-Saduq': { arabicName: 'معاني الأخبار (كامل)', shortName: 'مع', authorArabic: 'الشيخ الصدوق (ت ٣٨١ هـ)', category: 'أمهات الحديث المتقدمة' },
  'Thawab-al-Amal-wa-iqab-al-Amal-Saduq': { arabicName: 'ثواب الأعمال وعقاب الأعمال', shortName: 'ثو', authorArabic: 'الشيخ الصدوق (ت ٣٨١ هـ)', category: 'أمهات الحديث المتقدمة' },
  'Kamal-al-Din-wa-Tamam-al-Nima-Saduq': { arabicName: 'كمال الدين وتمام النعمة', shortName: 'كم', authorArabic: 'الشيخ الصدوق (ت ٣٨١ هـ)', category: 'أمهات الحديث المتقدمة' },
  'Kamil-al-Ziyarat-Qummi': { arabicName: 'كامل الزيارات', shortName: 'كز', authorArabic: 'ابن قولويه القمي (ت ٣٦٧ هـ)', category: 'أمهات الحديث المتقدمة' },
  'Kitab-al-Ghayba-Tusi': { arabicName: 'كتاب الغيبة — الشيخ الطوسي', shortName: 'غبط', authorArabic: 'شيخ الطائفة الطوسي (ت ٤٦٠ هـ)', category: 'أمهات الحديث المتقدمة' },
  'Kitab-al-Ghayba-Numani': { arabicName: 'كتاب الغيبة — النعماني', shortName: 'غبن', authorArabic: 'الشيخ محمد بن إبراهيم النعماني', category: 'أمهات الحديث المتقدمة' },
  'Kitab-al-Mumin-Ahwazi': { arabicName: 'كتاب المؤمن', shortName: 'مؤ', authorArabic: 'الحسين بن سعيد الأهوازي', category: 'أمهات الحديث المتقدمة' },
  'Kitab-al-Zuhd-Ahwazi': { arabicName: 'كتاب الزهد', shortName: 'زه', authorArabic: 'الحسين بن سعيد الأهوازي', category: 'أمهات الحديث المتقدمة' },
  'Sifat-al-Shia-Saduq': { arabicName: 'صفات الشيعة', shortName: 'صف', authorArabic: 'الشيخ الصدوق (ت ٣٨١ هـ)', category: 'أمهات الحديث المتقدمة' },
  'Fadail-al-Shia-Saduq': { arabicName: 'فضائل الشيعة', shortName: 'فش', authorArabic: 'الشيخ الصدوق (ت ٣٨١ هـ)', category: 'أمهات الحديث المتقدمة' },
  'Fadail-al-Ashhur-al-Thalatha-Saduq': { arabicName: 'فضائل الأشهر الثلاثة', shortName: 'فأ', authorArabic: 'الشيخ الصدوق (ت ٣٨١ هـ)', category: 'أمهات الحديث المتقدمة' },
  'Al-Imama-wa’l-Tabsira-min-al-Hayra-Babawayh': { arabicName: 'الإمامة والتبصرة من الحيرة', shortName: 'إم', authorArabic: 'علي بن بابويه القمي', category: 'أمهات الحديث المتقدمة' },
  'Kitab-al-Duafa-Ghadairi': { arabicName: 'كتاب الضعفاء (رجال)', shortName: 'ضع', authorArabic: 'ابن الغضائري', category: 'الموسوعات والجوامع الكبرى' },
  'Mujam-al-Ahadith-al-Mutabara-Muhsini': { arabicName: 'معجم الأحاديث المعتبرة', shortName: 'معج', authorArabic: 'آية الله محمد آصف محسني', category: 'الموسوعات والجوامع الكبرى' },
};

const MAX_CACHED_BOOKS = 10;
let booksListCache: { fetchedAt: number; books: LiveBookMeta[] } | null = null;
const bookDataCache = new Map<string, CachedBookData>();
const inflightBookLoads = new Map<string, Promise<CachedBookData>>();

export function normalizeArabicServer(text: string): string {
  if (!text) return '';
  return text
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // strip tashkeel + tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .trim();
}

function stripHtmlPlain(text: string | undefined | null): string {
  if (!text) return '';
  return text
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?[^>]+(>|$)/g, '')
    .replace(/\s+\n/g, '\n')
    .trim();
}

function buildAuthenticityLabel(raw: RawThaqalaynHadith): string | undefined {
  const parts: string[] = [];
  if (raw.majlisiGrading && raw.majlisiGrading.trim()) {
    parts.push(`المجلسي: ${raw.majlisiGrading.trim()}`);
  }
  if (raw.mohseniGrading && raw.mohseniGrading.trim()) {
    parts.push(`محسني: ${raw.mohseniGrading.trim()}`);
  }
  if (raw.behbudiGrading && raw.behbudiGrading.trim() && raw.behbudiGrading.trim() !== 'لم يخرجه') {
    parts.push(`البهبودي: ${raw.behbudiGrading.trim()}`);
  }
  if (parts.length === 0 && Array.isArray(raw.gradingsFull) && raw.gradingsFull.length > 0) {
    for (const g of raw.gradingsFull) {
      const grade = (g.grade_ar || g.grade_en || '').trim();
      const author = (g.author?.name_ar || g.author?.name_en || '').trim();
      if (grade && grade !== 'لم يخرجه') {
        parts.push(author ? `${author}: ${grade}` : grade);
      }
    }
  }
  return parts.length > 0 ? parts.slice(0, 2).join(' · ') : undefined;
}

function extractNarratorHint(arabicText: string, bookNameArabic: string): string {
  const firstSentence = arabicText.slice(0, 140);
  if (/امير\s*المومنين|أَمِيرُ?\s*الْمُؤْمِنِين|علي\s*بن\s*ابي\s*طالب/i.test(normalizeArabicServer(firstSentence))) {
    return 'عَنْ أَمِيرِ المُؤْمِنِينَ عَلِيٍّ (عَلَيْهِ السَّلَامُ)';
  }
  if (/ابي\s*عبد\s*الله|أَبِي\s*عَبْدِ\s*اللَّه|الصادق/.test(normalizeArabicServer(firstSentence))) {
    return 'عَنِ الإِمَامِ الصَّادِقِ (عَلَيْهِ السَّلَامُ)';
  }
  if (/ابي\s*جعفر|الباقر/.test(normalizeArabicServer(firstSentence))) {
    return 'عَنِ الإِمَامِ البَاقِرِ (عَلَيْهِ السَّلَامُ)';
  }
  if (/الرضا|ابي\s*الحسن\s*الرضا/.test(normalizeArabicServer(firstSentence))) {
    return 'عَنِ الإِمَامِ الرِّضَا (عَلَيْهِ السَّلَامُ)';
  }
  if (/رسول\s*الله|النبي/.test(normalizeArabicServer(firstSentence))) {
    return 'عَنْ رَسُولِ اللَّهِ (صَلَّى اللَّهُ عَلَيْهِ وَآلِهِ)';
  }
  if (bookNameArabic.includes('نهج البلاغة')) {
    return 'مِنْ كَلَامِ أَمِيرِ المُؤْمِنِينَ (عَلَيْهِ السَّلَامُ)';
  }
  if (bookNameArabic.includes('رسالة الحقوق')) {
    return 'عَنِ الإِمَامِ زَيْنِ العَابِدِينَ السَّجَّادِ (عَلَيْهِ السَّلَامُ)';
  }
  return `مِنْ ${bookNameArabic}`;
}

function mapRawHadith(raw: RawThaqalaynHadith, fallbackMeta?: LiveBookMeta): ShiaHadith {
  const meta = BOOK_META_MAP[raw.bookId];
  const bookName = meta?.arabicName || fallbackMeta?.arabicName || raw.book || raw.bookId;
  const arabicText = stripHtmlPlain(raw.arabicText);
  const englishText = stripHtmlPlain(raw.thaqalaynMatn || raw.englishText);
  const chapterPart = [raw.category, raw.chapter].filter(Boolean).join(' — ') || 'أبواب الكتاب';
  const volStr = raw.volume ? `ج ${raw.volume}، ` : '';
  const refParts = [`${bookName}، ${volStr}ح ${raw.id}`];
  const auth = buildAuthenticityLabel(raw);

  return {
    id: `live-${raw.bookId}-${raw.id}`,
    bookId: raw.bookId,
    bookName,
    chapterTitle: chapterPart,
    topic: raw.category || undefined,
    chain: stripHtmlPlain(raw.thaqalaynSanad) || undefined,
    narrator: extractNarratorHint(arabicText, bookName),
    arabicText: arabicText || englishText,
    englishText,
    reference: refParts.join(' '),
    authenticity: auth,
    commentary: raw.URL ? `الرابط المرجعي: ${raw.URL}` : undefined,
    hadithNumber: raw.id,
    isCustom: false,
  };
}

export async function getLiveBooks(): Promise<LiveBookMeta[]> {
  if (booksListCache && Date.now() - booksListCache.fetchedAt < 1000 * 60 * 60 * 6) {
    return booksListCache.books;
  }

  const res = await fetch(`${THAQLAYN_BASE_URL}/allbooks`, {
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) {
    throw new Error(`تعذر جلب قائمة المصادر من المكتبة (${res.status})`);
  }
  const rawList = (await res.json()) as RawThaqalaynBook[];
  const mapped: LiveBookMeta[] = rawList.map((b) => {
    const ar = BOOK_META_MAP[b.bookId];
    return {
      bookId: b.bookId,
      arabicName: ar?.arabicName || b.BookName,
      shortName: ar?.shortName || b.BookName.slice(0, 2),
      authorArabic: ar?.authorArabic || b.author,
      category: ar?.category || 'أمهات الحديث المتقدمة',
      volume: b.volume || 1,
      totalHadiths: Math.max(0, (b.idRangeMax || 0) - (b.idRangeMin || 1) + 1),
      englishName: b.englishName || b.BookName,
      description: b.bookDescription || '',
    };
  });

  // Sort preferred Arabic order: Four Books first, then Nahj/Risala, then early sources, then encyclopedias
  const categoryRank: Record<ShiaBookCategory, number> = {
    'الكتب الأربعة': 1,
    'التراث المعصوم والأدعية': 2,
    'أمهات الحديث المتقدمة': 3,
    'الموسوعات والجوامع الكبرى': 4,
  };
  mapped.sort((a, b) => {
    const cDiff = categoryRank[a.category] - categoryRank[b.category];
    if (cDiff !== 0) return cDiff;
    return a.arabicName.localeCompare(b.arabicName, 'ar');
  });

  booksListCache = { fetchedAt: Date.now(), books: mapped };
  return mapped;
}

// Keep constant typo-safe alias
const THAQLAYN_BASE_URL = THAQALAYN_BASE;

async function loadFullBook(bookId: string): Promise<CachedBookData> {
  const existing = bookDataCache.get(bookId);
  if (existing && Date.now() - existing.fetchedAt < 1000 * 60 * 60 * 6) {
    // Refresh LRU order
    bookDataCache.delete(bookId);
    bookDataCache.set(bookId, existing);
    return existing;
  }

  const inflight = inflightBookLoads.get(bookId);
  if (inflight) return inflight;

  const promise = (async (): Promise<CachedBookData> => {
    try {
      const books = await getLiveBooks().catch(() => [] as LiveBookMeta[]);
      const meta = books.find((b) => b.bookId === bookId);
      if (books.length > 0 && !meta) {
        throw new Error('المصدر المطلوب غير موجود في المكتبة');
      }

      const res = await fetch(`${THAQLAYN_BASE_URL}/${encodeURIComponent(bookId)}`, {
        signal: AbortSignal.timeout(25000),
      });
      if (!res.ok) {
        throw new Error(`تعذر تحميل أحاديث الكتاب (${res.status})`);
      }

      const rawArr = (await res.json()) as RawThaqalaynHadith[];
      if (!Array.isArray(rawArr)) {
        throw new Error('تنسيق بيانات الكتاب غير صالح');
      }

      const catCounts = new Map<string, number>();
      const entries: NormalizedCachedEntry[] = rawArr.map((raw) => {
        const hadith = mapRawHadith(raw, meta);
        const rawCategory = (raw.category || 'أبواب الكتاب').trim();
        catCounts.set(rawCategory, (catCounts.get(rawCategory) || 0) + 1);
        const normText = normalizeArabicServer(
          `${hadith.arabicText} ${hadith.englishText} ${hadith.narrator}`
        );
        const normChapter = normalizeArabicServer(`${hadith.chapterTitle} ${rawCategory}`);
        const normGrading = normalizeArabicServer(hadith.authenticity || '');
        return { hadith, rawCategory, normText, normChapter, normGrading };
      });

      const categories = Array.from(catCounts.entries()).map(([name, count]) => ({
        name,
        count,
      }));

      const data: CachedBookData = {
        bookId,
        fetchedAt: Date.now(),
        entries,
        categories,
      };

      // Evict oldest cached book if over memory cap
      if (bookDataCache.size >= MAX_CACHED_BOOKS) {
        const oldestKey = bookDataCache.keys().next().value;
        if (oldestKey) bookDataCache.delete(oldestKey);
      }
      bookDataCache.set(bookId, data);
      return data;
    } finally {
      inflightBookLoads.delete(bookId);
    }
  })();

  inflightBookLoads.set(bookId, promise);
  return promise;
}

function entryMatchesTokens(entry: NormalizedCachedEntry, tokens: string[], rawLower: string): boolean {
  if (tokens.length === 0) return true;
  const hay = `${entry.normText} ${entry.normChapter} ${entry.normGrading} ${entry.hadith.hadithNumber}`;
  return tokens.every((tk) => hay.includes(tk) || entry.hadith.englishText.toLowerCase().includes(rawLower));
}

export async function browseLiveBook(params: {
  bookId: string;
  page: number;
  limit: number;
  category?: string;
  q?: string;
  grading?: string;
}) {
  const safeLimit = Math.min(50, Math.max(5, Math.floor(params.limit || 25)));
  const safePage = Math.max(1, Math.floor(params.page || 1));

  const data = await loadFullBook(params.bookId);
  let filtered = data.entries;

  const cat = (params.category || '').trim();
  if (cat && cat !== 'الكل') {
    filtered = filtered.filter((e) => e.rawCategory === cat);
  }

  const grading = normalizeArabicServer(params.grading || '');
  if (grading && grading !== 'الكل') {
    filtered = filtered.filter((e) => e.normGrading.includes(grading));
  }

  const rawQ = (params.q || '').trim();
  const normQ = normalizeArabicServer(rawQ);
  if (normQ) {
    const tokens = normQ.split(' ').filter(Boolean);
    const rawLower = rawQ.toLowerCase();
    filtered = filtered.filter((e) => entryMatchesTokens(e, tokens, rawLower));
  }

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const clampedPage = Math.min(safePage, totalPages);
  const start = (clampedPage - 1) * safeLimit;
  const slice = filtered.slice(start, start + safeLimit).map((e) => e.hadith);

  return {
    bookId: params.bookId,
    totalBookHadiths: data.entries.length,
    filteredTotal: total,
    page: clampedPage,
    totalPages,
    limit: safeLimit,
    categories: data.categories,
    hadiths: slice,
  };
}

export async function searchAllLiveBooks(params: {
  q: string;
  bookId?: string;
  page: number;
  limit: number;
}) {
  const rawQ = (params.q || '').trim();
  if (!rawQ) {
    return { total: 0, page: 1, totalPages: 1, limit: params.limit, hadiths: [] as ShiaHadith[] };
  }

  const safeLimit = Math.min(50, Math.max(5, Math.floor(params.limit || 25)));
  const safePage = Math.max(1, Math.floor(params.page || 1));

  // Single book search uses full normalized cache
  if (params.bookId) {
    const res = await browseLiveBook({
      bookId: params.bookId,
      page: safePage,
      limit: safeLimit,
      q: rawQ,
    });
    return {
      total: res.filteredTotal,
      page: res.page,
      totalPages: res.totalPages,
      limit: res.limit,
      hadiths: res.hadiths,
    };
  }

  const normQ = normalizeArabicServer(rawQ);
  const tokens = normQ.split(' ').filter(Boolean);
  const rawLower = rawQ.toLowerCase();

  // Run global Thaqalayn full-text search + also search any already-cached volumes with normalized Arabic
  const seen = new Set<string>();
  const merged: ShiaHadith[] = [];

  try {
    const books = await getLiveBooks().catch(() => [] as LiveBookMeta[]);
    const res = await fetch(`${THAQLAYN_BASE_URL}/query?q=${encodeURIComponent(rawQ)}`, {
      signal: AbortSignal.timeout(15000),
    });
    if (res.ok) {
      const rawArr = (await res.json()) as RawThaqalaynHadith[];
      if (Array.isArray(rawArr)) {
        for (const r of rawArr) {
          const key = `${r.bookId}-${r.id}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const meta = books.find((b) => b.bookId === r.bookId);
          merged.push(mapRawHadith(r, meta));
        }
      }
    }
  } catch {
    // Fall back to cached books if remote query times out
  }

  // Also include normalized matches from cached full books (catches unvocalized Arabic variants)
  for (const cached of bookDataCache.values()) {
    for (const entry of cached.entries) {
      const key = `${entry.hadith.bookId}-${entry.hadith.hadithNumber}`;
      if (seen.has(key)) continue;
      if (entryMatchesTokens(entry, tokens, rawLower)) {
        seen.add(key);
        merged.push(entry.hadith);
        if (merged.length >= 600) break;
      }
    }
    if (merged.length >= 600) break;
  }

  const total = merged.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const clampedPage = Math.min(safePage, totalPages);
  const start = (clampedPage - 1) * safeLimit;

  return {
    total,
    page: clampedPage,
    totalPages,
    limit: safeLimit,
    hadiths: merged.slice(start, start + safeLimit),
  };
}
