import { AmbientSoundId, AudioEffectPreset, AudioSettings } from '../types/studio';

/**
 * إنشاء استجابة نبضية (Impulse Response) برمجياً لمحاكاة صدى المساجد والصحون الشريفة
 * بدون أي اعتماد على ملفات صوت خارجية
 */
function createReverbImpulse(
  ctx: BaseAudioContext,
  durationSec: number,
  decay: number
): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * durationSec);
  const impulse = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const channelData = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, decay);
      // Slight stereo decorrelation for spacious natural hall feel
      const noise = (Math.random() * 2 - 1) * env;
      // Early reflection softness
      channelData[i] = i < rate * 0.02 ? noise * (i / (rate * 0.02)) : noise;
    }
  }
  return impulse;
}

/**
 * توليد أصوات طبيعة هادئة (مطر / نسيم / ليل) عبر Web Audio API
 */
function createAmbientNoiseBuffer(ctx: BaseAudioContext, type: AmbientSoundId): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = rate * 4;
  const buffer = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      if (type === 'rain') {
        // Pink-ish soft rain noise
        lastOut = (lastOut + 0.08 * white) / 1.08;
        data[i] = lastOut * 1.9 + white * 0.08;
      } else if (type === 'wind') {
        // Deep gentle brown wind
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 3.2;
      } else {
        // Subtle warm night hush
        lastOut = (lastOut + 0.015 * white) / 1.015;
        data[i] = lastOut * 2.1;
      }
    }
  }
  return buffer;
}

export class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private voiceElement: HTMLAudioElement | null = null;
  private voiceSource: MediaElementAudioSourceNode | null = null;
  private voiceGain: GainNode | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  private ambientGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private destinationStream: MediaStreamAudioDestinationNode | null = null;
  private activeNodes: AudioNode[] = [];
  private currentAudioUrl: string | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);
      this.destinationStream = this.ctx.createMediaStreamDestination();
      this.masterGain.connect(this.destinationStream);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getExportAudioStream(): MediaStream | null {
    if (!this.destinationStream) return null;
    return this.destinationStream.stream;
  }

  private clearVoiceChain() {
    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeNodes = [];
  }

  private buildEffectChain(
    ctx: AudioContext,
    input: AudioNode,
    output: AudioNode,
    preset: AudioEffectPreset,
    noiseReduction: boolean
  ) {
    let current: AudioNode = input;

    if (noiseReduction) {
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 95;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 7800;
      current.connect(hp);
      hp.connect(lp);
      this.activeNodes.push(hp, lp);
      current = lp;
    }

    if (preset === 'studio' || preset === 'crisp') {
      const eqLow = ctx.createBiquadFilter();
      eqLow.type = 'lowshelf';
      eqLow.frequency.value = 180;
      eqLow.gain.value = preset === 'studio' ? 3 : -1;

      const eqPresence = ctx.createBiquadFilter();
      eqPresence.type = 'peaking';
      eqPresence.frequency.value = preset === 'crisp' ? 3400 : 2600;
      eqPresence.Q.value = 1.1;
      eqPresence.gain.value = preset === 'crisp' ? 4.5 : 2.5;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.knee.value = 24;
      comp.ratio.value = 3.5;
      comp.attack.value = 0.01;
      comp.release.value = 0.18;

      current.connect(eqLow);
      eqLow.connect(eqPresence);
      eqPresence.connect(comp);
      comp.connect(output);
      this.activeNodes.push(eqLow, eqPresence, comp);
    } else if (preset === 'mosque' || preset === 'haram') {
      const convolver = ctx.createConvolver();
      convolver.buffer = createReverbImpulse(
        ctx,
        preset === 'haram' ? 3.4 : 1.85,
        preset === 'haram' ? 2.1 : 2.9
      );
      const dryGain = ctx.createGain();
      dryGain.gain.value = preset === 'haram' ? 0.78 : 0.86;
      const wetGain = ctx.createGain();
      wetGain.gain.value = preset === 'haram' ? 0.42 : 0.26;
      const wetFilter = ctx.createBiquadFilter();
      wetFilter.type = 'lowpass';
      wetFilter.frequency.value = preset === 'haram' ? 3200 : 4200;

      current.connect(dryGain);
      dryGain.connect(output);

      current.connect(convolver);
      convolver.connect(wetFilter);
      wetFilter.connect(wetGain);
      wetGain.connect(output);

      this.activeNodes.push(convolver, dryGain, wetGain, wetFilter);
    } else {
      current.connect(output);
    }
  }

  public start(settings: AudioSettings, durationSec: number, startOffsetSec = 0) {
    this.stop();
    const hasVoice = settings.sourceType !== 'none' && Boolean(settings.audioUrl);
    const hasAmbient = settings.ambientSound !== 'none';
    if (!hasVoice && !hasAmbient) return;

    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const now = ctx.currentTime;

    // 1. Voice track (uploaded or recorded)
    if (hasVoice && settings.audioUrl) {
      if (!this.voiceElement || this.currentAudioUrl !== settings.audioUrl) {
        if (this.voiceSource) {
          try {
            this.voiceSource.disconnect();
          } catch {
            // ignore
          }
          this.voiceSource = null;
        }
        this.voiceElement = new Audio(settings.audioUrl);
        this.voiceElement.crossOrigin = 'anonymous';
        this.currentAudioUrl = settings.audioUrl;
        this.voiceSource = ctx.createMediaElementSource(this.voiceElement);
      }

      this.voiceGain = ctx.createGain();
      const targetVol = Math.max(0, Math.min(1.5, settings.volume));
      this.voiceGain.gain.setValueAtTime(settings.fadeIn && startOffsetSec < 0.2 ? 0.001 : targetVol, now);
      if (settings.fadeIn && startOffsetSec < 0.2) {
        this.voiceGain.gain.linearRampToValueAtTime(targetVol, now + Math.min(0.8, durationSec * 0.15));
      }
      if (settings.fadeOut && durationSec > 2) {
        const remaining = Math.max(0.5, durationSec - startOffsetSec);
        const fadeStart = now + Math.max(0.2, remaining - 1.0);
        this.voiceGain.gain.setValueAtTime(targetVol, fadeStart);
        this.voiceGain.gain.linearRampToValueAtTime(0.001, now + remaining);
      }

      this.clearVoiceChain();
      if (this.voiceSource) {
        this.buildEffectChain(
          ctx,
          this.voiceSource,
          this.voiceGain,
          settings.effectPreset,
          settings.noiseReduction
        );
      }
      this.voiceGain.connect(this.masterGain);
      this.activeNodes.push(this.voiceGain);

      this.voiceElement.currentTime = Math.max(0, startOffsetSec);
      void this.voiceElement.play().catch(() => {});
    }

    // 2. Procedural Ambient Soundscape
    if (hasAmbient) {
      const buffer = createAmbientNoiseBuffer(ctx, settings.ambientSound);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = settings.ambientSound === 'rain' ? 2400 : settings.ambientSound === 'wind' ? 650 : 420;

      const gain = ctx.createGain();
      const ambVol = Math.max(0, Math.min(1, settings.ambientVolume)) * (hasVoice ? 0.35 : 0.65);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(ambVol, now + 0.7);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start();

      this.ambientSource = src;
      this.ambientGain = gain;
    }
  }

  public stop() {
    if (this.voiceElement) {
      this.voiceElement.pause();
    }
    if (this.ambientSource) {
      try {
        this.ambientSource.stop();
        this.ambientSource.disconnect();
      } catch {
        // ignore
      }
      this.ambientSource = null;
    }
    if (this.ambientGain) {
      try {
        this.ambientGain.disconnect();
      } catch {
        // ignore
      }
      this.ambientGain = null;
    }
    this.clearVoiceChain();
  }

  public dispose() {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.voiceElement = null;
    this.voiceSource = null;
    this.masterGain = null;
    this.destinationStream = null;
    this.currentAudioUrl = null;
  }
}

export function getAudioFileDuration(url: string): Promise<number> {
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      resolve(Number.isFinite(audio.duration) ? audio.duration : 10);
    };
    audio.onerror = () => resolve(10);
    audio.src = url;
  });
}
