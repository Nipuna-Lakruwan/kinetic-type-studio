/*
 * File: src/components/StudioView.tsx
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: Primary Swiss editorial studio workspace for Kinetic Type Studio. Integrates
 *              the 60fps high-DPI poster canvas stage, play/pause + timeline scrubber transport,
 *              1-click preset strip, 6 kinetic engine controls, Google Font & motion sliders,
 *              8 editorial palettes + custom pickers, Web Audio reactivity panel, 4K PNG /
 *              Vector SVG / Looping WebM Video export suite, localStorage snapshot history,
 *              and shareable #preset=... URL copying.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioWaveform,
  BookmarkPlus,
  Check,
  ChevronDown,
  Clock,
  Download,
  FileCode2,
  Film,
  Grid3X3,
  Image as ImageIcon,
  Link2,
  Palette,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Type,
} from 'lucide-react';
import {
  ASPECT_RATIOS,
  DEFAULT_STUDIO_CONFIG,
  EDITORIAL_PALETTES,
  EXPORT_SCALES,
  FONT_OPTIONS,
  KINETIC_ENGINES,
  LOOP_DURATION_SECONDS,
  SHOWCASE_PRESETS,
  VIDEO_DURATIONS,
  type AudioMetrics,
  type AudioSourceMode,
  type SavedSnapshot,
  type ShowcasePreset,
  type StudioConfig,
} from '../types/studio';
import { computePosterDimensions, computePreviewDimensions } from '../engine/math';
import { renderKineticPoster, ZERO_AUDIO } from '../engine/renderer';
import { buildKineticPosterSVG } from '../engine/svgExporter';
import { recordLoopingWebmVideo } from '../engine/videoRecorder';
import { StudioAudioEngine } from '../engine/audioEngine';
import { buildShareableUrl } from '../engine/presetCodec';
import { TactileSlider } from './TactileSlider';
import { AudioControlPanel } from './AudioControlPanel';
import { PresetGalleryModal } from './PresetGalleryModal';
import { HistoryDrawer } from './HistoryDrawer';

const SNAPSHOT_STORAGE_KEY = 'kinetic_type_studio_snapshots_v1';

interface StudioViewProps {
  config: StudioConfig;
  onChangeConfig: React.Dispatch<React.SetStateAction<StudioConfig>>;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const StudioView: React.FC<StudioViewProps> = ({ config, onChangeConfig }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const audioEngineRef = useRef<StudioAudioEngine | null>(null);
  const configRef = useRef<StudioConfig>(config);
  configRef.current = config;

  // Animation clock & playback state
  const [isPlaying, setIsPlaying] = useState(true);
  const isPlayingRef = useRef(true);
  isPlayingRef.current = isPlaying;

  const timeRef = useRef(0);
  const [displayTime, setDisplayTime] = useState(0);
  const [fps, setFps] = useState(60);

  // Responsive canvas CSS dimensions
  const [stageBounds, setStageBounds] = useState({ width: 640, height: 640 });

  // Audio-reactive UI state
  const [audioMode, setAudioMode] = useState<AudioSourceMode>('off');
  const [audioMetrics, setAudioMetrics] = useState<AudioMetrics>(ZERO_AUDIO);
  const [audioFileName, setAudioFileName] = useState<string | null>(null);
  const [audioFilePlaying, setAudioFilePlaying] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  // Modals, drawers, toast & export progress
  const [presetsModalOpen, setPresetsModalOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [videoProgress, setVideoProgress] = useState<number | null>(null);

  // Accordion panels in the right Swiss inspector
  const [openSections, setOpenSections] = useState({
    engine: true,
    typography: true,
    palette: false,
    audio: false,
    export: true,
  });

  // Snapshot history persisted in localStorage
  const [snapshots, setSnapshots] = useState<SavedSnapshot[]>(() => {
    try {
      const raw = localStorage.getItem(SNAPSHOT_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedSnapshot[]) : [];
    } catch {
      return [];
    }
  });

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    try {
      localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(snapshots));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [snapshots]);

  // Initialize and clean up Web Audio engine
  useEffect(() => {
    const engine = new StudioAudioEngine();
    audioEngineRef.current = engine;
    return () => {
      engine.dispose();
      audioEngineRef.current = null;
    };
  }, []);

  // Measure available stage container space for responsive aspect-ratio canvas sizing
  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const maxW = Math.max(260, rect.width - 36);
      const maxH = Math.max(260, rect.height - 36);
      setStageBounds({ width: maxW, height: maxH });
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const previewDims = useMemo(
    () => computePreviewDimensions(config.aspectRatio, stageBounds.width, stageBounds.height),
    [config.aspectRatio, stageBounds.width, stageBounds.height]
  );

  const exportDims = useMemo(
    () => computePosterDimensions(config.aspectRatio, config.exportScale),
    [config.aspectRatio, config.exportScale]
  );

  // Main 60fps high-DPI Canvas 2D rendering loop
  useEffect(() => {
    let rafId = 0;
    let lastPerf = performance.now();
    let fpsFrames = 0;
    let fpsWindowStart = lastPerf;
    let lastUiSync = lastPerf;

    const renderFrame = (now: number) => {
      const dt = Math.min(0.1, (now - lastPerf) / 1000);
      lastPerf = now;

      if (isPlayingRef.current) {
        timeRef.current = (timeRef.current + dt) % LOOP_DURATION_SECONDS;
      }

      const currentConfig = configRef.current;
      const sampledAudio =
        audioEngineRef.current?.sample(timeRef.current, currentConfig.synthBpm) ?? ZERO_AUDIO;

      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.round(previewDims.width * dpr);
        const targetH = Math.round(previewDims.height * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          renderKineticPoster(
            ctx,
            previewDims.width,
            previewDims.height,
            currentConfig,
            timeRef.current,
            sampledAudio
          );
        }
      }

      fpsFrames++;
      if (now - fpsWindowStart >= 600) {
        const computedFps = Math.round((fpsFrames * 1000) / (now - fpsWindowStart));
        setFps(Math.min(120, Math.max(1, computedFps)));
        fpsFrames = 0;
        fpsWindowStart = now;
      }

      // Throttle React state sync for timeline scrubber and VU meter to ~18Hz
      if (now - lastUiSync >= 55) {
        setDisplayTime(timeRef.current);
        if (audioEngineRef.current && audioEngineRef.current.getMode() !== 'off') {
          setAudioMetrics(sampledAudio);
        }
        lastUiSync = now;
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [previewDims.height, previewDims.width]);

  // Spacebar toggles play/pause outside text inputs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const updateField = <K extends keyof StudioConfig>(key: K, value: StudioConfig[K]) => {
    onChangeConfig((prev) => ({ ...prev, [key]: value }));
  };

  const applyPreset = (preset: ShowcasePreset) => {
    onChangeConfig((prev) => ({
      ...prev,
      ...preset.config,
    }));
    showToast(`Applied preset: ${preset.title}`);
  };

  const handleScrubTime = (newTime: number) => {
    timeRef.current = newTime;
    setDisplayTime(newTime);
  };

  // Audio control handlers
  const handleSelectAudioOff = () => {
    audioEngineRef.current?.setOff();
    setAudioMode('off');
    setAudioMetrics(ZERO_AUDIO);
    setAudioFilePlaying(false);
    setAudioError(null);
  };

  const handleSelectAudioSynth = () => {
    audioEngineRef.current?.setSynthMode();
    setAudioMode('synth');
    setAudioError(null);
    setIsPlaying(true);
  };

  const handleSelectAudioMic = async () => {
    setAudioError(null);
    try {
      await audioEngineRef.current?.startMicrophone();
      setAudioMode('mic');
      setIsPlaying(true);
    } catch (err) {
      setAudioError(err instanceof Error ? err.message : 'Microphone permission denied.');
    }
  };

  const handleUploadAudioFile = async (file: File) => {
    setAudioError(null);
    try {
      await audioEngineRef.current?.loadAudioFile(file);
      setAudioMode('file');
      setAudioFileName(file.name);
      setAudioFilePlaying(true);
      setIsPlaying(true);
      showToast(`Audio loaded: ${file.name}`);
    } catch (err) {
      setAudioError(err instanceof Error ? err.message : 'Could not play uploaded audio file.');
    }
  };

  const handleToggleAudioFile = async () => {
    const playing = await audioEngineRef.current?.toggleFilePlayback();
    setAudioFilePlaying(Boolean(playing));
  };

  // Export 4K PNG
  const handleExportPng = () => {
    setIsExportingPng(true);
    window.setTimeout(() => {
      try {
        const { width, height } = computePosterDimensions(config.aspectRatio, config.exportScale);
        const offscreen = document.createElement('canvas');
        offscreen.width = width;
        offscreen.height = height;
        const ctx = offscreen.getContext('2d');
        if (!ctx) throw new Error('Unable to initialize export canvas.');

        const currentAudio =
          audioEngineRef.current?.sample(timeRef.current, config.synthBpm) ?? ZERO_AUDIO;
        renderKineticPoster(ctx, width, height, config, timeRef.current, currentAudio);

        offscreen.toBlob((blob) => {
          if (blob) {
            triggerBlobDownload(
              blob,
              `kinetic-type-${config.engine}-${width}x${height}.png`
            );
            showToast(`Exported PNG (${width}x${height})`);
          }
          setIsExportingPng(false);
        }, 'image/png');
      } catch {
        setIsExportingPng(false);
        showToast('PNG export failed.');
      }
    }, 30);
  };

  // Export Vector SVG snapshot
  const handleExportSvg = () => {
    const currentAudio =
      audioEngineRef.current?.sample(timeRef.current, config.synthBpm) ?? ZERO_AUDIO;
    const svgText = buildKineticPosterSVG(config, timeRef.current, currentAudio);
    const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    triggerBlobDownload(blob, `kinetic-type-${config.engine}.svg`);
    showToast('Exported Vector SVG snapshot');
  };

  // Export Looping WebM Video
  const handleExportVideo = async () => {
    if (videoProgress !== null) return;
    setVideoProgress(0.01);
    try {
      const blob = await recordLoopingWebmVideo({
        config,
        durationSeconds: config.videoDuration,
        sampleAudio: (t) => audioEngineRef.current?.sample(t, config.synthBpm) ?? ZERO_AUDIO,
        onProgress: (ratio) => setVideoProgress(ratio),
      });
      triggerBlobDownload(blob, `kinetic-type-${config.engine}-${config.videoDuration}s.webm`);
      showToast(`Exported ${config.videoDuration}s WebM video loop`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'WebM recording failed.');
    } finally {
      setVideoProgress(null);
    }
  };

  // Save snapshot to localStorage history
  const handleSaveSnapshot = () => {
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = 240;
    thumbCanvas.height = 240;
    const ctx = thumbCanvas.getContext('2d');
    if (ctx) {
      renderKineticPoster(ctx, 240, 240, config, timeRef.current, ZERO_AUDIO);
    }
    const paletteName =
      EDITORIAL_PALETTES.find((p) => p.id === config.paletteId)?.name ?? 'Custom';
    const firstLine = config.headline.split(/\r?\n/)[0]?.trim() || 'Untitled Poster';
    const snapshot: SavedSnapshot = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: firstLine.slice(0, 36),
      createdAt: new Date().toISOString(),
      engine: config.engine,
      paletteName,
      aspectRatio: config.aspectRatio,
      thumbnailDataUrl: thumbCanvas.toDataURL('image/png'),
      config: { ...config },
    };
    setSnapshots((prev) => [snapshot, ...prev].slice(0, 24));
    showToast('Saved snapshot to history');
  };

  // Copy shareable #preset=... URL
  const handleCopyShareLink = async () => {
    const shareUrl = buildShareableUrl(config);
    try {
      window.history.replaceState(null, '', shareUrl);
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      showToast('Shareable #preset link copied');
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      showToast('Updated URL hash with #preset link');
    }
  };

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activeEngineMeta = KINETIC_ENGINES.find((e) => e.id === config.engine) ?? KINETIC_ENGINES[0];

  return (
    <div className="studio-backdrop flex min-h-screen flex-col text-[#141418] lg:h-screen lg:overflow-hidden">
      {/* Floating Swiss Top Studio Header */}
      <header className="z-20 shrink-0 px-4 pt-3 pb-2">
        <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#141418]/10 bg-white/88 px-4 py-2.5 shadow-[0_8px_30px_rgba(20,20,24,0.05)] backdrop-blur-md">
          {/* Left brand identity */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#141418] text-white shadow-sm">
              <Type className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-baseline gap-1.5">
                <h1 className="text-sm font-semibold tracking-tight text-[#141418]">
                  Kinetic Type
                </h1>
                <span className="font-editorial text-lg italic leading-none text-[#4a4a59]">
                  Studio
                </span>
              </div>
              <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#6f6f7e]">
                {activeEngineMeta.badge} / {activeEngineMeta.name}
              </p>
            </div>
          </div>

          {/* Center Aspect Ratio switcher */}
          <div className="hidden items-center gap-1 rounded-full bg-[#efedf5] p-1 md:flex">
            {ASPECT_RATIOS.map((ratio) => {
              const active = config.aspectRatio === ratio.id;
              return (
                <button
                  key={ratio.id}
                  type="button"
                  onClick={() => updateField('aspectRatio', ratio.id)}
                  className={`rounded-full px-3 py-1 font-mono-tech text-[11px] font-medium transition-all ${
                    active
                      ? 'bg-[#141418] text-white shadow-xs'
                      : 'text-[#555564] hover:text-[#141418]'
                  }`}
                >
                  {ratio.label}
                </button>
              );
            })}
          </div>

          {/* Right studio action pills */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPresetsModalOpen(true)}
              className="flex items-center gap-1.5 rounded-full border border-[#141418]/12 bg-white px-3 py-1.5 text-xs font-medium text-[#1b1b22] transition-colors hover:bg-[#f2f0f8]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Presets</span>
            </button>

            <button
              type="button"
              onClick={handleSaveSnapshot}
              title="Save current poster snapshot to history"
              className="flex items-center gap-1.5 rounded-full border border-[#141418]/12 bg-white px-3 py-1.5 text-xs font-medium text-[#1b1b22] transition-colors hover:bg-[#f2f0f8]"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Save</span>
            </button>

            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              title="Open Snapshot History"
              className="relative flex items-center gap-1.5 rounded-full border border-[#141418]/12 bg-white px-3 py-1.5 text-xs font-medium text-[#1b1b22] transition-colors hover:bg-[#f2f0f8]"
            >
              <Clock className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">History</span>
              {snapshots.length > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#141418] px-1 font-mono-tech text-[9px] text-white">
                  {snapshots.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyShareLink}
              title="Copy shareable #preset URL"
              className="flex items-center gap-1.5 rounded-full border border-[#141418]/12 bg-white px-3 py-1.5 text-xs font-medium text-[#1b1b22] transition-colors hover:bg-[#f2f0f8]"
            >
              {copiedLink ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Link2 className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">{copiedLink ? 'Copied' : 'Share'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportPng}
              disabled={isExportingPng}
              className="flex items-center gap-1.5 rounded-full bg-[#141418] px-4 py-1.5 text-xs font-medium text-white shadow-sm transition-all hover:bg-[#2a2a33] disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{isExportingPng ? 'Rendering...' : `Export ${config.exportScale}x`}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main 2-column Studio Workspace: Center Canvas Stage + Right Swiss Inspector */}
      <main className="mx-auto flex w-full max-w-[1680px] flex-1 flex-col gap-4 px-4 pb-4 lg:flex-row lg:overflow-hidden">
        {/* Left/Center Live Kinetic Poster Stage + Transport + Preset Strip */}
        <section className="flex min-h-[480px] flex-1 flex-col gap-3 lg:min-h-0">
          {/* Interactive High-DPI Poster Canvas Viewport */}
          <div
            ref={stageContainerRef}
            className="relative flex flex-1 items-center justify-center overflow-hidden rounded-3xl border border-[#141418]/10 bg-white/55 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] backdrop-blur-xs"
          >
            {/* Floating technical status badge */}
            <div className="pointer-events-none absolute top-3.5 left-4 z-10 flex items-center gap-2">
              <span className="flex items-center gap-1.5 rounded-full border border-[#141418]/10 bg-white/88 px-2.5 py-1 font-mono-tech text-[10px] font-medium text-[#22222b] shadow-xs backdrop-blur-md">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isPlaying ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                {isPlaying ? 'LIVE' : 'PAUSED'} / {fps} FPS
              </span>
              {audioMode !== 'off' && (
                <span className="flex items-center gap-1.5 rounded-full border border-[#141418]/10 bg-[#141418] px-2.5 py-1 font-mono-tech text-[10px] font-medium text-white">
                  <AudioWaveform className="h-3 w-3" />
                  AUDIO {Math.round(audioMetrics.level * 100)}%
                </span>
              )}
            </div>

            <div className="pointer-events-none absolute top-3.5 right-4 z-10 hidden sm:flex items-center gap-2">
              <span className="rounded-full border border-[#141418]/10 bg-white/88 px-2.5 py-1 font-mono-tech text-[10px] text-[#4e4e5c] backdrop-blur-md">
                {exportDims.width} x {exportDims.height} PX ({config.exportScale}X)
              </span>
            </div>

            {/* Museum-framed Kinetic Poster Canvas */}
            <div
              className="relative overflow-hidden rounded-xl shadow-[0_24px_70px_rgba(20,20,28,0.22)] ring-1 ring-black/10 transition-[width,height] duration-150"
              style={{ width: previewDims.width, height: previewDims.height }}
            >
              <canvas
                ref={canvasRef}
                style={{ width: previewDims.width, height: previewDims.height }}
                className="block"
              />
            </div>

            {/* Toast Notification */}
            {toastMessage && (
              <div className="pointer-events-none absolute bottom-4 left-1/2 z-20 -translate-x-1/2 rounded-full bg-[#141418] px-4 py-2 font-mono-tech text-xs text-white shadow-lg">
                {toastMessage}
              </div>
            )}
          </div>

          {/* Floating Timeline Transport & 1-Click Curated Preset Strip */}
          <div className="shrink-0 space-y-2.5 rounded-2xl border border-[#141418]/10 bg-white/90 px-4 py-3 shadow-[0_8px_28px_rgba(20,20,24,0.05)] backdrop-blur-md">
            {/* Transport Row */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsPlaying((prev) => !prev)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#141418] text-white transition-transform hover:scale-105"
                title={isPlaying ? 'Pause animation (Space)' : 'Play animation (Space)'}
              >
                {isPlaying ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5 ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleScrubTime(0)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#141418]/12 bg-[#f5f4fa] text-[#33333f] transition-colors hover:bg-[#e8e5f2]"
                title="Reset timeline clock to 0.00s"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              {/* Interactive Timeline Scrubber */}
              <div className="flex flex-1 items-center gap-3">
                <input
                  type="range"
                  aria-label="Animation timeline scrubber"
                  min={0}
                  max={LOOP_DURATION_SECONDS}
                  step={0.02}
                  value={Number(displayTime.toFixed(2))}
                  onChange={(e) => {
                    setIsPlaying(false);
                    handleScrubTime(parseFloat(e.target.value));
                  }}
                  className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-[#e4e1ee] accent-[#141418]"
                />
                <span className="w-24 shrink-0 text-right font-mono-tech text-[11px] text-[#454554]">
                  {displayTime.toFixed(2)}s / {LOOP_DURATION_SECONDS}.00s
                </span>
              </div>
            </div>

            {/* 1-Click Curated Preset Strip */}
            <div className="thin-scrollbar flex items-center gap-1.5 overflow-x-auto pt-0.5 pb-0.5">
              <span className="mr-1 shrink-0 font-mono-tech text-[10px] font-medium uppercase tracking-wider text-[#747484]">
                Presets
              </span>
              {SHOWCASE_PRESETS.map((preset) => {
                const isSelected =
                  config.engine === preset.config.engine &&
                  config.paletteId === preset.config.paletteId &&
                  config.headline === preset.config.headline;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all ${
                      isSelected
                        ? 'border-[#141418] bg-[#141418] text-white'
                        : 'border-[#141418]/10 bg-[#f6f5fb] text-[#2a2a36] hover:border-[#141418]/30 hover:bg-white'
                    }`}
                  >
                    <span className="flex items-center -space-x-1">
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-white/60"
                        style={{ backgroundColor: preset.config.background }}
                      />
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-white/60"
                        style={{ backgroundColor: preset.config.accent }}
                      />
                    </span>
                    <span>{preset.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right Floating Swiss Inspector Sidebar */}
        <aside className="thin-scrollbar flex w-full shrink-0 flex-col gap-3 lg:w-[392px] lg:overflow-y-auto lg:pr-0.5">
          {/* Mobile Aspect Ratio Selector */}
          <div className="grid grid-cols-4 gap-1 rounded-2xl border border-[#141418]/10 bg-white/90 p-1.5 md:hidden">
            {ASPECT_RATIOS.map((ratio) => (
              <button
                key={ratio.id}
                type="button"
                onClick={() => updateField('aspectRatio', ratio.id)}
                className={`rounded-xl py-1.5 font-mono-tech text-[11px] font-medium ${
                  config.aspectRatio === ratio.id
                    ? 'bg-[#141418] text-white'
                    : 'text-[#555564]'
                }`}
              >
                {ratio.shortLabel}
              </button>
            ))}
          </div>

          {/* Section 1: Kinetic Engine & Editorial Copy */}
          <div className="rounded-2xl border border-[#141418]/10 bg-white/92 shadow-[0_8px_28px_rgba(20,20,24,0.04)] backdrop-blur-md">
            <button
              type="button"
              onClick={() => toggleSection('engine')}
              className="flex w-full items-center justify-between px-4 py-3.5 text-left"
            >
              <div className="flex items-center gap-2">
                <Grid3X3 className="h-4 w-4 text-[#141418]" />
                <span className="text-xs font-semibold uppercase tracking-wider text-[#141418]">
                  Engine & Copy
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono-tech text-[10px] text-[#6d6d7b]">
                  {activeEngineMeta.name}
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-[#6d6d7b] transition-transform ${
                    openSections.engine ? 'rotate-180' : ''
                  }`}
                />
              </div>
            </button>

            {openSections.engine && (
              <div className="space-y-3.5 border-t border-[#141418]/8 px-4 pt-3.5 pb-4">
                {/* 6 Kinetic Engine Selector Grid */}
                <div className="grid grid-cols-2 gap-1.5">
                  {KINETIC_ENGINES.map((engine) => {
                    const active = config.engine === engine.id;
                    return (
                      <button
                        key={engine.id}
                        type="button"
                        onClick={() => updateField('engine', engine.id)}
                        className={`flex flex-col rounded-xl border px-3 py-2 text-left transition-all ${
                          active
                            ? 'border-[#141418] bg-[#141418] text-white shadow-xs'
                            : 'border-[#141418]/10 bg-[#f7f6fb] text-[#1d1d26] hover:border-[#141418]/28 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold">{engine.name}</span>
                          <span
                            className={`font-mono-tech text-[10px] ${
                              active ? 'text-white/70' : 'text-[#787887]'
                            }`}
                          >
                            {engine.badge}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Multi-line Headline Input */}
                <div className="space-y-1">
                  <label className="flex items-center justify-between text-[11px] font-medium text-[#4a4a59]">
                    <span>Headline (multi-line)</span>
                    <span className="font-mono-tech text-[10px] text-[#80808f]">
                      Enter for lines
                    </span>
                  </label>
                  <textarea
                    rows={3}
                    value={config.headline}
                    onChange={(e) => updateField('headline', e.target.value)}
                    placeholder="KINETIC&#10;FORM&#10;IN MOTION"
                    className="w-full resize-none rounded-xl border border-[#141418]/12 bg-[#f7f6fb] px-3 py-2 text-xs font-medium text-[#141418] focus:border-[#141418]/45 focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Subtitle & Editorial Stamp */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[#4a4a59]">Subtitle</label>
                    <input
                      type="text"
                      value={config.subtitle}
                      onChange={(e) => updateField('subtitle', e.target.value)}
                      placeholder="EDITION 2026"
                      className="w-full rounded-xl border border-[#141418]/12 bg-[#f7f6fb] px-2.5 py-1.5 text-xs text-[#141418] focus:border-[#141418]/45 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[#4a4a59]">Stamp</label>
                    <input
                      type="text"
                      value={config.stamp}
                      onChange={(e) => updateField('stamp', e.target.value)}
                      placeholder="NO. 01 / 60FPS"
                      className="w-full rounded-xl border border-[#141418]/12 bg-[#f7f6fb] px-2.5 py-1.5 text-xs text-[#141418] focus:border-[#141418]/45 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Toggle Chips */}
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { key: 'uppercase' as const, label: 'CAPS' },
                    { key: 'italic' as const, label: 'Italic' },
                    { key: 'showFrameChrome' as const, label: 'Chrome' },
                    { key: 'showGridGuides' as const, label: 'Guides' },
                  ].map((toggle) => {
                    const active = config[toggle.key];
                    return (
                      <button
                        key={toggle.key}
                        type="button"
                        onClick={() => updateField(toggle.key, !active)}
                        className={`rounded-lg border py-1.5 font-mono-tech text-[10px] font-medium transition-colors ${
                          active
                            ? 'border-[#141418] bg-[#141418] text-white'
                            : 'border-[#141418]/12 bg-[#f7f6fb] text-[#555564] hover:bg-white'
                        }`}
                      >
                        {toggle.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Section 2: Typography & Motion Sliders */}
          <div className="rounded-2xl border border-[#141418]/10 bg-white/92 shadow-[0_8px_28px_rgba(20,20,24,0.04)] backdrop-blur-md">
            <button
              type="button"
              onClick={() => toggleSection('typography')}
              className="flex w-full items-center justify-between px-4 py-3.5 text-left"
            >
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[#141418]" />
                <span className="text-xs font-semibold uppercase tracking-wider text-[#141418]">
                  Typography & Motion
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono-tech text-[10px] text-[#6d6d7b]">
                  {config.fontFamily}
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-[#6d6d7b] transition-transform ${
                    openSections.typography ? 'rotate-180' : ''
                  }`}
                />
              </div>
            </button>

            {openSections.typography && (
              <div className="space-y-3 border-t border-[#141418]/8 px-4 pt-3.5 pb-4">
                {/* 5 Google Font Family Selector */}
                <div className="flex flex-wrap gap-1.5">
                  {FONT_OPTIONS.map((font) => {
                    const active = config.fontFamily === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() => updateField('fontFamily', font.id)}
                        style={{ fontFamily: font.cssFamily }}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs transition-all ${
                          active
                            ? 'border-[#141418] bg-[#141418] text-white'
                            : 'border-[#141418]/12 bg-[#f7f6fb] text-[#1d1d26] hover:border-[#141418]/30 hover:bg-white'
                        }`}
                      >
                        {font.label}
                      </button>
                    );
                  })}
                </div>

                {/* Tactile Fill-Bar Sliders */}
                <div className="space-y-2">
                  <TactileSlider
                    label="Weight"
                    value={config.weight}
                    defaultValue={DEFAULT_STUDIO_CONFIG.weight}
                    min={300}
                    max={900}
                    step={100}
                    formatValue={(v) => `${Math.round(v)}`}
                    onChange={(v) => updateField('weight', v)}
                  />
                  <TactileSlider
                    label="Tracking"
                    value={config.tracking}
                    defaultValue={DEFAULT_STUDIO_CONFIG.tracking}
                    min={-0.08}
                    max={0.4}
                    step={0.01}
                    formatValue={(v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}em`}
                    onChange={(v) => updateField('tracking', v)}
                  />
                  <TactileSlider
                    label="Line Height"
                    value={config.lineHeight}
                    defaultValue={DEFAULT_STUDIO_CONFIG.lineHeight}
                    min={0.75}
                    max={1.8}
                    step={0.02}
                    formatValue={(v) => `${v.toFixed(2)}x`}
                    onChange={(v) => updateField('lineHeight', v)}
                  />
                  <TactileSlider
                    label="Scale"
                    value={config.scale}
                    defaultValue={DEFAULT_STUDIO_CONFIG.scale}
                    min={0.4}
                    max={2.2}
                    step={0.02}
                    formatValue={(v) => `${Math.round(v * 100)}%`}
                    onChange={(v) => updateField('scale', v)}
                  />
                  <TactileSlider
                    label="Speed"
                    value={config.speed}
                    defaultValue={DEFAULT_STUDIO_CONFIG.speed}
                    min={0}
                    max={3}
                    step={0.05}
                    formatValue={(v) => `${v.toFixed(2)}x`}
                    onChange={(v) => updateField('speed', v)}
                  />
                  <TactileSlider
                    label="Amplitude"
                    value={config.amplitude}
                    defaultValue={DEFAULT_STUDIO_CONFIG.amplitude}
                    min={0}
                    max={2}
                    step={0.05}
                    formatValue={(v) => `${Math.round(v * 100)}%`}
                    onChange={(v) => updateField('amplitude', v)}
                  />
                  <TactileSlider
                    label="Wave Frequency"
                    value={config.frequency}
                    defaultValue={DEFAULT_STUDIO_CONFIG.frequency}
                    min={0.2}
                    max={4}
                    step={0.05}
                    formatValue={(v) => `${v.toFixed(2)} Hz`}
                    onChange={(v) => updateField('frequency', v)}
                  />
                  <TactileSlider
                    label="Perspective Tilt"
                    value={config.perspectiveTilt}
                    defaultValue={DEFAULT_STUDIO_CONFIG.perspectiveTilt}
                    min={-45}
                    max={45}
                    step={1}
                    formatValue={(v) => `${Math.round(v)} deg`}
                    onChange={(v) => updateField('perspectiveTilt', v)}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Section 3: Curated Editorial Palettes & Custom Color Pickers */}
          <div className="rounded-2xl border border-[#141418]/10 bg-white/92 shadow-[0_8px_28px_rgba(20,20,24,0.04)] backdrop-blur-md">
            <button
              type="button"
              onClick={() => toggleSection('palette')}
              className="flex w-full items-center justify-between px-4 py-3.5 text-left"
            >
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-[#141418]" />
                <span className="text-xs font-semibold uppercase tracking-wider text-[#141418]">
                  Editorial Palette
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1">
                  <span
                    className="h-3 w-3 rounded-full border border-black/15"
                    style={{ backgroundColor: config.background }}
                  />
                  <span
                    className="h-3 w-3 rounded-full border border-black/15"
                    style={{ backgroundColor: config.ink }}
                  />
                  <span
                    className="h-3 w-3 rounded-full border border-black/15"
                    style={{ backgroundColor: config.accent }}
                  />
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-[#6d6d7b] transition-transform ${
                    openSections.palette ? 'rotate-180' : ''
                  }`}
                />
              </div>
            </button>

            {openSections.palette && (
              <div className="space-y-3 border-t border-[#141418]/8 px-4 pt-3.5 pb-4">
                {/* 8 Curated Palettes */}
                <div className="grid grid-cols-2 gap-1.5">
                  {EDITORIAL_PALETTES.map((palette) => {
                    const active = config.paletteId === palette.id;
                    return (
                      <button
                        key={palette.id}
                        type="button"
                        onClick={() =>
                          onChangeConfig((prev) => ({
                            ...prev,
                            paletteId: palette.id,
                            background: palette.background,
                            ink: palette.ink,
                            accent: palette.accent,
                          }))
                        }
                        className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-left text-xs transition-all ${
                          active
                            ? 'border-[#141418] bg-[#141418] text-white'
                            : 'border-[#141418]/10 bg-[#f7f6fb] text-[#1d1d26] hover:border-[#141418]/28 hover:bg-white'
                        }`}
                      >
                        <span className="truncate font-medium">{palette.name}</span>
                        <span className="flex shrink-0 items-center -space-x-1">
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-white/60"
                            style={{ backgroundColor: palette.background }}
                          />
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-white/60"
                            style={{ backgroundColor: palette.ink }}
                          />
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-white/60"
                            style={{ backgroundColor: palette.accent }}
                          />
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Custom Background / Ink / Accent Color Pickers */}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {[
                    { label: 'Background', key: 'background' as const },
                    { label: 'Ink', key: 'ink' as const },
                    { label: 'Accent', key: 'accent' as const },
                  ].map((picker) => (
                    <label
                      key={picker.key}
                      className="flex cursor-pointer flex-col gap-1 rounded-xl border border-[#141418]/10 bg-[#f7f6fb] p-2 hover:border-[#141418]/25"
                    >
                      <span className="text-[10px] font-medium text-[#5c5c6b]">
                        {picker.label}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={config[picker.key]}
                          onChange={(e) =>
                            onChangeConfig((prev) => ({
                              ...prev,
                              paletteId: 'custom',
                              [picker.key]: e.target.value,
                            }))
                          }
                          className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                        />
                        <span className="font-mono-tech text-[10px] uppercase text-[#141418]">
                          {config[picker.key]}
                        </span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Section 4: Audio-Reactive Mode */}
          <div className="rounded-2xl border border-[#141418]/10 bg-white/92 shadow-[0_8px_28px_rgba(20,20,24,0.04)] backdrop-blur-md">
            <button
              type="button"
              onClick={() => toggleSection('audio')}
              className="flex w-full items-center justify-between px-4 py-3.5 text-left"
            >
              <div className="flex items-center gap-2">
                <AudioWaveform className="h-4 w-4 text-[#141418]" />
                <span className="text-xs font-semibold uppercase tracking-wider text-[#141418]">
                  Audio-Reactive Mode
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono-tech text-[10px] uppercase text-[#6d6d7b]">
                  {audioMode}
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-[#6d6d7b] transition-transform ${
                    openSections.audio ? 'rotate-180' : ''
                  }`}
                />
              </div>
            </button>

            {openSections.audio && (
              <div className="border-t border-[#141418]/8 px-4 pt-3.5 pb-4">
                <AudioControlPanel
                  mode={audioMode}
                  audioMetrics={audioMetrics}
                  audioSensitivity={config.audioSensitivity}
                  synthBpm={config.synthBpm}
                  fileName={audioFileName}
                  isFilePlaying={audioFilePlaying}
                  errorMessage={audioError}
                  onSelectOff={handleSelectAudioOff}
                  onSelectSynth={handleSelectAudioSynth}
                  onSelectMic={handleSelectAudioMic}
                  onUploadFile={handleUploadAudioFile}
                  onToggleFilePlayback={handleToggleAudioFile}
                  onChangeSensitivity={(v) => updateField('audioSensitivity', v)}
                  onChangeSynthBpm={(v) => updateField('synthBpm', v)}
                />
              </div>
            )}
          </div>

          {/* Section 5: 4K PNG, Vector SVG, and Looping WebM Video Export Suite */}
          <div className="rounded-2xl border border-[#141418]/10 bg-white/92 shadow-[0_8px_28px_rgba(20,20,24,0.04)] backdrop-blur-md">
            <button
              type="button"
              onClick={() => toggleSection('export')}
              className="flex w-full items-center justify-between px-4 py-3.5 text-left"
            >
              <div className="flex items-center gap-2">
                <Download className="h-4 w-4 text-[#141418]" />
                <span className="text-xs font-semibold uppercase tracking-wider text-[#141418]">
                  Export Suite
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono-tech text-[10px] text-[#6d6d7b]">
                  PNG / SVG / WEBM
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-[#6d6d7b] transition-transform ${
                    openSections.export ? 'rotate-180' : ''
                  }`}
                />
              </div>
            </button>

            {openSections.export && (
              <div className="space-y-3.5 border-t border-[#141418]/8 px-4 pt-3.5 pb-4">
                {/* 4K PNG Scale Selector */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[#4a4a59]">PNG Resolution Scale</span>
                    <span className="font-mono-tech text-[10px] text-[#6a6a78]">
                      {exportDims.width} x {exportDims.height} px
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {EXPORT_SCALES.map((scale) => (
                      <button
                        key={scale}
                        type="button"
                        onClick={() => updateField('exportScale', scale)}
                        className={`rounded-lg border py-1.5 font-mono-tech text-xs font-medium transition-colors ${
                          config.exportScale === scale
                            ? 'border-[#141418] bg-[#141418] text-white'
                            : 'border-[#141418]/12 bg-[#f7f6fb] text-[#454554] hover:bg-white'
                        }`}
                      >
                        {scale}x{scale === 4 ? ' (4K)' : ''}
                      </button>
                    ))}
                  </div>
                </div>

                {/* PNG & SVG Snapshot Export Buttons */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleExportPng}
                    disabled={isExportingPng}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-[#141418] px-3 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#2a2a35] disabled:opacity-60"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>{isExportingPng ? 'Saving...' : 'Download PNG'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportSvg}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-[#141418]/15 bg-[#f7f6fb] px-3 py-2.5 text-xs font-medium text-[#141418] transition-colors hover:bg-white"
                  >
                    <FileCode2 className="h-3.5 w-3.5" />
                    <span>Vector SVG</span>
                  </button>
                </div>

                {/* Looping WebM Video Recording Controls */}
                <div className="space-y-2 rounded-xl border border-[#141418]/10 bg-[#f7f6fb] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-[#1b1b22]">
                      Looping WebM Video
                    </span>
                    <div className="flex items-center gap-1">
                      {VIDEO_DURATIONS.map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => updateField('videoDuration', sec)}
                          className={`rounded-md px-2 py-0.5 font-mono-tech text-[10px] font-medium transition-colors ${
                            config.videoDuration === sec
                              ? 'bg-[#141418] text-white'
                              : 'bg-white text-[#525261] hover:text-[#141418]'
                          }`}
                        >
                          {sec}s
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleExportVideo}
                    disabled={videoProgress !== null}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#141418]/15 bg-white px-3 py-2 text-xs font-medium text-[#141418] transition-colors hover:bg-[#141418] hover:text-white disabled:cursor-wait disabled:opacity-80"
                  >
                    {videoProgress !== null ? (
                      <>
                        <span className="h-2 w-2 rounded-full bg-red-500 animate-rec-pulse" />
                        <span className="font-mono-tech">
                          Recording WebM {Math.round(videoProgress * 100)}%
                        </span>
                      </>
                    ) : (
                      <>
                        <Film className="h-3.5 w-3.5" />
                        <span>Record {config.videoDuration}s WebM Loop</span>
                      </>
                    )}
                  </button>

                  {videoProgress !== null && (
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e4e1ee]">
                      <div
                        className="h-full rounded-full bg-[#141418] transition-[width] duration-100"
                        style={{ width: `${Math.round(videoProgress * 100)}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </aside>
      </main>

      {/* Curated Preset Gallery Modal */}
      <PresetGalleryModal
        open={presetsModalOpen}
        activeEngine={activeEngineMeta.name}
        onClose={() => setPresetsModalOpen(false)}
        onSelectPreset={applyPreset}
      />

      {/* LocalStorage Snapshot History Drawer */}
      <HistoryDrawer
        open={historyOpen}
        snapshots={snapshots}
        onClose={() => setHistoryOpen(false)}
        onRestore={(snap) => {
          onChangeConfig(snap.config);
          showToast(`Restored snapshot: ${snap.name}`);
        }}
        onDelete={(id) => {
          setSnapshots((prev) => prev.filter((item) => item.id !== id));
        }}
        onClearAll={() => {
          setSnapshots([]);
          showToast('Cleared snapshot history');
        }}
      />
    </div>
  );
};
