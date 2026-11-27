/*
 * File: src/engine/presetCodec.ts
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: Encodes and decodes shareable StudioConfig payloads into URL-safe Base64 strings
 *              for #preset=... links. Uses TextEncoder/TextDecoder so UTF-8 characters serialize
 *              cleanly across browsers and Node/Vitest environments with strict schema validation.
 */

import {
  ASPECT_RATIOS,
  DEFAULT_STUDIO_CONFIG,
  FONT_OPTIONS,
  KINETIC_ENGINES,
  type AspectRatioId,
  type ExportScale,
  type FontFamilyId,
  type KineticEngineId,
  type StudioConfig,
  type VideoDurationSeconds,
} from '../types/studio';
import { clamp } from './math';

const VALID_ENGINES = new Set<string>(KINETIC_ENGINES.map((e) => e.id));
const VALID_FONTS = new Set<string>(FONT_OPTIONS.map((f) => f.id));
const VALID_RATIOS = new Set<string>(ASPECT_RATIOS.map((r) => r.id));

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary);
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLen);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}

/**
 * Serializes a StudioConfig object into a compact URL-safe Base64 preset string.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function encodeShareablePreset(config: StudioConfig): string {
  const compact = {
    v: 1,
    e: config.engine,
    h: config.headline.slice(0, 160),
    su: config.subtitle.slice(0, 120),
    st: config.stamp.slice(0, 60),
    f: config.fontFamily,
    it: config.italic ? 1 : 0,
    up: config.uppercase ? 1 : 0,
    w: config.weight,
    tr: Number(config.tracking.toFixed(3)),
    lh: Number(config.lineHeight.toFixed(3)),
    sc: Number(config.scale.toFixed(3)),
    sp: Number(config.speed.toFixed(3)),
    am: Number(config.amplitude.toFixed(3)),
    fr: Number(config.frequency.toFixed(3)),
    ti: Number(config.perspectiveTilt.toFixed(1)),
    pi: config.paletteId,
    bg: config.background,
    ik: config.ink,
    ac: config.accent,
    ar: config.aspectRatio,
    fc: config.showFrameChrome ? 1 : 0,
    gg: config.showGridGuides ? 1 : 0,
    as: Number(config.audioSensitivity.toFixed(2)),
    bp: config.synthBpm,
    es: config.exportScale,
    vd: config.videoDuration,
  };

  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(bytes);
}

/**
 * Decodes and validates a URL-safe Base64 preset token back into a sanitized StudioConfig.
 * Returns null if the token is malformed, corrupted, or fails schema validation.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function decodeShareablePreset(token: string): StudioConfig | null {
  if (!token || typeof token !== 'string' || token.length > 4096) {
    return null;
  }

  try {
    const bytes = base64UrlToBytes(token.trim());
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }

    const engine: KineticEngineId =
      typeof parsed.e === 'string' && VALID_ENGINES.has(parsed.e)
        ? (parsed.e as KineticEngineId)
        : DEFAULT_STUDIO_CONFIG.engine;

    const fontFamily: FontFamilyId =
      typeof parsed.f === 'string' && VALID_FONTS.has(parsed.f)
        ? (parsed.f as FontFamilyId)
        : DEFAULT_STUDIO_CONFIG.fontFamily;

    const aspectRatio: AspectRatioId =
      typeof parsed.ar === 'string' && VALID_RATIOS.has(parsed.ar)
        ? (parsed.ar as AspectRatioId)
        : DEFAULT_STUDIO_CONFIG.aspectRatio;

    const rawScale = Number(parsed.es);
    const exportScale: ExportScale =
      rawScale === 1 || rawScale === 2 || rawScale === 3 || rawScale === 4
        ? rawScale
        : DEFAULT_STUDIO_CONFIG.exportScale;

    const rawDur = Number(parsed.vd);
    const videoDuration: VideoDurationSeconds =
      rawDur === 3 || rawDur === 5 || rawDur === 8
        ? rawDur
        : DEFAULT_STUDIO_CONFIG.videoDuration;

    return {
      ...DEFAULT_STUDIO_CONFIG,
      engine,
      headline: typeof parsed.h === 'string' ? parsed.h.slice(0, 160) : DEFAULT_STUDIO_CONFIG.headline,
      subtitle: typeof parsed.su === 'string' ? parsed.su.slice(0, 120) : DEFAULT_STUDIO_CONFIG.subtitle,
      stamp: typeof parsed.st === 'string' ? parsed.st.slice(0, 60) : DEFAULT_STUDIO_CONFIG.stamp,
      fontFamily,
      italic: parsed.it === 1,
      uppercase: parsed.up !== 0,
      weight:
        typeof parsed.w === 'number'
          ? clamp(Math.round(parsed.w / 100) * 100, 300, 900)
          : DEFAULT_STUDIO_CONFIG.weight,
      tracking:
        typeof parsed.tr === 'number'
          ? clamp(parsed.tr, -0.08, 0.4)
          : DEFAULT_STUDIO_CONFIG.tracking,
      lineHeight:
        typeof parsed.lh === 'number'
          ? clamp(parsed.lh, 0.75, 1.8)
          : DEFAULT_STUDIO_CONFIG.lineHeight,
      scale:
        typeof parsed.sc === 'number'
          ? clamp(parsed.sc, 0.4, 2.2)
          : DEFAULT_STUDIO_CONFIG.scale,
      speed:
        typeof parsed.sp === 'number'
          ? clamp(parsed.sp, 0, 3)
          : DEFAULT_STUDIO_CONFIG.speed,
      amplitude:
        typeof parsed.am === 'number'
          ? clamp(parsed.am, 0, 2)
          : DEFAULT_STUDIO_CONFIG.amplitude,
      frequency:
        typeof parsed.fr === 'number'
          ? clamp(parsed.fr, 0.2, 4)
          : DEFAULT_STUDIO_CONFIG.frequency,
      perspectiveTilt:
        typeof parsed.ti === 'number'
          ? clamp(parsed.ti, -45, 45)
          : DEFAULT_STUDIO_CONFIG.perspectiveTilt,
      paletteId:
        typeof parsed.pi === 'string' ? parsed.pi.slice(0, 40) : DEFAULT_STUDIO_CONFIG.paletteId,
      background: isHexColor(parsed.bg) ? parsed.bg : DEFAULT_STUDIO_CONFIG.background,
      ink: isHexColor(parsed.ik) ? parsed.ik : DEFAULT_STUDIO_CONFIG.ink,
      accent: isHexColor(parsed.ac) ? parsed.ac : DEFAULT_STUDIO_CONFIG.accent,
      aspectRatio,
      showFrameChrome: parsed.fc !== 0,
      showGridGuides: parsed.gg !== 0,
      audioSensitivity:
        typeof parsed.as === 'number'
          ? clamp(parsed.as, 0, 2)
          : DEFAULT_STUDIO_CONFIG.audioSensitivity,
      synthBpm:
        typeof parsed.bp === 'number'
          ? clamp(Math.round(parsed.bp), 60, 200)
          : DEFAULT_STUDIO_CONFIG.synthBpm,
      exportScale,
      videoDuration,
    };
  } catch {
    return null;
  }
}

/**
 * Builds a complete shareable URL anchored to the current origin and pathname with #preset=...
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function buildShareableUrl(config: StudioConfig, baseUrl?: string): string {
  const token = encodeShareablePreset(config);
  const originAndPath =
    baseUrl ?? `${window.location.origin}${window.location.pathname}`;
  return `${originAndPath}#preset=${token}`;
}
