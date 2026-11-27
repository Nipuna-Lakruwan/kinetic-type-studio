/*
 * File: src/engine/math.ts
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: Pure deterministic mathematics for Kinetic Type Studio. Computes poster export
 *              dimensions from aspect ratios, typography line layout metrics, Wave Stack sine
 *              displacement & weight oscillation, 3D Cylinder perspective projections with
 *              painter's order depth sorting, cubic Bezier Liquid Ribbon tangents, Radial Orbit
 *              polar placements, and audio-reactive amplitude/scale modulation.
 */

import {
  ASPECT_RATIOS,
  FONT_OPTIONS,
  type AspectRatioId,
  type AudioMetrics,
  type ExportScale,
  type FontFamilyId,
} from '../types/studio';

export interface PosterDimensions {
  width: number;
  height: number;
  aspect: number;
}

export interface TypographyLayout {
  lines: string[];
  fontSize: number;
  lineAdvance: number;
  blockHeight: number;
  trackingPx: number;
}

export interface WaveDisplacement {
  offsetX: number;
  offsetY: number;
  skewX: number;
  oscillatedWeight: number;
  accentMix: number;
}

export interface CylinderRowProjection {
  rowIndex: number;
  angleRad: number;
  projectedY: number;
  projectedXOffset: number;
  scaleX: number;
  scaleY: number;
  depthZ: number;
  alpha: number;
  isFrontFace: boolean;
}

export interface BezierPoint {
  x: number;
  y: number;
  angleRad: number;
}

export interface PolarGlyphPlacement {
  x: number;
  y: number;
  angleRad: number;
  tangentRad: number;
}

/**
 * Clamps a numeric value safely into the inclusive [min, max] range.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Resolves the CSS font-family stack for a given studio FontFamilyId.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function resolveCssFontFamily(fontFamily: FontFamilyId): string {
  const found = FONT_OPTIONS.find((f) => f.id === fontFamily);
  return found ? found.cssFamily : FONT_OPTIONS[0].cssFamily;
}

/**
 * Builds a valid CSS canvas font string applying italic only when supported or requested.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function buildCanvasFont(
  weight: number,
  fontSizePx: number,
  fontFamily: FontFamilyId,
  italic: boolean
): string {
  const snappedWeight = clamp(Math.round(weight / 100) * 100, 300, 900);
  const stylePrefix = italic ? 'italic ' : '';
  return `${stylePrefix}${snappedWeight} ${fontSizePx.toFixed(2)}px ${resolveCssFontFamily(fontFamily)}`;
}

/**
 * Computes logical or print-grade export pixel dimensions for a poster aspect ratio and scale.
 * Caps longest dimension at 4320px (true 4K+) for safe browser canvas allocation.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function computePosterDimensions(
  aspectRatio: AspectRatioId,
  scale: ExportScale = 1
): PosterDimensions {
  const spec = ASPECT_RATIOS.find((item) => item.id === aspectRatio) ?? ASPECT_RATIOS[1];
  const rawW = Math.round(spec.baseWidth * scale);
  const rawH = Math.round(spec.baseHeight * scale);
  const maxDim = Math.max(rawW, rawH);
  const cap = 4320;
  if (maxDim > cap) {
    const shrink = cap / maxDim;
    const width = Math.round(rawW * shrink);
    const height = Math.round(rawH * shrink);
    return { width, height, aspect: width / height };
  }
  return {
    width: rawW,
    height: rawH,
    aspect: rawW / rawH,
  };
}

/**
 * Computes responsive preview dimensions that fit cleanly inside a viewport bounding box
 * while preserving the exact aspect ratio.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function computePreviewDimensions(
  aspectRatio: AspectRatioId,
  maxWidth: number,
  maxHeight: number
): PosterDimensions {
  const base = computePosterDimensions(aspectRatio, 1);
  const fitRatio = Math.min(maxWidth / base.width, maxHeight / base.height);
  const width = Math.max(120, Math.round(base.width * fitRatio));
  const height = Math.max(120, Math.round(base.height * fitRatio));
  return { width, height, aspect: width / height };
}

/**
 * Splits multi-line headline text into clean non-empty display lines with optional uppercase transform.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function normalizeHeadlineLines(headline: string, uppercase: boolean): string[] {
  const transformed = uppercase ? headline.toUpperCase() : headline;
  const rawLines = transformed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  return rawLines.length > 0 ? rawLines : [uppercase ? 'KINETIC' : 'Kinetic'];
}

/**
 * Computes responsive base typography layout metrics (font size, line advance, tracking pixels,
 * total vertical block height) proportional to poster dimensions and longest line length.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function computeTypographyLayout(
  headline: string,
  width: number,
  height: number,
  scale: number,
  lineHeight: number,
  tracking: number,
  uppercase: boolean
): TypographyLayout {
  const lines = normalizeHeadlineLines(headline, uppercase);
  const longestLen = Math.max(3, ...lines.map((line) => line.length));
  const minDim = Math.min(width, height);
  const widthConstrainedSize = (width * 0.82) / (longestLen * (0.58 + Math.max(0, tracking) * 0.9));
  const heightConstrainedSize = (height * 0.56) / Math.max(1, lines.length * lineHeight);
  const baseSize = Math.min(minDim * 0.22, widthConstrainedSize, heightConstrainedSize);
  const fontSize = clamp(baseSize * scale, 16, minDim * 0.42);
  const lineAdvance = fontSize * lineHeight;
  const blockHeight = lineAdvance * lines.length;
  const trackingPx = fontSize * tracking;

  return {
    lines,
    fontSize,
    lineAdvance,
    blockHeight,
    trackingPx,
  };
}

/**
 * Computes modulated amplitude and scale multipliers combining base controls with live audio energy.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function applyAudioModulation(
  baseAmplitude: number,
  baseScale: number,
  audio: AudioMetrics,
  sensitivity: number
): { effectiveAmplitude: number; effectiveScale: number; pulseBoost: number } {
  const energy = clamp(audio.level * 0.55 + audio.bass * 0.45, 0, 1.5);
  const pulseBoost = energy * clamp(sensitivity, 0, 2);
  return {
    effectiveAmplitude: baseAmplitude * (1 + pulseBoost * 0.85),
    effectiveScale: baseScale * (1 + pulseBoost * 0.14),
    pulseBoost,
  };
}

/**
 * Evaluates Wave Stack sine displacement, horizontal skew, and alternating font-weight oscillation
 * for a specific row and character/phase index at time t.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function evaluateWaveDisplacement(
  rowIndex: number,
  totalRows: number,
  timeSec: number,
  speed: number,
  amplitude: number,
  frequency: number,
  baseWeight: number,
  posterWidth: number
): WaveDisplacement {
  const normRow = totalRows > 1 ? rowIndex / (totalRows - 1) - 0.5 : 0;
  const phase = timeSec * speed * 2.2 + rowIndex * frequency * 0.62;
  const harmonic = Math.sin(phase) + 0.35 * Math.cos(phase * 1.7 + normRow * Math.PI);
  const offsetX = harmonic * posterWidth * 0.085 * amplitude;
  const offsetY = Math.cos(phase * 0.85) * posterWidth * 0.014 * amplitude;
  const skewX = Math.cos(phase) * 0.16 * clamp(amplitude, 0, 2);

  // Oscillate weight around baseWeight between 300 and 900 in clean typographic steps
  const weightWave = Math.sin(phase + Math.PI * 0.25);
  const oscillatedWeight = clamp(
    Math.round((baseWeight + weightWave * 220 * clamp(amplitude, 0.2, 1.8)) / 100) * 100,
    300,
    900
  );
  const accentMix = clamp((Math.sin(phase) + 1) * 0.5, 0, 1);

  return {
    offsetX,
    offsetY,
    skewX,
    oscillatedWeight,
    accentMix,
  };
}

/**
 * Projects N typographic rings onto a rotating 3D perspective cylinder drum.
 * Returns projections sorted back-to-front (painter's algorithm) by depthZ so front rows
 * naturally occlude shaded back-face rows.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function projectCylinderRows(
  rowCount: number,
  timeSec: number,
  speed: number,
  radiusPx: number,
  tiltDeg: number,
  amplitude: number
): CylinderRowProjection[] {
  const safeRows = Math.max(4, rowCount);
  const angularStep = (Math.PI * 2) / safeRows;
  const baseRotation = timeSec * speed * 1.15;
  const tiltRad = (tiltDeg * Math.PI) / 180;
  const focalLength = radiusPx * 2.85;
  const projections: CylinderRowProjection[] = [];

  for (let i = 0; i < safeRows; i++) {
    const angleRad = baseRotation + i * angularStep;
    const rawY = Math.sin(angleRad) * radiusPx;
    const rawZ = Math.cos(angleRad) * radiusPx;

    // Perspective projection factor
    const persp = focalLength / (focalLength - rawZ * 0.72);
    const projectedY = rawY * persp;
    const projectedXOffset = Math.sin(angleRad * 2) * radiusPx * 0.08 * amplitude * Math.sin(tiltRad);
    const facing = Math.cos(angleRad); // +1 at front center, -1 at back center
    const isFrontFace = facing >= 0;

    // Foreshorten vertical height as rows wrap around cylinder edges
    const scaleY = clamp(Math.abs(facing) * 0.92 + 0.08, 0.08, 1.0) * persp;
    const scaleX = clamp(0.76 + (facing + 1) * 0.16, 0.68, 1.14) * persp;
    const alpha = isFrontFace
      ? clamp(0.35 + facing * 0.65, 0.25, 1.0)
      : clamp(0.1 + (1 + facing) * 0.16, 0.06, 0.26);

    projections.push({
      rowIndex: i,
      angleRad,
      projectedY,
      projectedXOffset,
      scaleX,
      scaleY,
      depthZ: rawZ,
      alpha,
      isFrontFace,
    });
  }

  // Sort ascending by depthZ so far back-face rows render first
  projections.sort((a, b) => a.depthZ - b.depthZ);
  return projections;
}

/**
 * Evaluates a cubic Bezier curve point and its tangent angle at parameter u in [0, 1].
 * Used by the Liquid Ribbon engine to align glyphs smoothly along animated ribbons.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function evaluateCubicBezier(
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  p3: { x: number; y: number },
  u: number
): BezierPoint {
  const t = clamp(u, 0, 1);
  const inv = 1 - t;
  const inv2 = inv * inv;
  const inv3 = inv2 * inv;
  const t2 = t * t;
  const t3 = t2 * t;

  const x = inv3 * p0.x + 3 * inv2 * t * p1.x + 3 * inv * t2 * p2.x + t3 * p3.x;
  const y = inv3 * p0.y + 3 * inv2 * t * p1.y + 3 * inv * t2 * p2.y + t3 * p3.y;

  // First derivative for smooth glyph rotation tangent
  const dx =
    3 * inv2 * (p1.x - p0.x) +
    6 * inv * t * (p2.x - p1.x) +
    3 * t2 * (p3.x - p2.x);
  const dy =
    3 * inv2 * (p1.y - p0.y) +
    6 * inv * t * (p2.y - p1.y) +
    3 * t2 * (p3.y - p2.y);

  return {
    x,
    y,
    angleRad: Math.atan2(dy, dx),
  };
}

/**
 * Computes polar placement and tangent rotation for a glyph along a concentric Radial Orbit ring.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function evaluateRadialOrbitGlyph(
  centerX: number,
  centerY: number,
  radius: number,
  charIndex: number,
  totalChars: number,
  rotationRad: number,
  tiltFactor: number
): PolarGlyphPlacement {
  const safeTotal = Math.max(1, totalChars);
  const angleRad = rotationRad + (charIndex / safeTotal) * Math.PI * 2;
  const squashY = clamp(1 - Math.abs(tiltFactor) * 0.35, 0.55, 1);
  const x = centerX + Math.cos(angleRad) * radius;
  const y = centerY + Math.sin(angleRad) * radius * squashY;
  const dx = -Math.sin(angleRad);
  const dy = Math.cos(angleRad) * squashY;
  return {
    x,
    y,
    angleRad,
    tangentRad: Math.atan2(dy, dx),
  };
}

/**
 * Generates a deterministic pseudo-random number in [-1, 1] for reproducible glitch slices
 * and SVG/Canvas frame parity at any given time scrub timestamp.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function deterministicSignedNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

/**
 * Computes a synthetic rhythmic beat envelope (0..1) at a target BPM for the built-in
 * audio-reactive preview pulse mode without requiring microphone permissions.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function evaluateSyntheticBeat(timeSec: number, bpm: number): AudioMetrics {
  const safeBpm = clamp(bpm, 60, 200);
  const beatsPerSec = safeBpm / 60;
  const beatPhase = (timeSec * beatsPerSec) % 1;
  const kick = Math.pow(Math.max(0, 1 - beatPhase * 3.4), 2.2);
  const offBeatPhase = (timeSec * beatsPerSec * 2 + 0.5) % 1;
  const snare = Math.pow(Math.max(0, 1 - offBeatPhase * 4.5), 2.0) * 0.55;
  const bass = clamp(kick, 0, 1);
  const mid = clamp(snare + Math.sin(timeSec * beatsPerSec * Math.PI * 2) * 0.12 + 0.15, 0, 1);
  const level = clamp(bass * 0.72 + mid * 0.28, 0, 1);
  const peak = clamp(Math.max(bass, mid), 0, 1);
  return { level, bass, mid, peak };
}
