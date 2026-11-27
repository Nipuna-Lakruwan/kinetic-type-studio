/*
 * File: src/engine/engine.test.ts
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: Comprehensive Vitest unit test suite validating aspect ratio dimension calculators,
 *              typography layout metrics, Wave Stack oscillation math, Cylinder 3D depth-sorted
 *              projections, Bezier ribbon tangents, Radial Orbit polar coordinates, audio reactivity
 *              modulation, shareable #preset URL encoding/decoding, and Vector SVG snapshot output.
 */

import { describe, expect, it } from 'vitest';
import {
  DEFAULT_STUDIO_CONFIG,
  KINETIC_ENGINES,
  SHOWCASE_PRESETS,
  type StudioConfig,
} from '../types/studio';
import {
  applyAudioModulation,
  computePosterDimensions,
  computePreviewDimensions,
  computeTypographyLayout,
  evaluateCubicBezier,
  evaluateRadialOrbitGlyph,
  evaluateSyntheticBeat,
  evaluateWaveDisplacement,
  normalizeHeadlineLines,
  projectCylinderRows,
} from './math';
import {
  buildShareableUrl,
  decodeShareablePreset,
  encodeShareablePreset,
} from './presetCodec';
import { buildKineticPosterSVG } from './svgExporter';

describe('Aspect Ratio & Export Dimension Calculators', () => {
  it('computes exact base dimensions for all 4 editorial poster ratios', () => {
    expect(computePosterDimensions('1:1', 1)).toEqual({ width: 1080, height: 1080, aspect: 1 });
    expect(computePosterDimensions('4:5', 1)).toEqual({ width: 1080, height: 1350, aspect: 0.8 });
    expect(computePosterDimensions('9:16', 1)).toEqual({
      width: 1080,
      height: 1920,
      aspect: 1080 / 1920,
    });
    expect(computePosterDimensions('16:9', 1)).toEqual({
      width: 1920,
      height: 1080,
      aspect: 1920 / 1080,
    });
  });

  it('scales cleanly up to 4x while capping longest dimension at 4320px (4K+ safety cap)', () => {
    const sq4x = computePosterDimensions('1:1', 4);
    expect(sq4x.width).toBe(4320);
    expect(sq4x.height).toBe(4320);

    const story4x = computePosterDimensions('9:16', 4);
    expect(story4x.height).toBe(4320);
    expect(story4x.width).toBe(2430);
    expect(story4x.aspect).toBeCloseTo(9 / 16, 3);
  });

  it('fits preview dimensions within viewport bounds while preserving exact aspect ratio', () => {
    const preview = computePreviewDimensions('4:5', 800, 600);
    expect(preview.height).toBeLessThanOrEqual(600);
    expect(preview.width).toBeLessThanOrEqual(800);
    expect(preview.width / preview.height).toBeCloseTo(0.8, 2);
  });
});

describe('Typography Layout Math', () => {
  it('normalizes multi-line headlines and provides a safe fallback for blank strings', () => {
    expect(normalizeHeadlineLines('  Kinetic \n\n Form \r\n Motion ', true)).toEqual([
      'KINETIC',
      'FORM',
      'MOTION',
    ]);
    expect(normalizeHeadlineLines('   \n  ', false)).toEqual(['Kinetic']);
  });

  it('computes responsive font size, line advance, block height, and tracking pixels', () => {
    const layout = computeTypographyLayout('KINETIC\nFORM', 1080, 1350, 1.0, 1.0, 0.05, true);
    expect(layout.lines).toEqual(['KINETIC', 'FORM']);
    expect(layout.fontSize).toBeGreaterThan(40);
    expect(layout.lineAdvance).toBeCloseTo(layout.fontSize * 1.0, 4);
    expect(layout.blockHeight).toBeCloseTo(layout.lineAdvance * 2, 4);
    expect(layout.trackingPx).toBeCloseTo(layout.fontSize * 0.05, 4);
  });
});

describe('Kinetic Motion & 3D Projection Math', () => {
  it('evaluates Wave Stack displacement with valid oscillated font weight steps', () => {
    const wave = evaluateWaveDisplacement(2, 7, 1.25, 1.0, 1.0, 1.5, 600, 1080);
    expect(Number.isFinite(wave.offsetX)).toBe(true);
    expect(Number.isFinite(wave.offsetY)).toBe(true);
    expect(wave.oscillatedWeight).toBeGreaterThanOrEqual(300);
    expect(wave.oscillatedWeight).toBeLessThanOrEqual(900);
    expect(wave.oscillatedWeight % 100).toBe(0);
    expect(wave.accentMix).toBeGreaterThanOrEqual(0);
    expect(wave.accentMix).toBeLessThanOrEqual(1);
  });

  it('projects Cylinder 3D rows sorted back-to-front by depthZ with dimmer back faces', () => {
    const rows = projectCylinderRows(12, 0.5, 1.0, 320, 15, 1.0);
    expect(rows).toHaveLength(12);

    // Painter's algorithm invariant: depthZ is strictly non-decreasing
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i].depthZ).toBeGreaterThanOrEqual(rows[i - 1].depthZ);
    }

    const frontRows = rows.filter((r) => r.isFrontFace);
    const backRows = rows.filter((r) => !r.isFrontFace);
    expect(frontRows.length).toBeGreaterThan(0);
    expect(backRows.length).toBeGreaterThan(0);
    expect(frontRows[frontRows.length - 1].alpha).toBeGreaterThan(backRows[0].alpha);
  });

  it('evaluates cubic Bezier ribbon endpoints and tangent direction accurately', () => {
    const p0 = { x: 0, y: 100 };
    const p1 = { x: 100, y: 100 };
    const p2 = { x: 200, y: 100 };
    const p3 = { x: 300, y: 100 };
    const mid = evaluateCubicBezier(p0, p1, p2, p3, 0.5);
    expect(mid.x).toBeCloseTo(150, 4);
    expect(mid.y).toBeCloseTo(100, 4);
    expect(mid.angleRad).toBeCloseTo(0, 4);
  });

  it('places Radial Orbit glyphs along an elliptical orbit with valid tangent angles', () => {
    const glyph0 = evaluateRadialOrbitGlyph(500, 500, 200, 0, 16, 0, 0);
    expect(glyph0.x).toBeCloseTo(700, 4);
    expect(glyph0.y).toBeCloseTo(500, 4);
    expect(glyph0.tangentRad).toBeCloseTo(Math.PI / 2, 4);
  });

  it('modulates amplitude and scale smoothly under synthetic beat audio reactivity', () => {
    const beatHit = evaluateSyntheticBeat(0.01, 120);
    expect(beatHit.bass).toBeGreaterThan(0.5);
    const mod = applyAudioModulation(1.0, 1.0, beatHit, 1.0);
    expect(mod.effectiveAmplitude).toBeGreaterThan(1.0);
    expect(mod.effectiveScale).toBeGreaterThan(1.0);
  });
});

describe('Shareable Preset URL Codec', () => {
  it('round-trips a full StudioConfig through #preset Base64url encoding without data loss', () => {
    const custom: StudioConfig = {
      ...DEFAULT_STUDIO_CONFIG,
      engine: 'radial-orbit',
      headline: 'SWISS\nARCHIVE 2026',
      subtitle: 'BASEL EXHIBITION',
      stamp: 'NO. 08',
      fontFamily: 'Instrument Serif',
      italic: true,
      uppercase: false,
      weight: 400,
      tracking: 0.12,
      lineHeight: 1.24,
      scale: 1.32,
      speed: 1.75,
      amplitude: 1.45,
      frequency: 2.35,
      perspectiveTilt: -24,
      paletteId: 'cyber-violet',
      background: '#150e26',
      ink: '#ede4ff',
      accent: '#00f0b5',
      aspectRatio: '16:9',
      showFrameChrome: false,
      showGridGuides: true,
      audioSensitivity: 1.2,
      synthBpm: 138,
      exportScale: 4,
      videoDuration: 8,
    };

    const token = encodeShareablePreset(custom);
    expect(token).not.toMatch(/[+/=]/);

    const decoded = decodeShareablePreset(token);
    expect(decoded).toEqual(custom);

    const url = buildShareableUrl(custom, 'https://example.github.io/kinetic-type-studio/');
    expect(url.startsWith('https://example.github.io/kinetic-type-studio/#preset=')).toBe(true);
  });

  it('returns null safely when decoding corrupted or oversized preset tokens', () => {
    expect(decodeShareablePreset('')).toBeNull();
    expect(decodeShareablePreset('!!!not-valid-base64!!!')).toBeNull();
    expect(decodeShareablePreset('a'.repeat(5000))).toBeNull();
  });
});

describe('Vector SVG Snapshot Exporter & Showcase Presets', () => {
  it('generates valid self-contained SVG snapshots for all 6 kinetic engines', () => {
    for (const engine of KINETIC_ENGINES) {
      const cfg: StudioConfig = {
        ...DEFAULT_STUDIO_CONFIG,
        engine: engine.id,
      };
      const svg = buildKineticPosterSVG(cfg, 1.5);
      expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
      expect(svg.endsWith('</svg>')).toBe(true);
      expect(svg).toContain('viewBox="0 0 1080 1350"');
      expect(svg).toContain('<text');
    }
  });

  it('provides 8 valid curated showcase presets covering all 6 kinetic engines', () => {
    expect(SHOWCASE_PRESETS).toHaveLength(8);
    const coveredEngines = new Set(SHOWCASE_PRESETS.map((p) => p.config.engine));
    for (const engine of KINETIC_ENGINES) {
      expect(coveredEngines.has(engine.id)).toBe(true);
    }
  });
});
