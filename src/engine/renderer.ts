/*
 * File: src/engine/renderer.ts
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: High-DPI 60fps Canvas 2D rendering engine for all 6 kinetic poster modes
 *              (Wave Stack, Cylinder 3D, Liquid Ribbon, Swiss Grid, Radial Orbit, Kinetic Glitch),
 *              including tracked typography drawing, architectural Swiss guides, and editorial frame chrome.
 */

import {
  KINETIC_ENGINES,
  type AudioMetrics,
  type StudioConfig,
} from '../types/studio';
import {
  applyAudioModulation,
  buildCanvasFont,
  clamp,
  computeTypographyLayout,
  deterministicSignedNoise,
  evaluateCubicBezier,
  evaluateRadialOrbitGlyph,
  evaluateWaveDisplacement,
  normalizeHeadlineLines,
  projectCylinderRows,
} from './math';

export const ZERO_AUDIO: AudioMetrics = {
  level: 0,
  bass: 0,
  mid: 0,
  peak: 0,
};

/**
 * Converts a 6-digit hex color string into an rgba() CSS string with custom alpha.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) {
    return `rgba(255, 255, 255, ${clamp(alpha, 0, 1)})`;
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

/**
 * Measures the total rendered width of a string with custom tracking (letter-spacing in px).
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
function measureTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  trackingPx: number
): number {
  if (!text) return 0;
  if (Math.abs(trackingPx) < 0.05) {
    return ctx.measureText(text).width;
  }
  let total = 0;
  const chars = Array.from(text);
  for (let i = 0; i < chars.length; i++) {
    total += ctx.measureText(chars[i]).width;
    if (i < chars.length - 1) {
      total += trackingPx;
    }
  }
  return total;
}

/**
 * Draws text centered horizontally around x with exact cross-browser tracking control.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  trackingPx: number,
  mode: 'fill' | 'stroke' = 'fill'
): void {
  if (!text) return;
  if (Math.abs(trackingPx) < 0.05) {
    ctx.textAlign = 'center';
    if (mode === 'stroke') {
      ctx.strokeText(text, x, y);
    } else {
      ctx.fillText(text, x, y);
    }
    return;
  }

  const chars = Array.from(text);
  const totalWidth = measureTrackedText(ctx, text, trackingPx);
  let cursorX = x - totalWidth / 2;
  ctx.textAlign = 'left';

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (mode === 'stroke') {
      ctx.strokeText(ch, cursorX, y);
    } else {
      ctx.fillText(ch, cursorX, y);
    }
    cursorX += ctx.measureText(ch).width + trackingPx;
  }
  ctx.textAlign = 'center';
}

/**
 * Draws subtle Swiss editorial architectural grid lines and corner registration marks.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
function drawArchitecturalGuides(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: StudioConfig
): void {
  const pad = Math.min(width, height) * 0.055;
  ctx.save();
  ctx.strokeStyle = hexToRgba(config.ink, 0.11);
  ctx.lineWidth = Math.max(1, width * 0.0011);

  // Outer editorial frame border
  ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

  // 4x4 Swiss modular architectural guide hairlines
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;
  ctx.strokeStyle = hexToRgba(config.ink, 0.06);
  for (let i = 1; i < 4; i++) {
    const gx = pad + (innerW * i) / 4;
    const gy = pad + (innerH * i) / 4;
    ctx.beginPath();
    ctx.moveTo(gx, pad);
    ctx.lineTo(gx, height - pad);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(pad, gy);
    ctx.lineTo(width - pad, gy);
    ctx.stroke();
  }

  // Crisp corner registration crosshairs
  const cross = Math.max(6, Math.min(width, height) * 0.012);
  ctx.strokeStyle = hexToRgba(config.accent, 0.72);
  ctx.lineWidth = Math.max(1.2, width * 0.0014);
  const corners = [
    [pad, pad],
    [width - pad, pad],
    [pad, height - pad],
    [width - pad, height - pad],
  ];
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx - cross, cy);
    ctx.lineTo(cx + cross, cy);
    ctx.moveTo(cx, cy - cross);
    ctx.lineTo(cx, cy + cross);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws Swiss editorial poster header, subtitle, accent stamp pill, and live telemetry readout.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
function drawEditorialChrome(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: StudioConfig,
  timeSec: number,
  pulseBoost: number
): void {
  const minDim = Math.min(width, height);
  const pad = minDim * 0.055;
  const metaSize = clamp(minDim * 0.0185, 9, 34);
  const engineMeta = KINETIC_ENGINES.find((e) => e.id === config.engine);

  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.font = `500 ${metaSize.toFixed(1)}px 'JetBrains Mono', monospace`;

  // Top header row: subtitle on left, engine badge & loop clock on right
  const topY = pad * 0.52;
  ctx.fillStyle = hexToRgba(config.ink, 0.78);
  ctx.textAlign = 'left';
  if (config.subtitle.trim()) {
    ctx.fillText(config.subtitle.trim().toUpperCase(), pad, topY);
  }

  const timeLabel = `${engineMeta?.badge ?? '01'} / ${timeSec.toFixed(2)}S`;
  ctx.textAlign = 'right';
  ctx.fillStyle = hexToRgba(config.ink, 0.65);
  ctx.fillText(timeLabel, width - pad, topY);

  // Bottom editorial row: stamp pill in accent color + audio/grid indicator
  const botY = height - pad * 0.52;
  if (config.stamp.trim()) {
    const stampText = config.stamp.trim().toUpperCase();
    const pillPadX = metaSize * 0.7;
    const pillH = metaSize * 1.65;
    const textW = ctx.measureText(stampText).width;
    const pillW = textW + pillPadX * 2;
    const pillR = pillH / 2;

    ctx.fillStyle = config.accent;
    ctx.beginPath();
    ctx.roundRect(pad, botY - pillH / 2, pillW, pillH, pillR);
    ctx.fill();

    // Pick crisp foreground contrast inside the stamp pill
    ctx.fillStyle = config.paletteId === 'bauhaus-red' ? '#f7f4ec' : config.background;
    ctx.textAlign = 'left';
    ctx.fillText(stampText, pad + pillPadX, botY + metaSize * 0.04);
  }

  // Right bottom telemetry pulse bar
  const barCount = 8;
  const barW = Math.max(2, minDim * 0.004);
  const barGap = barW * 1.4;
  const totalBarsW = barCount * barW + (barCount - 1) * barGap;
  const startX = width - pad - totalBarsW;
  for (let i = 0; i < barCount; i++) {
    const wave = (Math.sin(timeSec * 3.5 + i * 0.7) + 1) * 0.5;
    const level = clamp(0.25 + wave * 0.55 + pulseBoost * 0.4, 0.18, 1);
    const h = metaSize * 1.3 * level;
    ctx.fillStyle = i % 3 === 0 ? config.accent : hexToRgba(config.ink, 0.55);
    ctx.fillRect(startX + i * (barW + barGap), botY - h / 2, barW, h);
  }

  ctx.restore();
}

/**
 * Engine 1: Wave Stack
 * Renders stacked multi-line typography with harmonic sine wave displacement, shear,
 * and alternating weight oscillation across rows.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
function renderWaveStack(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: StudioConfig,
  timeSec: number,
  effectiveAmplitude: number,
  effectiveScale: number
): void {
  const layout = computeTypographyLayout(
    config.headline,
    width,
    height,
    effectiveScale,
    config.lineHeight,
    config.tracking,
    config.uppercase
  );

  // Build at least 7 visual rows by tiling headline lines vertically for rich poster density
  const targetRows = Math.max(7, layout.lines.length * 2 + 1);
  const rows: string[] = [];
  for (let i = 0; i < targetRows; i++) {
    rows.push(layout.lines[i % layout.lines.length]);
  }

  const rowSpacing = clamp(
    (height * 0.72) / targetRows,
    layout.fontSize * 0.62,
    layout.lineAdvance * 1.15
  );
  const totalStackH = (targetRows - 1) * rowSpacing;
  const centerX = width / 2;
  const centerY = height / 2;
  const tiltRad = (config.perspectiveTilt * Math.PI) / 180;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(tiltRad * 0.25);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  for (let r = 0; r < targetRows; r++) {
    const lineText = rows[r];
    const baseY = -totalStackH / 2 + r * rowSpacing;
    const wave = evaluateWaveDisplacement(
      r,
      targetRows,
      timeSec,
      config.speed,
      effectiveAmplitude,
      config.frequency,
      config.weight,
      width
    );

    const distFromCenter = Math.abs(r - (targetRows - 1) / 2) / Math.max(1, (targetRows - 1) / 2);
    const isHeroRow = r === Math.floor(targetRows / 2);
    const isOutlineRow = !isHeroRow && r % 3 === 0;

    ctx.save();
    ctx.translate(wave.offsetX, baseY + wave.offsetY);
    ctx.transform(1, 0, wave.skewX, 1, 0, 0);

    const rowFontSize = layout.fontSize * (isHeroRow ? 1.08 : 0.94 - distFromCenter * 0.12);
    ctx.font = buildCanvasFont(wave.oscillatedWeight, rowFontSize, config.fontFamily, config.italic);

    if (isHeroRow) {
      ctx.fillStyle = config.accent;
      drawTrackedText(ctx, lineText, 0, 0, layout.trackingPx, 'fill');
    } else if (isOutlineRow) {
      ctx.strokeStyle = hexToRgba(config.ink, 0.78 - distFromCenter * 0.25);
      ctx.lineWidth = Math.max(1.2, rowFontSize * 0.024);
      drawTrackedText(ctx, lineText, 0, 0, layout.trackingPx, 'stroke');
    } else {
      ctx.fillStyle = hexToRgba(config.ink, 0.95 - distFromCenter * 0.35);
      drawTrackedText(ctx, lineText, 0, 0, layout.trackingPx, 'fill');
    }

    ctx.restore();
  }

  ctx.restore();
}

/**
 * Engine 2: Cylinder 3D
 * Projects stacked typographic bands onto a rotating 3D vertical drum with true perspective
 * foreshortening, painter's algorithm z-sorting, and back-face depth shading.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
function renderCylinder3D(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: StudioConfig,
  timeSec: number,
  effectiveAmplitude: number,
  effectiveScale: number
): void {
  const layout = computeTypographyLayout(
    config.headline,
    width,
    height,
    effectiveScale * 0.92,
    config.lineHeight,
    config.tracking,
    config.uppercase
  );

  const rowCount = 12;
  const radiusPx = Math.min(width, height) * 0.32 * clamp(config.lineHeight, 0.8, 1.35);
  const projections = projectCylinderRows(
    rowCount,
    timeSec,
    config.speed,
    radiusPx,
    config.perspectiveTilt,
    effectiveAmplitude
  );

  const centerX = width / 2;
  const centerY = height / 2;
  const tiltRad = (config.perspectiveTilt * Math.PI) / 180;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(tiltRad * 0.38);

  // Subtle architectural drum contour rings
  ctx.strokeStyle = hexToRgba(config.ink, 0.14);
  ctx.lineWidth = Math.max(1, width * 0.0014);
  ctx.beginPath();
  ctx.ellipse(0, -radiusPx * 0.96, width * 0.36, radiusPx * 0.14, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, radiusPx * 0.96, width * 0.36, radiusPx * 0.14, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  for (const proj of projections) {
    const lineText = layout.lines[proj.rowIndex % layout.lines.length];
    const isAccentBand = proj.rowIndex % layout.lines.length === 0 && proj.isFrontFace;

    ctx.save();
    ctx.translate(proj.projectedXOffset, proj.projectedY);
    ctx.scale(proj.scaleX, proj.scaleY);

    ctx.font = buildCanvasFont(
      config.weight,
      layout.fontSize,
      config.fontFamily,
      config.italic
    );

    if (proj.isFrontFace) {
      ctx.fillStyle = isAccentBand
        ? hexToRgba(config.accent, proj.alpha)
        : hexToRgba(config.ink, proj.alpha);
      drawTrackedText(ctx, lineText, 0, 0, layout.trackingPx, 'fill');
    } else {
      // Back-face rows render inverted horizontally with shaded wireframe stroke for 3D clarity
      ctx.scale(1, -1);
      ctx.strokeStyle = hexToRgba(config.ink, proj.alpha * 1.4);
      ctx.lineWidth = Math.max(1.2, layout.fontSize * 0.022);
      drawTrackedText(ctx, lineText, 0, 0, layout.trackingPx, 'stroke');
    }

    ctx.restore();
  }

  ctx.restore();
}

/**
 * Engine 3: Liquid Ribbon
 * Flows continuous marquee typography along undulating cubic Bezier curves with smooth
 * per-glyph tangent alignment and ribbon band strokes.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
function renderLiquidRibbon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: StudioConfig,
  timeSec: number,
  effectiveAmplitude: number,
  effectiveScale: number
): void {
  const lines = normalizeHeadlineLines(config.headline, config.uppercase);
  const marqueePhrase = `${lines.join('  /  ')}  *  `;
  const minDim = Math.min(width, height);
  const ribbonCount = 5;
  const fontSize = clamp(minDim * 0.088 * effectiveScale, 18, minDim * 0.22);
  const ribbonSpacing = (height * 0.68) / Math.max(1, ribbonCount - 1);
  const startY = height * 0.16;
  const tiltRad = (config.perspectiveTilt * Math.PI) / 180;
  const waveAmp = minDim * 0.14 * effectiveAmplitude;

  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate(tiltRad * 0.35);
  ctx.translate(-width / 2, -height / 2);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  const chars = Array.from(marqueePhrase);
  const glyphCountPerRibbon = Math.max(22, Math.round(32 / clamp(effectiveScale, 0.55, 1.8)));

  for (let r = 0; r < ribbonCount; r++) {
    const baseY = startY + r * ribbonSpacing;
    const dir = r % 2 === 0 ? 1 : -1;
    const phase = timeSec * config.speed * 1.65 * dir + r * config.frequency * 0.9;

    const p0 = { x: -width * 0.14, y: baseY + Math.sin(phase) * waveAmp * 0.7 };
    const p1 = {
      x: width * 0.26,
      y: baseY - Math.cos(phase * 1.15) * waveAmp * 1.25,
    };
    const p2 = {
      x: width * 0.74,
      y: baseY + Math.sin(phase * 0.95 + 1.2) * waveAmp * 1.25,
    };
    const p3 = { x: width * 1.14, y: baseY - Math.cos(phase + 0.6) * waveAmp * 0.7 };

    const isHeroRibbon = r === Math.floor(ribbonCount / 2);

    // Draw flowing architectural ribbon stroke behind typography
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
    ctx.lineWidth = fontSize * 1.38;
    ctx.strokeStyle = isHeroRibbon
      ? hexToRgba(config.accent, 0.92)
      : hexToRgba(config.ink, 0.08 + (r % 2) * 0.04);
    ctx.stroke();

    // Fine top & bottom edge rules on non-hero ribbons
    if (!isHeroRibbon) {
      ctx.lineWidth = Math.max(1, minDim * 0.0016);
      ctx.strokeStyle = hexToRgba(config.ink, 0.26);
      ctx.stroke();
    }
    ctx.restore();

    // Place marquee glyphs along the Bezier path aligned to its tangent
    ctx.font = buildCanvasFont(
      config.weight,
      fontSize * (isHeroRibbon ? 1.04 : 0.9),
      config.fontFamily,
      config.italic
    );
    const crawlOffset = ((timeSec * config.speed * 0.16 * dir) % 1 + 1) % 1;

    for (let g = 0; g < glyphCountPerRibbon; g++) {
      const u = (g / glyphCountPerRibbon + crawlOffset) % 1;
      const pt = evaluateCubicBezier(p0, p1, p2, p3, u);
      const ch = chars[g % chars.length];

      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.angleRad);
      ctx.fillStyle = isHeroRibbon
        ? config.paletteId === 'bauhaus-red'
          ? '#f7f4ec'
          : config.background
        : hexToRgba(config.ink, 0.92);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    }
  }

  ctx.restore();
}

/**
 * Engine 4: Swiss Grid
 * Arranges headline glyphs inside a strict architectural Swiss modular grid with staggered
 * wave scale, opacity pulses, cell inversions, and coordinate indices.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
function renderSwissGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: StudioConfig,
  timeSec: number,
  effectiveAmplitude: number,
  effectiveScale: number
): void {
  const lines = normalizeHeadlineLines(config.headline, config.uppercase);
  const compactChars = Array.from(lines.join('').replace(/\s+/g, ''));
  const safeChars = compactChars.length > 0 ? compactChars : ['K', 'I', 'N', 'E', 'T', 'I', 'C'];

  const minDim = Math.min(width, height);
  const pad = minDim * 0.095;
  const gridW = width - pad * 2;
  const gridH = height - pad * 2;
  const cols = width > height ? 6 : 4;
  const rows = height > width ? 6 : 4;
  const cellW = gridW / cols;
  const cellH = gridH / rows;
  const cellMin = Math.min(cellW, cellH);

  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  let charIdx = 0;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const cx = pad + col * cellW + cellW / 2;
      const cy = pad + row * cellH + cellH / 2;
      const cellX = pad + col * cellW;
      const cellY = pad + row * cellH;

      const phase =
        timeSec * config.speed * 2.4 -
        (col * 0.55 + row * 0.72) * config.frequency;
      const pulse = (Math.sin(phase) + 1) * 0.5; // 0..1
      const isInverted = pulse > 0.78;

      // Cell frame & occasional kinetic accent fill
      ctx.save();
      if (isInverted) {
        ctx.fillStyle = config.accent;
        ctx.fillRect(cellX + 2, cellY + 2, cellW - 4, cellH - 4);
      } else {
        ctx.strokeStyle = hexToRgba(config.ink, 0.2);
        ctx.lineWidth = Math.max(1, minDim * 0.0015);
        ctx.strokeRect(cellX, cellY, cellW, cellH);
      }

      // Micro Swiss cell index in upper-left corner
      const idxSize = clamp(cellMin * 0.095, 7, 16);
      ctx.font = `500 ${idxSize.toFixed(1)}px 'JetBrains Mono', monospace`;
      ctx.textAlign = 'left';
      ctx.fillStyle = isInverted
        ? hexToRgba(config.paletteId === 'bauhaus-red' ? '#f7f4ec' : config.background, 0.75)
        : hexToRgba(config.ink, 0.42);
      const cellNumber = String(row * cols + col + 1).padStart(2, '0');
      ctx.fillText(cellNumber, cellX + cellMin * 0.08, cellY + cellMin * 0.13);

      // Kinetic glyph centered inside cell
      const glyph = safeChars[charIdx % safeChars.length];
      charIdx++;

      const glyphScale =
        (0.62 + pulse * 0.46 * clamp(effectiveAmplitude, 0.25, 1.8)) *
        clamp(effectiveScale, 0.5, 1.5);
      const glyphFontSize = clamp(cellMin * 0.62 * glyphScale, 14, cellMin * 0.92);
      const tiltRad =
        ((config.perspectiveTilt * Math.PI) / 180) *
        Math.sin(phase) *
        0.35;

      ctx.translate(cx, cy + cellMin * 0.04);
      ctx.rotate(tiltRad);
      ctx.textAlign = 'center';
      ctx.font = buildCanvasFont(config.weight, glyphFontSize, config.fontFamily, config.italic);
      ctx.fillStyle = isInverted
        ? config.paletteId === 'bauhaus-red'
          ? '#f7f4ec'
          : config.background
        : hexToRgba(config.ink, 0.32 + pulse * 0.68);
      ctx.fillText(glyph, 0, 0);
      ctx.restore();
    }
  }

  ctx.restore();
}

/**
 * Engine 5: Radial Orbit
 * Concentric counter-rotating typographic rings with tangential character placement,
 * orbital telemetry tracks, and a focal center emblem stamp.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
function renderRadialOrbit(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: StudioConfig,
  timeSec: number,
  effectiveAmplitude: number,
  effectiveScale: number
): void {
  const lines = normalizeHeadlineLines(config.headline, config.uppercase);
  const phrase = `${lines.join('  *  ')}  *  `;
  const minDim = Math.min(width, height);
  const centerX = width / 2;
  const centerY = height / 2;
  const tiltNorm = clamp(config.perspectiveTilt / 45, -1, 1);

  const ringCount = 4;
  const maxRadius = minDim * 0.41 * clamp(effectiveScale, 0.65, 1.2);
  const minRadius = minDim * 0.15 * clamp(effectiveScale, 0.65, 1.2);

  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  // Render concentric orbital tracks and rotating typography rings
  for (let ring = 0; ring < ringCount; ring++) {
    const frac = ringCount > 1 ? ring / (ringCount - 1) : 1;
    const breathe =
      Math.sin(timeSec * config.speed * 1.8 + ring * config.frequency) *
      minDim *
      0.015 *
      effectiveAmplitude;
    const radius = minRadius + frac * (maxRadius - minRadius) + breathe;
    const squashY = clamp(1 - Math.abs(tiltNorm) * 0.35, 0.55, 1);
    const dir = ring % 2 === 0 ? 1 : -1;
    const rotationRad = timeSec * config.speed * (0.42 + (1 - frac) * 0.35) * dir;
    const isAccentRing = ring === ringCount - 2;

    // Subtle concentric ellipse guide
    ctx.save();
    ctx.strokeStyle = isAccentRing
      ? hexToRgba(config.accent, 0.45)
      : hexToRgba(config.ink, 0.16);
    ctx.lineWidth = Math.max(1, minDim * 0.0014);
    ctx.setLineDash(ring % 2 === 0 ? [4, 6] : []);
    ctx.beginPath();
    ctx.ellipse(centerX, centerY, radius, radius * squashY, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Repeat phrase around full circumference based on ring size
    const repeats = ring < 1 ? 1 : ring < 3 ? 2 : 3;
    const ringChars = Array.from(phrase.repeat(repeats));
    const fontSize = clamp(
      minDim * (0.042 + frac * 0.022) * clamp(effectiveScale, 0.6, 1.4),
      11,
      minDim * 0.11
    );

    ctx.font = buildCanvasFont(config.weight, fontSize, config.fontFamily, config.italic);
    ctx.fillStyle = isAccentRing ? config.accent : hexToRgba(config.ink, 0.72 + frac * 0.28);

    for (let i = 0; i < ringChars.length; i++) {
      const ch = ringChars[i];
      if (ch === ' ') continue;
      const placement = evaluateRadialOrbitGlyph(
        centerX,
        centerY,
        radius,
        i,
        ringChars.length,
        rotationRad,
        tiltNorm
      );

      ctx.save();
      ctx.translate(placement.x, placement.y);
      ctx.rotate(placement.tangentRad);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    }
  }

  // Focal center stamp medallion
  const coreRadius = minRadius * 0.56;
  ctx.save();
  ctx.fillStyle = config.accent;
  ctx.beginPath();
  ctx.arc(centerX, centerY, coreRadius, 0, Math.PI * 2);
  ctx.fill();

  const coreLabel = (lines[0] || 'TYPE').slice(0, 4);
  const coreFontSize = clamp(coreRadius * 0.62, 12, minDim * 0.085);
  ctx.font = buildCanvasFont(800, coreFontSize, config.fontFamily, config.italic);
  ctx.fillStyle = config.paletteId === 'bauhaus-red' ? '#f7f4ec' : config.background;
  ctx.fillText(coreLabel, centerX, centerY);
  ctx.restore();

  ctx.restore();
}

/**
 * Engine 6: Kinetic Glitch
 * Renders bold stacked typography through RGB chromatic channel offsets and quantized
 * horizontal kinetic scanline slices with deterministic glitch bursts.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
function renderKineticGlitch(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: StudioConfig,
  timeSec: number,
  effectiveAmplitude: number,
  effectiveScale: number
): void {
  const layout = computeTypographyLayout(
    config.headline,
    width,
    height,
    effectiveScale * 1.12,
    config.lineHeight,
    config.tracking,
    config.uppercase
  );

  const centerX = width / 2;
  const centerY = height / 2;
  const sliceCount = 22;
  const sliceH = height / sliceCount;
  const timeBucket = Math.floor(timeSec * config.speed * 14);
  const rgbShiftBase = width * 0.014 * effectiveAmplitude;
  const tiltRad = (config.perspectiveTilt * Math.PI) / 180;

  const drawHeadlineBlock = (offsetX: number, offsetY: number, color: string) => {
    ctx.save();
    ctx.translate(centerX + offsetX, centerY + offsetY);
    ctx.rotate(tiltRad * 0.18);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.font = buildCanvasFont(config.weight, layout.fontSize, config.fontFamily, config.italic);

    const startY = -((layout.lines.length - 1) * layout.lineAdvance) / 2;
    for (let i = 0; i < layout.lines.length; i++) {
      drawTrackedText(ctx, layout.lines[i], 0, startY + i * layout.lineAdvance, layout.trackingPx);
    }
    ctx.restore();
  };

  // Render poster through horizontal scanline kinetic slices
  for (let s = 0; s < sliceCount; s++) {
    const sy = s * sliceH;
    const noise = deterministicSignedNoise(s * 17.3 + timeBucket * 3.1);
    const wave = Math.sin(timeSec * config.speed * 4.5 + s * config.frequency * 0.55);
    const burst = Math.abs(noise) > 0.62 ? noise * width * 0.065 * effectiveAmplitude : 0;
    const sliceOffsetX = wave * width * 0.018 * effectiveAmplitude + burst;
    const chromaBoost = 1 + Math.abs(noise) * 1.4;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, sy, width, sliceH + 1);
    ctx.clip();

    // Red chromatic split channel
    drawHeadlineBlock(
      sliceOffsetX - rgbShiftBase * chromaBoost,
      -rgbShiftBase * 0.25,
      'rgba(255, 45, 95, 0.82)'
    );

    // Cyan chromatic split channel
    drawHeadlineBlock(
      sliceOffsetX + rgbShiftBase * chromaBoost,
      rgbShiftBase * 0.25,
      'rgba(0, 240, 210, 0.82)'
    );

    // Primary crisp ink core
    drawHeadlineBlock(sliceOffsetX, 0, config.ink);

    // Occasional horizontal glitch accent bar inside active burst slices
    if (Math.abs(noise) > 0.78) {
      ctx.fillStyle = hexToRgba(config.accent, 0.32);
      ctx.fillRect(0, sy + sliceH * 0.35, width, Math.max(2, sliceH * 0.18));
    }

    ctx.restore();
  }

  // Subtle CRT scanline texture overlay
  ctx.save();
  ctx.fillStyle = hexToRgba(config.ink, 0.045);
  const scanStep = Math.max(4, Math.round(height / 140));
  for (let y = 0; y < height; y += scanStep) {
    ctx.fillRect(0, y, width, 1);
  }
  ctx.restore();
}

/**
 * Main render entry point for Kinetic Type Studio. Draws background, optional Swiss grid guides,
 * the active kinetic poster engine, and optional editorial chrome onto any Canvas 2D context.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function renderKineticPoster(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: StudioConfig,
  timeSec: number,
  audio: AudioMetrics = ZERO_AUDIO
): void {
  const { effectiveAmplitude, effectiveScale, pulseBoost } = applyAudioModulation(
    config.amplitude,
    config.scale,
    audio,
    config.audioSensitivity
  );

  // Fill background canvas
  ctx.save();
  ctx.fillStyle = config.background;
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient radial vignette for museum print depth
  const grad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.45,
    Math.min(width, height) * 0.1,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.78
  );
  grad.addColorStop(0, hexToRgba(config.accent, 0.05 + pulseBoost * 0.06));
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.14)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  if (config.showGridGuides) {
    drawArchitecturalGuides(ctx, width, height, config);
  }

  // Dispatch to selected kinetic typography engine
  switch (config.engine) {
    case 'wave-stack':
      renderWaveStack(ctx, width, height, config, timeSec, effectiveAmplitude, effectiveScale);
      break;
    case 'cylinder-3d':
      renderCylinder3D(ctx, width, height, config, timeSec, effectiveAmplitude, effectiveScale);
      break;
    case 'liquid-ribbon':
      renderLiquidRibbon(ctx, width, height, config, timeSec, effectiveAmplitude, effectiveScale);
      break;
    case 'swiss-grid':
      renderSwissGrid(ctx, width, height, config, timeSec, effectiveAmplitude, effectiveScale);
      break;
    case 'radial-orbit':
      renderRadialOrbit(ctx, width, height, config, timeSec, effectiveAmplitude, effectiveScale);
      break;
    case 'kinetic-glitch':
      renderKineticGlitch(ctx, width, height, config, timeSec, effectiveAmplitude, effectiveScale);
      break;
  }

  if (config.showFrameChrome) {
    drawEditorialChrome(ctx, width, height, config, timeSec, pulseBoost);
  }

  ctx.restore();
}
