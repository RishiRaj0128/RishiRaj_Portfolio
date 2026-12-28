import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { soundEngine, type SoundStatus } from '../../lib/soundEngine';
import { cn } from '../../lib/utils';

const PORTRAIT_SRC = `${import.meta.env.BASE_URL}me.png`;

// Calm ~8.8s automatic cinematic timeline (ms)
const T_PULSE_END = 950;      // 1. Single glowing tile pulses & multiplies
const T_SPELL_END = 2600;     //    Spells "RISHI PORTFOLIO"
const T_FORM_END = 3800;      // 2. Tiles form Rishi's face
const T_HOLD_END = 5800;      //    Hold face ~2.0 seconds (waits if 3D rack isn't ready yet, up to 4s cap)
const T_ASSEMBLE_END = 7900;  // 3. Tiles break apart, stream as packets & assemble into 4U rack
const T_REVEAL_END = 8800;    // 4. Real 3D rack fades in and becomes the page

type SeqPhase = 'pulse' | 'spell' | 'form' | 'hold' | 'assemble' | 'reveal' | 'done';

interface Tile {
  // Portrait position & style
  tx: number;
  ty: number;
  size: number;
  brightness: number;
  blueMix: number;
  // Opening letter target ("RISHI PORTFOLIO")
  lx: number;
  ly: number;
  // Golden-angle burst point
  mx: number;
  my: number;
  // 4U Rack blueprint target
  rx: number;
  ry: number;
  rSize: number;
  rBlueMix: number;
  rAlpha: number;
  // Stream Bezier midpoint
  cx: number;
  cy: number;
  // Break kick & stagger
  kickX: number;
  kickY: number;
  sDelay: number;
  delay: number;
  swirl: number;
  phase: number;
}

interface OpeningSequenceProps {
  rackReady: boolean;
  soundStatus: SoundStatus;
  reducedMotion?: boolean;
  onToggleSound: () => void;
  onComplete: () => void;
  onError?: () => void;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function quadBezier(p0: number, p1: number, p2: number, t: number): number {
  const inv = 1 - t;
  return inv * inv * p0 + 2 * inv * t * p1 + t * t * p2;
}

function sampleLetterPositions(
  width: number,
  height: number,
  isMobile: boolean
): Array<{ x: number; y: number }> {
  const off = document.createElement('canvas');
  off.width = Math.max(1, Math.floor(width));
  off.height = Math.max(1, Math.floor(height));
  const ctx = off.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];

  ctx.clearRect(0, 0, off.width, off.height);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (isMobile) {
    const fontSize = Math.floor(clamp(width * 0.145, 42, 68));
    ctx.font = `700 ${fontSize}px "Bricolage Grotesque", ui-sans-serif, system-ui, sans-serif`;
    const lineGap = fontSize * 1.05;
    ctx.fillText('RISHI', off.width / 2, off.height * 0.48 - lineGap * 0.5);
    ctx.fillText('PORTFOLIO', off.width / 2, off.height * 0.48 + lineGap * 0.5);
  } else {
    const fontSize = Math.floor(clamp(width * 0.088, 56, 124));
    ctx.font = `700 ${fontSize}px "Bricolage Grotesque", ui-sans-serif, system-ui, sans-serif`;
    ctx.fillText('RISHI PORTFOLIO', off.width / 2, off.height * 0.48);
  }

  const data = ctx.getImageData(0, 0, off.width, off.height).data;
  const step = isMobile ? 5 : 6;
  const pts: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < off.height; y += step) {
    for (let x = 0; x < off.width; x += step) {
      if (data[(y * off.width + x) * 4 + 3] > 120) pts.push({ x, y });
    }
  }
  return pts;
}

function buildRackTargets(
  count: number,
  width: number,
  height: number,
  isMobile: boolean
): Array<{ x: number; y: number; size: number; blueMix: number; alpha: number }> {
  // Pixel-aligned directly over the real 3D server rack inside #rack-stage
  const rackW = isMobile ? Math.min(width * 0.52, 210) : Math.min(width * 0.26, 360);
  const rackH = isMobile ? Math.min(height * 0.34, 290) : Math.min(height * 0.69, 535);
  const rackX = isMobile ? width * 0.47 - rackW * 0.5 : width * 0.535 - rackW * 0.5;
  const rackY = isMobile ? height * 0.19 : height * 0.175;

  const pts: Array<{ x: number; y: number; size: number; blueMix: number; alpha: number }> = [];
  const push = (x: number, y: number, size: number, blueMix: number, alpha: number) =>
    pts.push({ x, y, size, blueMix, alpha });

  const railStep = isMobile ? 8 : 9;
  for (let x = 0; x <= rackW; x += railStep) {
    push(rackX + x, rackY, isMobile ? 3.2 : 3.8, 0.72, 0.92);
    push(rackX + x, rackY + rackH, isMobile ? 3.2 : 3.8, 0.72, 0.88);
  }
  for (let y = 0; y <= rackH; y += railStep) {
    push(rackX, rackY + y, isMobile ? 3.2 : 3.8, 0.78, 0.92);
    push(rackX + rackW, rackY + y, isMobile ? 3.2 : 3.8, 0.78, 0.92);
  }
  for (let x = rackW * 0.12; x <= rackW * 0.48; x += railStep) {
    push(rackX + x, rackY + rackH * 0.055, isMobile ? 3 : 3.6, 0.35, 0.95);
  }

  const padX = rackW * 0.075;
  const innerW = rackW - padX * 2;
  const bayAreaTop = rackY + rackH * 0.12;
  const bayAreaH = rackH * 0.78;
  const bayGap = bayAreaH * 0.045;
  const bayH = (bayAreaH - bayGap * 3) / 4;

  for (let b = 0; b < 4; b++) {
    const by = bayAreaTop + b * (bayH + bayGap);
    for (let x = 0; x <= innerW; x += isMobile ? 10 : 9) {
      push(rackX + padX + x, by, isMobile ? 2.4 : 2.9, 0.48, 0.88);
      push(rackX + padX + x, by + bayH, isMobile ? 2.4 : 2.9, 0.56, 0.85);
    }
    for (let y = by + 6; y <= by + bayH - 6; y += isMobile ? 9 : 8) {
      push(rackX + padX + innerW * 0.06, y, isMobile ? 3.8 : 4.6, 0.38, 1);
      push(rackX + padX + innerW * 0.94, y, isMobile ? 3.8 : 4.6, 0.38, 1);
    }
    const ventCols = isMobile ? 8 : 13;
    for (let v = 0; v < ventCols; v++) {
      const vx = rackX + padX + innerW * (0.16 + (v / Math.max(1, ventCols - 1)) * 0.46);
      for (let vy = by + bayH * 0.24; vy <= by + bayH * 0.76; vy += isMobile ? 11 : 10) {
        push(vx, vy, isMobile ? 2.4 : 2.8, 0.18, 0.82);
      }
    }
    push(rackX + padX + innerW * 0.83, by + bayH * 0.36, isMobile ? 4.2 : 5, 0.05, 1);
    push(rackX + padX + innerW * 0.83, by + bayH * 0.62, isMobile ? 3.6 : 4.2, 0.25, 0.98);
    for (let t = 0; t <= b; t++) {
      const tx = rackX + padX + innerW * (0.71 + t * 0.025);
      for (let ty = by + bayH * 0.32; ty <= by + bayH * 0.68; ty += 9) {
        push(tx, ty, isMobile ? 2.4 : 2.9, 0.08, 0.95);
      }
    }
  }

  const out: Array<{ x: number; y: number; size: number; blueMix: number; alpha: number }> = [];
  const pLen = pts.length || 1;
  for (let i = 0; i < count; i++) {
    const base = pts[(i * 13) % pLen];
    const lap = Math.floor(i / pLen);
    const jSeed = Math.sin((i + 1) * 19.31) * 43758.5453;
    const jRand = jSeed - Math.floor(jSeed);
    const jitter = lap === 0 ? 0 : (isMobile ? 4 : 6) * Math.min(lap, 2);
    out.push({
      x: base.x + (jRand - 0.5) * jitter,
      y: base.y + (Math.cos(i * 3.17) * 0.5) * jitter,
      size: base.size * (lap === 0 ? 1 : 0.72),
      blueMix: base.blueMix,
      alpha: base.alpha * (lap === 0 ? 1 : 0.55),
    });
  }
  return out;
}

function buildTiles(
  img: HTMLImageElement,
  width: number,
  height: number,
  isMobile: boolean
): Tile[] {
  const portraitSize = isMobile
    ? Math.min(width * 0.94, height * 0.54)
    : Math.min(width * 0.44, height * 0.70);
  const startX = (width - portraitSize) / 2;
  const startY = isMobile ? height * 0.16 : height * 0.10;

  const step = isMobile ? 7.5 : 6.2;
  const cols = Math.max(22, Math.floor(portraitSize / step));
  const rows = Math.max(22, Math.floor(portraitSize / step));

  const off = document.createElement('canvas');
  off.width = cols;
  off.height = rows;
  const ctx = off.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];

  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  const side = Math.min(nw, nh);
  const sx = (nw - side) / 2;
  const sy = Math.max(0, (nh - side) * 0.08);
  ctx.drawImage(img, sx, sy, side, side, 0, 0, cols, rows);

  const pixels = ctx.getImageData(0, 0, cols, rows).data;
  const lumMap = new Float32Array(cols * rows);
  for (let i = 0; i < cols * rows; i++) {
    const p = i * 4;
    lumMap[i] = (0.299 * pixels[p] + 0.587 * pixels[p + 1] + 0.114 * pixels[p + 2]) / 255;
  }

  const letterPts = sampleLetterPositions(width, height, isMobile);
  const raw: Array<Omit<Tile, 'rx' | 'ry' | 'rSize' | 'rBlueMix' | 'rAlpha' | 'cx' | 'cy' | 'kickX' | 'kickY' | 'sDelay'>> = [];

  const cellW = portraitSize / cols;
  const cellH = portraitSize / rows;
  const baseSize = Math.min(cellW, cellH) * 0.84;

  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const lum = lumMap[i];

      let edge = 0;
      if (r > 0 && r < rows - 1 && c > 0 && c < cols - 1) {
        const tl = lumMap[(r - 1) * cols + (c - 1)];
        const tc = lumMap[(r - 1) * cols + c];
        const tr = lumMap[(r - 1) * cols + (c + 1)];
        const ml = lumMap[r * cols + (c - 1)];
        const mr = lumMap[r * cols + (c + 1)];
        const bl = lumMap[(r + 1) * cols + (c - 1)];
        const bc = lumMap[(r + 1) * cols + c];
        const br = lumMap[(r + 1) * cols + (c + 1)];
        const gx = -tl - 2 * ml - bl + tr + 2 * mr + br;
        const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
        edge = clamp(Math.sqrt(gx * gx + gy * gy) * 1.45, 0, 1);
      }

      const nx = (c / (cols - 1) - 0.5) * 2;
      const ny = (r / (rows - 1) - 0.45) * 2;
      const sideFade = clamp(1 - Math.max(0, Math.abs(nx) - 0.72) / 0.28, 0, 1);
      const topFade = clamp(1 - Math.max(0, -ny - 0.72) / 0.28, 0, 1);
      const botFade = clamp(1 - Math.max(0, ny - 0.52) / 0.58, 0, 1);
      const vignette = sideFade * topFade * botFade;
      if (vignette <= 0.05) continue;

      const p = i * 4;
      const red = pixels[p];
      const green = pixels[p + 1];
      const blue = pixels[p + 2];
      const isStudioBg = blue > red + 16 && blue > green + 6 && lum < 0.26 && edge < 0.14;

      const seed = Math.sin((c + 1) * 12.9898 + (r + 1) * 78.233) * 43758.5453;
      const rand = seed - Math.floor(seed);
      if (isStudioBg && rand > 0.1) continue;

      const tone = isStudioBg ? lum : clamp(Math.pow(clamp(lum, 0, 1), 0.92), 0, 1);
      const effective = clamp((isStudioBg ? lum * 0.42 : tone) * vignette, 0, 1);
      const glowLevel = clamp(effective + edge * 0.26 * vignette, 0, 1);
      if (glowLevel < 0.035 && rand > 0.12) continue;

      const tx = startX + (c + 0.5) * cellW;
      const ty = startY + (r + 0.5) * cellH;
      const blueMix = isStudioBg
        ? 0.92
        : clamp(1 - Math.pow(effective, 0.78) * 1.18 + edge * 0.22, 0.02, 0.92);
      const brightness = isStudioBg
        ? clamp(0.14 + lum * 0.4, 0.1, 0.28)
        : clamp(0.12 + glowLevel * 0.96, 0.1, 1);
      const size = Math.max(1.5, baseSize * (isStudioBg ? 0.34 : 0.38 + glowLevel * 0.64));

      const mAngle = idx * 2.3999632;
      const mRadius = Math.sqrt(idx + 1) * (isMobile ? 4.2 : 5.4);
      const mx = width * 0.5 + Math.cos(mAngle) * Math.min(mRadius, width * 0.45);
      const my = height * 0.48 + Math.sin(mAngle) * Math.min(mRadius * 0.68, height * 0.36);

      const lPt =
        letterPts.length > 0
          ? letterPts[(idx * 7 + Math.floor(rand * letterPts.length)) % letterPts.length]
          : { x: mx, y: my };

      raw.push({
        tx,
        ty,
        size,
        brightness,
        blueMix,
        lx: lPt.x,
        ly: lPt.y,
        mx,
        my,
        delay: rand * 0.26,
        swirl: (rand - 0.5) * (isMobile ? 34 : 58),
        phase: rand * Math.PI * 2,
      });
      idx++;
    }
  }

  const rackTargets = buildRackTargets(raw.length, width, height, isMobile);
  const pCenterX = width * 0.5;
  const pCenterY = startY + portraitSize * 0.45;

  return raw.map((t, i) => {
    const rt = rackTargets[i];
    const seed = Math.sin((i + 3) * 41.73) * 43758.5453;
    const rand = seed - Math.floor(seed);

    const dCenter = Math.hypot(t.tx - pCenterX, t.ty - pCenterY);
    const maxD = portraitSize * 0.65 || 1;
    const edgeOrder = clamp(1 - dCenter / maxD, 0, 1);
    const sDelay = clamp(edgeOrder * 0.22 + rand * 0.08, 0, 0.30);

    const rdx = t.tx - pCenterX;
    const rdy = t.ty - pCenterY;
    const rLen = Math.hypot(rdx, rdy) || 1;
    const kickMag = (isMobile ? 24 : 48) + rand * (isMobile ? 42 : 76);

    const lane = ((i % 7) - 3) * (isMobile ? 18 : 30);
    const cx = (t.tx + rt.x) * 0.5 + lane;
    const cy = Math.min(t.ty, rt.y) - (isMobile ? 22 : 38) + (rand - 0.5) * (isMobile ? 48 : 96);

    return {
      ...t,
      rx: rt.x,
      ry: rt.y,
      rSize: rt.size,
      rBlueMix: rt.blueMix,
      rAlpha: rt.alpha,
      cx,
      cy,
      kickX: (rdx / rLen) * kickMag,
      kickY: (rdy / rLen) * kickMag,
      sDelay,
    };
  });
}

export function OpeningSequence({
  rackReady,
  soundStatus,
  reducedMotion = false,
  onToggleSound,
  onComplete,
  onError,
}: OpeningSequenceProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const rackReadyRef = useRef(rackReady);
  const finishedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  const onErrorRef = useRef(onError);
  rackReadyRef.current = rackReady;
  onCompleteRef.current = onComplete;
  onErrorRef.current = onError;

  const [phase, setPhase] = useState<SeqPhase>('pulse');
  const [photoLoaded, setPhotoLoaded] = useState(false);

  const finish = useCallback((hadError = false) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    // Always restore scrolling immediately on finish, skip, or error
    document.body.style.overflow = '';
    soundEngine.setIntroCue(hadError ? 'loop' : 'chime');
    setPhase('done');
    if (overlayRef.current) overlayRef.current.style.opacity = '0';
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (hadError) onErrorRef.current?.();
    onCompleteRef.current();
  }, []);

  // Lock body scroll & swallow scroll/wheel/key events (except Esc & sound unlock) while the opening plays
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        finish(false);
        return;
      }
      // Any other key press unlocks blocked audio without skipping or restarting (let sound toggle button handle itself)
      if (!(event.target as Element | null)?.closest('[data-sound-toggle]')) {
        void soundEngine.unlockFromGesture();
      }
      event.stopPropagation();
    };
    const absorbScroll = (event: Event) => {
      event.preventDefault();
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('wheel', absorbScroll, { passive: false, capture: true });
    window.addEventListener('touchmove', absorbScroll, { passive: false, capture: true });

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('wheel', absorbScroll, { capture: true } as EventListenerOptions);
      window.removeEventListener('touchmove', absorbScroll, { capture: true } as EventListenerOptions);
    };
  }, [finish]);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      finish(true);
      return;
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, width < 768 ? 1.5 : 2);
    let tiles: Tile[] = [];
    let startTime = 0;
    let assembleUnlockedAt: number | null = null;
    let chimePlayed = false;

    const resize = (img?: HTMLImageElement) => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, width < 768 ? 1.5 : 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (img) tiles = buildTiles(img, width, height, width < 768);
    };

    const tick = (now: number) => {
      if (cancelled || finishedRef.current) return;
      if (startTime === 0) startTime = now;
      const elapsed = now - startTime;
      const isMobile = width < 768;
      const timeSec = now * 0.001;

      ctx.clearRect(0, 0, width, height);

      // Gate the packet-to-rack transition until 3D rack is ready (or 4s timeout already triggered 2D fallback)
      let effectiveElapsed = elapsed;
      if (elapsed >= T_HOLD_END) {
        if (assembleUnlockedAt === null) {
          if (rackReadyRef.current) {
            assembleUnlockedAt = elapsed;
          } else {
            // Stay gently holding on Rishi's living face until 3D rack signals ready
            effectiveElapsed = T_HOLD_END - 1;
          }
        }
        if (assembleUnlockedAt !== null) {
          effectiveElapsed = T_HOLD_END + (elapsed - assembleUnlockedAt);
        }
      }

      if (effectiveElapsed < T_PULSE_END) {
        // 1a. Single glowing tile pulses in the dark & begins multiplying
        soundEngine.setIntroCue('pad');
        setPhase((prev) => (prev === 'pulse' ? prev : 'pulse'));
        const p = effectiveElapsed / T_PULSE_END;
        const cx = width * 0.5;
        const cy = height * 0.48;
        const pulse = 0.72 + Math.sin(p * Math.PI * 3) * 0.28;

        const ringR = 14 + easeOutCubic(p) * (isMobile ? 100 : 155);
        ctx.strokeStyle = `rgba(92,133,255,${((1 - p) * 0.6).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.stroke();

        const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, 80 * pulse);
        halo.addColorStop(0, 'rgba(130,178,255,0.55)');
        halo.addColorStop(0.5, 'rgba(36,71,216,0.18)');
        halo.addColorStop(1, 'rgba(5,8,17,0)');
        ctx.fillStyle = halo;
        ctx.fillRect(cx - 90, cy - 90, 180, 180);

        const sz = (isMobile ? 16 : 22) * (0.85 + pulse * 0.35);
        ctx.fillStyle = '#F5F9FF';
        ctx.fillRect(cx - sz * 0.5, cy - sz * 0.5, sz, sz);
      } else if (effectiveElapsed < T_SPELL_END) {
        // 1b. Multiply outward -> snap into crisp "RISHI PORTFOLIO" tile letters
        soundEngine.setIntroCue('pad');
        setPhase((prev) => (prev === 'spell' ? prev : 'spell'));
        const p = (effectiveElapsed - T_PULSE_END) / (T_SPELL_END - T_PULSE_END);
        const cx = width * 0.5;
        const cy = height * 0.48;

        for (let i = 0; i < tiles.length; i++) {
          const t = tiles[i];
          let x: number;
          let y: number;
          if (p < 0.36) {
            const mp = easeOutCubic(clamp((p / 0.36 - (i / tiles.length) * 0.4) / 0.6, 0, 1));
            x = cx + (t.mx - cx) * mp;
            y = cy + (t.my - cy) * mp;
          } else {
            const sp = easeInOutCubic(clamp((p - 0.36) / 0.44, 0, 1));
            x = t.mx + (t.lx - t.mx) * sp;
            y = t.my + (t.ly - t.my) * sp;
          }
          const sz = Math.max(2, isMobile ? 3.5 : 4.2);
          const shimmer = 0.88 + Math.sin(timeSec * 2.4 + t.phase) * 0.12;
          const r = Math.round(252 - t.blueMix * 85);
          const g = Math.round(254 - t.blueMix * 60);
          ctx.fillStyle = `rgba(${r},${g},255,${(shimmer * 0.96).toFixed(3)})`;
          ctx.fillRect(x - sz * 0.5, y - sz * 0.5, sz, sz);
        }
      } else if (effectiveElapsed < T_FORM_END) {
        // 2a. Tiles sweep together to form Rishi's face
        soundEngine.setIntroCue('pulse');
        setPhase((prev) => (prev === 'form' ? prev : 'form'));
        const p = (effectiveElapsed - T_SPELL_END) / (T_FORM_END - T_SPELL_END);

        for (let i = 0; i < tiles.length; i++) {
          const t = tiles[i];
          const local = clamp((p - t.delay * 0.65) / (1 - t.delay * 0.65), 0, 1);
          const ep = easeInOutCubic(local);
          const arc = Math.sin(local * Math.PI) * t.swirl;
          const x = t.lx + (t.tx - t.lx) * ep + arc;
          const y = t.ly + (t.ty - t.ly) * ep - Math.abs(arc) * 0.25;
          const r = Math.round(244 - t.blueMix * 190);
          const g = Math.round(248 - t.blueMix * 140);
          const alpha = clamp(0.32 + t.brightness * 0.68, 0.16, 1);
          ctx.fillStyle = `rgba(${r},${g},255,${alpha.toFixed(3)})`;
          ctx.fillRect(x - t.size * 0.5, y - t.size * 0.5, t.size, t.size);
        }
      } else if (effectiveElapsed < T_HOLD_END) {
        // 2b. Hold Rishi's face for ~2.0 seconds with gentle shimmer & slow light sweep
        soundEngine.setIntroCue('pulse');
        setPhase((prev) => (prev === 'hold' ? prev : 'hold'));
        const hp = (effectiveElapsed - T_FORM_END) / (T_HOLD_END - T_FORM_END);
        const sweepPos = -0.25 + hp * 1.5;

        for (let i = 0; i < tiles.length; i++) {
          const t = tiles[i];
          const shimmer = 0.92 + Math.sin(timeSec * 1.8 + t.phase) * 0.08;
          const diag = (t.tx / Math.max(1, width)) * 0.72 + (t.ty / Math.max(1, height)) * 0.28;
          const sd = Math.abs(diag - sweepPos);
          const boost = sd < 0.09 ? (1 - sd / 0.09) * 0.38 : 0;
          const r = Math.min(255, Math.round(244 - t.blueMix * 190 + boost * 150));
          const g = Math.min(255, Math.round(248 - t.blueMix * 140 + boost * 130));
          const alpha = clamp(t.brightness * shimmer + boost * 0.55, 0.14, 1);
          const sz = t.size * (1 + boost * 0.2);
          ctx.fillStyle = `rgba(${r},${g},255,${alpha.toFixed(3)})`;
          ctx.fillRect(t.tx - sz * 0.5, t.ty - sz * 0.5, sz, sz);
        }
      } else if (effectiveElapsed < T_ASSEMBLE_END) {
        // 3. Tiles break apart, stream like glowing data packets, and assemble into the 4U rack!
        soundEngine.setIntroCue('rise');
        setPhase((prev) => (prev === 'assemble' ? prev : 'assemble'));
        const sp = (effectiveElapsed - T_HOLD_END) / (T_ASSEMBLE_END - T_HOLD_END);

        for (let i = 0; i < tiles.length; i++) {
          const t = tiles[i];
          const local = clamp((sp - t.sDelay) / (0.94 - t.sDelay), 0, 1);
          let x: number;
          let y: number;
          let prevX = t.tx;
          let prevY = t.ty;

          if (local <= 0) {
            x = t.tx;
            y = t.ty;
          } else if (local < 0.18) {
            const bp = easeOutCubic(local / 0.18);
            x = t.tx + t.kickX * bp;
            y = t.ty + t.kickY * bp;
            prevX = t.tx + t.kickX * Math.max(0, bp - 0.25);
            prevY = t.ty + t.kickY * Math.max(0, bp - 0.25);
          } else {
            const mp = easeInOutCubic((local - 0.18) / 0.82);
            const sx = t.tx + t.kickX;
            const sy = t.ty + t.kickY;
            x = quadBezier(sx, t.cx, t.rx, mp);
            y = quadBezier(sy, t.cy, t.ry, mp);
            const trail = Math.max(0, mp - 0.09);
            prevX = quadBezier(sx, t.cx, t.rx, trail);
            prevY = quadBezier(sy, t.cy, t.ry, trail);
          }

          const settle = clamp((local - 0.5) / 0.5, 0, 1);
          const energy = Math.sin(clamp((local - 0.12) / 0.78, 0, 1) * Math.PI);
          const bm = t.blueMix * (1 - settle) + t.rBlueMix * settle;
          const sz = t.size * (1 - settle) + t.rSize * settle;
          const r = Math.min(255, Math.round(244 - bm * 190 + energy * 45));
          const g = Math.min(255, Math.round(248 - bm * 140 + energy * 60));
          const alpha = clamp(t.brightness * (1 - settle) + t.rAlpha * settle + energy * 0.22, 0.1, 1);

          if (energy > 0.16 && i % (isMobile ? 3 : 2) === 0) {
            ctx.strokeStyle = `rgba(${r},${g},255,${(energy * 0.36).toFixed(3)})`;
            ctx.lineWidth = Math.max(1, sz * 0.52);
            ctx.beginPath();
            ctx.moveTo(prevX, prevY);
            ctx.lineTo(x, y);
            ctx.stroke();
          }

          const ps = sz * (1 + energy * 0.25);
          ctx.fillStyle = `rgba(${r},${g},255,${alpha.toFixed(3)})`;
          ctx.fillRect(x - ps * 0.5, y - ps * 0.5, ps, ps);
        }
      } else if (effectiveElapsed < T_REVEAL_END) {
        // 4. Crossfade cleanly out to reveal the real interactive 3D server rack!
        if (!chimePlayed) {
          chimePlayed = true;
          soundEngine.setIntroCue('chime');
        }
        setPhase((prev) => (prev === 'reveal' ? prev : 'reveal'));
        const rp = (effectiveElapsed - T_ASSEMBLE_END) / (T_REVEAL_END - T_ASSEMBLE_END);
        if (overlayRef.current) {
          overlayRef.current.style.opacity = (1 - easeInOutCubic(rp)).toFixed(3);
        }

        for (let i = 0; i < tiles.length; i++) {
          const t = tiles[i];
          const r = Math.round(244 - t.rBlueMix * 190);
          const g = Math.round(248 - t.rBlueMix * 140);
          ctx.fillStyle = `rgba(${r},${g},255,${(t.rAlpha * (1 - rp)).toFixed(3)})`;
          ctx.fillRect(t.rx - t.rSize * 0.5, t.ry - t.rSize * 0.5, t.rSize, t.rSize);
        }
      } else {
        finish(false);
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';

    let loadedImg: HTMLImageElement | undefined;
    const onResize = () => resize(loadedImg);
    window.addEventListener('resize', onResize);

    // If portrait image takes > 4s on a very slow connection, skip straight to the rack so visitors never wait on a blank screen
    const photoTimeout = window.setTimeout(() => {
      if (!loadedImg && !cancelled) finish(true);
    }, 4000);

    img.onload = () => {
      if (cancelled) return;
      window.clearTimeout(photoTimeout);
      loadedImg = img;
      setPhotoLoaded(true);
      resize(img);
      rafRef.current = requestAnimationFrame(tick);
    };

    img.onerror = () => {
      if (cancelled) return;
      window.clearTimeout(photoTimeout);
      finish(true);
    };

    img.src = PORTRAIT_SRC;

    return () => {
      cancelled = true;
      window.clearTimeout(photoTimeout);
      window.removeEventListener('resize', onResize);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [finish]);

  const showFaceCaption = photoLoaded && (phase === 'form' || phase === 'hold');
  const soundOn = soundStatus === 'on';
  const soundPending = soundStatus === 'pending';
  const soundBlocked = soundStatus === 'blocked';
  const soundLabel = soundOn
    ? 'Sound on'
    : soundBlocked
      ? 'Tap for sound'
      : soundPending
        ? 'Sound'
        : 'Sound off';

  return (
    <div
      ref={overlayRef}
      id="opening-sequence"
      data-phase={phase}
      role="dialog"
      aria-modal="true"
      aria-label="Rishi Raj portfolio opening animation"
      style={{ opacity: 1 }}
      onClick={() => {
        // Clicking/tapping anywhere else during the intro ONLY starts blocked sound (never skips!)
        if (soundStatus === 'blocked') {
          void soundEngine.unlockFromGesture();
        }
      }}
      className={cn(
        'fixed inset-0 z-50 flex flex-col items-center justify-end overflow-hidden bg-[#050811] text-[#F3F6FB] select-none',
        phase === 'reveal' && 'pointer-events-none'
      )}
    >
      {/* GPU-composited soft blue rim light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 56% 52% at 50% 38%, rgba(66,118,255,0.28) 0%, rgba(36,71,216,0.14) 38%, rgba(5,8,17,0) 74%)',
        }}
      />

      {/* Full-screen tile & packet-stream canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Subtle cinematic vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 76% 70% at 50% 44%, rgba(5,8,17,0) 44%, rgba(2,4,10,0.62) 100%)',
        }}
      />

      {/* Only two interactive controls: Sound toggle & small Skip button */}
      <div className="fixed right-4 top-4 z-50 flex items-center gap-2 sm:right-7 sm:top-6">
        <button
          type="button"
          data-sound-toggle="true"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSound();
          }}
          aria-pressed={soundOn}
          aria-label={soundLabel}
          tabIndex={soundPending ? -1 : undefined}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold backdrop-blur-md transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7AA2FF]',
            soundPending && 'invisible pointer-events-none',
            soundBlocked &&
              'border-[#9EB7FF] bg-[#2447D8] text-white shadow-[0_0_24px_rgba(92,133,255,0.58)] hover:bg-[#1C38B2]',
            soundBlocked && !reducedMotion && 'sound-tap-pulse',
            soundOn &&
              'border-[#5C85FF]/80 bg-[#2447D8]/80 text-white hover:bg-[#2447D8]',
            !soundOn &&
              !soundBlocked &&
              !soundPending &&
              'border-[#C9D6F2]/25 bg-[#050811]/75 text-[#C9D6F2] hover:border-[#5C85FF] hover:text-white'
          )}
        >
          {soundOn ? (
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{soundLabel}</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            finish(false);
          }}
          autoFocus
          className="rounded-full border border-[#C9D6F2]/30 bg-[#050811]/75 px-3 py-1.5 text-xs font-semibold text-[#F3F6FB] backdrop-blur-md transition-colors hover:border-[#5C85FF] hover:bg-[#2447D8] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7AA2FF]"
        >
          Skip
        </button>
      </div>

      {/* Instant real HTML identity shown immediately on slow networks so the screen is never blank */}
      {!photoLoaded && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">
          <p className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Rishi Raj
          </p>
          <p className="mt-2 text-xs font-semibold tracking-[0.18em] text-[#9EB7FF] uppercase">
            DevOps &amp; Backend Engineering
          </p>
          <p className="mt-5 text-xs font-medium tracking-wider text-[#C9D6F2]/60 uppercase">
            Loading portfolio…
          </p>
        </div>
      )}

      {/* Subtle caption during face hold */}
      <div
        className={cn(
          'relative z-10 mb-12 text-center transition-opacity duration-500 sm:mb-14',
          showFaceCaption ? 'opacity-100' : 'opacity-0'
        )}
      >
        <p className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Rishi Raj
        </p>
        <p className="mt-1 text-xs font-semibold tracking-[0.16em] text-[#9EB7FF] uppercase">
          DevOps &amp; Backend Engineering
        </p>
      </div>
    </div>
  );
}
