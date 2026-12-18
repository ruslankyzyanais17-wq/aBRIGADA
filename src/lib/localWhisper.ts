"use client";

import { AppLanguage } from "@/types/document";

export type WhisperModelProfile = "small" | "turbo";

const WHISPER_LANGUAGE: Record<AppLanguage, string> = {
  ru: "russian",
  kz: "kazakh",
  en: "english",
};

interface WorkerMessage {
  status:
    | "loading"
    | "progress"
    | "ready"
    | "transcribing"
    | "complete"
    | "error";
  progress?: number;
  device?: "webgpu" | "wasm";
  modelLabel?: string;
  requestId?: number;
  text?: string;
  error?: string;
}

export interface WhisperWorkerState {
  progress: number | null;
  modelLabel: string | null;
}

type PendingRequest = {
  resolve: (text: string) => void;
  reject: (err: Error) => void;
};

let sharedWorker: Worker | null = null;
let loadedProfile: WhisperModelProfile | null = null;
let currentState: WhisperWorkerState = { progress: null, modelLabel: null };
let nextRequestId = 1;
const pendingRequests = new Map<number, PendingRequest>();
const stateListeners = new Set<(state: WhisperWorkerState) => void>();

function emitState(patch: Partial<WhisperWorkerState>) {
  currentState = { ...currentState, ...patch };
  stateListeners.forEach((listener) => listener(currentState));
}

function getWorker(): Worker {
  if (typeof window === "undefined") {
    throw new Error("Local Whisper is only available in the browser.");
  }
  if (!sharedWorker) {
    sharedWorker = new Worker("/whisper-worker.js", { type: "module" });
    sharedWorker.onmessage = (event: MessageEvent<WorkerMessage>) => {
      const msg = event.data;
      if (!msg) return;

      if (msg.status === "loading" || msg.status === "progress") {
        emitState({
          progress: msg.progress ?? 1,
          ...(msg.modelLabel ? { modelLabel: msg.modelLabel } : {}),
        });
      } else if (msg.status === "ready") {
        emitState({
          progress: null,
          ...(msg.modelLabel ? { modelLabel: msg.modelLabel } : {}),
        });
      } else if (
        msg.status === "complete" &&
        typeof msg.requestId === "number"
      ) {
        const req = pendingRequests.get(msg.requestId);
        if (req) {
          pendingRequests.delete(msg.requestId);
          req.resolve(msg.text ?? "");
        }
      } else if (msg.status === "error") {
        emitState({ progress: null });
        if (typeof msg.requestId === "number") {
          const req = pendingRequests.get(msg.requestId);
          if (req) {
            pendingRequests.delete(msg.requestId);
            req.reject(new Error(msg.error || "Whisper transcription failed"));
          }
        } else {
          pendingRequests.forEach((req) =>
            req.reject(new Error(msg.error || "Whisper worker error"))
          );
          pendingRequests.clear();
        }
      }
    };

    sharedWorker.onerror = (err) => {
      emitState({ progress: null });
      const errorObj = new Error(err.message || "Whisper Web Worker failed");
      pendingRequests.forEach((req) => req.reject(errorObj));
      pendingRequests.clear();
      sharedWorker?.terminate();
      sharedWorker = null;
      loadedProfile = null;
    };
  }
  return sharedWorker;
}

export function subscribeWhisperState(
  listener: (state: WhisperWorkerState) => void
): () => void {
  stateListeners.add(listener);
  listener(currentState);
  return () => {
    stateListeners.delete(listener);
  };
}

export function preloadLocalWhisper(profile: WhisperModelProfile = "small"): void {
  if (loadedProfile === profile && currentState.progress === null) return;
  try {
    loadedProfile = profile;
    const worker = getWorker();
    worker.postMessage({ type: "preload", modelProfile: profile });
  } catch {
    // Handled on transcribe
  }
}

/**
 * Clean 16 kHz mono PCM pipeline:
 * 1. 80 Hz high-pass filter to strip laptop fan / room hum
 * 2. Exact 16,000 Hz resampling via OfflineAudioContext
 * 3. Trim leading/trailing silence (keeping 250ms padding)
 * 4. Peak normalization to 0.90 so quiet voices transcribe accurately
 */
function trimAndNormalizeSpeech(
  samples: Float32Array,
  sampleRate = 16000
): Float32Array | null {
  if (samples.length === 0) return null;

  // Measure overall peak & RMS
  let peak = 0;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const abs = Math.abs(samples[i]);
    if (abs > peak) peak = abs;
    sumSq += samples[i] * samples[i];
  }
  const rms = Math.sqrt(sumSq / samples.length);

  // Reject pure silence so Whisper doesn't hallucinate random words
  if (peak < 0.008 || rms < 0.0015) {
    return null;
  }

  // Detect speech boundaries using adaptive threshold (8% of peak, min 0.01)
  const threshold = Math.max(0.01, peak * 0.08);
  let startIdx = 0;
  let endIdx = samples.length - 1;

  while (startIdx < samples.length && Math.abs(samples[startIdx]) < threshold) {
    startIdx += 1;
  }
  while (endIdx > startIdx && Math.abs(samples[endIdx]) < threshold) {
    endIdx -= 1;
  }

  const padSamples = Math.floor(sampleRate * 0.25);
  const trimmedStart = Math.max(0, startIdx - padSamples);
  const trimmedEnd = Math.min(samples.length, endIdx + padSamples);
  const sliceLen = trimmedEnd - trimmedStart;

  if (sliceLen < sampleRate * 0.15) {
    return null;
  }

  // Normalize peak to 0.90 (capped gain at 12x to avoid amplifying pure noise floor)
  const gain = Math.min(12, 0.9 / peak);
  const out = new Float32Array(sliceLen);
  for (let i = 0; i < sliceLen; i += 1) {
    const v = samples[trimmedStart + i] * gain;
    out[i] = Math.max(-1, Math.min(1, v));
  }
  return out;
}

export async function decodeAudioBlobTo16kMono(
  blob: Blob
): Promise<Float32Array | null> {
  const arrayBuffer = await blob.arrayBuffer();
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;

  const decodeCtx = new AudioCtx();
  try {
    const decoded = await decodeCtx.decodeAudioData(arrayBuffer.slice(0));
    const targetSampleRate = 16000;
    const frameCount = Math.max(
      1,
      Math.ceil(decoded.duration * targetSampleRate)
    );

    const offlineCtx = new OfflineAudioContext(
      1,
      frameCount,
      targetSampleRate
    );

    const source = offlineCtx.createBufferSource();
    source.buffer = decoded;

    // 80 Hz high-pass filter removes low-frequency room rumble & laptop fan noise
    const highpass = offlineCtx.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.value = 80;

    source.connect(highpass);
    highpass.connect(offlineCtx.destination);
    source.start(0);

    const rendered = await offlineCtx.startRendering();
    const mono = rendered.getChannelData(0);
    return trimAndNormalizeSpeech(mono, targetSampleRate);
  } finally {
    await decodeCtx.close().catch(() => {});
  }
}

export async function transcribeWithLocalWhisper(
  blob: Blob,
  language: AppLanguage,
  profile: WhisperModelProfile = "small"
): Promise<string> {
  const audio16k = await decodeAudioBlobTo16kMono(blob);
  if (!audio16k) {
    return "";
  }

  loadedProfile = profile;
  const worker = getWorker();
  const requestId = nextRequestId++;

  return new Promise<string>((resolve, reject) => {
    pendingRequests.set(requestId, { resolve, reject });
    worker.postMessage(
      {
        type: "transcribe",
        requestId,
        audio: audio16k,
        language: WHISPER_LANGUAGE[language],
        modelProfile: profile,
      },
      [audio16k.buffer]
    );
  });
}
