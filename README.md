<!--
  File: README.md
  Author: Nipuna Lakruwan
  Date: 2026-11-28 (Modified: 2026-11-29)
  Action: Modified
  Previous: Feature-list README ("museum-grade ... instrument") with the live demo link only inside
            this comment, so GitHub did not show it.
  Change (2026-11-29 by Nipuna Lakruwan): Rewrote the README in the style of my other portfolio
            projects, with a visible live link, a promo reel preview (docs/promo-preview.gif linking
            to docs/promo-reel.mp4), how it works with links to the code, what the tests and CI cover,
            and an honest limits section.
-->

# Kinetic Type Studio

**Animated typography posters in the browser, exported as PNG, SVG or a looping video.**

Live: **https://nipuna-lakruwan.github.io/kinetic-type-studio/**

<p align="center">
  <a href="docs/promo-reel.mp4"><img src="docs/promo-preview.gif" width="270" alt="Promo reel preview: kinetic type posters animating"></a><br>
  <sub>8-second preview. <a href="docs/promo-reel.mp4">Watch the full reel (MP4, 20 s)</a></sub>
</p>

Type a headline, pick one of six motion engines, and tune it with sliders. The poster animates at
the display's frame rate on a high-DPI canvas. It can also react to music or your microphone.

![Studio with the Wave Stack engine](docs/screenshots/hero.png)

## What it does

- **Six motion engines**, each drawn on Canvas 2D:
  1. **Wave Stack:** repeated lines displaced by a sine wave, with shear and a font weight that
     moves between 300 and 900.
  2. **Cylinder 3D:** letters wrapped around a rotating drum, sorted back to front (painter's
     algorithm) with the back face shaded.
  3. **Liquid Ribbon:** text running along moving cubic Bezier curves, each glyph turned to the
     curve's tangent.
  4. **Swiss Grid:** a modular grid with a diagonal pulse of scale and colour.
  5. **Radial Orbit:** rings of text rotating in opposite directions.
  6. **Kinetic Glitch:** RGB channel split and sliced scanlines from seeded noise, so a glitch
     repeats the same way each loop.
- **Controls:** weight, tracking, line height, scale, speed, amplitude, wave frequency and tilt;
  5 Google Fonts; 8 palettes plus custom colours; 4 poster ratios (1:1, 4:5, 9:16, 16:9).
- **Audio reactive:** a Web Audio analyser drives amplitude and scale from the microphone, an
  MP3/WAV file, or a built-in synthetic beat that needs no permission.
- **Exports:** PNG at 1x to 4x (up to 4320 px), an SVG of the current frame, and a looping WebM of
  3, 5 or 8 seconds. Snapshots are saved locally and any setup can be shared as a `#preset=` link.

![Preset gallery](docs/screenshots/presets.png)

## How it works

| Part | Code |
|---|---|
| Geometry: poster sizes, wave displacement, cylinder projection, Bezier sampling, polar placement | [`math.ts`](src/engine/math.ts) |
| The render loop and the six engines | [`renderer.ts`](src/engine/renderer.ts) |
| SVG export of the current frame | [`svgExporter.ts`](src/engine/svgExporter.ts) |
| Video: an offscreen canvas recorded with `captureStream` and `MediaRecorder` | [`videoRecorder.ts`](src/engine/videoRecorder.ts) |
| Audio analysis (mic, file, synthetic beat) into bass, mid and peak levels | [`audioEngine.ts`](src/engine/audioEngine.ts) |
| `#preset=` links: base64url JSON with validation on decode | [`presetCodec.ts`](src/engine/presetCodec.ts) |

Stack: React 18, TypeScript (strict), Vite 6, Tailwind CSS v4.

## Tests and CI

14 Vitest tests in [`engine.test.ts`](src/engine/engine.test.ts) cover poster dimensions, headline
normalisation, Wave Stack displacement and weight steps, a full `#preset=` round trip, and that
the SVG export is valid for all six engines. The GitHub Actions workflow runs ESLint, the tests
and the type-checked build on every push to `main`, then deploys to GitHub Pages.

```bash
npm install
npm run dev     # local dev server
npm run lint    # ESLint
npm test        # Vitest
npm run build   # type-check and build to dist/
```

## Limits and known issues

- **Video export is WebM.** It relies on `MediaRecorder`. Chrome and Firefox record WebM; Safari's
  support for WebM recording is limited, so the video button may not work there.
- **SVG export is one frame.** It is a still of the current moment, not an animated SVG.
- **Fonts come from Google Fonts.** Offline, the browser falls back to system fonts.
- **Microphone mode needs permission** and only works over HTTPS or on localhost.

## Project layout

```text
src/engine/      geometry, renderer, SVG and video export, audio, preset codec
src/components/  studio layout, sliders, audio panel, preset gallery, history drawer
src/types/       engines, fonts, palettes and presets
docs/            screenshots, promo reel and preview
```

## License

MIT. See [LICENSE](LICENSE).
