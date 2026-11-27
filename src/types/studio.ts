/*
 * File: src/types/studio.ts
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: Core TypeScript domain types, default studio configuration, 6 kinetic engine
 *              definitions, 5 Google Font families, 8 Swiss editorial color palettes, 4 poster
 *              aspect ratios, and 8 curated showcase presets for Kinetic Type Studio.
 */

export type KineticEngineId =
  | 'wave-stack'
  | 'cylinder-3d'
  | 'liquid-ribbon'
  | 'swiss-grid'
  | 'radial-orbit'
  | 'kinetic-glitch';

export type FontFamilyId =
  | 'Inter'
  | 'Instrument Serif'
  | 'Syne'
  | 'Space Grotesk'
  | 'JetBrains Mono';

export type AspectRatioId = '1:1' | '4:5' | '9:16' | '16:9';

export type AudioSourceMode = 'off' | 'synth' | 'mic' | 'file';

export type ExportScale = 1 | 2 | 3 | 4;

export type VideoDurationSeconds = 3 | 5 | 8;

export interface EngineMeta {
  id: KineticEngineId;
  name: string;
  shortLabel: string;
  tagline: string;
  badge: string;
}

export interface FontOption {
  id: FontFamilyId;
  label: string;
  cssFamily: string;
  category: string;
  supportsItalic: boolean;
}

export interface ColorPalette {
  id: string;
  name: string;
  background: string;
  ink: string;
  accent: string;
}

export interface AspectRatioOption {
  id: AspectRatioId;
  label: string;
  shortLabel: string;
  baseWidth: number;
  baseHeight: number;
}

export interface StudioConfig {
  engine: KineticEngineId;
  headline: string;
  subtitle: string;
  stamp: string;
  fontFamily: FontFamilyId;
  italic: boolean;
  uppercase: boolean;
  weight: number;
  tracking: number;
  lineHeight: number;
  scale: number;
  speed: number;
  amplitude: number;
  frequency: number;
  perspectiveTilt: number;
  paletteId: string;
  background: string;
  ink: string;
  accent: string;
  aspectRatio: AspectRatioId;
  showFrameChrome: boolean;
  showGridGuides: boolean;
  audioSensitivity: number;
  synthBpm: number;
  exportScale: ExportScale;
  videoDuration: VideoDurationSeconds;
}

export interface ShowcasePreset {
  id: string;
  title: string;
  category: string;
  description: string;
  config: Partial<StudioConfig>;
}

export interface SavedSnapshot {
  id: string;
  name: string;
  createdAt: string;
  engine: KineticEngineId;
  paletteName: string;
  aspectRatio: AspectRatioId;
  thumbnailDataUrl: string;
  config: StudioConfig;
}

export interface AudioMetrics {
  level: number;
  bass: number;
  mid: number;
  peak: number;
}

export const KINETIC_ENGINES: EngineMeta[] = [
  {
    id: 'wave-stack',
    name: 'Wave Stack',
    shortLabel: 'Wave',
    tagline: 'Stacked rhythmic sine displacement & weight oscillation',
    badge: '01',
  },
  {
    id: 'cylinder-3d',
    name: 'Cylinder 3D',
    shortLabel: 'Cylinder',
    tagline: '3D perspective rotating typographic drum with depth shading',
    badge: '02',
  },
  {
    id: 'liquid-ribbon',
    name: 'Liquid Ribbon',
    shortLabel: 'Ribbon',
    tagline: 'Flowing bezier path typography with continuous marquee crawl',
    badge: '03',
  },
  {
    id: 'swiss-grid',
    name: 'Swiss Grid',
    shortLabel: 'Grid',
    tagline: 'Modular architectural kinetic grid with staggered pulses',
    badge: '04',
  },
  {
    id: 'radial-orbit',
    name: 'Radial Orbit',
    shortLabel: 'Orbit',
    tagline: 'Concentric counter-rotating rings with focal center stamp',
    badge: '05',
  },
  {
    id: 'kinetic-glitch',
    name: 'Kinetic Glitch',
    shortLabel: 'Glitch',
    tagline: 'RGB chromatic channel split & horizontal scanline slices',
    badge: '06',
  },
];

export const FONT_OPTIONS: FontOption[] = [
  {
    id: 'Inter',
    label: 'Inter',
    cssFamily: "'Inter', -apple-system, sans-serif",
    category: 'Neo-Grotesque',
    supportsItalic: false,
  },
  {
    id: 'Instrument Serif',
    label: 'Instrument Serif',
    cssFamily: "'Instrument Serif', Georgia, serif",
    category: 'Editorial Serif',
    supportsItalic: true,
  },
  {
    id: 'Syne',
    label: 'Syne',
    cssFamily: "'Syne', sans-serif",
    category: 'Art Display',
    supportsItalic: false,
  },
  {
    id: 'Space Grotesk',
    label: 'Space Grotesk',
    cssFamily: "'Space Grotesk', sans-serif",
    category: 'Geometric Tech',
    supportsItalic: false,
  },
  {
    id: 'JetBrains Mono',
    label: 'JetBrains Mono',
    cssFamily: "'JetBrains Mono', monospace",
    category: 'Monospace',
    supportsItalic: false,
  },
];

export const EDITORIAL_PALETTES: ColorPalette[] = [
  {
    id: 'swiss-noir',
    name: 'Swiss Noir',
    background: '#0e0e11',
    ink: '#f5f4f0',
    accent: '#ff3b2f',
  },
  {
    id: 'acid-lime',
    name: 'Acid Lime',
    background: '#10120e',
    ink: '#d8ff3e',
    accent: '#ffffff',
  },
  {
    id: 'bauhaus-red',
    name: 'Bauhaus Red',
    background: '#d92b24',
    ink: '#f7f4ec',
    accent: '#141418',
  },
  {
    id: 'electric-klein',
    name: 'Electric Klein',
    background: '#002fa7',
    ink: '#f5f7ff',
    accent: '#ffd500',
  },
  {
    id: 'warm-cream',
    name: 'Warm Cream',
    background: '#f4efe6',
    ink: '#16161a',
    accent: '#c94a24',
  },
  {
    id: 'cyber-violet',
    name: 'Cyber Violet',
    background: '#150e26',
    ink: '#ede4ff',
    accent: '#00f0b5',
  },
  {
    id: 'blueprint',
    name: 'Blueprint',
    background: '#0b1e3b',
    ink: '#e3f0ff',
    accent: '#4da6ff',
  },
  {
    id: 'thermal',
    name: 'Thermal',
    background: '#140914',
    ink: '#ffcf40',
    accent: '#ff2e63',
  },
];

export const ASPECT_RATIOS: AspectRatioOption[] = [
  { id: '1:1', label: '1:1 Square', shortLabel: '1:1', baseWidth: 1080, baseHeight: 1080 },
  { id: '4:5', label: '4:5 Portrait', shortLabel: '4:5', baseWidth: 1080, baseHeight: 1350 },
  { id: '9:16', label: '9:16 Story / Reel', shortLabel: '9:16', baseWidth: 1080, baseHeight: 1920 },
  { id: '16:9', label: '16:9 Banner', shortLabel: '16:9', baseWidth: 1920, baseHeight: 1080 },
];

export const EXPORT_SCALES: ExportScale[] = [1, 2, 3, 4];

export const VIDEO_DURATIONS: VideoDurationSeconds[] = [3, 5, 8];

export const LOOP_DURATION_SECONDS = 8;

export const DEFAULT_STUDIO_CONFIG: StudioConfig = {
  engine: 'wave-stack',
  headline: 'KINETIC\nFORM\nIN MOTION',
  subtitle: 'ZURICH DESIGN SYMPOSIUM 2026',
  stamp: 'NO. 01 / 60FPS',
  fontFamily: 'Inter',
  italic: false,
  uppercase: true,
  weight: 700,
  tracking: -0.02,
  lineHeight: 0.96,
  scale: 1.0,
  speed: 1.0,
  amplitude: 1.0,
  frequency: 1.4,
  perspectiveTilt: 14,
  paletteId: 'swiss-noir',
  background: '#0e0e11',
  ink: '#f5f4f0',
  accent: '#ff3b2f',
  aspectRatio: '4:5',
  showFrameChrome: true,
  showGridGuides: true,
  audioSensitivity: 0.85,
  synthBpm: 120,
  exportScale: 2,
  videoDuration: 5,
};

export const SHOWCASE_PRESETS: ShowcasePreset[] = [
  {
    id: 'zurich-wave',
    title: 'Zurich Wave 01',
    category: 'Wave Stack',
    description: 'High-contrast Swiss noir wave displacement with alternating weight pulses.',
    config: {
      engine: 'wave-stack',
      headline: 'KINETIC\nFORM\nIN MOTION',
      subtitle: 'ZURICH DESIGN SYMPOSIUM 2026',
      stamp: 'NO. 01 / WAVE',
      fontFamily: 'Inter',
      italic: false,
      uppercase: true,
      weight: 800,
      tracking: -0.03,
      lineHeight: 0.94,
      scale: 1.05,
      speed: 1.0,
      amplitude: 1.05,
      frequency: 1.5,
      perspectiveTilt: 12,
      paletteId: 'swiss-noir',
      background: '#0e0e11',
      ink: '#f5f4f0',
      accent: '#ff3b2f',
      aspectRatio: '4:5',
      showFrameChrome: true,
      showGridGuides: true,
    },
  },
  {
    id: 'klein-cylinder',
    title: 'Klein Monolith',
    category: 'Cylinder 3D',
    description: 'Rotating 3D typographic drum bathed in Electric Klein blue and chrome yellow.',
    config: {
      engine: 'cylinder-3d',
      headline: 'ROTATING\nMONOLITH\nARCHIVE',
      subtitle: 'SPATIAL TYPOGRAPHY EXPERIMENT',
      stamp: '360 DEG / DRUM',
      fontFamily: 'Syne',
      italic: false,
      uppercase: true,
      weight: 800,
      tracking: 0.04,
      lineHeight: 1.0,
      scale: 1.0,
      speed: 0.9,
      amplitude: 1.0,
      frequency: 1.2,
      perspectiveTilt: 18,
      paletteId: 'electric-klein',
      background: '#002fa7',
      ink: '#f5f7ff',
      accent: '#ffd500',
      aspectRatio: '1:1',
      showFrameChrome: true,
      showGridGuides: false,
    },
  },
  {
    id: 'editorial-silk',
    title: 'Fluid Edition',
    category: 'Liquid Ribbon',
    description: 'Italic Instrument Serif gliding smoothly along warm cream bezier ribbons.',
    config: {
      engine: 'liquid-ribbon',
      headline: 'LIQUID RIBBON TYPOGRAPHY',
      subtitle: 'AUTUMN EDITORIAL MONOGRAPH',
      stamp: 'ED. IV / BEZIER',
      fontFamily: 'Instrument Serif',
      italic: true,
      uppercase: false,
      weight: 400,
      tracking: 0.02,
      lineHeight: 1.12,
      scale: 1.15,
      speed: 0.85,
      amplitude: 1.15,
      frequency: 1.35,
      perspectiveTilt: -10,
      paletteId: 'warm-cream',
      background: '#f4efe6',
      ink: '#16161a',
      accent: '#c94a24',
      aspectRatio: '4:5',
      showFrameChrome: true,
      showGridGuides: true,
    },
  },
  {
    id: 'bauhaus-matrix',
    title: 'Bauhaus Matrix',
    category: 'Swiss Grid',
    description: 'Architectural modular grid pulsing in crimson red, off-white, and obsidian.',
    config: {
      engine: 'swiss-grid',
      headline: 'FORM\nGRID\nRHYTHM',
      subtitle: 'INTERNATIONAL TYPOGRAPHIC STYLE',
      stamp: 'GRID 04 / MOD',
      fontFamily: 'Space Grotesk',
      italic: false,
      uppercase: true,
      weight: 700,
      tracking: 0.06,
      lineHeight: 1.0,
      scale: 1.02,
      speed: 1.1,
      amplitude: 1.1,
      frequency: 1.6,
      perspectiveTilt: 0,
      paletteId: 'bauhaus-red',
      background: '#d92b24',
      ink: '#f7f4ec',
      accent: '#141418',
      aspectRatio: '1:1',
      showFrameChrome: true,
      showGridGuides: true,
    },
  },
  {
    id: 'acid-orbit',
    title: 'Acid Telemetry',
    category: 'Radial Orbit',
    description: 'Concentric monospace rings spinning in acid lime around a central focal stamp.',
    config: {
      engine: 'radial-orbit',
      headline: 'ORBITAL FREQUENCY SYSTEM',
      subtitle: 'RADIAL SOUND FIELD',
      stamp: 'SYNC / 120 BPM',
      fontFamily: 'JetBrains Mono',
      italic: false,
      uppercase: true,
      weight: 700,
      tracking: 0.12,
      lineHeight: 1.0,
      scale: 0.98,
      speed: 1.05,
      amplitude: 0.95,
      frequency: 1.3,
      perspectiveTilt: 16,
      paletteId: 'acid-lime',
      background: '#10120e',
      ink: '#d8ff3e',
      accent: '#ffffff',
      aspectRatio: '1:1',
      showFrameChrome: true,
      showGridGuides: true,
    },
  },
  {
    id: 'cyber-signal',
    title: 'Chromatic Slice',
    category: 'Kinetic Glitch',
    description: 'Vertical story poster with RGB chromatic aberration and scanline kinetic slices.',
    config: {
      engine: 'kinetic-glitch',
      headline: 'SIGNAL\nOVERFLOW\nREMIX',
      subtitle: 'LIVE AUDIO REACTIVE POSTER',
      stamp: 'CH-03 / RGB',
      fontFamily: 'Syne',
      italic: false,
      uppercase: true,
      weight: 800,
      tracking: 0.0,
      lineHeight: 0.92,
      scale: 1.08,
      speed: 1.35,
      amplitude: 1.25,
      frequency: 2.1,
      perspectiveTilt: -8,
      paletteId: 'cyber-violet',
      background: '#150e26',
      ink: '#ede4ff',
      accent: '#00f0b5',
      aspectRatio: '9:16',
      showFrameChrome: true,
      showGridGuides: false,
    },
  },
  {
    id: 'blueprint-banner',
    title: 'Architectural Spec',
    category: 'Cylinder 3D',
    description: 'Widescreen blueprint drum built for cinema headers and keynote title cards.',
    config: {
      engine: 'cylinder-3d',
      headline: 'STRUCTURAL\nKINETICS',
      subtitle: 'DRAFTING SYSTEM V2.6 / TECHNICAL ARCHIVE',
      stamp: 'SCALE 1:100',
      fontFamily: 'JetBrains Mono',
      italic: false,
      uppercase: true,
      weight: 600,
      tracking: 0.08,
      lineHeight: 1.05,
      scale: 0.95,
      speed: 0.75,
      amplitude: 0.85,
      frequency: 1.1,
      perspectiveTilt: -14,
      paletteId: 'blueprint',
      background: '#0b1e3b',
      ink: '#e3f0ff',
      accent: '#4da6ff',
      aspectRatio: '16:9',
      showFrameChrome: true,
      showGridGuides: true,
    },
  },
  {
    id: 'thermal-pulse',
    title: 'Thermal Resonance',
    category: 'Wave Stack',
    description: 'Infrared gold and magenta kinetic wave tuned for high-energy visual sets.',
    config: {
      engine: 'wave-stack',
      headline: 'SOLAR\nRESONANCE\nSTUDIO',
      subtitle: 'GENERATIVE SOUND & TYPE LAB',
      stamp: 'THERMAL / 4K',
      fontFamily: 'Space Grotesk',
      italic: false,
      uppercase: true,
      weight: 700,
      tracking: -0.01,
      lineHeight: 0.96,
      scale: 1.04,
      speed: 1.25,
      amplitude: 1.3,
      frequency: 1.85,
      perspectiveTilt: 22,
      paletteId: 'thermal',
      background: '#140914',
      ink: '#ffcf40',
      accent: '#ff2e63',
      aspectRatio: '4:5',
      showFrameChrome: true,
      showGridGuides: true,
    },
  },
];
