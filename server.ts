import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  browseLiveBook,
  getLiveBooks,
  searchAllLiveBooks,
} from './server/hadithLibrary';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_VOICES = new Set(['Charon', 'Fenrir', 'Puck', 'Kore', 'Zephyr']);

const STYLE_PROMPTS: Record<string, string> = {
  spiritual:
    'Reverent, serene, contemplative Classical Arabic (Fusha) narrator. Soft warmth, measured slow pace, precise Arabic letter articulation (makharij) and exact diacritics, calm spiritual pauses at punctuation.',
  classic:
    'Clear, dignified Classical Arabic (Fusha) hadith narrator. Accurate pronunciation of every vowel mark (tashkeel), balanced cadence, formal scholarly tone with clean pauses.',
  orator:
    'Eloquent, majestic Classical Arabic (Fusha) orator reciting wisdom from Nahj al-Balagha. Resonant, confident yet respectful tone, crisp consonants and exact grammatical endings.',
  educational:
    'Crystal clear, unhurried Classical Arabic (Fusha) teacher. Slow deliberate pronunciation, careful emphasis on every word and vowel ending for effortless comprehension and learning.',
};

// Shared module-scope Gemini client (standard API)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated module-scope audio client (v1beta required for Gemini 3.8 TTS)
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

async function vocalizeArabicText(rawText: string): Promise<string> {
  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: rawText,
    system_instruction:
      'أنت مدقق لغوي متخصص في اللغة العربية الفصحى ونصوص الأحاديث الشريفة. مهمتك الوحيدة هي وضع التشكيل (الحركات الإعرابية والصرفية) بدقة تامة على النص العربي المُرسل لضمان نطق صحيح تماماً عند قراءته صوتياً. لا تغيّر أي كلمة ولا تحذف ولا تضف أي شرح أو تعليق أو علامات اقتباس إضافية. أعد النص المشكّل فقط.',
    generation_config: {
      thinking_level: 'low',
    },
    store: false,
  });

  const result = interaction.output_text?.trim();
  return result && result.length > 0 ? result : rawText;
}

function getFriendlyApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'مفتاح API غير صالح أو غير متوفر. يرجى التحقق من Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'تم تجاوز حد الطلبات المؤقت. يرجى الانتظار لحظات ثم المحاولة مرة أخرى.',
    };
  }
  if (raw.includes('GEMINI_API_KEY') || !process.env.GEMINI_API_KEY) {
    return {
      status: 500,
      message: 'لم يتم العثور على مفتاح GEMINI_API_KEY في الخادم. يرجى إعداده في Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: `تعذر توليد الصوت بالذكاء الاصطناعي: ${raw.slice(0, 180)}`,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Endpoint: Vocalize (Tashkeel) Arabic text for accurate pronunciation
  app.post('/api/tts/tashkeel', async (req, res) => {
    try {
      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      if (!text || text.length < 2) {
        return res.status(400).json({ error: 'يرجى إرسال نص عربي صالح للتشكيل.' });
      }
      if (text.length > 1800) {
        return res.status(400).json({ error: 'النص طويل جداً (الحد الأقصى 1800 حرف).' });
      }
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error: 'مفتاح GEMINI_API_KEY غير مضبوط في الخادم. يرجى مراجعة Settings > Secrets.',
        });
      }

      const vocalizedText = await vocalizeArabicText(text);
      return res.json({ vocalizedText });
    } catch (err) {
      const { status, message } = getFriendlyApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // Endpoint: Generate accurate Classical Arabic AI Speech (WAV 24kHz mono)
  app.post('/api/tts/generate', async (req, res) => {
    try {
      const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const rawNarrator = typeof req.body?.narrator === 'string' ? req.body.narrator.trim() : '';
      const includeNarrator = Boolean(req.body?.includeNarrator);
      const requestedVoice = typeof req.body?.voice === 'string' ? req.body.voice : 'Charon';
      const requestedStyle = typeof req.body?.style === 'string' ? req.body.style : 'spiritual';
      const autoTashkeel = req.body?.autoTashkeel !== false;

      if (!rawText || rawText.length < 2) {
        return res.status(400).json({ error: 'يرجى اختيار حديث أو كتابة نص صالح للتلاوة.' });
      }
      if (rawText.length > 1800) {
        return res.status(400).json({ error: 'النص طويل جداً للتوليد الصوتي (الحد الأقصى 1800 حرف).' });
      }
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error: 'مفتاح GEMINI_API_KEY غير مضبوط في الخادم. يرجى مراجعة Settings > Secrets.',
        });
      }

      const voice = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Charon';
      const stylePrompt = STYLE_PROMPTS[requestedStyle] || STYLE_PROMPTS.spiritual;

      const combinedRaw = includeNarrator && rawNarrator
        ? `${rawNarrator}: ${rawText}`
        : rawText;

      // Auto-tashkeel ensures accurate Classical Arabic pronunciation & grammatical endings
      let finalText = combinedRaw;
      if (autoTashkeel) {
        try {
          finalText = await vocalizeArabicText(combinedRaw);
        } catch {
          // Fall back gracefully to original text (which is already vocalized in built-in books)
          finalText = combinedRaw;
        }
      }

      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: finalText,
            annotations: [
              {
                type: 'speech_metadata',
                style: stylePrompt,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: 'ar-SA',
              voice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        return res.status(502).json({
          error: 'لم يُرجع نموذج الصوت بيانات صوتية. يرجى المحاولة مرة أخرى.',
        });
      }

      return res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
        vocalizedText: finalText,
        voice,
        style: requestedStyle,
      });
    } catch (err) {
      const { status, message } = getFriendlyApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // Endpoint: List all 40 live Shia Hadith volumes (~37,000+ real hadiths)
  app.get('/api/hadith/books', async (_req, res) => {
    try {
      const books = await getLiveBooks();
      return res.json({ books });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر جلب قائمة المصادر الحية.';
      return res.status(502).json({ error: msg });
    }
  });

  // Endpoint: Browse an entire live Shia book/volume with pagination, chapters, grading & Arabic-normalized search
  app.get('/api/hadith/book/:bookId', async (req, res) => {
    try {
      const bookId = String(req.params.bookId || '').trim();
      if (!bookId) {
        return res.status(400).json({ error: 'معرّف الكتاب غير صالح.' });
      }
      const page = Number(req.query.page || 1);
      const limit = Number(req.query.limit || 25);
      const category = typeof req.query.category === 'string' ? req.query.category : '';
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const grading = typeof req.query.grading === 'string' ? req.query.grading : '';

      const data = await browseLiveBook({ bookId, page, limit, category, q, grading });
      return res.json(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر تحميل أحاديث الكتاب.';
      return res.status(502).json({ error: msg });
    }
  });

  // Endpoint: Global full-text search across all 40 live Shia Hadith volumes
  app.get('/api/hadith/search', async (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      if (!q || q.length < 2) {
        return res.status(400).json({ error: 'يرجى إدخال كلمتين أو حرفين على الأقل للبحث.' });
      }
      const bookId = typeof req.query.bookId === 'string' && req.query.bookId.trim() ? req.query.bookId.trim() : undefined;
      const page = Number(req.query.page || 1);
      const limit = Number(req.query.limit || 25);

      const data = await searchAllLiveBooks({ q, bookId, page, limit });
      return res.json(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر البحث في المكتبة الشاملة.';
      return res.status(502).json({ error: msg });
    }
  });

  // Mount Vite middleware in dev, or serve static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Shia Hadith Video Studio server running on http://localhost:${port}`);
  });
}

void startServer();
