/*
 * File: src/engine/videoRecorder.ts
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: High-resolution looping WebM video exporter powered by offscreen Canvas 2D,
 *              canvas.captureStream(60), and MediaRecorder with selectable 3s/5s/8s durations
 *              and real-time recording progress callbacks.
 */

import type { AudioMetrics, StudioConfig, VideoDurationSeconds } from '../types/studio';
import { computePosterDimensions } from './math';
import { renderKineticPoster } from './renderer';

export interface VideoExportOptions {
  config: StudioConfig;
  durationSeconds: VideoDurationSeconds;
  sampleAudio: (timeSec: number) => AudioMetrics;
  onProgress: (ratio: number) => void;
}

function pickSupportedWebmMime(): string {
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  if (typeof MediaRecorder === 'undefined') {
    return '';
  }
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

/**
 * Records a clean looping WebM video directly from a dedicated high-resolution canvas stream
 * without disturbing the interactive preview canvas.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function recordLoopingWebmVideo(options: VideoExportOptions): Promise<Blob> {
  const { config, durationSeconds, sampleAudio, onProgress } = options;

  return new Promise((resolve, reject) => {
    if (typeof MediaRecorder === 'undefined') {
      reject(new Error('MediaRecorder is not supported in this browser.'));
      return;
    }

    const mimeType = pickSupportedWebmMime();
    if (!mimeType) {
      reject(new Error('WebM video recording is not supported by this browser.'));
      return;
    }

    // Export at crisp 1080p-class resolution (scale 1 of base dimensions: 1080x1350 / 1920x1080)
    const { width, height } = computePosterDimensions(config.aspectRatio, 1);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('Could not initialize offscreen 2D canvas context.'));
      return;
    }

    const stream = canvas.captureStream(60);
    const chunks: BlobPart[] = [];
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 10_000_000,
    });

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    recorder.onerror = () => {
      reject(new Error('Video recording failed unexpectedly.'));
    };

    recorder.onstop = () => {
      onProgress(1);
      resolve(new Blob(chunks, { type: mimeType }));
    };

    const startPerf = performance.now();
    const durationMs = durationSeconds * 1000;
    recorder.start(120);

    const step = (now: number) => {
      const elapsedMs = now - startPerf;
      const elapsedSec = elapsedMs / 1000;
      const audio = sampleAudio(elapsedSec);
      renderKineticPoster(ctx, width, height, config, elapsedSec, audio);
      onProgress(Math.min(0.99, elapsedMs / durationMs));

      if (elapsedMs < durationMs) {
        requestAnimationFrame(step);
      } else {
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
        for (const track of stream.getTracks()) {
          track.stop();
        }
      }
    };

    requestAnimationFrame(step);
  });
}
