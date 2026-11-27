/*
 * File: src/components/AudioControlPanel.tsx
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: Audio-Reactive Mode control panel supporting Off, built-in Synthetic Beat Pulse,
 *              live Web Audio Microphone input, and drag-and-drop MP3/WAV audio file upload,
 *              complete with real-time Bass/Mid/Peak VU telemetry bars and sensitivity tuning.
 */

import React, { useRef, useState } from 'react';
import {
  Activity,
  AudioWaveform,
  Mic,
  Pause,
  Play,
  Upload,
  VolumeX,
} from 'lucide-react';
import {
  DEFAULT_STUDIO_CONFIG,
  type AudioMetrics,
  type AudioSourceMode,
} from '../types/studio';
import { TactileSlider } from './TactileSlider';

interface AudioControlPanelProps {
  mode: AudioSourceMode;
  audioMetrics: AudioMetrics;
  audioSensitivity: number;
  synthBpm: number;
  fileName: string | null;
  isFilePlaying: boolean;
  errorMessage: string | null;
  onSelectOff: () => void;
  onSelectSynth: () => void;
  onSelectMic: () => void;
  onUploadFile: (file: File) => void;
  onToggleFilePlayback: () => void;
  onChangeSensitivity: (val: number) => void;
  onChangeSynthBpm: (val: number) => void;
}

export const AudioControlPanel: React.FC<AudioControlPanelProps> = ({
  mode,
  audioMetrics,
  audioSensitivity,
  synthBpm,
  fileName,
  isFilePlaying,
  errorMessage,
  onSelectOff,
  onSelectSynth,
  onSelectMic,
  onUploadFile,
  onToggleFilePlayback,
  onChangeSensitivity,
  onChangeSynthBpm,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const audioFile = files[0];
    onUploadFile(audioFile);
  };

  return (
    <div className="space-y-3">
      {/* 4-mode Audio Source selector */}
      <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-[#f1eff7] p-1">
        <button
          type="button"
          onClick={onSelectOff}
          className={`flex flex-col items-center justify-center gap-1 rounded-lg py-2 text-[11px] font-medium transition-all ${
            mode === 'off'
              ? 'bg-[#141418] text-white shadow-sm'
              : 'text-[#4e4e5c] hover:bg-white/70 hover:text-[#141418]'
          }`}
        >
          <VolumeX className="h-3.5 w-3.5" />
          <span>Off</span>
        </button>

        <button
          type="button"
          onClick={onSelectSynth}
          className={`flex flex-col items-center justify-center gap-1 rounded-lg py-2 text-[11px] font-medium transition-all ${
            mode === 'synth'
              ? 'bg-[#141418] text-white shadow-sm'
              : 'text-[#4e4e5c] hover:bg-white/70 hover:text-[#141418]'
          }`}
        >
          <Activity className="h-3.5 w-3.5" />
          <span>Beat</span>
        </button>

        <button
          type="button"
          onClick={onSelectMic}
          className={`flex flex-col items-center justify-center gap-1 rounded-lg py-2 text-[11px] font-medium transition-all ${
            mode === 'mic'
              ? 'bg-[#141418] text-white shadow-sm'
              : 'text-[#4e4e5c] hover:bg-white/70 hover:text-[#141418]'
          }`}
        >
          <Mic className="h-3.5 w-3.5" />
          <span>Mic</span>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className={`flex flex-col items-center justify-center gap-1 rounded-lg py-2 text-[11px] font-medium transition-all ${
            mode === 'file'
              ? 'bg-[#141418] text-white shadow-sm'
              : 'text-[#4e4e5c] hover:bg-white/70 hover:text-[#141418]'
          }`}
        >
          <Upload className="h-3.5 w-3.5" />
          <span>Audio</span>
        </button>
      </div>

      {/* Drag and drop audio zone for MP3 / WAV tracks */}
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/*"
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed px-3 py-2.5 text-xs transition-colors ${
          dragActive
            ? 'border-[#141418] bg-[#e6e2f2]'
            : 'border-[#141418]/18 bg-[#f7f6fb] hover:border-[#141418]/35'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <AudioWaveform className="h-4 w-4 shrink-0 text-[#4e4e5c]" />
          <div className="min-w-0">
            <p className="truncate font-medium text-[#1b1b22]">
              {fileName && mode === 'file' ? fileName : 'Drop MP3 or WAV audio file'}
            </p>
            <p className="text-[10px] text-[#6d6d7b]">
              {mode === 'file'
                ? 'Click to swap track or toggle playback'
                : 'Modulates amplitude & poster scale live'}
            </p>
          </div>
        </div>
        {mode === 'file' && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFilePlayback();
            }}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#141418] text-white transition-transform hover:scale-105"
            title={isFilePlaying ? 'Pause Track' : 'Play Track'}
          >
            {isFilePlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
          </button>
        )}
      </div>

      {errorMessage && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-2 text-[11px] text-red-700">
          {errorMessage}
        </div>
      )}

      {/* Real-time 3-band telemetry meter */}
      {mode !== 'off' && (
        <div className="space-y-2 rounded-xl border border-[#141418]/10 bg-[#faf9fd] p-2.5">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[#6a6a78]">
            <span className="font-mono-tech">
              {mode === 'synth'
                ? `SYNTH PULSE (${synthBpm} BPM)`
                : mode === 'mic'
                  ? 'LIVE MICROPHONE FFT'
                  : 'TRACK ANALYSER FFT'}
            </span>
            <span className="font-mono-tech text-[#141418]">
              {Math.round(audioMetrics.level * 100)}%
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'BASS', value: audioMetrics.bass },
              { label: 'MID', value: audioMetrics.mid },
              { label: 'PEAK', value: audioMetrics.peak },
            ].map((band) => (
              <div key={band.label} className="space-y-1">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e4e1ee]">
                  <div
                    className="h-full rounded-full bg-[#141418] transition-[width] duration-75"
                    style={{ width: `${Math.round(band.value * 100)}%` }}
                  />
                </div>
                <div className="flex justify-between font-mono-tech text-[9px] text-[#6a6a78]">
                  <span>{band.label}</span>
                  <span>{Math.round(band.value * 100)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Synthetic beat BPM & reactivity sensitivity sliders */}
      {mode === 'synth' && (
        <TactileSlider
          label="Pulse Tempo"
          value={synthBpm}
          defaultValue={DEFAULT_STUDIO_CONFIG.synthBpm}
          min={60}
          max={180}
          step={1}
          formatValue={(v) => `${Math.round(v)} BPM`}
          onChange={onChangeSynthBpm}
        />
      )}

      {mode !== 'off' && (
        <TactileSlider
          label="Reactivity"
          value={audioSensitivity}
          defaultValue={DEFAULT_STUDIO_CONFIG.audioSensitivity}
          min={0}
          max={2}
          step={0.05}
          formatValue={(v) => `${Math.round(v * 100)}%`}
          onChange={onChangeSensitivity}
        />
      )}
    </div>
  );
};
