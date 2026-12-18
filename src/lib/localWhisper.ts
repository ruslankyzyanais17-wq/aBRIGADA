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
  ready: boolean;
}

type PendingRequest = {
  resolve: (text: string) => void;
  reject: (err: Error) => void;
};

let sharedWorker: Worker | null = null;
let loadedProfile: WhisperModelProfile | null = null;
let currentState: WhisperWorkerState = {
  progress: null,
  modelLabel: null,
  ready: false,
};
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
          ready: false,
          ...(msg.modelLabel ? { modelLabel: msg.modelLabel } : {}),
        });
      } else if (msg.status === "ready") {
        emitState({
          progress: null,
          ready: true,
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
      emitState({ progress: null, ready: false });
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

export function isLocalWhisperReady(profile: WhisperModelProfile): boolean {
  return currentState.ready && loadedProfile === profile;
}

export function preloadLocalWhisper(
  profile: WhisperModelProfile = "small"
): void {
  if (loadedProfile === profile && currentState.ready) return;
  try {
    if (loadedProfile !== profile) {
      emitState({ ready: false });
    }
    loadedProfile = profile;
    const worker = getWorker();
    worker.postMessage({ type: "preload", modelProfile: profile });
  } catch {
    // Handled on transcribe
  }
}

/**
 * Fast linear downsampler from hardware AudioContext sampleRate (e.g. 48kHz / 44.1kHz)
 * directly to 16,000 Hz mono Float32Array for real-time speech streaming.
 */
export function downsampleTo16k(
  input: Float32Array,
  inputSampleRate: number
): Float32Array {
  if (inputSampleRate === 16000) {
    return new Float32Array(input);
  }
  const ratio = inputSampleRate / 16000;
  const outputLen = Math.max(1, Math.round(input.length / ratio));
  const output = new Float32Array(outputLen);
  for (let i = 0; i < outputLen; i += 1) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const s0 = input[idx] ?? 0;
    const s1 = input[idx + 1] ?? s0;
    output[i] = s0 + (s1 - s0) * frac;
  }
  return output;
}

export function concatFloat32Arrays(chunks: Float32Array[]): Float32Array {
  let total = 0;
  for (let i = 0; i < chunks.length; i += 1) {
    total += chunks[i].length;
  }
  const result = new Float32Array(total);
  let offset = 0;
  for (let i = 0; i < chunks.length; i += 1) {
    result.set(chunks[i], offset);
    offset += chunks[i].length;
  }
  return result;
}

/**
 * Trim leading/trailing silence (preserving 220ms padding) and normalize peak to 0.90
 * so quiet speech sounds crisp and pure silence never triggers Whisper hallucinations.
 */
export function trimAndNormalizeSpeech(
  samples: Float32Array,
  sampleRate = 16000
): Float32Array | null {
  if (samples.length < sampleRate * 0.18) return null;

  let peak = 0;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const abs = Math.abs(samples[i]);
    if (abs > peak) peak = abs;
    sumSq += samples[i] * samples[i];
  }
  const rms = Math.sqrt(sumSq / samples.length);

  if (peak < 0.008 || rms < 0.0014) {
    return null;
  }

  const threshold = Math.max(0.01, peak * 0.08);
  let startIdx = 0;
  let endIdx = samples.length - 1;

  while (startIdx < samples.length && Math.abs(samples[startIdx]) < threshold) {
    startIdx += 1;
  }
  while (endIdx > startIdx && Math.abs(samples[endIdx]) < threshold) {
    endIdx -= 1;
  }

  const padSamples = Math.floor(sampleRate * 0.22);
  const trimmedStart = Math.max(0, startIdx - padSamples);
  const trimmedEnd = Math.min(samples.length, endIdx + padSamples);
  const sliceLen = trimmedEnd - trimmedStart;

  if (sliceLen < sampleRate * 0.16) {
    return null;
  }

  const gain = Math.min(12, 0.9 / peak);
  const out = new Float32Array(sliceLen);
  for (let i = 0; i < sliceLen; i += 1) {
    const v = samples[trimmedStart + i] * gain;
    out[i] = Math.max(-1, Math.min(1, v));
  }
  return out;
}

/**
 * Encodes 16kHz mono Float32Array into a standard 16-bit PCM WAV Blob (~32 KB/sec)
 * in <1ms for ultra-fast streaming uploads to OpenAI / Groq / Deepgram.
 */
export function encodePcmToWavBlob(
  samples: Float32Array,
  sampleRate = 16000
): Blob {
  const numChannels = 1;
  const bytesPerSample = 2;
  const dataSize = samples.length * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(
      offset,
      clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff,
      true
    );
    offset += 2;
  }

  return new Blob([buffer], { type: "audio/wav" });
}

/**
 * Direct zero-decode 16kHz PCM transcription in the Whisper Web Worker.
 */
export async function transcribePcmWithLocalWhisper(
  pcm16k: Float32Array,
  language: AppLanguage,
  profile: WhisperModelProfile = "small"
): Promise<string> {
  const normalized = trimAndNormalizeSpeech(pcm16k, 16000);
  if (!normalized) {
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
        audio: normalized,
        language: WHISPER_LANGUAGE[language],
        modelProfile: profile,
      },
      [normalized.buffer]
    );
  });
}
