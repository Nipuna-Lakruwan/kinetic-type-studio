/*
 * File: src/engine/svgExporter.ts
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: Pure Vector SVG snapshot exporter for Kinetic Type Studio. Generates crisp,
 *              self-contained SVG markup mirroring the active engine, typography geometry,
 *              editorial palettes, guides, and chrome at the exact current animation timestamp.
 */

import {
  KINETIC_ENGINES,
  type AudioMetrics,
  type StudioConfig,
} from '../types/studio';
import {
  applyAudioModulation,
  clamp,
  computePosterDimensions,
  computeTypographyLayout,
  deterministicSignedNoise,
  evaluateCubicBezier,
  evaluateRadialOrbitGlyph,
  evaluateWaveDisplacement,
  normalizeHeadlineLines,
  projectCylinderRows,
  resolveCssFontFamily,
} from './math';
import { ZERO_AUDIO } from './renderer';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Generates a complete, standalone Vector SVG document string for the current studio configuration
 * and animation time frame. Works in both browser and Node/Vitest environments.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function buildKineticPosterSVG(
  config: StudioConfig,
  timeSec: number,
  audio: AudioMetrics = ZERO_AUDIO
): string {
  const { width, height } = computePosterDimensions(config.aspectRatio, 1);
  const minDim = Math.min(width, height);
  const pad = minDim * 0.055;
  const fontCss = escapeXml(resolveCssFontFamily(config.fontFamily));
  const fontStyle = config.italic ? 'italic' : 'normal';
  const { effectiveAmplitude, effectiveScale } = applyAudioModulation(
    config.amplitude,
    config.scale,
    audio,
    config.audioSensitivity
  );

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`
  );
  parts.push(`  <rect width="${width}" height="${height}" fill="${escapeXml(config.background)}" />`);

  // Optional Swiss architectural grid guides
  if (config.showGridGuides) {
    const innerW = width - pad * 2;
    const innerH = height - pad * 2;
    parts.push(`  <g stroke="${escapeXml(config.ink)}" stroke-opacity="0.12" fill="none" stroke-width="1.2">`);
    parts.push(`    <rect x="${pad.toFixed(1)}" y="${pad.toFixed(1)}" width="${innerW.toFixed(1)}" height="${innerH.toFixed(1)}" />`);
    for (let i = 1; i < 4; i++) {
      const gx = (pad + (innerW * i) / 4).toFixed(1);
      const gy = (pad + (innerH * i) / 4).toFixed(1);
      parts.push(`    <line x1="${gx}" y1="${pad.toFixed(1)}" x2="${gx}" y2="${(height - pad).toFixed(1)}" stroke-opacity="0.07" />`);
      parts.push(`    <line x1="${pad.toFixed(1)}" y1="${gy}" x2="${(width - pad).toFixed(1)}" y2="${gy}" stroke-opacity="0.07" />`);
    }
    parts.push('  </g>');
  }

  const layout = computeTypographyLayout(
    config.headline,
    width,
    height,
    effectiveScale,
    config.lineHeight,
    config.tracking,
    config.uppercase
  );
  const letterSpacingAttr = `${layout.trackingPx.toFixed(2)}px`;

  if (config.engine === 'wave-stack') {
    const targetRows = Math.max(7, layout.lines.length * 2 + 1);
    const rowSpacing = clamp(
      (height * 0.72) / targetRows,
      layout.fontSize * 0.62,
      layout.lineAdvance * 1.15
    );
    const totalStackH = (targetRows - 1) * rowSpacing;
    const tiltDeg = config.perspectiveTilt * 0.25;

    parts.push(
      `  <g transform="translate(${(width / 2).toFixed(1)} ${(height / 2).toFixed(1)}) rotate(${tiltDeg.toFixed(2)})" font-family="${fontCss}" font-style="${fontStyle}" text-anchor="middle" dominant-baseline="central">`
    );
    for (let r = 0; r < targetRows; r++) {
      const text = escapeXml(layout.lines[r % layout.lines.length]);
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
      const isHero = r === Math.floor(targetRows / 2);
      const isOutline = !isHero && r % 3 === 0;
      const dist = Math.abs(r - (targetRows - 1) / 2) / Math.max(1, (targetRows - 1) / 2);
      const fs = (layout.fontSize * (isHero ? 1.08 : 0.94 - dist * 0.12)).toFixed(1);
      const skewDeg = ((Math.atan(wave.skewX) * 180) / Math.PI).toFixed(2);
      const fillAttr = isHero
        ? `fill="${escapeXml(config.accent)}"`
        : isOutline
          ? `fill="none" stroke="${escapeXml(config.ink)}" stroke-width="2" stroke-opacity="${(0.78 - dist * 0.25).toFixed(2)}"`
          : `fill="${escapeXml(config.ink)}" fill-opacity="${(0.95 - dist * 0.35).toFixed(2)}"`;

      parts.push(
        `    <text transform="translate(${wave.offsetX.toFixed(1)} ${(baseY + wave.offsetY).toFixed(1)}) skewX(${skewDeg})" font-size="${fs}" font-weight="${wave.oscillatedWeight}" letter-spacing="${letterSpacingAttr}" ${fillAttr}>${text}</text>`
      );
    }
    parts.push('  </g>');
  } else if (config.engine === 'cylinder-3d') {
    const rowCount = 12;
    const radiusPx = minDim * 0.32 * clamp(config.lineHeight, 0.8, 1.35);
    const projections = projectCylinderRows(
      rowCount,
      timeSec,
      config.speed,
      radiusPx,
      config.perspectiveTilt,
      effectiveAmplitude
    );
    parts.push(
      `  <g transform="translate(${(width / 2).toFixed(1)} ${(height / 2).toFixed(1)}) rotate(${(config.perspectiveTilt * 0.38).toFixed(2)})" font-family="${fontCss}" font-style="${fontStyle}" font-weight="${config.weight}" text-anchor="middle" dominant-baseline="central">`
    );
    for (const proj of projections) {
      const text = escapeXml(layout.lines[proj.rowIndex % layout.lines.length]);
      const isAccent = proj.rowIndex % layout.lines.length === 0 && proj.isFrontFace;
      const styleAttrs = proj.isFrontFace
        ? `fill="${escapeXml(isAccent ? config.accent : config.ink)}" fill-opacity="${proj.alpha.toFixed(2)}"`
        : `fill="none" stroke="${escapeXml(config.ink)}" stroke-width="1.8" stroke-opacity="${(proj.alpha * 1.4).toFixed(2)}"`;
      const sy = proj.isFrontFace ? proj.scaleY : -proj.scaleY;
      parts.push(
        `    <text transform="translate(${proj.projectedXOffset.toFixed(1)} ${proj.projectedY.toFixed(1)}) scale(${proj.scaleX.toFixed(3)} ${sy.toFixed(3)})" font-size="${(layout.fontSize * 0.92).toFixed(1)}" letter-spacing="${letterSpacingAttr}" ${styleAttrs}>${text}</text>`
      );
    }
    parts.push('  </g>');
  } else if (config.engine === 'liquid-ribbon') {
    const lines = normalizeHeadlineLines(config.headline, config.uppercase);
    const phrase = `${lines.join('  /  ')}  *  `;
    const chars = Array.from(phrase);
    const ribbonCount = 5;
    const fontSize = clamp(minDim * 0.088 * effectiveScale, 18, minDim * 0.22);
    const ribbonSpacing = (height * 0.68) / Math.max(1, ribbonCount - 1);
    const startY = height * 0.16;
    const waveAmp = minDim * 0.14 * effectiveAmplitude;
    const glyphCount = Math.max(22, Math.round(32 / clamp(effectiveScale, 0.55, 1.8)));

    parts.push(
      `  <g transform="rotate(${(config.perspectiveTilt * 0.35).toFixed(2)} ${(width / 2).toFixed(1)} ${(height / 2).toFixed(1)})" font-family="${fontCss}" font-style="${fontStyle}" font-weight="${config.weight}" text-anchor="middle" dominant-baseline="central">`
    );
    for (let r = 0; r < ribbonCount; r++) {
      const baseY = startY + r * ribbonSpacing;
      const dir = r % 2 === 0 ? 1 : -1;
      const phase = timeSec * config.speed * 1.65 * dir + r * config.frequency * 0.9;
      const p0 = { x: -width * 0.14, y: baseY + Math.sin(phase) * waveAmp * 0.7 };
      const p1 = { x: width * 0.26, y: baseY - Math.cos(phase * 1.15) * waveAmp * 1.25 };
      const p2 = { x: width * 0.74, y: baseY + Math.sin(phase * 0.95 + 1.2) * waveAmp * 1.25 };
      const p3 = { x: width * 1.14, y: baseY - Math.cos(phase + 0.6) * waveAmp * 0.7 };
      const isHero = r === Math.floor(ribbonCount / 2);

      parts.push(
        `    <path d="M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} C ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}, ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}" fill="none" stroke="${escapeXml(isHero ? config.accent : config.ink)}" stroke-opacity="${isHero ? '0.92' : '0.12'}" stroke-width="${(fontSize * 1.38).toFixed(1)}" />`
      );
      const crawlOffset = ((timeSec * config.speed * 0.16 * dir) % 1 + 1) % 1;
      const fill = isHero
        ? config.paletteId === 'bauhaus-red'
          ? '#f7f4ec'
          : config.background
        : config.ink;
      for (let g = 0; g < glyphCount; g++) {
        const u = (g / glyphCount + crawlOffset) % 1;
        const pt = evaluateCubicBezier(p0, p1, p2, p3, u);
        const deg = ((pt.angleRad * 180) / Math.PI).toFixed(1);
        const ch = escapeXml(chars[g % chars.length]);
        parts.push(
          `    <text transform="translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) rotate(${deg})" font-size="${(fontSize * (isHero ? 1.04 : 0.9)).toFixed(1)}" fill="${escapeXml(fill)}">${ch}</text>`
        );
      }
    }
    parts.push('  </g>');
  } else if (config.engine === 'swiss-grid') {
    const lines = normalizeHeadlineLines(config.headline, config.uppercase);
    const chars = Array.from(lines.join('').replace(/\s+/g, ''));
    const safeChars = chars.length > 0 ? chars : ['K', 'I', 'N', 'E', 'T', 'I', 'C'];
    const gridPad = minDim * 0.095;
    const cols = width > height ? 6 : 4;
    const rows = height > width ? 6 : 4;
    const cellW = (width - gridPad * 2) / cols;
    const cellH = (height - gridPad * 2) / rows;
    const cellMin = Math.min(cellW, cellH);

    parts.push(
      `  <g font-family="${fontCss}" font-style="${fontStyle}" font-weight="${config.weight}" text-anchor="middle" dominant-baseline="central">`
    );
    let idx = 0;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const cellX = gridPad + col * cellW;
        const cellY = gridPad + row * cellH;
        const phase = timeSec * config.speed * 2.4 - (col * 0.55 + row * 0.72) * config.frequency;
        const pulse = (Math.sin(phase) + 1) * 0.5;
        const isInverted = pulse > 0.78;
        const ch = escapeXml(safeChars[idx % safeChars.length]);
        idx++;
        const fs = clamp(
          cellMin * 0.62 * (0.62 + pulse * 0.46 * clamp(effectiveAmplitude, 0.25, 1.8)) * clamp(effectiveScale, 0.5, 1.5),
          14,
          cellMin * 0.92
        );
        if (isInverted) {
          parts.push(
            `    <rect x="${(cellX + 2).toFixed(1)}" y="${(cellY + 2).toFixed(1)}" width="${(cellW - 4).toFixed(1)}" height="${(cellH - 4).toFixed(1)}" fill="${escapeXml(config.accent)}" />`
          );
        } else {
          parts.push(
            `    <rect x="${cellX.toFixed(1)}" y="${cellY.toFixed(1)}" width="${cellW.toFixed(1)}" height="${cellH.toFixed(1)}" fill="none" stroke="${escapeXml(config.ink)}" stroke-opacity="0.2" />`
          );
        }
        const textFill = isInverted
          ? config.paletteId === 'bauhaus-red'
            ? '#f7f4ec'
            : config.background
          : config.ink;
        parts.push(
          `    <text x="${(cellX + cellW / 2).toFixed(1)}" y="${(cellY + cellH / 2).toFixed(1)}" font-size="${fs.toFixed(1)}" fill="${escapeXml(textFill)}" fill-opacity="${isInverted ? '1' : (0.32 + pulse * 0.68).toFixed(2)}">${ch}</text>`
        );
      }
    }
    parts.push('  </g>');
  } else if (config.engine === 'radial-orbit') {
    const lines = normalizeHeadlineLines(config.headline, config.uppercase);
    const phrase = `${lines.join('  *  ')}  *  `;
    const cx = width / 2;
    const cy = height / 2;
    const tiltNorm = clamp(config.perspectiveTilt / 45, -1, 1);
    const squashY = clamp(1 - Math.abs(tiltNorm) * 0.35, 0.55, 1);
    const ringCount = 4;
    const maxR = minDim * 0.41 * clamp(effectiveScale, 0.65, 1.2);
    const minR = minDim * 0.15 * clamp(effectiveScale, 0.65, 1.2);

    parts.push(
      `  <g font-family="${fontCss}" font-style="${fontStyle}" font-weight="${config.weight}" text-anchor="middle" dominant-baseline="central">`
    );
    for (let ring = 0; ring < ringCount; ring++) {
      const frac = ring / (ringCount - 1);
      const r = minR + frac * (maxR - minR);
      const dir = ring % 2 === 0 ? 1 : -1;
      const rot = timeSec * config.speed * (0.42 + (1 - frac) * 0.35) * dir;
      const isAccent = ring === ringCount - 2;
      parts.push(
        `    <ellipse cx="${cx}" cy="${cy}" rx="${r.toFixed(1)}" ry="${(r * squashY).toFixed(1)}" fill="none" stroke="${escapeXml(isAccent ? config.accent : config.ink)}" stroke-opacity="${isAccent ? '0.45' : '0.16'}" />`
      );
      const chars = Array.from(phrase.repeat(ring < 1 ? 1 : ring < 3 ? 2 : 3));
      const fs = clamp(minDim * (0.042 + frac * 0.022) * clamp(effectiveScale, 0.6, 1.4), 11, minDim * 0.11);
      for (let i = 0; i < chars.length; i++) {
        if (chars[i] === ' ') continue;
        const p = evaluateRadialOrbitGlyph(cx, cy, r, i, chars.length, rot, tiltNorm);
        const deg = ((p.tangentRad * 180) / Math.PI).toFixed(1);
        parts.push(
          `    <text transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${deg})" font-size="${fs.toFixed(1)}" fill="${escapeXml(isAccent ? config.accent : config.ink)}">${escapeXml(chars[i])}</text>`
        );
      }
    }
    const coreR = minR * 0.56;
    parts.push(`    <circle cx="${cx}" cy="${cy}" r="${coreR.toFixed(1)}" fill="${escapeXml(config.accent)}" />`);
    parts.push(
      `    <text x="${cx}" y="${cy}" font-size="${(coreR * 0.62).toFixed(1)}" font-weight="800" fill="${escapeXml(config.paletteId === 'bauhaus-red' ? '#f7f4ec' : config.background)}">${escapeXml((lines[0] || 'TYPE').slice(0, 4))}</text>`
    );
    parts.push('  </g>');
  } else {
    // kinetic-glitch vector representation with RGB channel splits
    const startY = -((layout.lines.length - 1) * layout.lineAdvance) / 2;
    const shift = width * 0.016 * effectiveAmplitude;
    const timeBucket = Math.floor(timeSec * config.speed * 14);
    const jitter = deterministicSignedNoise(timeBucket * 3.1) * width * 0.012 * effectiveAmplitude;
    const layers = [
      { dx: -shift + jitter, dy: -shift * 0.25, color: '#ff2d5f', opacity: '0.82' },
      { dx: shift + jitter, dy: shift * 0.25, color: '#00f0d2', opacity: '0.82' },
      { dx: jitter, dy: 0, color: config.ink, opacity: '1' },
    ];
    for (const layer of layers) {
      parts.push(
        `  <g transform="translate(${(width / 2 + layer.dx).toFixed(1)} ${(height / 2 + layer.dy).toFixed(1)}) rotate(${(config.perspectiveTilt * 0.18).toFixed(2)})" font-family="${fontCss}" font-style="${fontStyle}" font-weight="${config.weight}" font-size="${(layout.fontSize * 1.12).toFixed(1)}" letter-spacing="${letterSpacingAttr}" text-anchor="middle" dominant-baseline="central" fill="${escapeXml(layer.color)}" fill-opacity="${layer.opacity}">`
      );
      for (let i = 0; i < layout.lines.length; i++) {
        parts.push(
          `    <text x="0" y="${(startY + i * layout.lineAdvance).toFixed(1)}">${escapeXml(layout.lines[i])}</text>`
        );
      }
      parts.push('  </g>');
    }
  }

  // Optional editorial poster header & stamp chrome
  if (config.showFrameChrome) {
    const metaSize = clamp(minDim * 0.0185, 10, 32);
    const engineMeta = KINETIC_ENGINES.find((e) => e.id === config.engine);
    const topY = (pad * 0.52).toFixed(1);
    const botY = (height - pad * 0.52).toFixed(1);
    parts.push(
      `  <g font-family="'JetBrains Mono', monospace" font-size="${metaSize.toFixed(1)}" font-weight="500" dominant-baseline="central">`
    );
    if (config.subtitle.trim()) {
      parts.push(
        `    <text x="${pad.toFixed(1)}" y="${topY}" fill="${escapeXml(config.ink)}" fill-opacity="0.78">${escapeXml(config.subtitle.trim().toUpperCase())}</text>`
      );
    }
    parts.push(
      `    <text x="${(width - pad).toFixed(1)}" y="${topY}" text-anchor="end" fill="${escapeXml(config.ink)}" fill-opacity="0.65">${escapeXml(`${engineMeta?.badge ?? '01'} / ${timeSec.toFixed(2)}S`)}</text>`
    );
    if (config.stamp.trim()) {
      const stampText = escapeXml(config.stamp.trim().toUpperCase());
      const pillW = Math.max(96, config.stamp.trim().length * metaSize * 0.65 + metaSize * 1.4);
      const pillH = metaSize * 1.65;
      parts.push(
        `    <rect x="${pad.toFixed(1)}" y="${(height - pad * 0.52 - pillH / 2).toFixed(1)}" width="${pillW.toFixed(1)}" height="${pillH.toFixed(1)}" rx="${(pillH / 2).toFixed(1)}" fill="${escapeXml(config.accent)}" />`
      );
      parts.push(
        `    <text x="${(pad + metaSize * 0.7).toFixed(1)}" y="${botY}" fill="${escapeXml(config.paletteId === 'bauhaus-red' ? '#f7f4ec' : config.background)}">${stampText}</text>`
      );
    }
    parts.push('  </g>');
  }

  parts.push('</svg>');
  return parts.join('\n');
}
