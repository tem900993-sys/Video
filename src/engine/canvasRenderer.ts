import { BACKGROUND_PRESETS, COLOR_FILTERS } from '../data/presets';
import {
  CustomTextLayer,
  DividerStyle,
  LogoSettings,
  OutroSettings,
  ShiaHadith,
  StudioDesignSettings,
  TextHorizontalAlign,
  TextLayerStyle,
} from '../types/studio';

// Cached images to keep 60fps preview buttery smooth
const imageCache = new Map<string, HTMLImageElement>();
const loadingPromises = new Map<string, Promise<HTMLImageElement | null>>();

export function preloadImage(url: string): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);
  const cached = imageCache.get(url);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  const pending = loadingPromises.get(url);
  if (pending) return pending;

  const p = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(url, img);
      loadingPromises.delete(url);
      resolve(img);
    };
    img.onerror = () => {
      loadingPromises.delete(url);
      resolve(null);
    };
    img.src = url;
  });
  loadingPromises.set(url, p);
  return p;
}

export function getActiveBackgroundImageUrl(design: StudioDesignSettings): string | null {
  if (design.backgroundType === 'customImage' && design.customImageUrl) {
    return design.customImageUrl;
  }
  if (design.backgroundType === 'preset') {
    const preset = BACKGROUND_PRESETS.find((b) => b.id === design.backgroundPresetId);
    if (preset?.imageUrl) return preset.imageUrl;
  }
  return null;
}

function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxWords?: number
): string[] {
  const paragraphs = text.split('\n');
  const allLines: string[] = [];
  let wordsLeft = maxWords;

  for (const para of paragraphs) {
    const cleaned = para.replace(/\s+/g, ' ').trim();
    if (!cleaned) {
      if (paragraphs.length > 1) allLines.push('');
      continue;
    }
    let words = cleaned.split(' ');
    if (wordsLeft !== undefined) {
      if (wordsLeft <= 0) break;
      words = words.slice(0, wordsLeft);
      wordsLeft -= words.length;
    }
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        allLines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) allLines.push(current);
  }
  return allLines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }
  return `rgba(0,0,0,${alpha})`;
}

function drawCornerOrnament(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  angle: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, size * 0.032);
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(0, size * 0.85);
  ctx.lineTo(0, size * 0.2);
  ctx.quadraticCurveTo(0, 0, size * 0.2, 0);
  ctx.lineTo(size * 0.85, 0);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(size * 0.16, size * 0.55);
  ctx.quadraticCurveTo(size * 0.18, size * 0.18, size * 0.55, size * 0.16);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(size * 0.24, size * 0.24, size * 0.045, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawIslamicDivider(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rawHalfWidth: number,
  color: string,
  style: DividerStyle,
  s: number,
  expandProgress = 1
) {
  if (style === 'none') return;
  const eased = Math.max(0.08, Math.min(1, expandProgress));
  const halfWidth = rawHalfWidth * eased;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.6 * s;

  if (style === 'line') {
    const grad = ctx.createLinearGradient(cx - halfWidth, cy, cx + halfWidth, cy);
    grad.addColorStop(0, 'transparent');
    grad.addColorStop(0.5, color);
    grad.addColorStop(1, 'transparent');
    ctx.strokeStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx - halfWidth, cy);
    ctx.lineTo(cx + halfWidth, cy);
    ctx.stroke();
  } else if (style === 'dots') {
    for (let i = -2; i <= 2; i++) {
      const r = i === 0 ? 4.5 * s : Math.max(2 * s, (4 - Math.abs(i)) * 1.1 * s);
      ctx.beginPath();
      ctx.arc(cx + i * 20 * s, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Classic diamond motif
    const gradL = ctx.createLinearGradient(cx - halfWidth, cy, cx - 18 * s, cy);
    gradL.addColorStop(0, 'transparent');
    gradL.addColorStop(1, color);
    ctx.strokeStyle = gradL;
    ctx.beginPath();
    ctx.moveTo(cx - halfWidth, cy);
    ctx.lineTo(cx - 18 * s, cy);
    ctx.stroke();

    const gradR = ctx.createLinearGradient(cx + 18 * s, cy, cx + halfWidth, cy);
    gradR.addColorStop(0, color);
    gradR.addColorStop(1, 'transparent');
    ctx.strokeStyle = gradR;
    ctx.beginPath();
    ctx.moveTo(cx + 18 * s, cy);
    ctx.lineTo(cx + halfWidth, cy);
    ctx.stroke();

    const r = 7 * s;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx - 15 * s, cy, 2.2 * s, 0, Math.PI * 2);
    ctx.arc(cx + 15 * s, cy, 2.2 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  design: StudioDesignSettings,
  s: number,
  timeSec = 0
) {
  if (design.frameStyle === 'none') return;
  ctx.save();
  ctx.globalAlpha = design.frameOpacity;
  const color = design.frameColor;
  const pad = Math.min(w, h) * 0.055;

  if (design.frameStyle === 'thin') {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2 * s;
    drawRoundedRect(ctx, pad, pad, w - pad * 2, h - pad * 2, 16 * s);
    ctx.stroke();
  } else if (design.frameStyle === 'double') {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2 * s;
    drawRoundedRect(ctx, pad, pad, w - pad * 2, h - pad * 2, 14 * s);
    ctx.stroke();
    ctx.lineWidth = 1.2 * s;
    ctx.globalAlpha = design.frameOpacity * 0.6;
    drawRoundedRect(
      ctx,
      pad + 11 * s,
      pad + 11 * s,
      w - (pad + 11 * s) * 2,
      h - (pad + 11 * s) * 2,
      10 * s
    );
    ctx.stroke();
  } else if (design.frameStyle === 'corners') {
    const cornerSize = Math.min(w, h) * 0.11;
    drawCornerOrnament(ctx, pad, pad, cornerSize, 0, color);
    drawCornerOrnament(ctx, w - pad, pad, cornerSize, Math.PI / 2, color);
    drawCornerOrnament(ctx, w - pad, h - pad, cornerSize, Math.PI, color);
    drawCornerOrnament(ctx, pad, h - pad, cornerSize, (Math.PI * 3) / 2, color);
  } else if (design.frameStyle === 'ornate') {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8 * s;
    ctx.globalAlpha = design.frameOpacity * 0.55;
    drawRoundedRect(ctx, pad, pad, w - pad * 2, h - pad * 2, 18 * s);
    ctx.stroke();
    ctx.globalAlpha = design.frameOpacity;
    const cornerSize = Math.min(w, h) * 0.095;
    drawCornerOrnament(ctx, pad + 6 * s, pad + 6 * s, cornerSize, 0, color);
    drawCornerOrnament(ctx, w - pad - 6 * s, pad + 6 * s, cornerSize, Math.PI / 2, color);
    drawCornerOrnament(ctx, w - pad - 6 * s, h - pad - 6 * s, cornerSize, Math.PI, color);
    drawCornerOrnament(ctx, pad + 6 * s, h - pad - 6 * s, cornerSize, (Math.PI * 3) / 2, color);
    ctx.fillStyle = color;
    const d = 6 * s;
    for (const cy of [pad, h - pad]) {
      ctx.beginPath();
      ctx.moveTo(w / 2, cy - d);
      ctx.lineTo(w / 2 + d, cy);
      ctx.lineTo(w / 2, cy + d);
      ctx.lineTo(w / 2 - d, cy);
      ctx.closePath();
      ctx.fill();
    }
  } else if (design.frameStyle === 'arch') {
    const innerPad = pad + 4 * s;
    const archTop = innerPad;
    const archShoulder = innerPad + Math.min(w, h) * 0.14;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.moveTo(innerPad, h - innerPad);
    ctx.lineTo(innerPad, archShoulder);
    ctx.quadraticCurveTo(innerPad, archTop + 26 * s, w / 2, archTop);
    ctx.quadraticCurveTo(w - innerPad, archTop + 26 * s, w - innerPad, archShoulder);
    ctx.lineTo(w - innerPad, h - innerPad);
    ctx.closePath();
    ctx.stroke();

    ctx.lineWidth = 1.1 * s;
    ctx.globalAlpha = design.frameOpacity * 0.45;
    const p2 = innerPad + 12 * s;
    ctx.beginPath();
    ctx.moveTo(p2, h - p2);
    ctx.lineTo(p2, archShoulder + 8 * s);
    ctx.quadraticCurveTo(p2, archTop + 38 * s, w / 2, archTop + 14 * s);
    ctx.quadraticCurveTo(w - p2, archTop + 38 * s, w - p2, archShoulder + 8 * s);
    ctx.lineTo(w - p2, h - p2);
    ctx.closePath();
    ctx.stroke();
  }

  // Subtle traveling golden shimmer along top & bottom frame borders
  if (design.frameShimmer !== false && design.frameStyle !== 'corners') {
    const cycle = (timeSec * 0.24) % 1;
    const xPos = pad + (w - pad * 2) * cycle;
    const span = Math.min(w, h) * 0.28;

    const topGrad = ctx.createLinearGradient(xPos - span, pad, xPos + span, pad);
    topGrad.addColorStop(0, 'transparent');
    topGrad.addColorStop(0.5, 'rgba(255, 244, 200, 0.92)');
    topGrad.addColorStop(1, 'transparent');
    ctx.strokeStyle = topGrad;
    ctx.lineWidth = 2.6 * s;
    ctx.globalAlpha = design.frameOpacity * 0.75;
    ctx.beginPath();
    ctx.moveTo(Math.max(pad + 14 * s, xPos - span), pad);
    ctx.lineTo(Math.min(w - pad - 14 * s, xPos + span), pad);
    ctx.stroke();

    const bxPos = w - xPos;
    const botGrad = ctx.createLinearGradient(bxPos - span, h - pad, bxPos + span, h - pad);
    botGrad.addColorStop(0, 'transparent');
    botGrad.addColorStop(0.5, 'rgba(255, 244, 200, 0.85)');
    botGrad.addColorStop(1, 'transparent');
    ctx.strokeStyle = botGrad;
    ctx.beginPath();
    ctx.moveTo(Math.max(pad + 14 * s, bxPos - span), h - pad);
    ctx.lineTo(Math.min(w - pad - 14 * s, bxPos + span), h - pad);
    ctx.stroke();
  }

  ctx.restore();
}

function drawParticles(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  design: StudioDesignSettings,
  rawT: number,
  s: number
) {
  const effect = design.particleEffect;
  if (effect === 'none' || design.particleIntensity <= 0) return;

  const t = rawT * Math.max(0.25, Math.min(2.5, design.particleSpeed ?? 1));
  ctx.save();
  const intensity = Math.max(0, Math.min(1, design.particleIntensity));

  if (effect === 'goldDust' || effect === 'sparkles') {
    const count = Math.round((effect === 'sparkles' ? 42 : 55) * intensity);
    for (let i = 0; i < count; i++) {
      const seed = i + 1;
      const baseX = hash(seed * 1.3) * w;
      const speed = 18 + hash(seed * 2.7) * 28;
      const y = (hash(seed * 3.1) * h - t * speed * s) % h;
      const wrappedY = y < 0 ? y + h : y;
      const drift = Math.sin(t * (0.6 + hash(seed * 4.2)) + seed) * 24 * s;
      const x = baseX + drift;
      const twinkle =
        effect === 'sparkles'
          ? Math.pow(0.5 + 0.5 * Math.sin(t * 2.8 + seed * 3.1), 2)
          : 0.4 + 0.6 * Math.sin(t * 1.4 + seed);
      const radius =
        (effect === 'sparkles' ? 1.5 + hash(seed * 5.3) * 3.2 : 1.2 + hash(seed * 5.3) * 2.6) * s;

      ctx.globalAlpha = twinkle * intensity * 0.72;
      ctx.fillStyle = effect === 'sparkles' ? '#fff7dc' : design.accentColor;
      ctx.beginPath();
      ctx.arc(x, wrappedY, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (effect === 'bokeh') {
    const count = Math.round(18 * intensity);
    for (let i = 0; i < count; i++) {
      const seed = i + 10;
      const x = hash(seed * 1.7) * w + Math.sin(t * 0.35 + seed) * 40 * s;
      const y = (hash(seed * 2.3) * h - t * (10 + hash(seed * 3.7) * 14) * s) % h;
      const wrappedY = y < 0 ? y + h : y;
      const r = (22 + hash(seed * 4.9) * 52) * s;
      const grad = ctx.createRadialGradient(x, wrappedY, 0, x, wrappedY, r);
      grad.addColorStop(0, `rgba(235, 196, 108, ${0.14 * intensity})`);
      grad.addColorStop(0.6, `rgba(212, 168, 75, ${0.05 * intensity})`);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, wrappedY, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (effect === 'godRays') {
    ctx.globalCompositeOperation = 'screen';
    const rays = 5;
    for (let i = 0; i < rays; i++) {
      const angle = -0.35 + i * 0.16 + Math.sin(t * 0.3 + i) * 0.04;
      const originX = w * (0.2 + i * 0.15);
      ctx.save();
      ctx.translate(originX, -h * 0.1);
      ctx.rotate(angle);
      const rw = (90 + hash(i + 4) * 110) * s;
      const grad = ctx.createLinearGradient(0, 0, 0, h * 1.2);
      grad.addColorStop(0, `rgba(255, 224, 150, ${0.12 * intensity})`);
      grad.addColorStop(0.65, `rgba(255, 215, 130, ${0.03 * intensity})`);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(-rw / 2, 0, rw, h * 1.2);
      ctx.restore();
    }
  } else if (effect === 'moonHalo') {
    const pulse = 0.85 + 0.15 * Math.sin(t * 0.9);
    const r = Math.min(w, h) * 0.42 * pulse;
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.22, r * 0.08, w * 0.5, h * 0.22, r);
    grad.addColorStop(0, `rgba(240, 228, 190, ${0.22 * intensity})`);
    grad.addColorStop(0.45, `rgba(180, 195, 235, ${0.08 * intensity})`);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.22, r, 0, Math.PI * 2);
    ctx.fill();
  } else if (effect === 'candleGlow') {
    const flicker = 0.85 + 0.1 * Math.sin(t * 4.7) + 0.05 * Math.sin(t * 9.3);
    const r = Math.min(w, h) * 0.55 * flicker;
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.88, r * 0.05, w * 0.5, h * 0.88, r);
    grad.addColorStop(0, `rgba(255, 190, 90, ${0.26 * intensity})`);
    grad.addColorStop(0.5, `rgba(212, 130, 45, ${0.09 * intensity})`);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.88, r, 0, Math.PI * 2);
    ctx.fill();
  } else if (effect === 'rainDrops') {
    ctx.strokeStyle = `rgba(220, 235, 250, ${0.28 * intensity})`;
    ctx.lineWidth = 1.4 * s;
    const count = Math.round(70 * intensity);
    for (let i = 0; i < count; i++) {
      const seed = i + 50;
      const len = (24 + hash(seed * 1.4) * 34) * s;
      const x = (hash(seed * 2.1) * w * 1.2 - t * 65 * s) % w;
      const wrappedX = x < 0 ? x + w : x;
      const y = (hash(seed * 3.3) * h + t * (520 + hash(seed * 4.1) * 240) * s) % h;
      ctx.beginPath();
      ctx.moveTo(wrappedX, y);
      ctx.lineTo(wrappedX - 6 * s, y + len);
      ctx.stroke();
    }
  } else if (effect === 'shootingStars') {
    const count = Math.max(2, Math.round(4 * intensity));
    for (let i = 0; i < count; i++) {
      const cycle = 3.8 + i * 1.3;
      const localT = (t + i * 1.7) % cycle;
      if (localT < 0.9) {
        const p = localT / 0.9;
        const startX = w * (0.35 + hash(i * 7.1) * 0.6);
        const startY = h * (0.05 + hash(i * 5.2) * 0.35);
        const endX = startX - 240 * s;
        const endY = startY + 140 * s;
        const cx = startX + (endX - startX) * p;
        const cy = startY + (endY - startY) * p;
        const tailLen = 90 * s;
        const grad = ctx.createLinearGradient(cx, cy, cx + tailLen * 0.85, cy - tailLen * 0.5);
        grad.addColorStop(0, `rgba(255, 248, 220, ${(1 - p) * 0.85 * intensity})`);
        grad.addColorStop(1, 'transparent');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.2 * s;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + tailLen * 0.85, cy - tailLen * 0.5);
        ctx.stroke();
      }
    }
  } else if (effect === 'mistDrift') {
    const bands = 4;
    for (let i = 0; i < bands; i++) {
      const x = ((t * (18 + i * 8) * s + i * w * 0.35) % (w * 1.6)) - w * 0.3;
      const y = h * (0.2 + i * 0.2);
      const r = w * 0.5;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, `rgba(230, 235, 240, ${0.09 * intensity})`);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (effect === 'fallingLeaves') {
    const count = Math.round(20 * intensity);
    for (let i = 0; i < count; i++) {
      const seed = i + 90;
      const x = hash(seed * 1.9) * w + Math.sin(t * 1.1 + seed) * 55 * s;
      const y = (hash(seed * 2.7) * h + t * (45 + hash(seed * 3.1) * 35) * s) % h;
      const rot = t * 1.5 + seed;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = 0.55 * intensity;
      ctx.fillStyle = i % 2 === 0 ? '#c99342' : '#9c622a';
      ctx.beginPath();
      ctx.ellipse(0, 0, 9 * s, 4 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (effect === 'fireflies') {
    const count = Math.round(28 * intensity);
    for (let i = 0; i < count; i++) {
      const seed = i + 120;
      const x =
        hash(seed * 1.4) * w +
        Math.sin(t * (0.55 + hash(seed * 2.1) * 0.65) + seed) * 75 * s;
      const y =
        hash(seed * 2.6) * h +
        Math.cos(t * (0.45 + hash(seed * 3.1) * 0.55) + seed * 1.7) * 55 * s;
      const pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * (2.1 + hash(seed * 4.3)) + seed), 2);
      const r = (14 + hash(seed * 5.2) * 18) * s;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, `rgba(255, 245, 195, ${0.85 * pulse * intensity})`);
      grad.addColorStop(0.35, hexToRgba(design.accentColor || '#d4a84b', 0.42 * pulse * intensity));
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (effect === 'floatingLanterns') {
    const count = Math.max(4, Math.round(10 * intensity));
    for (let i = 0; i < count; i++) {
      const seed = i + 160;
      const x = hash(seed * 1.7) * w + Math.sin(t * 0.55 + seed) * 38 * s;
      const speed = 28 + hash(seed * 2.3) * 30;
      const y = ((hash(seed * 3.9) * (h + 180 * s) - t * speed * s) % (h + 180 * s) + (h + 180 * s)) % (h + 180 * s) - 90 * s;
      const size = (16 + hash(seed * 4.7) * 18) * s;
      const glow = ctx.createRadialGradient(x, y, size * 0.1, x, y, size * 2.4);
      glow.addColorStop(0, `rgba(255, 214, 120, ${0.42 * intensity})`);
      glow.addColorStop(0.5, `rgba(220, 145, 45, ${0.14 * intensity})`);
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, size * 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(t * 0.8 + seed) * 0.08);
      ctx.globalAlpha = 0.72 * intensity;
      ctx.fillStyle = '#ffe29c';
      drawRoundedRect(ctx, -size * 0.42, -size * 0.58, size * 0.84, size * 1.16, size * 0.25);
      ctx.fill();
      ctx.fillStyle = '#d48d2d';
      ctx.fillRect(-size * 0.28, -size * 0.68, size * 0.56, size * 0.12);
      ctx.restore();
    }
  } else if (effect === 'audioWaves') {
    const bars = 28;
    const totalW = Math.min(w * 0.68, 560 * s);
    const gap = totalW / bars;
    const barW = Math.max(2.5, gap * 0.48);
    const startX = (w - totalW) / 2 + gap * 0.5;
    const baseY = h * 0.83;
    ctx.fillStyle = hexToRgba(design.accentColor || '#d4a84b', 0.58 * intensity);
    for (let i = 0; i < bars; i++) {
      const norm = 1 - Math.abs((i - (bars - 1) / 2) / ((bars - 1) / 2));
      const wave =
        0.35 +
        0.65 *
          Math.abs(
            Math.sin(t * 2.8 + i * 0.42) * 0.65 +
              Math.cos(t * 1.9 - i * 0.28) * 0.35
          );
      const bh = (8 + 54 * norm * wave * (0.65 + 0.55 * intensity)) * s;
      drawRoundedRect(ctx, startX + i * gap - barW / 2, baseY - bh / 2, barW, bh, barW);
      ctx.fill();
    }
  } else if (effect === 'auroraGlow') {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const colors = [
      hexToRgba(design.accentColor || '#d4a84b', 0.18 * intensity),
      `rgba(38, 166, 130, ${0.16 * intensity})`,
      `rgba(72, 118, 210, ${0.14 * intensity})`,
    ];
    for (let b = 0; b < 3; b++) {
      const baseY = h * (0.24 + b * 0.26);
      const amp = (45 + b * 22) * s;
      const bandH = (150 + b * 35) * s;
      const grad = ctx.createLinearGradient(0, baseY - bandH, 0, baseY + bandH);
      grad.addColorStop(0, 'transparent');
      grad.addColorStop(0.5, colors[b]);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, baseY + bandH);
      for (let x = 0; x <= w; x += Math.max(24, w / 16)) {
        const y = baseY + Math.sin(x * 0.004 + t * (0.55 + b * 0.18) + b * 2) * amp;
        ctx.lineTo(x, y - bandH * 0.4);
      }
      ctx.lineTo(w, baseY + bandH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (effect === 'rippleWaves') {
    const ringCount = 5;
    const maxR = Math.max(w, h) * 0.56;
    const cx = w / 2;
    const cy = h / 2;
    for (let i = 0; i < ringCount; i++) {
      const p = (t * 0.24 + i / ringCount) % 1;
      const r = Math.min(w, h) * 0.06 + p * maxR;
      ctx.strokeStyle = hexToRgba(design.accentColor || '#d4a84b', (1 - p) * 0.34 * intensity);
      ctx.lineWidth = Math.max(1, (3.2 - p * 2.2) * s);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (effect === 'petalShower') {
    const count = Math.round(30 * intensity);
    for (let i = 0; i < count; i++) {
      const seed = i + 240;
      const x = ((hash(seed * 1.6) * w + t * 28 * s + Math.sin(t * 1.4 + seed) * 44 * s) % w + w) % w;
      const y = ((hash(seed * 2.9) * h + t * (55 + hash(seed * 3.7) * 48) * s) % h + h) % h;
      const rot = t * (1.5 + hash(seed * 4.1)) + seed;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = 0.62 * intensity;
      ctx.fillStyle = i % 3 === 0 ? '#f8e6d0' : i % 3 === 1 ? '#e2a39e' : design.accentColor;
      ctx.beginPath();
      ctx.ellipse(0, 0, 9.5 * s, 5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (effect === 'snowFall') {
    const count = Math.round(62 * intensity);
    for (let i = 0; i < count; i++) {
      const seed = i + 310;
      const depth = 0.4 + hash(seed * 1.2) * 0.8;
      const x =
        ((hash(seed * 2.2) * w + Math.sin(t * (0.7 + depth * 0.5) + seed) * 32 * s * depth) % w + w) % w;
      const y =
        ((hash(seed * 3.4) * h + t * (34 + depth * 58) * s) % h + h) % h;
      const r = (1.6 + depth * 3.4) * s;
      ctx.globalAlpha = (0.3 + depth * 0.45) * intensity;
      ctx.fillStyle = '#f8fbff';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (effect === 'starfieldWarp') {
    const count = Math.round(65 * intensity);
    const cx = w / 2;
    const cy = h / 2;
    const maxDist = Math.hypot(cx, cy);
    for (let i = 0; i < count; i++) {
      const seed = i + 400;
      const angle = hash(seed * 1.7) * Math.PI * 2;
      const speed = 0.14 + hash(seed * 2.9) * 0.28;
      const p = (t * speed + hash(seed * 3.3)) % 1;
      const dist = p * p * maxDist;
      const x = cx + Math.cos(angle) * dist;
      const y = cy + Math.sin(angle) * dist;
      const r = (1 + p * 3.5) * s;
      ctx.globalAlpha = p * 0.85 * intensity;
      ctx.fillStyle = i % 3 === 0 ? '#fff6dc' : '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

type StyledTextLike = Omit<TextLayerStyle, 'spacingAfter' | 'customText'> | CustomTextLayer;

function getAnchorX(w: number, maxTextWidth: number, align: TextHorizontalAlign): number {
  if (align === 'right') return (w + maxTextWidth) / 2;
  if (align === 'left') return (w - maxTextWidth) / 2;
  return w / 2;
}

function measureStyledBlock(
  ctx: CanvasRenderingContext2D,
  text: string,
  style: StyledTextLike,
  maxWidth: number,
  s: number,
  aspectScale = 1,
  maxWords?: number
): {
  lines: string[];
  fontPx: number;
  lineH: number;
  boxW: number;
  boxH: number;
  totalH: number;
  padPx: number;
} {
  const fontPx = style.fontSize * s * aspectScale;
  const lineH = fontPx * style.lineHeight;
  ctx.font = `${style.fontWeight} ${fontPx}px "${style.fontFamily}", "Amiri", serif`;
  const lines = wrapTextLines(ctx, text, maxWidth, maxWords);
  let widest = 0;
  for (const ln of lines) {
    const mw = ctx.measureText(ln).width;
    if (mw > widest) widest = mw;
  }
  const padPx = style.bgEnabled ? style.bgPadding * s : 0;
  const boxW = Math.min(maxWidth + padPx * 2, widest + padPx * 2);
  const boxH = lines.length * lineH + padPx * 1.4;
  return {
    lines,
    fontPx,
    lineH,
    boxW,
    boxH,
    totalH: boxH,
    padPx,
  };
}

function drawStyledBlock(
  ctx: CanvasRenderingContext2D,
  text: string,
  style: StyledTextLike,
  w: number,
  topY: number,
  maxWidth: number,
  s: number,
  direction: 'rtl' | 'ltr',
  baseAlpha: number,
  aspectScale = 1,
  visibleLinesOverride?: string[]
): number {
  const m = measureStyledBlock(ctx, text, style, maxWidth, s, aspectScale);
  const lines = visibleLinesOverride ?? m.lines;
  if (lines.length === 0) return 0;

  ctx.save();
  ctx.direction = direction;
  ctx.textBaseline = 'middle';
  ctx.textAlign = style.align;
  ctx.font = `${style.fontWeight} ${m.fontPx}px "${style.fontFamily}", "Amiri", serif`;

  const offX = style.offsetX * s;
  const offY = style.offsetY * s;
  const anchorX = getAnchorX(w, maxWidth, style.align) + offX;
  const drawTopY = topY + offY;

  // Background card box behind text
  if (style.bgEnabled && m.boxW > 0 && m.boxH > 0) {
    ctx.save();
    ctx.globalAlpha = baseAlpha * style.opacity;
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    let boxX = anchorX - m.boxW / 2;
    if (style.align === 'right') boxX = anchorX - m.boxW + m.padPx;
    if (style.align === 'left') boxX = anchorX - m.padPx;
    ctx.fillStyle = hexToRgba(style.bgColor, style.bgOpacity);
    drawRoundedRect(ctx, boxX, drawTopY, m.boxW, m.boxH, style.bgRadius * s);
    ctx.fill();
    ctx.restore();
  }

  // Shadow & opacity setup
  ctx.globalAlpha = baseAlpha * style.opacity;
  if (style.shadowEnabled) {
    ctx.shadowColor = style.shadowColor || 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = style.shadowBlur * s;
    ctx.shadowOffsetY = 3 * s;
  } else {
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  }

  const startTextY = drawTopY + m.padPx * 0.7;
  for (let i = 0; i < lines.length; i++) {
    const ly = startTextY + i * m.lineH + m.lineH * 0.5;
    if (style.strokeWidth > 0) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = style.strokeWidth * s * 2;
      ctx.strokeStyle = style.strokeColor || '#000000';
      ctx.strokeText(lines[i], anchorX, ly);
    }
    ctx.fillStyle = style.color;
    ctx.fillText(lines[i], anchorX, ly);
  }

  ctx.restore();
  return m.totalH;
}

function drawLogoOverlay(
  ctx: CanvasRenderingContext2D,
  logo: LogoSettings,
  w: number,
  h: number,
  s: number,
  timeSec: number,
  durationSec: number,
  cinemaBars: boolean
) {
  if (!logo.enabled || !logo.imageUrl) return;
  const img = imageCache.get(logo.imageUrl);
  if (!img || !img.complete || img.naturalWidth <= 0) {
    void preloadImage(logo.imageUrl);
    return;
  }

  ctx.save();

  // Compute aspect-preserving target box
  const maxDim = Math.max(24, logo.size * s);
  const imgAspect = img.naturalWidth / img.naturalHeight;
  let drawW = maxDim;
  let drawH = maxDim;
  if (logo.shape === 'original') {
    if (imgAspect > 1) {
      drawW = maxDim;
      drawH = maxDim / imgAspect;
    } else {
      drawH = maxDim;
      drawW = maxDim * imgAspect;
    }
  }

  const edgePadX = Math.min(w, h) * 0.085;
  const edgePadY = (cinemaBars ? h * 0.095 : Math.min(w, h) * 0.085);

  let cx = w / 2;
  let cy = h / 2;
  if (logo.anchor.includes('right')) cx = w - edgePadX - drawW / 2;
  else if (logo.anchor.includes('left')) cx = edgePadX + drawW / 2;

  if (logo.anchor.includes('top')) cy = edgePadY + drawH / 2;
  else if (logo.anchor.includes('bottom')) cy = h - edgePadY - drawH / 2;

  cx += logo.offsetX * s;
  cy += logo.offsetY * s;

  // Animation
  let animAlpha = 1;
  let animScale = 1;
  if (logo.animation === 'fade') {
    const p = Math.min(1, timeSec / Math.max(0.8, Math.min(1.6, durationSec * 0.25)));
    animAlpha = 1 - Math.pow(1 - p, 3);
  } else if (logo.animation === 'pulse') {
    animScale = 1 + Math.sin(timeSec * 2.2) * 0.045;
  }

  ctx.translate(cx, cy);
  ctx.rotate((logo.rotation * Math.PI) / 180);
  ctx.scale(animScale, animScale);
  ctx.globalAlpha = Math.max(0, Math.min(1, logo.opacity * animAlpha));

  const padPx = logo.bgEnabled ? logo.bgPadding * s : 0;
  const boxW = drawW + padPx * 2;
  const boxH = drawH + padPx * 2;
  const radius =
    logo.shape === 'circle'
      ? Math.min(boxW, boxH) / 2
      : logo.shape === 'rounded'
      ? logo.borderRadius * s
      : 0;

  // Shadow
  if (logo.shadowEnabled) {
    ctx.shadowColor = logo.shadowColor || 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = logo.shadowBlur * s;
    ctx.shadowOffsetY = 3 * s;
  }

  // Background behind logo
  if (logo.bgEnabled) {
    ctx.save();
    ctx.fillStyle = hexToRgba(logo.bgColor, logo.bgOpacity);
    if (logo.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(boxW, boxH) / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      drawRoundedRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, radius);
      ctx.fill();
    }
    ctx.restore();
  }

  // Clip image shape
  ctx.save();
  if (logo.shape === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, Math.min(drawW, drawH) / 2, 0, Math.PI * 2);
    ctx.clip();
  } else if (logo.shape === 'rounded') {
    drawRoundedRect(ctx, -drawW / 2, -drawH / 2, drawW, drawH, Math.max(0, (logo.borderRadius - 2) * s));
    ctx.clip();
  } else if (logo.shape === 'square') {
    ctx.beginPath();
    ctx.rect(-drawW / 2, -drawH / 2, drawW, drawH);
    ctx.clip();
  }

  // Color filter for logo
  if (logo.filter === 'grayscale') ctx.filter = 'grayscale(1) contrast(1.05)';
  else if (logo.filter === 'invert') ctx.filter = 'invert(1)';
  else if (logo.filter === 'brightWhite') ctx.filter = 'brightness(0) invert(1)';
  else if (logo.filter === 'gold') ctx.filter = 'brightness(0) invert(0.75) sepia(1) saturate(4) hue-rotate(8deg)';
  else ctx.filter = 'none';

  // Draw cover for clipped shapes, exact aspect for original
  if (logo.shape === 'original') {
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  } else {
    let sx = 0;
    let sy = 0;
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;
    if (imgAspect > 1) {
      sw = sh;
      sx = (img.naturalWidth - sw) / 2;
    } else {
      sh = sw;
      sy = (img.naturalHeight - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);
  }
  ctx.restore();

  // Optional Border
  if (logo.borderWidth > 0) {
    ctx.save();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = logo.borderColor || '#d4a84b';
    ctx.lineWidth = logo.borderWidth * s;
    if (logo.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(boxW, boxH) / 2, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      drawRoundedRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, radius);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

export interface FreeTextHitRect {
  id: string;
  cx: number;
  cy: number;
  halfW: number;
  halfH: number;
  rotationRad: number;
}

function getCustomTextAnimState(
  ct: CustomTextLayer,
  timeSec: number,
  durationSec: number,
  s: number,
  fallbackAlpha: number
): { visible: boolean; alpha: number; offsetY: number; scale: number; maxWords?: number } {
  const start = Math.max(0, ct.startTimeSec ?? 0);
  const end = ct.endTimeSec != null && ct.endTimeSec > 0 ? ct.endTimeSec : durationSec;
  if (timeSec < start || timeSec > end) {
    return { visible: false, alpha: 0, offsetY: 0, scale: 1 };
  }
  const anim = ct.animation ?? 'none';
  if (anim === 'none') {
    return { visible: true, alpha: 1, offsetY: 0, scale: 1 };
  }
  const localT = Math.max(0, timeSec - start);
  const win = Math.max(0.6, Math.min(1.8, (end - start) * 0.35 || 1.2));
  if (anim === 'fade') {
    const p = Math.min(1, localT / win);
    return { visible: true, alpha: 1 - Math.pow(1 - p, 3), offsetY: 0, scale: 1 };
  }
  if (anim === 'rise') {
    const p = Math.min(1, localT / win);
    const ease = 1 - Math.pow(1 - p, 3);
    return { visible: true, alpha: ease, offsetY: (1 - ease) * 36 * s, scale: 1 };
  }
  if (anim === 'zoom') {
    const p = Math.min(1, localT / win);
    const ease = 1 - Math.pow(1 - p, 3);
    return { visible: true, alpha: ease, offsetY: 0, scale: 0.9 + ease * 0.1 };
  }
  if (anim === 'typewriter') {
    const totalWords = ct.text.replace(/\s+/g, ' ').trim().split(' ').length;
    const revealWindow = Math.max(1.2, (end - start) * 0.6);
    const p = Math.min(1, localT / revealWindow);
    return { visible: true, alpha: fallbackAlpha >= 0 ? 1 : 1, offsetY: 0, scale: 1, maxWords: Math.max(1, Math.ceil(totalWords * p)) };
  }
  return { visible: true, alpha: 1, offsetY: 0, scale: 1 };
}

function drawFreeTextLayer(
  ctx: CanvasRenderingContext2D,
  ct: CustomTextLayer,
  w: number,
  h: number,
  s: number,
  aspectScale: number,
  timeSec: number,
  durationSec: number,
  isSelected: boolean
): FreeTextHitRect | null {
  const anim = getCustomTextAnimState(ct, timeSec, durationSec, s, 1);
  if (!anim.visible && !isSelected) return null;

  const layerMaxW = w * (Math.max(30, Math.min(96, ct.maxWidthPct ?? 80)) / 100);
  const m = measureStyledBlock(ctx, ct.text, ct, layerMaxW, s, aspectScale);
  if (m.lines.length === 0) return null;

  const visibleLines =
    anim.maxWords !== undefined
      ? measureStyledBlock(ctx, ct.text, ct, layerMaxW, s, aspectScale, anim.maxWords).lines
      : m.lines;

  const cx = w / 2 + ct.offsetX * s;
  const cy = h / 2 + ct.offsetY * s + anim.offsetY;
  const rotRad = ((ct.rotation ?? 0) * Math.PI) / 180;
  const drawAlpha = anim.visible ? anim.alpha : 0.25;

  ctx.save();
  ctx.translate(cx, cy);
  if (rotRad !== 0) ctx.rotate(rotRad);
  if (anim.scale !== 1) ctx.scale(anim.scale, anim.scale);

  // Draw text centered around local (0, 0)
  const localStyle: StyledTextLike = {
    ...ct,
    offsetX: 0,
    offsetY: 0,
  };
  ctx.direction = ct.direction ?? 'rtl';
  ctx.textBaseline = 'middle';
  ctx.textAlign = localStyle.align;
  ctx.font = `${localStyle.fontWeight} ${m.fontPx}px "${localStyle.fontFamily}", "Amiri", serif`;

  const halfW = Math.max(40 * s, m.boxW / 2);
  const halfH = Math.max(20 * s, m.boxH / 2);
  let anchorX = 0;
  if (localStyle.align === 'right') anchorX = halfW - m.padPx;
  if (localStyle.align === 'left') anchorX = -halfW + m.padPx;

  // Optional background card behind free text
  if (localStyle.bgEnabled && m.boxW > 0 && m.boxH > 0) {
    ctx.save();
    ctx.globalAlpha = drawAlpha * localStyle.opacity;
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = hexToRgba(localStyle.bgColor, localStyle.bgOpacity);
    drawRoundedRect(ctx, -m.boxW / 2, -m.boxH / 2, m.boxW, m.boxH, localStyle.bgRadius * s);
    ctx.fill();
    ctx.restore();
  }

  ctx.globalAlpha = drawAlpha * localStyle.opacity;
  if (localStyle.shadowEnabled) {
    ctx.shadowColor = localStyle.shadowColor || 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = localStyle.shadowBlur * s;
    ctx.shadowOffsetY = 3 * s;
  } else {
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  }

  const startTextY = -m.boxH / 2 + m.padPx * 0.7;
  for (let i = 0; i < visibleLines.length; i++) {
    const ly = startTextY + i * m.lineH + m.lineH * 0.5;
    if (localStyle.strokeWidth > 0) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = localStyle.strokeWidth * s * 2;
      ctx.strokeStyle = localStyle.strokeColor || '#000000';
      ctx.strokeText(visibleLines[i], anchorX, ly);
    }
    ctx.fillStyle = localStyle.color;
    ctx.fillText(visibleLines[i], anchorX, ly);
  }

  // Selection frame (preview only, never exported)
  if (isSelected) {
    const selPad = 10 * s;
    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#d4a84b';
    ctx.lineWidth = Math.max(1.5, 2.5 * s);
    ctx.setLineDash([8 * s, 6 * s]);
    ctx.strokeRect(-m.boxW / 2 - selPad, -m.boxH / 2 - selPad, m.boxW + selPad * 2, m.boxH + selPad * 2);
    ctx.setLineDash([]);
    // Corner dots
    const corners: [number, number][] = [
      [-m.boxW / 2 - selPad, -m.boxH / 2 - selPad],
      [m.boxW / 2 + selPad, -m.boxH / 2 - selPad],
      [-m.boxW / 2 - selPad, m.boxH / 2 + selPad],
      [m.boxW / 2 + selPad, m.boxH / 2 + selPad],
    ];
    ctx.fillStyle = '#d4a84b';
    for (const [qx, qy] of corners) {
      ctx.beginPath();
      ctx.arc(qx, qy, Math.max(3, 5 * s), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
  return {
    id: ct.id,
    cx,
    cy,
    halfW: m.boxW / 2 + 16 * s,
    halfH: m.boxH / 2 + 16 * s,
    rotationRad: rotRad,
  };
}

export function hitTestFreeText(
  ctx: CanvasRenderingContext2D,
  design: StudioDesignSettings,
  w: number,
  h: number,
  px: number,
  py: number
): string | null {
  const s = Math.min(w, h) / 1080;
  const aspectScale = design.aspectRatio === '16:9' ? 0.94 : 1;
  const freeLayers = (design.customTexts || []).filter(
    (ct) => ct.visible && ct.position === 'free' && ct.text.trim().length > 0
  );
  // Reverse order so top-most drawn layer wins hit test
  for (let i = freeLayers.length - 1; i >= 0; i--) {
    const ct = freeLayers[i];
    const layerMaxW = w * (Math.max(30, Math.min(96, ct.maxWidthPct ?? 80)) / 100);
    const m = measureStyledBlock(ctx, ct.text, ct, layerMaxW, s, aspectScale);
    const cx = w / 2 + ct.offsetX * s;
    const cy = h / 2 + ct.offsetY * s;
    const rotRad = -(((ct.rotation ?? 0) * Math.PI) / 180);
    const dx = px - cx;
    const dy = py - cy;
    const lx = dx * Math.cos(rotRad) - dy * Math.sin(rotRad);
    const ly = dx * Math.sin(rotRad) + dy * Math.cos(rotRad);
    const pad = 18 * s;
    if (Math.abs(lx) <= m.boxW / 2 + pad && Math.abs(ly) <= m.boxH / 2 + pad) {
      return ct.id;
    }
  }
  return null;
}

export interface RenderFrameParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  hadith: ShiaHadith | null;
  selectedExcerpt: string | null;
  design: StudioDesignSettings;
  timeSec: number;
  durationSec: number;
  selectedFreeTextId?: string | null;
  forceOutroPreview?: boolean;
}

function easeOutCubic(p: number): number {
  const clamped = Math.max(0, Math.min(1, p));
  return 1 - Math.pow(1 - clamped, 3);
}

function drawOutroEffects(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  s: number,
  outro: OutroSettings,
  localTimeSec: number
): void {
  const effect = outro.effect;
  if (effect === 'none') return;
  const intensity = Math.max(0, Math.min(1.5, outro.effectIntensity ?? 0.75));
  if (intensity <= 0.01) return;

  const t = localTimeSec;
  const cx = w / 2;
  const cy = h / 2 + outro.verticalOffset * s;
  const accent = outro.logoGlowColor || outro.dividerColor || '#d4a84b';

  ctx.save();

  if (effect === 'haloRings') {
    const ringCount = 4;
    const maxR = Math.max(w, h) * 0.52;
    for (let i = 0; i < ringCount; i++) {
      const phase = ((t * 0.28 + i / ringCount) % 1);
      const r = Math.min(w, h) * 0.09 + phase * maxR * 0.78;
      const alpha = (1 - phase) * 0.36 * intensity;
      ctx.strokeStyle = hexToRgba(accent, alpha);
      ctx.lineWidth = Math.max(1.2, (3.2 - phase * 2) * s);
      ctx.beginPath();
      ctx.arc(cx, cy - 80 * s, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    const coreGrad = ctx.createRadialGradient(cx, cy - 80 * s, 10 * s, cx, cy - 80 * s, Math.min(w, h) * 0.38);
    coreGrad.addColorStop(0, hexToRgba(accent, 0.2 * intensity));
    coreGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy - 80 * s, Math.min(w, h) * 0.38, 0, Math.PI * 2);
    ctx.fill();
  } else if (effect === 'lightBurst') {
    const rays = 14;
    const outerR = Math.max(w, h) * 0.9;
    ctx.save();
    ctx.translate(cx, cy - 70 * s);
    ctx.rotate(t * 0.14);
    for (let i = 0; i < rays; i++) {
      const a0 = (i / rays) * Math.PI * 2;
      const spread = (Math.PI / rays) * 0.42;
      const grad = ctx.createRadialGradient(0, 0, 12 * s, 0, 0, outerR);
      grad.addColorStop(0, hexToRgba(accent, 0.24 * intensity));
      grad.addColorStop(0.55, hexToRgba(accent, 0.06 * intensity));
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, outerR, a0 - spread, a0 + spread);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (effect === 'goldDust') {
    const count = Math.round(52 * intensity);
    for (let i = 0; i < count; i++) {
      const seed = i + 210;
      const r = (1.5 + hash(seed * 1.3) * 3.8) * s;
      const x = hash(seed * 2.1) * w + Math.sin(t * 0.8 + seed) * 28 * s;
      const y = ((hash(seed * 3.7) * h - t * (28 + hash(seed * 4.3) * 36) * s) % h + h) % h;
      const twinkle = 0.45 + 0.55 * Math.sin(t * (2.2 + hash(seed * 5.1) * 2) + seed);
      ctx.fillStyle = hexToRgba(accent, 0.72 * twinkle * Math.min(1, intensity));
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (effect === 'sparkles') {
    const count = Math.round(30 * intensity);
    for (let i = 0; i < count; i++) {
      const seed = i + 330;
      const x = hash(seed * 1.7) * w;
      const y = hash(seed * 2.9) * h;
      const pulse = Math.max(0, Math.sin(t * (2.6 + hash(seed * 4.1) * 2.4) + seed * 3));
      const size = (4 + hash(seed * 3.3) * 10) * s * (0.4 + pulse * 0.9);
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = pulse * 0.85 * Math.min(1, intensity);
      ctx.fillStyle = i % 3 === 0 ? '#ffffff' : accent;
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size * 0.24, -size * 0.24);
      ctx.lineTo(size, 0);
      ctx.lineTo(size * 0.24, size * 0.24);
      ctx.lineTo(0, size);
      ctx.lineTo(-size * 0.24, size * 0.24);
      ctx.lineTo(-size, 0);
      ctx.lineTo(-size * 0.24, -size * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (effect === 'bokeh') {
    const count = Math.round(18 * intensity);
    for (let i = 0; i < count; i++) {
      const seed = i + 420;
      const r = (24 + hash(seed * 1.9) * 62) * s;
      const x = hash(seed * 2.5) * w + Math.sin(t * 0.45 + seed) * 40 * s;
      const y = ((hash(seed * 3.1) * h - t * (16 + hash(seed * 4.7) * 22) * s) % h + h) % h;
      const alpha = (0.08 + hash(seed * 5.3) * 0.14) * intensity;
      const grad = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
      grad.addColorStop(0, hexToRgba(accent, alpha));
      grad.addColorStop(0.75, hexToRgba(accent, alpha * 0.35));
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (effect === 'fallingPetals') {
    const count = Math.round(28 * intensity);
    for (let i = 0; i < count; i++) {
      const seed = i + 540;
      const x = hash(seed * 1.5) * w + Math.sin(t * 1.1 + seed) * 48 * s;
      const y = ((hash(seed * 2.3) * h + t * (48 + hash(seed * 3.9) * 42) * s) % h + h) % h;
      const rot = t * (1.2 + hash(seed * 4.5)) + seed;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = 0.55 * Math.min(1, intensity);
      ctx.fillStyle = i % 2 === 0 ? '#f8eed0' : accent;
      ctx.beginPath();
      ctx.ellipse(0, 0, 10 * s, 4.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (effect === 'auroraWave') {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const colors = [
      hexToRgba(accent, 0.24 * intensity),
      `rgba(38, 166, 130, ${0.18 * intensity})`,
    ];
    for (let b = 0; b < 2; b++) {
      const baseY = h * (0.35 + b * 0.28);
      const amp = (50 + b * 25) * s;
      const bandH = 160 * s;
      const grad = ctx.createLinearGradient(0, baseY - bandH, 0, baseY + bandH);
      grad.addColorStop(0, 'transparent');
      grad.addColorStop(0.5, colors[b]);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, baseY + bandH);
      for (let x = 0; x <= w; x += Math.max(24, w / 16)) {
        const y = baseY + Math.sin(x * 0.0045 + t * (0.7 + b * 0.2) + b * 2) * amp;
        ctx.lineTo(x, y - bandH * 0.35);
      }
      ctx.lineTo(w, baseY + bandH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (effect === 'fireflies') {
    const count = Math.round(30 * intensity);
    for (let i = 0; i < count; i++) {
      const seed = i + 620;
      const x = hash(seed * 1.4) * w + Math.sin(t * 0.8 + seed) * 65 * s;
      const y = hash(seed * 2.6) * h + Math.cos(t * 0.7 + seed * 1.5) * 50 * s;
      const pulse = 0.2 + 0.8 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.6 + seed), 2);
      const r = (15 + hash(seed * 4.2) * 18) * s;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, `rgba(255, 248, 210, ${0.85 * pulse * Math.min(1, intensity)})`);
      grad.addColorStop(0.4, hexToRgba(accent, 0.4 * pulse * Math.min(1, intensity)));
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (effect === 'starBurst') {
    const count = Math.round(58 * intensity);
    const maxDist = Math.hypot(w / 2, h / 2);
    for (let i = 0; i < count; i++) {
      const seed = i + 700;
      const angle = hash(seed * 1.9) * Math.PI * 2;
      const speed = 0.22 + hash(seed * 2.7) * 0.34;
      const p = (t * speed + hash(seed * 3.5)) % 1;
      const dist = p * p * maxDist;
      const x = cx + Math.cos(angle) * dist;
      const y = cy - 60 * s + Math.sin(angle) * dist;
      const r = (1.2 + p * 3.8) * s;
      ctx.globalAlpha = p * 0.85 * Math.min(1, intensity);
      ctx.fillStyle = i % 2 === 0 ? '#fff6dc' : accent;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (effect === 'audioWaves') {
    const bars = 26;
    const totalW = Math.min(w * 0.65, 520 * s);
    const gap = totalW / bars;
    const barW = Math.max(2.5, gap * 0.48);
    const startX = (w - totalW) / 2 + gap * 0.5;
    const baseY = h * 0.85;
    ctx.fillStyle = hexToRgba(accent, 0.6 * Math.min(1, intensity));
    for (let i = 0; i < bars; i++) {
      const norm = 1 - Math.abs((i - (bars - 1) / 2) / ((bars - 1) / 2));
      const wave = 0.35 + 0.65 * Math.abs(Math.sin(t * 3.2 + i * 0.45));
      const bh = (8 + 52 * norm * wave * Math.min(1.3, intensity)) * s;
      drawRoundedRect(ctx, startX + i * gap - barW / 2, baseY - bh / 2, barW, bh, barW);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawOutroLogo(
  ctx: CanvasRenderingContext2D,
  logo: LogoSettings,
  outro: OutroSettings,
  cx: number,
  cy: number,
  s: number,
  localTimeSec: number
): number {
  if (!outro.showLogo) return 0;

  const shape = outro.logoShape === 'follow' ? logo.shape : outro.logoShape;
  const maxDim = Math.max(60, outro.logoSize * s);
  const img = logo.imageUrl ? imageCache.get(logo.imageUrl) : null;

  if (logo.imageUrl && (!img || !img.complete || img.naturalWidth <= 0)) {
    void preloadImage(logo.imageUrl);
  }

  const hasImg = Boolean(img && img.complete && img.naturalWidth > 0);
  const imgAspect = hasImg && img ? img.naturalWidth / img.naturalHeight : 1;

  let drawW = maxDim;
  let drawH = maxDim;
  if (hasImg && shape === 'original') {
    if (imgAspect > 1) {
      drawW = maxDim;
      drawH = maxDim / imgAspect;
    } else {
      drawH = maxDim;
      drawW = maxDim * imgAspect;
    }
  }

  // Logo entrance & loop animation
  let animAlpha = 1;
  let animScale = 1;
  let animOffsetY = 0;
  let animRot = 0;
  const animWin = Math.max(0.45, Math.min(1.4, outro.transitionDurationSec + 0.2));
  const ease = easeOutCubic(localTimeSec / animWin);

  if (outro.logoAnimation === 'scaleUp') {
    animAlpha = ease;
    animScale = 0.68 + ease * 0.32;
  } else if (outro.logoAnimation === 'fadeIn') {
    animAlpha = ease;
  } else if (outro.logoAnimation === 'float') {
    animAlpha = ease;
    animOffsetY = Math.sin(localTimeSec * 2.1) * 10 * s;
  } else if (outro.logoAnimation === 'pulse') {
    animAlpha = ease;
    animScale = 1 + Math.sin(localTimeSec * 3.0) * 0.045;
  } else if (outro.logoAnimation === 'spinIn') {
    animAlpha = ease;
    animScale = 0.72 + ease * 0.28;
    animRot = (1 - ease) * -0.45;
  }

  ctx.save();
  ctx.translate(cx, cy + animOffsetY);
  if (animRot !== 0) ctx.rotate(animRot);
  if (animScale !== 1) ctx.scale(animScale, animScale);
  ctx.globalAlpha = Math.max(0, Math.min(1, animAlpha));

  const glowColor = outro.logoGlowColor || '#d4a84b';
  const glowInt = Math.max(0, Math.min(1.5, outro.logoGlowIntensity ?? 0.75));
  if (outro.logoGlowEnabled && glowInt > 0.02) {
    const glowR = Math.max(drawW, drawH) * (0.72 + 0.06 * Math.sin(localTimeSec * 2.4));
    const g = ctx.createRadialGradient(0, 0, Math.min(drawW, drawH) * 0.15, 0, 0, glowR * 1.35);
    g.addColorStop(0, hexToRgba(glowColor, 0.42 * glowInt));
    g.addColorStop(0.55, hexToRgba(glowColor, 0.14 * glowInt));
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, glowR * 1.35, 0, Math.PI * 2);
    ctx.fill();
  }

  const radius =
    shape === 'circle'
      ? Math.min(drawW, drawH) / 2
      : shape === 'rounded'
      ? outro.logoBorderRadius * s
      : 0;

  if (hasImg && img) {
    ctx.save();
    if (shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(drawW, drawH) / 2, 0, Math.PI * 2);
      ctx.clip();
    } else if (shape === 'rounded') {
      drawRoundedRect(ctx, -drawW / 2, -drawH / 2, drawW, drawH, radius);
      ctx.clip();
    } else if (shape === 'square') {
      ctx.beginPath();
      ctx.rect(-drawW / 2, -drawH / 2, drawW, drawH);
      ctx.clip();
    }

    if (logo.filter === 'grayscale') ctx.filter = 'grayscale(1) contrast(1.05)';
    else if (logo.filter === 'invert') ctx.filter = 'invert(1)';
    else if (logo.filter === 'brightWhite') ctx.filter = 'brightness(0) invert(1)';
    else if (logo.filter === 'gold')
      ctx.filter = 'brightness(0) invert(0.75) sepia(1) saturate(4) hue-rotate(8deg)';
    else ctx.filter = 'none';

    if (shape === 'original') {
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    } else {
      let sx = 0;
      let sy = 0;
      let sw = img.naturalWidth;
      let sh = img.naturalHeight;
      if (imgAspect > 1) {
        sw = sh;
        sx = (img.naturalWidth - sw) / 2;
      } else {
        sh = sw;
        sy = (img.naturalHeight - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);
    }
    ctx.restore();

    if (outro.logoBorderWidth > 0) {
      ctx.save();
      ctx.strokeStyle = outro.logoBorderColor || '#d4a84b';
      ctx.lineWidth = outro.logoBorderWidth * s;
      if (shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(drawW, drawH) / 2 + outro.logoBorderWidth * s * 0.5, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        drawRoundedRect(ctx, -drawW / 2, -drawH / 2, drawW, drawH, radius);
        ctx.stroke();
      }
      ctx.restore();
    }
  } else {
    // Elegant placeholder emblem when no logo image is attached yet
    const r = maxDim * 0.42;
    ctx.save();
    ctx.strokeStyle = hexToRgba(outro.logoBorderColor || '#d4a84b', 0.75);
    ctx.lineWidth = Math.max(2, 3 * s);
    ctx.setLineDash([8 * s, 6 * s]);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = hexToRgba(outro.logoBorderColor || '#d4a84b', 0.14);
    ctx.fill();
    ctx.fillStyle = outro.titleColor || '#f8f2e0';
    ctx.font = `700 ${Math.round(24 * s)}px "Tajawal", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('شعارك هنا', 0, 0);
    ctx.restore();
    drawH = r * 2;
  }

  ctx.restore();
  return drawH;
}

function drawOutroScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  s: number,
  design: StudioDesignSettings,
  outro: OutroSettings,
  localTimeSec: number
): void {
  const transDur = Math.max(0.25, outro.transitionDurationSec || 0.9);
  const rawP = Math.min(1, Math.max(0, localTimeSec / transDur));
  const ease = easeOutCubic(rawP);

  ctx.save();

  // Entrance Transition clipping/transform
  if (outro.transition === 'fade') {
    ctx.globalAlpha = ease;
  } else if (outro.transition === 'zoomFade') {
    ctx.globalAlpha = ease;
    const sc = 1.08 - ease * 0.08;
    ctx.translate(w / 2, h / 2);
    ctx.scale(sc, sc);
    ctx.translate(-w / 2, -h / 2);
  } else if (outro.transition === 'slideUp') {
    ctx.globalAlpha = ease;
    ctx.translate(0, (1 - ease) * h * 0.12);
  } else if (outro.transition === 'radialReveal') {
    const maxRadius = Math.hypot(w, h) * 0.55;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, Math.max(1, maxRadius * ease), 0, Math.PI * 2);
    ctx.clip();
  } else if (outro.transition === 'irisGold') {
    ctx.globalAlpha = ease;
  }

  // 1. Outro Background
  const bgOpacity = Math.max(0, Math.min(1, outro.bgOpacity ?? 0.96));
  if (outro.bgMode === 'solid') {
    ctx.fillStyle = hexToRgba(outro.bgColor1 || '#071120', bgOpacity);
    ctx.fillRect(0, 0, w, h);
  } else if (outro.bgMode === 'gradient') {
    const grad = ctx.createLinearGradient(0, 0, w * 0.35, h);
    grad.addColorStop(0, hexToRgba(outro.bgColor1 || '#071120', bgOpacity));
    grad.addColorStop(1, hexToRgba(outro.bgColor2 || '#132442', bgOpacity));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else if (outro.bgMode === 'blurCurrent') {
    // Capture current frame look using soft dark scrim over existing canvas contents
    ctx.save();
    ctx.fillStyle = hexToRgba(outro.bgColor1 || '#050b16', Math.max(0.45, bgOpacity * 0.85));
    ctx.fillRect(0, 0, w, h);
    const bgUrl = getActiveBackgroundImageUrl(design);
    const cachedImg = bgUrl ? imageCache.get(bgUrl) : null;
    if (cachedImg && cachedImg.complete && cachedImg.naturalWidth > 0) {
      const blurPx = Math.max(0, outro.blurAmount ?? 10) * s;
      ctx.filter = blurPx > 0 ? `blur(${blurPx.toFixed(1)}px)` : 'none';
      const imgAspect = cachedImg.naturalWidth / cachedImg.naturalHeight;
      const canvasAspect = w / h;
      let dw = w * 1.1;
      let dh = h * 1.1;
      if (imgAspect > canvasAspect) {
        dh = h * 1.1;
        dw = dh * imgAspect;
      } else {
        dw = w * 1.1;
        dh = dw / imgAspect;
      }
      ctx.globalAlpha = bgOpacity * 0.55;
      ctx.drawImage(cachedImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
      ctx.filter = 'none';
    }
    ctx.restore();
    ctx.fillStyle = hexToRgba('#040812', 0.45);
    ctx.fillRect(0, 0, w, h);
  } else {
    // matchDark
    ctx.fillStyle = hexToRgba('#050b16', Math.max(0.75, bgOpacity * 0.92));
    ctx.fillRect(0, 0, w, h);
  }

  // Soft vignette for outro depth
  const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.2, w / 2, h / 2, Math.max(w, h) * 0.72);
  vg.addColorStop(0, 'transparent');
  vg.addColorStop(1, 'rgba(0, 0, 0, 0.52)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);

  // 2. Special Outro Effects (halo rings, light burst, gold dust, etc.)
  drawOutroEffects(ctx, w, h, s, outro, localTimeSec);

  // 3. Optional Frame
  if (outro.frameStyle !== 'none') {
    drawFrame(
      ctx,
      w,
      h,
      {
        ...design,
        frameStyle: outro.frameStyle,
        frameColor: outro.frameColor || design.frameColor || '#d4a84b',
        frameOpacity: Math.max(0.45, design.frameOpacity),
      },
      s
    );
  }

  // 4. Vertical Centered Composition (Logo -> Title -> Divider -> Subtitle -> CTA)
  const centerX = w / 2;
  const maxTextWidth = w * 0.82;
  const aspectScale = design.aspectRatio === '16:9' ? 0.88 : 1;

  const hasTitle = Boolean(outro.title.trim());
  const hasSubtitle = Boolean(outro.subtitle.trim());
  const hasCta = Boolean(outro.ctaText.trim());

  const titleStyle: TextLayerStyle = {
    fontFamily: outro.titleFont || 'Amiri',
    fontSize: outro.titleSize || 46,
    fontWeight: '700',
    color: outro.titleColor || '#f8f2e0',
    opacity: 1,
    align: 'center',
    lineHeight: 1.55,
    strokeWidth: 0,
    strokeColor: '#000000',
    shadowEnabled: true,
    shadowBlur: 14,
    shadowColor: 'rgba(0,0,0,0.58)',
    bgEnabled: false,
    bgColor: '#000000',
    bgOpacity: 0,
    bgRadius: 0,
    bgPadding: 0,
    offsetX: 0,
    offsetY: 0,
    spacingAfter: 0,
    customText: '',
  };

  const subtitleStyle: TextLayerStyle = {
    ...titleStyle,
    fontFamily: 'Tajawal',
    fontSize: outro.subtitleSize || 28,
    fontWeight: '600',
    color: outro.subtitleColor || '#d4a84b',
    lineHeight: 1.45,
  };

  const ctaStyle: TextLayerStyle = {
    ...titleStyle,
    fontFamily: 'Tajawal',
    fontSize: outro.ctaSize || 24,
    fontWeight: '600',
    color: outro.ctaColor || '#f8f2e0',
    lineHeight: 1.4,
    bgEnabled: outro.ctaShowCard,
    bgColor: outro.ctaCardColor || '#d4a84b',
    bgOpacity: 0.22,
    bgRadius: 999,
    bgPadding: 20,
  };

  const logoReserveH = outro.showLogo ? Math.max(60, outro.logoSize * s) * 0.92 : 0;
  const mTitle = hasTitle ? measureStyledBlock(ctx, outro.title.trim(), titleStyle, maxTextWidth, s, aspectScale) : null;
  const mDivider = outro.showDivider ? 34 * s : 0;
  const mSub = hasSubtitle ? measureStyledBlock(ctx, outro.subtitle.trim(), subtitleStyle, maxTextWidth, s, aspectScale) : null;
  const mCta = hasCta ? measureStyledBlock(ctx, outro.ctaText.trim(), ctaStyle, maxTextWidth * 0.92, s, aspectScale) : null;

  const gapLogoTitle = outro.showLogo && hasTitle ? 36 * s : 0;
  const gapTitleDiv = hasTitle && outro.showDivider ? 14 * s : 0;
  const gapDivSub = outro.showDivider && hasSubtitle ? 14 * s : 0;
  const gapSubCta = (hasSubtitle || hasTitle) && hasCta ? 26 * s : 0;

  const totalH =
    logoReserveH +
    gapLogoTitle +
    (mTitle ? mTitle.totalH : 0) +
    gapTitleDiv +
    mDivider +
    gapDivSub +
    (mSub ? mSub.totalH : 0) +
    gapSubCta +
    (mCta ? mCta.totalH : 0);

  let cursorY = (h - totalH) / 2 + outro.verticalOffset * s;

  if (outro.showLogo) {
    const logoCy = cursorY + logoReserveH / 2;
    drawOutroLogo(ctx, design.logo, outro, centerX, logoCy, s, localTimeSec);
    cursorY += logoReserveH + gapLogoTitle;
  }

  // Text animation timing (staggered slightly after transition start)
  const textDelay = Math.min(0.35, transDur * 0.3);
  const textP = Math.max(0, Math.min(1, (localTimeSec - textDelay) / Math.max(0.5, 0.85)));
  const textEase = easeOutCubic(textP);
  const textAlpha = outro.textAnimation === 'none' ? 1 : textEase;
  const textOffsetY = outro.textAnimation === 'rise' ? (1 - textEase) * 28 * s : 0;
  const textScale = outro.textAnimation === 'zoom' ? 0.92 + textEase * 0.08 : 1;

  ctx.save();
  ctx.translate(centerX, cursorY + (totalH - logoReserveH) * 0.35 + textOffsetY);
  if (textScale !== 1) ctx.scale(textScale, textScale);
  ctx.translate(-centerX, -(cursorY + (totalH - logoReserveH) * 0.35));

  if (mTitle) {
    cursorY +=
      drawStyledBlock(ctx, outro.title.trim(), titleStyle, w, cursorY, maxTextWidth, s, 'rtl', textAlpha, aspectScale) +
      gapTitleDiv;
  }

  if (outro.showDivider) {
    ctx.save();
    ctx.globalAlpha = textAlpha;
    drawIslamicDivider(
      ctx,
      centerX,
      cursorY + mDivider * 0.45,
      Math.min(170 * s, maxTextWidth * 0.34),
      outro.dividerColor || '#d4a84b',
      'diamond',
      s
    );
    ctx.restore();
    cursorY += mDivider + gapDivSub;
  }

  if (mSub) {
    cursorY +=
      drawStyledBlock(ctx, outro.subtitle.trim(), subtitleStyle, w, cursorY, maxTextWidth, s, 'rtl', textAlpha, aspectScale) +
      gapSubCta;
  }

  if (mCta) {
    if (outro.ctaShowCard) {
      // Draw crisp gold border around CTA pill box
      ctx.save();
      ctx.globalAlpha = textAlpha * 0.65;
      const boxW = Math.min(maxTextWidth * 0.92, mCta.boxW);
      const boxH = mCta.boxH;
      const boxX = centerX - boxW / 2;
      ctx.strokeStyle = outro.ctaCardColor || '#d4a84b';
      ctx.lineWidth = Math.max(1.5, 2 * s);
      drawRoundedRect(ctx, boxX, cursorY, boxW, boxH, 999);
      ctx.stroke();
      ctx.restore();
    }
    drawStyledBlock(ctx, outro.ctaText.trim(), ctaStyle, w, cursorY, maxTextWidth * 0.92, s, 'rtl', textAlpha, aspectScale);
  }

  ctx.restore();

  // Golden flash peak for irisGold transition
  if (outro.transition === 'irisGold' && rawP < 0.98) {
    const flash = Math.sin(rawP * Math.PI);
    ctx.save();
    ctx.fillStyle = hexToRgba('#f6d784', flash * 0.48);
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  ctx.restore();
}

export function renderStudioFrame({
  ctx,
  width: w,
  height: h,
  hadith,
  selectedExcerpt,
  design,
  timeSec,
  durationSec,
  selectedFreeTextId = null,
  forceOutroPreview = false,
}: RenderFrameParams): void {
  const s = Math.min(w, h) / 1080;
  const progress = durationSec > 0 ? Math.max(0, Math.min(1, timeSec / durationSec)) : 1;

  ctx.save();
  ctx.clearRect(0, 0, w, h);

  // 1. Background Layer
  const filterDef = COLOR_FILTERS.find((f) => f.id === design.colorFilter) || COLOR_FILTERS[0];
  const preset = BACKGROUND_PRESETS.find((b) => b.id === design.backgroundPresetId);
  const bgUrl = getActiveBackgroundImageUrl(design);
  const cachedImg = bgUrl ? imageCache.get(bgUrl) : null;

  if (
    design.backgroundType === 'gradient' ||
    (design.backgroundType === 'preset' && !preset?.imageUrl)
  ) {
    const angleRad =
      (((design.backgroundType === 'gradient' ? design.gradientAngle : preset?.gradientAngle) ||
        155) *
        Math.PI) /
      180;
    const dx = Math.cos(angleRad) * w;
    const dy = Math.sin(angleRad) * h;
    const grad = ctx.createLinearGradient(
      w / 2 - dx / 2,
      h / 2 - dy / 2,
      w / 2 + dx / 2,
      h / 2 + dy / 2
    );
    if (design.backgroundType === 'gradient') {
      grad.addColorStop(0, design.gradientColor1);
      grad.addColorStop(1, design.gradientColor2);
    } else if (preset?.gradientColors) {
      grad.addColorStop(0, preset.gradientColors[0]);
      grad.addColorStop(preset.gradientColors[2] ? 0.52 : 1, preset.gradientColors[1]);
      if (preset.gradientColors[2]) grad.addColorStop(1, preset.gradientColors[2]);
    } else {
      grad.addColorStop(0, '#091224');
      grad.addColorStop(1, '#132445');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.fillStyle = '#0d1522';
    ctx.fillRect(0, 0, w, h);
    if (cachedImg && cachedImg.complete && cachedImg.naturalWidth > 0) {
      ctx.save();
      const filterParts: string[] = [];
      if (filterDef.cssFilter !== 'none') filterParts.push(filterDef.cssFilter);
      if (design.blurAmount > 0) filterParts.push(`blur(${(design.blurAmount * s).toFixed(1)}px)`);
      ctx.filter = filterParts.length ? filterParts.join(' ') : 'none';

      const imgAspect = cachedImg.naturalWidth / cachedImg.naturalHeight;
      const canvasAspect = w / h;
      let drawW = w;
      let drawH = h;
      if (imgAspect > canvasAspect) {
        drawH = h;
        drawW = h * imgAspect;
      } else {
        drawW = w;
        drawH = w / imgAspect;
      }
      const zoom = design.kenBurns ? 1 + progress * 0.085 : 1;
      const extraBlurPad = design.blurAmount > 0 ? 1.06 : 1;
      const finalW = drawW * zoom * extraBlurPad;
      const finalH = drawH * zoom * extraBlurPad;
      ctx.drawImage(cachedImg, (w - finalW) / 2, (h - finalH) / 2, finalW, finalH);
      ctx.restore();
    } else if (bgUrl) {
      void preloadImage(bgUrl);
    }
  }

  if (filterDef.tint) {
    ctx.fillStyle = filterDef.tint;
    ctx.fillRect(0, 0, w, h);
  }

  // 2. Scrim Overlay
  if (design.overlayOpacity > 0) {
    ctx.fillStyle = `rgba(6, 10, 18, ${design.overlayOpacity})`;
    ctx.fillRect(0, 0, w, h);
  }

  // 3. Vignette
  if (design.vignette) {
    const vGrad = ctx.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.25,
      w / 2,
      h / 2,
      Math.max(w, h) * 0.72
    );
    vGrad.addColorStop(0, 'transparent');
    vGrad.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, w, h);
  }

  // 4. Particles
  drawParticles(ctx, w, h, design, timeSec, s);

  // 5. Film Grain
  if (design.filmGrain) {
    ctx.save();
    ctx.globalAlpha = 0.045;
    const step = Math.max(4, Math.round(6 * s));
    const grainSeed = Math.floor(timeSec * 12);
    for (let i = 0; i < 650; i++) {
      const gx = hash(i * 1.9 + grainSeed) * w;
      const gy = hash(i * 3.7 + grainSeed * 2) * h;
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#000000';
      ctx.fillRect(gx, gy, step * 0.7, step * 0.7);
    }
    ctx.restore();
  }

  // 6. Islamic Ornamental Frame
  drawFrame(ctx, w, h, design, s, timeSec);

  // 7. Cinema Bars
  if (design.cinemaBars) {
    const barH = h * 0.065;
    ctx.fillStyle = 'rgba(0,0,0,0.92)';
    ctx.fillRect(0, 0, w, barH);
    ctx.fillRect(0, h - barH, w, barH);
  }

  // Optional Logo behind text layer
  if (design.logo?.enabled && design.logo.behindText) {
    drawLogoOverlay(ctx, design.logo, w, h, s, timeSec, durationSec, design.cinemaBars);
  }

  // 8. Typography Layout & Entrance Animation
  const maxTextWidth = w * (Math.max(45, Math.min(92, design.globalTextMaxWidth || 78)) / 100);
  const centerX = w / 2;
  const aspectScale = design.aspectRatio === '16:9' ? 0.94 : 1;

  // Prepare raw texts with optional user overrides
  const isFreeMode = Boolean(hadith?.isFreeText);
  const rawHadithBody =
    design.hadithStyle.customText.trim() ||
    selectedExcerpt?.trim() ||
    hadith?.arabicText ||
    (isFreeMode
      ? 'اكتب نصك الحر هنا ليظهر مباشرة على الفيديو'
      : 'اختر حديثاً شريفاً من مكتبة مصادر أهل البيت عليهم السلام');

  const wrappedHadithBody = isFreeMode
    ? rawHadithBody
    : design.quoteStyle === 'guillemets'
    ? `« ${rawHadithBody} »`
    : design.quoteStyle === 'curly'
    ? `“ ${rawHadithBody} ”`
    : rawHadithBody;

  const sourceText =
    design.sourceStyle.customText.trim() ||
    (!isFreeMode && hadith && hadith.bookName
      ? `${hadith.bookName}${hadith.chapterTitle ? `  •  ${hadith.chapterTitle}` : ''}`
      : '');

  const narratorText =
    design.narratorStyle.customText.trim() || (!isFreeMode ? hadith?.narrator || '' : '');

  const translationText =
    design.translationStyle.customText.trim() || (!isFreeMode ? hadith?.englishText || '' : '');

  const rawRef =
    design.referenceStyle.customText.trim() || (!isFreeMode ? hadith?.reference || '' : '');
  const referenceText = rawRef
    ? design.referenceBracketStyle === 'square'
      ? `[ ${rawRef} ]`
      : design.referenceBracketStyle === 'round'
      ? `( ${rawRef} )`
      : rawRef
    : '';

  // Entrance Animation Calculation
  let animAlpha = 1;
  let animOffsetY = 0;
  let animScale = 1;
  let visibleWords: number | undefined;
  const introDuration = Math.min(2.2, durationSec * 0.25);

  if (design.textAnimation === 'fade') {
    const p = Math.min(1, timeSec / Math.max(0.8, introDuration));
    animAlpha = 1 - Math.pow(1 - p, 3);
  } else if (design.textAnimation === 'rise') {
    const p = Math.min(1, timeSec / Math.max(0.9, introDuration));
    const ease = 1 - Math.pow(1 - p, 3);
    animAlpha = ease;
    animOffsetY = (1 - ease) * 44 * s;
  } else if (design.textAnimation === 'zoom') {
    const p = Math.min(1, timeSec / Math.max(1.0, introDuration));
    const ease = 1 - Math.pow(1 - p, 3);
    animAlpha = ease;
    animScale = 0.92 + ease * 0.08;
  } else if (design.textAnimation === 'typewriter') {
    const totalWords = wrappedHadithBody.replace(/\s+/g, ' ').trim().split(' ').length;
    const revealWindow = Math.max(1.8, durationSec * 0.58);
    const p = Math.min(1, timeSec / revealWindow);
    visibleWords = Math.max(1, Math.ceil(totalWords * p));
  }

  // Group custom text layers by slot
  const activeCustomTexts = (design.customTexts || []).filter(
    (ct) => ct.visible && ct.text.trim().length > 0
  );
  const ctTop = activeCustomTexts.filter((ct) => ct.position === 'top');
  const ctAboveHadith = activeCustomTexts.filter((ct) => ct.position === 'above-hadith');
  const ctBelowHadith = activeCustomTexts.filter((ct) => ct.position === 'below-hadith');
  const ctBottom = activeCustomTexts.filter((ct) => ct.position === 'bottom');
  const ctFreeBehind = activeCustomTexts.filter(
    (ct) => ct.position === 'free' && ct.layerOrder === 'behind'
  );
  const ctFreeFront = activeCustomTexts.filter(
    (ct) => ct.position === 'free' && ct.layerOrder !== 'behind'
  );

  // Free text layers placed BEHIND the main hadith flow
  for (const ct of ctFreeBehind) {
    drawFreeTextLayer(ctx, ct, w, h, s, aspectScale, timeSec, durationSec, ct.id === selectedFreeTextId);
  }

  // Measure vertical heights for harmonious centering
  const mSource =
    design.showSourceBadge && sourceText
      ? measureStyledBlock(ctx, sourceText, design.sourceStyle, maxTextWidth, s, aspectScale)
      : null;
  const mNarrator =
    design.showNarrator && narratorText
      ? measureStyledBlock(ctx, narratorText, design.narratorStyle, maxTextWidth, s, aspectScale)
      : null;
  const showDividerLine = design.dividerStyle !== 'none' && (!isFreeMode || Boolean(mSource || mNarrator));
  const mDividerH = showDividerLine ? design.dividerSpacing * s : 0;
  const mHadith = measureStyledBlock(
    ctx,
    wrappedHadithBody,
    design.hadithStyle,
    maxTextWidth,
    s,
    aspectScale
  );
  const visibleHadithLines =
    visibleWords !== undefined
      ? measureStyledBlock(
          ctx,
          wrappedHadithBody,
          design.hadithStyle,
          maxTextWidth,
          s,
          aspectScale,
          visibleWords
        ).lines
      : undefined;

  const mTrans =
    design.showTranslation && translationText
      ? measureStyledBlock(
          ctx,
          translationText,
          design.translationStyle,
          maxTextWidth * 0.94,
          s,
          aspectScale
        )
      : null;
  const mRef =
    design.showReference && referenceText
      ? measureStyledBlock(ctx, referenceText, design.referenceStyle, maxTextWidth, s, aspectScale)
      : null;

  const measureListHeight = (list: CustomTextLayer[]) =>
    list.reduce(
      (sum, ct) =>
        sum + measureStyledBlock(ctx, ct.text, ct, maxTextWidth, s, aspectScale).totalH + 14 * s,
      0
    );

  const legacyNoteH = design.customNote.trim() ? 42 * s : 0;

  const totalFlowH =
    measureListHeight(ctAboveHadith) +
    (mSource ? mSource.totalH + design.sourceStyle.spacingAfter * s : 0) +
    (mNarrator ? mNarrator.totalH + design.narratorStyle.spacingAfter * s : 0) +
    mDividerH +
    mHadith.totalH +
    design.hadithStyle.spacingAfter * s +
    measureListHeight(ctBelowHadith) +
    (mTrans ? mTrans.totalH + design.translationStyle.spacingAfter * s : 0) +
    legacyNoteH +
    (mRef ? mRef.totalH : 0);

  ctx.save();
  ctx.translate(centerX, h / 2 + animOffsetY + design.globalTextOffsetY * s);
  ctx.scale(animScale, animScale);
  ctx.translate(-centerX, -h / 2);

  let cursorY = (h - totalFlowH) / 2;

  // Render flow blocks
  if (mSource) {
    cursorY +=
      drawStyledBlock(
        ctx,
        sourceText,
        design.sourceStyle,
        w,
        cursorY,
        maxTextWidth,
        s,
        'rtl',
        animAlpha,
        aspectScale
      ) +
      design.sourceStyle.spacingAfter * s;
  }

  for (const ct of ctAboveHadith) {
    cursorY +=
      drawStyledBlock(
        ctx,
        ct.text,
        ct,
        w,
        cursorY,
        maxTextWidth,
        s,
        'rtl',
        animAlpha,
        aspectScale
      ) +
      14 * s;
  }

  if (mNarrator) {
    cursorY +=
      drawStyledBlock(
        ctx,
        narratorText,
        design.narratorStyle,
        w,
        cursorY,
        maxTextWidth,
        s,
        'rtl',
        animAlpha,
        aspectScale
      ) +
      design.narratorStyle.spacingAfter * s;
  }

  if (showDividerLine) {
    ctx.save();
    ctx.globalAlpha = animAlpha;
    const dividerExpand =
      design.animateDivider !== false
        ? Math.min(1, Math.max(0.08, timeSec / 1.1)) * (0.94 + Math.sin(timeSec * 1.4) * 0.06)
        : 1;
    drawIslamicDivider(
      ctx,
      centerX,
      cursorY + mDividerH * 0.35,
      Math.min(design.dividerWidth * s, maxTextWidth * 0.45),
      design.dividerColor || design.accentColor,
      design.dividerStyle,
      s,
      dividerExpand
    );
    ctx.restore();
    cursorY += mDividerH;
  }

  // Main Hadith Text
  cursorY +=
    drawStyledBlock(
      ctx,
      wrappedHadithBody,
      design.hadithStyle,
      w,
      cursorY,
      maxTextWidth,
      s,
      'rtl',
      animAlpha,
      aspectScale,
      visibleHadithLines
    ) +
    design.hadithStyle.spacingAfter * s;

  // Custom texts directly below Hadith
  for (const ct of ctBelowHadith) {
    cursorY +=
      drawStyledBlock(
        ctx,
        ct.text,
        ct,
        w,
        cursorY,
        maxTextWidth,
        s,
        'rtl',
        animAlpha,
        aspectScale
      ) +
      14 * s;
  }

  // English Translation (LTR)
  if (mTrans) {
    cursorY +=
      drawStyledBlock(
        ctx,
        translationText,
        design.translationStyle,
        w,
        cursorY,
        maxTextWidth * 0.94,
        s,
        'ltr',
        animAlpha,
        aspectScale
      ) +
      design.translationStyle.spacingAfter * s;
  }

  // Legacy quick custom note
  if (design.customNote.trim()) {
    cursorY +=
      drawStyledBlock(
        ctx,
        design.customNote.trim(),
        {
          ...design.narratorStyle,
          fontSize: 25,
          color: design.accentColor,
          offsetX: 0,
          offsetY: 0,
          bgEnabled: false,
        },
        w,
        cursorY,
        maxTextWidth,
        s,
        'rtl',
        animAlpha,
        aspectScale
      ) +
      12 * s;
  }

  // Reference
  if (mRef) {
    drawStyledBlock(
      ctx,
      referenceText,
      design.referenceStyle,
      w,
      cursorY,
      maxTextWidth,
      s,
      'rtl',
      animAlpha,
      aspectScale
    );
  }

  ctx.restore(); // End center flow group

  // Fixed-position Custom Text Layers (top, bottom, free front)
  let topSlotY = Math.min(w, h) * 0.1 + (design.cinemaBars ? h * 0.05 : 0);
  for (const ct of ctTop) {
    const a = getCustomTextAnimState(ct, timeSec, durationSec, s, animAlpha);
    if (!a.visible) continue;
    const layerMaxW = w * (Math.max(30, Math.min(96, ct.maxWidthPct ?? 80)) / 100);
    const visLines =
      a.maxWords !== undefined
        ? measureStyledBlock(ctx, ct.text, ct, layerMaxW, s, aspectScale, a.maxWords).lines
        : undefined;
    topSlotY +=
      drawStyledBlock(
        ctx,
        ct.text,
        ct,
        w,
        topSlotY + a.offsetY,
        layerMaxW,
        s,
        ct.direction ?? 'rtl',
        a.alpha,
        aspectScale,
        visLines
      ) +
      12 * s;
  }

  let bottomSlotY = h - Math.min(w, h) * 0.18 - (design.cinemaBars ? h * 0.05 : 0);
  for (const ct of ctBottom) {
    const a = getCustomTextAnimState(ct, timeSec, durationSec, s, animAlpha);
    if (!a.visible) continue;
    const layerMaxW = w * (Math.max(30, Math.min(96, ct.maxWidthPct ?? 80)) / 100);
    const bh = measureStyledBlock(ctx, ct.text, ct, layerMaxW, s, aspectScale).totalH;
    const visLines =
      a.maxWords !== undefined
        ? measureStyledBlock(ctx, ct.text, ct, layerMaxW, s, aspectScale, a.maxWords).lines
        : undefined;
    drawStyledBlock(
      ctx,
      ct.text,
      ct,
      w,
      bottomSlotY - bh + a.offsetY,
      layerMaxW,
      s,
      ct.direction ?? 'rtl',
      a.alpha,
      aspectScale,
      visLines
    );
    bottomSlotY -= bh + 12 * s;
  }

  for (const ct of ctFreeFront) {
    drawFreeTextLayer(ctx, ct, w, h, s, aspectScale, timeSec, durationSec, ct.id === selectedFreeTextId);
  }

  // 9. Watermark / Channel Signature with 6-point positioning
  if (design.showWatermark && design.watermarkText.trim()) {
    const edgePadX = Math.min(w, h) * 0.085;
    const edgePadY = (design.cinemaBars ? h * 0.095 : Math.min(w, h) * 0.095);
    const wmStyle: TextLayerStyle = { ...design.watermarkStyle };
    let wmY = h - edgePadY;
    let wmMaxW = w - edgePadX * 2;

    if (design.watermarkPosition.startsWith('top')) {
      wmY = edgePadY * 0.72;
    }
    if (design.watermarkPosition.endsWith('right')) {
      wmStyle.align = 'right';
    } else if (design.watermarkPosition.endsWith('left')) {
      wmStyle.align = 'left';
    } else {
      wmStyle.align = 'center';
    }
    drawStyledBlock(ctx, design.watermarkText.trim(), wmStyle, w, wmY, wmMaxW, s, 'rtl', 1, 1);
  }

  // 10. Logo Overlay (in front of text by default)
  if (design.logo?.enabled && !design.logo.behindText) {
    drawLogoOverlay(ctx, design.logo, w, h, s, timeSec, durationSec, design.cinemaBars);
  }

  // 11. Video Outro / Ending Screen (renders in final window or live outro preview)
  const outro = design.outro;
  if (outro && (forceOutroPreview || outro.enabled)) {
    const effectiveOutroDur = Math.min(
      Math.max(1.5, outro.durationSec || 4),
      Math.max(1.5, durationSec - 1)
    );
    const outroStart = Math.max(0, durationSec - effectiveOutroDur);
    if (forceOutroPreview) {
      drawOutroScene(ctx, w, h, s, design, outro, Math.max(0, timeSec));
    } else if (timeSec >= outroStart) {
      drawOutroScene(ctx, w, h, s, design, outro, Math.max(0, timeSec - outroStart));
    }
  }

  ctx.restore();
}
