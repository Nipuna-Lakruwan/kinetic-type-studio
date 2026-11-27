<!--

[![Live Demo](https://img.shields.io/badge/Live_Demo-Launch_App-10b981?style=for-the-badge&logo=githubpages&logoColor=white)](https://nipuna-lakruwan.github.io/kinetic-type-studio/)

**Live Demo:** https://nipuna-lakruwan.github.io/kinetic-type-studio/
  File: README.md
  Author: Nipuna Lakruwan
  Date: 2026-11-28
  Action: Added (new file; previously none)
  Description: Complete project documentation for Kinetic Type Studio covering its 6 kinetic
               engines, Web Audio reactivity, Swiss editorial palettes, 4K PNG / Vector SVG /
               WebM video export pipeline, architecture, local development, and testing.
-->

# Kinetic Type Studio

**A museum-grade Swiss editorial kinetic typography instrument built for the browser.** Design 60fps generative motion posters, react live to audio, and export 4K PNGs, Vector SVGs, or looping WebM videos with zero backend dependencies.

![Kinetic Type Studio Hero](./docs/screenshots/hero.png)

## Highlights

- **6 Real-Time Kinetic Poster Engines** running on a high-DPI 60fps Canvas 2D loop:
  1. **Wave Stack**: Stacked multi-line rhythmic sine displacement, horizontal shear, and alternating weight oscillation (`300` to `900`).
  2. **Cylinder 3D**: True 3D perspective rotating typographic drum with painter's algorithm z-sorting, foreshortened scaling, and wireframe back-face depth shading.
  3. **Liquid Ribbon**: Undulating cubic Bezier ribbons with continuous marquee crawl and per-glyph tangent rotation.
  4. **Swiss Grid**: Modular International Typographic Style architectural grid with staggered wave scale pulses, coordinate indices, and accent inversions.
  5. **Radial Orbit**: Concentric counter-rotating typographic rings with tangential polar placement and a focal center medallion stamp.
  6. **Kinetic Glitch**: RGB chromatic channel split paired with quantized horizontal scanline kinetic slices and deterministic burst noise.
- **Tactile Swiss Studio Controls**: Full-width scrubbable fill-bar sliders with tabular `JetBrains Mono` readouts and one-click reset buttons for Weight, Tracking, Line Height, Scale, Speed, Amplitude, Wave Frequency, and Perspective Tilt.
- **5 Curated Google Font Families**: `Inter`, `Instrument Serif` (with italic mode), `Syne`, `Space Grotesk`, and `JetBrains Mono`.
- **8 Editorial Color Palettes + Custom Pickers**: Swiss Noir, Acid Lime, Bauhaus Red, Electric Klein, Warm Cream, Cyber Violet, Blueprint, and Thermal, plus custom Background, Ink, and Accent color pickers.
- **Audio-Reactive Mode**: Real-time Web Audio API FFT modulation of amplitude and scale via live **Microphone** input, drag-and-drop **MP3/WAV** files, or a zero-permission built-in **Synthetic Beat Pulse** mode with live Bass/Mid/Peak VU meters.
- **Editorial Poster Ratios**: `1:1 Square`, `4:5 Portrait`, `9:16 Story / Reel`, and `16:9 Banner`.
- **Curated Preset Gallery**: 8 instant 1-click showcase presets in both an interactive preset strip and a live-rendered modal gallery.
- **Complete Export & Sharing Suite**:
  - Interactive Play/Pause (`Space`) and `0.00s` to `8.00s` timeline scrubber
  - **4K PNG** export (`1x`, `2x`, `3x`, `4x` up to 4320px)
  - **Vector SVG** snapshot export for all 6 engines
  - **Looping WebM Video** recording (`3s`, `5s`, `8s`) via `canvas.captureStream(60)` + `MediaRecorder`
  - **Snapshot History** drawer persisted in `localStorage`
  - **Shareable `#preset=...` URL Links** with automatic hash hydration

![Curated Preset Gallery](./docs/screenshots/presets.png)

## Tech Stack

- **React 18** + **TypeScript (strict)**
- **Vite 6** (configured with `base: './'` for seamless GitHub Pages subpath deployment)
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Canvas 2D**, **Web Audio API**, and **MediaRecorder API**
- **Vitest 3** unit test suite
- **GitHub Actions** automated test, build, and GitHub Pages deployment (`.github/workflows/deploy.yml`)

## Project Architecture

```text
kinetic-type-studio/
  .github/workflows/deploy.yml   # CI/CD test, build, and GitHub Pages deploy
  src/
    types/studio.ts              # Domain types, 6 engines, 5 fonts, 8 palettes, 8 presets
    engine/
      math.ts                    # Pure geometry: dimensions, wave, 3D cylinder, Bezier, polar, audio
      renderer.ts                # High-DPI 60fps Canvas 2D renderer for all 6 kinetic engines
      svgExporter.ts             # Standalone Vector SVG snapshot generator
      videoRecorder.ts           # Offscreen Canvas captureStream + MediaRecorder WebM exporter
      audioEngine.ts             # Web Audio API analyzer (mic, MP3/WAV, synthetic beat pulse)
      presetCodec.ts             # URL-safe Base64 #preset=... encoder/decoder with validation
      engine.test.ts             # Vitest unit tests covering math, codec, dimensions, and SVG
    components/
      StudioView.tsx             # Floating Swiss studio layout, stage, transport, and inspector
      TactileSlider.tsx          # Scrubbable fill-bar slider with tick marks and reset
      AudioControlPanel.tsx      # Audio-reactive selector, drag/drop uploader, and 3-band VU meter
      PresetGalleryModal.tsx     # Live-animated 8-preset showcase modal
      HistoryDrawer.tsx          # LocalStorage snapshot archive drawer
```

## Getting Started

```bash
# Install dependencies
npm install

# Launch local development server
npm run dev

# Run unit tests
npm test

# Type-check and build production bundle
npm run build
```

## Deploying to GitHub Pages

This repository includes `.github/workflows/deploy.yml` and sets `base: './'` in `vite.config.ts`. Push to `main` and enable **GitHub Pages (GitHub Actions source)** in your repository settings to deploy automatically.

## License

MIT License. Copyright (c) 2026 Nipuna Lakruwan. See [LICENSE](./LICENSE).
