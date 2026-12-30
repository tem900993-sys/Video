export type AspectRatio = '9:16' | '16:9' | '1:1';
export type VideoQuality = '720p' | '1080p' | '4k';
export type TextAnimation = 'none' | 'fade' | 'rise' | 'zoom' | 'typewriter';
export type FrameStyle = 'none' | 'thin' | 'double' | 'ornate' | 'arch' | 'corners';
export type ColorFilterId =
  | 'none'
  | 'goldenHour'
  | 'emeraldNight'
  | 'moonlight'
  | 'tealOrange'
  | 'vintageWarm'
  | 'sepiaHeritage'
  | 'noirCinema'
  | 'fajrMist'
  | 'royalDusk';
export type ParticleEffectId =
  | 'none'
  | 'goldDust'
  | 'sparkles'
  | 'bokeh'
  | 'godRays'
  | 'rainDrops'
  | 'shootingStars'
  | 'moonHalo'
  | 'mistDrift'
  | 'fallingLeaves'
  | 'candleGlow'
  | 'fireflies'
  | 'floatingLanterns'
  | 'audioWaves'
  | 'auroraGlow'
  | 'rippleWaves'
  | 'petalShower'
  | 'snowFall'
  | 'starfieldWarp';
export type AudioEffectPreset = 'none' | 'mosque' | 'haram' | 'studio' | 'crisp';
export type AmbientSoundId = 'none' | 'rain' | 'wind' | 'night';
export type StudioStep = 1 | 2 | 3;

export type ShiaBookCategory =
  | 'الكتب الأربعة'
  | 'التراث المعصوم والأدعية'
  | 'أمهات الحديث المتقدمة'
  | 'الموسوعات والجوامع الكبرى';

export interface ShiaBook {
  id: string;
  name: string;
  shortName: string;
  author: string;
  era?: string;
  category: ShiaBookCategory;
  volumes?: string;
  hadithCountNote?: string;
  description: string;
  methodology?: string;
  significance?: string;
  hadiths: ShiaHadith[];
}

export interface ShiaHadith {
  id: string;
  bookId: string;
  bookName: string;
  chapterTitle: string;
  topic?: string;
  chain?: string;
  narrator: string;
  arabicText: string;
  englishText: string;
  reference: string;
  authenticity?: string;
  commentary?: string;
  hadithNumber: number;
  isCustom?: boolean;
  isFreeText?: boolean;
}

export interface BackgroundPreset {
  id: string;
  name: string;
  category: 'صورة' | 'تدرج';
  imageUrl?: string;
  gradientColors?: [string, string, string?];
  gradientAngle?: number;
  recommendedTextColor: string;
  recommendedAccentColor: string;
  recommendedOverlayOpacity: number;
  recommendedFrameColor: string;
}

export type TextHorizontalAlign = 'center' | 'right' | 'left';
export type QuoteStyle = 'guillemets' | 'curly' | 'none';
export type BracketStyle = 'square' | 'round' | 'none';
export type WatermarkPosition =
  | 'bottom-center'
  | 'bottom-right'
  | 'bottom-left'
  | 'top-center'
  | 'top-right'
  | 'top-left';
export type DividerStyle = 'diamond' | 'line' | 'dots' | 'none';

export interface TextLayerStyle {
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
  spacingAfter: number;
  customText: string;
}

export interface CustomTextLayer {
  id: string;
  text: string;
  visible: boolean;
  position: 'top' | 'above-hadith' | 'below-hadith' | 'bottom' | 'free';
  direction?: 'rtl' | 'ltr';
  maxWidthPct?: number;
  rotation?: number;
  animation?: TextAnimation;
  startTimeSec?: number;
  endTimeSec?: number | null;
  layerOrder?: 'front' | 'behind';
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
}

export type LogoAnchor =
  | 'top-right'
  | 'top-center'
  | 'top-left'
  | 'middle-right'
  | 'center'
  | 'middle-left'
  | 'bottom-right'
  | 'bottom-center'
  | 'bottom-left';
export type LogoShape = 'original' | 'circle' | 'rounded' | 'square';
export type LogoFilter = 'none' | 'grayscale' | 'invert' | 'gold' | 'brightWhite';
export type LogoAnimation = 'none' | 'fade' | 'pulse';

export interface LogoSettings {
  enabled: boolean;
  imageUrl: string | null;
  fileName: string;
  anchor: LogoAnchor;
  offsetX: number;
  offsetY: number;
  size: number;
  opacity: number;
  rotation: number;
  shape: LogoShape;
  borderRadius: number;
  borderWidth: number;
  borderColor: string;
  shadowEnabled: boolean;
  shadowBlur: number;
  shadowColor: string;
  bgEnabled: boolean;
  bgColor: string;
  bgOpacity: number;
  bgPadding: number;
  filter: LogoFilter;
  animation: LogoAnimation;
  behindText: boolean;
}

export type OutroTransition =
  | 'fade'
  | 'zoomFade'
  | 'slideUp'
  | 'radialReveal'
  | 'irisGold';
export type OutroBgMode = 'matchDark' | 'solid' | 'gradient' | 'blurCurrent';
export type OutroEffect =
  | 'none'
  | 'goldDust'
  | 'sparkles'
  | 'lightBurst'
  | 'haloRings'
  | 'bokeh'
  | 'fallingPetals'
  | 'auroraWave'
  | 'fireflies'
  | 'starBurst'
  | 'audioWaves';
export type OutroLogoAnimation = 'none' | 'scaleUp' | 'fadeIn' | 'float' | 'pulse' | 'spinIn';
export type OutroLogoShape = 'follow' | 'original' | 'circle' | 'rounded' | 'square';

export interface OutroSettings {
  enabled: boolean;
  durationSec: number;
  transition: OutroTransition;
  transitionDurationSec: number;
  // Background
  bgMode: OutroBgMode;
  bgColor1: string;
  bgColor2: string;
  bgOpacity: number;
  blurAmount: number;
  // Special Outro Effects
  effect: OutroEffect;
  effectIntensity: number;
  frameStyle: FrameStyle;
  frameColor: string;
  // Attached Logo inside Outro
  showLogo: boolean;
  logoSize: number;
  logoShape: OutroLogoShape;
  logoBorderRadius: number;
  logoBorderWidth: number;
  logoBorderColor: string;
  logoGlowEnabled: boolean;
  logoGlowColor: string;
  logoGlowIntensity: number;
  logoAnimation: OutroLogoAnimation;
  // Texts & Styling
  title: string;
  titleFont: string;
  titleSize: number;
  titleColor: string;
  subtitle: string;
  subtitleSize: number;
  subtitleColor: string;
  ctaText: string;
  ctaSize: number;
  ctaColor: string;
  ctaShowCard: boolean;
  ctaCardColor: string;
  showDivider: boolean;
  dividerColor: string;
  textAnimation: Exclude<TextAnimation, 'typewriter'>;
  verticalOffset: number;
}

export interface StudioDesignSettings {
  aspectRatio: AspectRatio;
  backgroundType: 'preset' | 'customImage' | 'gradient';
  backgroundPresetId: string;
  customImageUrl: string | null;
  gradientColor1: string;
  gradientColor2: string;
  gradientAngle: number;
  overlayOpacity: number;
  blurAmount: number;
  kenBurns: boolean;
  colorFilter: ColorFilterId;
  particleEffect: ParticleEffectId;
  particleIntensity: number;
  particleSpeed?: number;
  vignette: boolean;
  cinemaBars: boolean;
  filmGrain: boolean;
  // Global Text Block Layout
  globalTextOffsetY: number;
  globalTextMaxWidth: number;
  quoteStyle: QuoteStyle;
  referenceBracketStyle: BracketStyle;
  dividerStyle: DividerStyle;
  dividerColor: string;
  dividerWidth: number;
  dividerSpacing: number;
  // Legacy main typography (synced with hadithStyle for compatibility)
  fontFamily: string;
  fontSize: number;
  fontWeight: '400' | '600' | '700';
  lineHeight: number;
  textColor: string;
  textShadow: boolean;
  textAlign: TextHorizontalAlign;
  textAnimation: TextAnimation;
  // Per-Layer Text Controls
  hadithStyle: TextLayerStyle;
  sourceStyle: TextLayerStyle;
  narratorStyle: TextLayerStyle;
  translationStyle: TextLayerStyle;
  referenceStyle: TextLayerStyle;
  watermarkStyle: TextLayerStyle;
  // Visibility & Content
  showNarrator: boolean;
  showSourceBadge: boolean;
  showReference: boolean;
  showTranslation: boolean;
  translationFontSize: number;
  translationColor: string;
  customNote: string;
  customTexts: CustomTextLayer[];
  showWatermark: boolean;
  watermarkText: string;
  watermarkOpacity: number;
  watermarkPosition: WatermarkPosition;
  // Logo Overlay
  logo: LogoSettings;
  // Video Outro / Ending Screen
  outro: OutroSettings;
  // Frame & Ornament
  frameStyle: FrameStyle;
  frameColor: string;
  frameOpacity: number;
  frameShimmer?: boolean;
  animateDivider?: boolean;
  accentColor: string;
}

export interface StudioThemePreset {
  id: string;
  name: string;
  desc: string;
  swatchColors: [string, string, string];
  patch: Partial<StudioDesignSettings>;
}

export type AiVoiceId = 'Charon' | 'Fenrir' | 'Puck' | 'Kore' | 'Zephyr';
export type AiReadingStyleId = 'spiritual' | 'classic' | 'orator' | 'educational';

export interface AudioSettings {
  sourceType: 'none' | 'uploaded' | 'recorded' | 'ai';
  audioUrl: string | null;
  audioName: string;
  durationSec: number;
  effectPreset: AudioEffectPreset;
  noiseReduction: boolean;
  fadeIn: boolean;
  fadeOut: boolean;
  volume: number;
  ambientSound: AmbientSoundId;
  ambientVolume: number;
  aiVoice: AiVoiceId;
  aiStyle: AiReadingStyleId;
  aiIncludeNarrator: boolean;
  aiAutoTashkeel: boolean;
}

export interface ExportSettings {
  quality: VideoQuality;
  fps: 30 | 60;
  durationSec: number;
}

export interface StudioDraft {
  id: string;
  name: string;
  savedAt: string;
  bookId: string;
  hadithId: string;
  selectedExcerpt: string | null;
  design: StudioDesignSettings;
  exportSettings: ExportSettings;
}
