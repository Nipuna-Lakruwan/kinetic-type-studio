/*
 * File: src/components/PresetGalleryModal.tsx
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: Curated 8-preset interactive modal gallery. Renders live animated miniature
 *              Canvas 2D poster previews for every preset across all 6 kinetic engines and
 *              applies any selected preset to the studio with one click.
 */

import React, { useEffect, useRef } from 'react';
import { Sparkles, X } from 'lucide-react';
import {
  DEFAULT_STUDIO_CONFIG,
  SHOWCASE_PRESETS,
  type ShowcasePreset,
  type StudioConfig,
} from '../types/studio';
import { renderKineticPoster } from '../engine/renderer';

interface PresetGalleryModalProps {
  open: boolean;
  activeEngine: string;
  onClose: () => void;
  onSelectPreset: (preset: ShowcasePreset) => void;
}

interface PresetCardPreviewProps {
  preset: ShowcasePreset;
  onSelect: () => void;
}

const PresetCardPreview: React.FC<PresetCardPreviewProps> = ({ preset, onSelect }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const merged: StudioConfig = {
      ...DEFAULT_STUDIO_CONFIG,
      ...preset.config,
    };

    let rafId = 0;
    const start = performance.now();
    const width = 360;
    const height = 270;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const draw = (now: number) => {
      const elapsed = (now - start) / 1000;
      renderKineticPoster(ctx, width, height, merged, elapsed);
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [preset]);

  return (
    <button
      type="button"
      onClick={onSelect}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#141418]/10 bg-white text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#141418]/30 hover:shadow-lg"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#141418]">
        <canvas ref={canvasRef} className="h-full w-full object-cover" />
        <div className="pointer-events-none absolute top-2.5 left-2.5 flex items-center gap-1.5">
          <span className="rounded-full bg-black/65 px-2.5 py-0.5 font-mono-tech text-[10px] font-medium text-white backdrop-blur-sm">
            {preset.category}
          </span>
          {preset.config.aspectRatio && (
            <span className="rounded-full bg-white/85 px-2 py-0.5 font-mono-tech text-[10px] font-medium text-[#141418] backdrop-blur-sm">
              {preset.config.aspectRatio}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3.5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#141418] group-hover:underline">
              {preset.title}
            </h3>
            <div className="flex items-center gap-1">
              <span
                className="h-3 w-3 rounded-full border border-black/15"
                style={{ backgroundColor: preset.config.background }}
              />
              <span
                className="h-3 w-3 rounded-full border border-black/15"
                style={{ backgroundColor: preset.config.ink }}
              />
              <span
                className="h-3 w-3 rounded-full border border-black/15"
                style={{ backgroundColor: preset.config.accent }}
              />
            </div>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#5c5c6b]">{preset.description}</p>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-[#141418]/8 pt-2.5 font-mono-tech text-[10px] text-[#6d6d7b]">
          <span>{preset.config.fontFamily}</span>
          <span className="font-semibold text-[#141418]">Load Preset -&gt;</span>
        </div>
      </div>
    </button>
  );
};

export const PresetGalleryModal: React.FC<PresetGalleryModalProps> = ({
  open,
  activeEngine,
  onClose,
  onSelectPreset,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141418]/45 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/60 bg-[#f6f4fb] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#141418]/10 bg-white/85 px-6 py-4 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#141418] text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-[#141418]">
                Curated Preset <span className="font-editorial italic font-normal text-xl">Gallery</span>
              </h2>
              <p className="text-xs text-[#646474]">
                8 live-rendered Swiss editorial kinetic poster compositions (current engine: {activeEngine})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#141418]/10 bg-white text-[#33333e] transition-colors hover:bg-[#141418] hover:text-white"
            aria-label="Close preset gallery"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live 8-preset grid */}
        <div className="thin-scrollbar grid grid-cols-1 gap-4 overflow-y-auto p-6 sm:grid-cols-2 lg:grid-cols-4">
          {SHOWCASE_PRESETS.map((preset) => (
            <PresetCardPreview
              key={preset.id}
              preset={preset}
              onSelect={() => {
                onSelectPreset(preset);
                onClose();
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
