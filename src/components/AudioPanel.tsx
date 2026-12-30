import React, { useEffect, useRef, useState } from 'react';
import {
  Loader2,
  Mic,
  Play,
  Square,
  Trash2,
  Upload,
  Volume2,
  Wand2,
} from 'lucide-react';
import {
  AI_READING_STYLES,
  AI_VOICES,
  AUDIO_EFFECT_PRESETS,
} from '../data/presets';
import { StudioAudioEngine, getAudioFileDuration } from '../engine/audioEngine';
import { AmbientSoundId, AudioSettings, ShiaHadith } from '../types/studio';

interface AudioPanelProps {
  audio: AudioSettings;
  hadith: ShiaHadith;
  selectedExcerpt: string | null;
  onChange: (next: Partial<AudioSettings>) => void;
  onDurationSuggested?: (sec: number) => void;
}

type AudioSourceTab = 'ai' | 'record' | 'upload';

const AMBIENT_OPTIONS: { id: AmbientSoundId; label: string }[] = [
  { id: 'none', label: 'بدون' },
  { id: 'rain', label: 'مطر هادئ' },
  { id: 'wind', label: 'نسيم الفجر' },
  { id: 'night', label: 'سكون الليل' },
];

function base64ToBlobUrl(base64: string, mimeType = 'audio/wav'): string {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

export const AudioPanel: React.FC<AudioPanelProps> = ({
  audio,
  hadith,
  selectedExcerpt,
  onChange,
  onDurationSuggested,
}) => {
  const [sourceTab, setSourceTab] = useState<AudioSourceTab>('ai');
  const [isRecording, setIsRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [isTestingAudio, setIsTestingAudio] = useState(false);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [testingVoiceId, setTestingVoiceId] = useState<string | null>(null);
  const [lastVocalizedText, setLastVocalizedText] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordTimerRef = useRef<number | null>(null);
  const previewEngineRef = useRef<StudioAudioEngine | null>(null);
  const sampleAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      previewEngineRef.current?.dispose();
      sampleAudioRef.current?.pause();
    };
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAudioError(null);
    const url = URL.createObjectURL(file);
    const dur = await getAudioFileDuration(url);
    onChange({
      sourceType: 'uploaded',
      audioUrl: url,
      audioName: file.name,
      durationSec: Math.round(dur * 10) / 10,
    });
    if (onDurationSuggested && dur >= 3 && dur <= 180) {
      onDurationSuggested(Math.ceil(dur));
    }
    e.target.value = '';
  };

  const startRecording = async () => {
    setAudioError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        const dur = await getAudioFileDuration(url);
        const finalDur = dur > 0.5 && Number.isFinite(dur) ? dur : Math.max(3, recordSec);
        onChange({
          sourceType: 'recorded',
          audioUrl: url,
          audioName: `تسجيل صوتي (${Math.round(finalDur)}ث)`,
          durationSec: Math.round(finalDur * 10) / 10,
        });
        if (onDurationSuggested && finalDur >= 3) {
          onDurationSuggested(Math.ceil(finalDur));
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordSec(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordSec((s) => s + 1);
      }, 1000);
    } catch {
      setAudioError('تعذر الوصول إلى الميكروفون. يرجى السماح بالصلاحية من المتصفح أو استخدام الصوت الذكي.');
    }
  };

  const stopRecording = () => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleGenerateAiSpeech = async () => {
    setAudioError(null);
    setIsGeneratingAi(true);
    setLastVocalizedText(null);
    try {
      const targetText = selectedExcerpt?.trim() || hadith.arabicText;
      const resp = await fetch('/api/tts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: targetText,
          narrator: hadith.isFreeText ? '' : hadith.narrator,
          includeNarrator: hadith.isFreeText ? false : audio.aiIncludeNarrator,
          voice: audio.aiVoice,
          style: audio.aiStyle,
          autoTashkeel: audio.aiAutoTashkeel,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.audioBase64) {
        throw new Error(data.error || 'تعذر توليد الصوت حالياً');
      }

      if (audio.audioUrl) {
        URL.revokeObjectURL(audio.audioUrl);
      }

      const url = base64ToBlobUrl(data.audioBase64, data.mimeType || 'audio/wav');
      const dur = await getAudioFileDuration(url);
      const voiceMeta = AI_VOICES.find((v) => v.id === audio.aiVoice);
      const finalDur = dur > 0.5 && Number.isFinite(dur) ? dur : 10;

      onChange({
        sourceType: 'ai',
        audioUrl: url,
        audioName: `متحدث ذكي — ${voiceMeta?.name || audio.aiVoice}`,
        durationSec: Math.round(finalDur * 10) / 10,
      });
      if (data.vocalizedText) {
        setLastVocalizedText(data.vocalizedText);
      }
      if (onDurationSuggested && finalDur >= 3) {
        onDurationSuggested(Math.ceil(finalDur + 1));
      }
    } catch (err) {
      setAudioError(err instanceof Error ? err.message : 'حدث خطأ أثناء توليد الصوت الذكي');
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleTestVoiceSample = async (voiceId: string) => {
    setAudioError(null);
    if (testingVoiceId) return;
    sampleAudioRef.current?.pause();
    setTestingVoiceId(voiceId);
    try {
      const resp = await fetch('/api/tts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: 'بِسْمِ اللهِ الرَّحْمَنِ الرَّحِيمِ، العَقْلُ مَا عُبِدَ بِهِ الرَّحْمَنُ، وَاكْتُسِبَ بِهِ الجِنَانُ.',
          narrator: '',
          includeNarrator: false,
          voice: voiceId,
          style: audio.aiStyle,
          autoTashkeel: false,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.audioBase64) {
        throw new Error(data.error || 'تعذر تجربة الصوت');
      }
      const url = base64ToBlobUrl(data.audioBase64, data.mimeType || 'audio/wav');
      const player = new Audio(url);
      sampleAudioRef.current = player;
      player.onended = () => {
        URL.revokeObjectURL(url);
        setTestingVoiceId(null);
      };
      player.onerror = () => {
        URL.revokeObjectURL(url);
        setTestingVoiceId(null);
      };
      await player.play();
    } catch (err) {
      setTestingVoiceId(null);
      setAudioError(err instanceof Error ? err.message : 'تعذر تشغيل عينة الصوت');
    }
  };

  const clearAudio = () => {
    previewEngineRef.current?.stop();
    setIsTestingAudio(false);
    setLastVocalizedText(null);
    if (audio.audioUrl) {
      URL.revokeObjectURL(audio.audioUrl);
    }
    onChange({
      sourceType: 'none',
      audioUrl: null,
      audioName: '',
      durationSec: 0,
    });
  };

  const toggleTestPreview = () => {
    if (isTestingAudio) {
      previewEngineRef.current?.stop();
      setIsTestingAudio(false);
      return;
    }
    if (!previewEngineRef.current) {
      previewEngineRef.current = new StudioAudioEngine();
    }
    const testDur = audio.durationSec > 1 ? Math.min(12, audio.durationSec) : 6;
    previewEngineRef.current.start(audio, testDur, 0);
    setIsTestingAudio(true);
    window.setTimeout(() => {
      previewEngineRef.current?.stop();
      setIsTestingAudio(false);
    }, testDur * 1000);
  };

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            استوديو الصوت والمتحدثين بالذكاء الاصطناعي
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            اختر متحدثاً فصيحاً بلفظ وتشكيل دقيق، أو سجّل بصوتك، أو ارفع ملفاً صوتياً مع صدى الصحن الشريف
          </p>
        </div>
        {(audio.audioUrl || audio.ambientSound !== 'none') && (
          <button
            type="button"
            onClick={toggleTestPreview}
            className="flex items-center gap-1.5 rounded-lg border border-[var(--gold)] bg-[var(--gold-soft)] px-3 py-1.5 text-xs font-medium text-[var(--gold)] hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            {isTestingAudio ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{isTestingAudio ? 'إيقاف التجربة' : 'معاينة الصوت والمؤثرات'}</span>
          </button>
        )}
      </div>

      {/* Source Tabs */}
      <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-muted)] p-1">
        <button
          type="button"
          onClick={() => setSourceTab('ai')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium transition-colors whitespace-nowrap ${
            sourceTab === 'ai'
              ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Wand2 className="h-3.5 w-3.5 text-[var(--gold)]" />
          <span>متحدثون بالذكاء</span>
        </button>
        <button
          type="button"
          onClick={() => setSourceTab('record')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium transition-colors whitespace-nowrap ${
            sourceTab === 'record'
              ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Mic className="h-3.5 w-3.5" />
          <span>تسجيل مباشر</span>
        </button>
        <button
          type="button"
          onClick={() => setSourceTab('upload')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium transition-colors whitespace-nowrap ${
            sourceTab === 'upload'
              ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Upload className="h-3.5 w-3.5" />
          <span>رفع ملف صوتي</span>
        </button>
      </div>

      {/* AI Speakers Tab */}
      {sourceTab === 'ai' && (
        <div className="flex flex-col gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
          {/* Voice Selection Cards */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-[var(--text-primary)]">
              اختر صوت المتحدث (نطق عربي فصيح دقيق)
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {AI_VOICES.map((voice) => {
                const isSelected = audio.aiVoice === voice.id;
                const isTestingThis = testingVoiceId === voice.id;
                return (
                  <div
                    key={voice.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onChange({ aiVoice: voice.id })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') onChange({ aiVoice: voice.id });
                    }}
                    className={`flex cursor-pointer flex-col gap-1.5 rounded-xl border p-3 text-right transition-colors ${
                      isSelected
                        ? 'border-[var(--gold)] bg-[var(--gold-soft)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--gold)]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[var(--text-primary)]">{voice.name}</p>
                        <p className="text-[10px] text-[var(--text-muted)]">{voice.gender}</p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleTestVoiceSample(voice.id);
                        }}
                        disabled={Boolean(testingVoiceId)}
                        className="flex h-7 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 text-[10px] font-medium text-[var(--text-secondary)] hover:border-[var(--gold)] hover:text-[var(--gold)] disabled:opacity-50 transition-colors"
                        title="سماع عينة من الصوت"
                      >
                        {isTestingThis ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Play className="h-3 w-3" />
                        )}
                        <span>عينة</span>
                      </button>
                    </div>
                    <p className="text-[11px] leading-snug text-[var(--text-secondary)]">
                      {voice.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Reading Style Selector */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-[var(--text-primary)]">
              أسلوب الإلقاء والأداء
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {AI_READING_STYLES.map((st) => {
                const active = audio.aiStyle === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onChange({ aiStyle: st.id })}
                    className={`rounded-lg border px-2.5 py-2 text-right transition-colors ${
                      active
                        ? 'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--gold)]/50'
                    }`}
                  >
                    <p className="text-xs font-bold">{st.label}</p>
                    <p className="text-[10px] text-[var(--text-muted)]">{st.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pronunciation accuracy options */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[var(--text-secondary)]">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={audio.aiAutoTashkeel}
                onChange={(e) => onChange({ aiAutoTashkeel: e.target.checked })}
                className="accent-[var(--gold)]"
              />
              <span>تشكيل لغوي تلقائي لضبط اللفظ الصحيح والإعراب</span>
            </label>
            {!hadith.isFreeText && (
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={audio.aiIncludeNarrator}
                  onChange={(e) => onChange({ aiIncludeNarrator: e.target.checked })}
                  className="accent-[var(--gold)]"
                />
                <span>قراءة نسبة القول للمعصوم (ع) قبل المتن</span>
              </label>
            )}
          </div>

          {/* Generate Button */}
          <button
            type="button"
            onClick={() => void handleGenerateAiSpeech()}
            disabled={isGeneratingAi}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--gold)] px-5 py-3 text-xs font-bold text-white dark:text-slate-950 hover:opacity-90 disabled:opacity-60 transition-opacity"
          >
            {isGeneratingAi ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>
                  {hadith.isFreeText
                    ? 'جاري التشكيل وتوليد الصوت الفصيح للنص الحر...'
                    : 'جاري التشكيل وتوليد الصوت الفصيح للحديث...'}
                </span>
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4" />
                <span>
                  {hadith.isFreeText
                    ? 'توليد الصوت الذكي للنص الحر'
                    : 'توليد الصوت الذكي للحديث المختار'}
                </span>
              </>
            )}
          </button>

          {lastVocalizedText && (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
              <p className="mb-1 text-[10px] font-bold text-[var(--gold)]">
                النص المشكّل الذي تم نطقه بدقة:
              </p>
              <p className="font-amiri text-sm leading-relaxed text-[var(--text-primary)]">
                {lastVocalizedText}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Live Recording Tab */}
      {sourceTab === 'record' && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
          {!isRecording ? (
            <button
              type="button"
              onClick={() => void startRecording()}
              className="flex items-center gap-2 rounded-lg bg-[var(--gold)] px-5 py-2.5 text-xs font-bold text-white dark:text-slate-950 hover:opacity-90 transition-opacity"
            >
              <Mic className="h-4 w-4" />
              <span>بدء تسجيل إلقاء مباشر</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="flex items-center gap-2 rounded-lg bg-[var(--danger)] px-5 py-2.5 text-xs font-bold text-white hover:opacity-90 transition-opacity"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              <span className="tabular-nums">إيقاف التسجيل ({recordSec}ث)</span>
            </button>
          )}
          <span className="text-xs text-[var(--text-muted)]">
            سجّل بصوتك وسيتم ضبط مدة الفيديو وتطبيق الصدى تلقائياً.
          </span>
        </div>
      )}

      {/* Upload File Tab */}
      {sourceTab === 'upload' && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={(e) => void handleFileUpload(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-2.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--gold)] hover:text-[var(--gold)] transition-colors"
          >
            <Upload className="h-4 w-4" />
            <span>اختيار ملف صوتي (MP3 / WAV / M4A)</span>
          </button>
          <span className="text-xs text-[var(--text-muted)]">
            يمكنك رفع تلاوة أو إلقاء خاص ودمجه مباشرة مع الفيديو.
          </span>
        </div>
      )}

      {audioError && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-[var(--danger)]">
          {audioError}
        </div>
      )}

      {/* Active Attached Audio Bar */}
      {audio.sourceType !== 'none' && audio.audioUrl && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--bg-elevated)] px-3.5 py-2.5 border border-[var(--gold)]/40">
          <div className="flex items-center gap-2 text-xs text-[var(--text-primary)] min-w-0">
            <Volume2 className="h-4 w-4 text-[var(--gold)] shrink-0" />
            <span className="truncate font-bold">{audio.audioName}</span>
            <span className="text-[var(--text-muted)] tabular-nums shrink-0">
              · {audio.durationSec.toFixed(1)} ثانية
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium text-[var(--teal)]">جاهز للدمج مع الفيديو</span>
            <button
              type="button"
              onClick={clearAudio}
              className="flex items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] text-[var(--danger)] hover:bg-red-500/10 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>حذف</span>
            </button>
          </div>
        </div>
      )}

      {/* Reverb / Acoustic Presets */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-bold text-[var(--text-primary)]">
          المؤثرات الصوتية والصدى المحيطي
        </label>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {AUDIO_EFFECT_PRESETS.map((p) => {
            const active = audio.effectPreset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onChange({ effectPreset: p.id })}
                className={`rounded-lg border px-3 py-2 text-right transition-colors ${
                  active
                    ? 'border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--gold)]/50'
                }`}
              >
                <p className="text-xs font-bold">{p.name}</p>
                <p className="text-[11px] text-[var(--text-muted)]">{p.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Volume & Processing Toggles */}
      <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-secondary)]">مستوى الصوت</span>
            <span className="font-semibold text-[var(--text-primary)] tabular-nums">
              {Math.round(audio.volume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.1}
            max={1.4}
            step={0.05}
            value={audio.volume}
            onChange={(e) => onChange({ volume: parseFloat(e.target.value) })}
            className="studio-slider"
          />
          <div className="mt-1 flex flex-wrap gap-4 text-xs text-[var(--text-secondary)]">
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={audio.noiseReduction}
                onChange={(e) => onChange({ noiseReduction: e.target.checked })}
                className="accent-[var(--gold)]"
              />
              <span>تنقية الضوضاء</span>
            </label>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={audio.fadeIn}
                onChange={(e) => onChange({ fadeIn: e.target.checked })}
                className="accent-[var(--gold)]"
              />
              <span>دخول متدرج</span>
            </label>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={audio.fadeOut}
                onChange={(e) => onChange({ fadeOut: e.target.checked })}
                className="accent-[var(--gold)]"
              />
              <span>تلاشي ختامي</span>
            </label>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-secondary)]">خلفية صوتية طبيعية للتدبر</span>
            {audio.ambientSound !== 'none' && (
              <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                {Math.round(audio.ambientVolume * 100)}%
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-muted)] p-1">
            {AMBIENT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ ambientSound: opt.id })}
                className={`flex-1 rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  audio.ambientSound === opt.id
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {audio.ambientSound !== 'none' && (
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={audio.ambientVolume}
              onChange={(e) => onChange({ ambientVolume: parseFloat(e.target.value) })}
              className="studio-slider"
            />
          )}
        </div>
      </div>
    </div>
  );
};
