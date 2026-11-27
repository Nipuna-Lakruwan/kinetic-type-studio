/*
 * File: src/engine/audioEngine.ts
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: Web Audio API reactive controller supporting live microphone streams, dropped
 *              MP3/WAV audio tracks via MediaElementAudioSourceNode, and a zero-permission
 *              built-in synthetic beat pulse mode for real-time amplitude & scale modulation.
 */

import type { AudioMetrics, AudioSourceMode } from '../types/studio';
import { clamp, evaluateSyntheticBeat } from './math';
import { ZERO_AUDIO } from './renderer';

export class StudioAudioEngine {
  private mode: AudioSourceMode = 'off';
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private audioElement: HTMLAudioElement | null = null;
  private fileSource: MediaElementAudioSourceNode | null = null;
  private fileUrl: string | null = null;
  private fileName: string | null = null;

  public getMode(): AudioSourceMode {
    return this.mode;
  }

  public getFileName(): string | null {
    return this.fileName;
  }

  public isFilePlaying(): boolean {
    return Boolean(this.audioElement && !this.audioElement.paused);
  }

  private ensureContext(): AudioContext {
    if (!this.audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new Ctx();
    }
    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume();
    }
    if (!this.analyser) {
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.78;
      this.freqData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
    }
    return this.audioCtx;
  }

  /**
   * Disconnects any active microphone or file audio streams cleanly without closing shared context.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  public stopLiveSources(): void {
    if (this.micSource) {
      this.micSource.disconnect();
      this.micSource = null;
    }
    if (this.micStream) {
      for (const track of this.micStream.getTracks()) {
        track.stop();
      }
      this.micStream = null;
    }
    if (this.audioElement) {
      this.audioElement.pause();
      this.audioElement.currentTime = 0;
    }
  }

  /**
   * Disables audio reactivity and releases active media streams.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  public setOff(): void {
    this.stopLiveSources();
    this.mode = 'off';
  }

  /**
   * Enables the built-in synthetic beat pulse test mode requiring zero permissions.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  public setSynthMode(): void {
    this.stopLiveSources();
    this.mode = 'synth';
  }

  /**
   * Requests microphone access via Web Audio API and routes it into the FFT AnalyserNode.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  public async startMicrophone(): Promise<void> {
    this.stopLiveSources();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Microphone API is unavailable in this browser context.');
    }
    const ctx = this.ensureContext();
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    this.micStream = stream;
    this.micSource = ctx.createMediaStreamSource(stream);
    if (this.analyser) {
      this.micSource.connect(this.analyser);
    }
    this.mode = 'mic';
  }

  /**
   * Loads an MP3/WAV file into an HTMLAudioElement connected to Web Audio AnalyserNode and speakers.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  public async loadAudioFile(file: File): Promise<void> {
    this.stopLiveSources();
    const ctx = this.ensureContext();

    if (this.fileUrl) {
      URL.revokeObjectURL(this.fileUrl);
    }
    this.fileUrl = URL.createObjectURL(file);
    this.fileName = file.name;

    if (!this.audioElement) {
      this.audioElement = new Audio();
      this.audioElement.loop = true;
      this.audioElement.crossOrigin = 'anonymous';
      this.fileSource = ctx.createMediaElementSource(this.audioElement);
      if (this.analyser) {
        this.fileSource.connect(this.analyser);
        this.analyser.connect(ctx.destination);
      }
    }

    this.audioElement.src = this.fileUrl;
    this.mode = 'file';
    await this.audioElement.play();
  }

  /**
   * Toggles playback for a loaded audio file.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  public async toggleFilePlayback(): Promise<boolean> {
    if (!this.audioElement) return false;
    if (this.audioCtx?.state === 'suspended') {
      await this.audioCtx.resume();
    }
    if (this.audioElement.paused) {
      await this.audioElement.play();
      return true;
    }
    this.audioElement.pause();
    return false;
  }

  /**
   * Samples normalized live audio metrics (level, bass, mid, peak in [0, 1]) for the current frame.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  public sample(timeSec: number, synthBpm: number): AudioMetrics {
    if (this.mode === 'off') {
      return ZERO_AUDIO;
    }
    if (this.mode === 'synth') {
      return evaluateSyntheticBeat(timeSec, synthBpm);
    }
    if (!this.analyser || !this.freqData) {
      return ZERO_AUDIO;
    }

    this.analyser.getByteFrequencyData(this.freqData);
    const bins = this.freqData.length;
    const bassEnd = Math.max(4, Math.floor(bins * 0.14));
    const midEnd = Math.max(bassEnd + 4, Math.floor(bins * 0.52));

    let bassSum = 0;
    let midSum = 0;
    let totalSum = 0;
    let maxVal = 0;

    for (let i = 0; i < bins; i++) {
      const v = this.freqData[i] / 255;
      totalSum += v;
      if (v > maxVal) maxVal = v;
      if (i < bassEnd) bassSum += v;
      else if (i < midEnd) midSum += v;
    }

    const bass = clamp((bassSum / bassEnd) * 1.25, 0, 1);
    const mid = clamp((midSum / (midEnd - bassEnd)) * 1.35, 0, 1);
    const level = clamp((totalSum / bins) * 1.65, 0, 1);
    return {
      level,
      bass,
      mid,
      peak: clamp(maxVal, 0, 1),
    };
  }

  /**
   * Releases all audio resources when the component unmounts.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  public dispose(): void {
    this.stopLiveSources();
    if (this.fileUrl) {
      URL.revokeObjectURL(this.fileUrl);
      this.fileUrl = null;
    }
    if (this.audioCtx) {
      void this.audioCtx.close();
      this.audioCtx = null;
    }
    this.analyser = null;
    this.freqData = null;
  }
}
