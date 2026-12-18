"use client";

import { AppLanguage } from "@/types/document";

const WHISPER_LANGUAGE: Record<AppLanguage, string> = {
  ru: "russian",
  kz: "kazakh",
  en: "english",
};

interface WorkerMessage {
  status: "loading" | "progress" | "ready" | "transcribing" | "complete" | "error";
  progress?: number;
  requestId?: number;
  text?: string;
  error?: string;
}

type PendingRequest = {
  resolve: (text: string) => void;
  reject: (err: Error) => void;
};

let sharedWorker: Worker | null = null;
let modelReady = false;
let nextRequestId = 1;
const pendingRequests = new Map<number, PendingRequest>();
const progressListeners = new Set<(pct: number | null) => void>();

function notifyProgress(pct: number | null) {
  progressListeners.forEach((listener) => listener(pct));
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
        notifyProgress(msg.progress ?? 1);
      } else if (msg.status === "ready") {
        modelReady = true;
        notifyProgress(null);
      } else if (msg.status === "complete" && typeof msg.requestId === "number") {
        const req = pendingRequests.get(msg.requestId);
        if (req) {
          pendingRequests.delete(msg.requestId);
          req.resolve(msg.text ?? "");
        }
      } else if (msg.status === "error") {
        notifyProgress(null);
        if (typeof msg.requestId === "number") {
          const req = pendingRequests.get(msg.requestId);
          if (req) {
            pendingRequests.delete(msg.requestId);
            req.reject(new Error(msg.error || "Whisper transcription failed"));
          }
        } else {
          // Reject any pending jobs if worker initialization failed
          pendingRequests.forEach((req) =>
            req.reject(new Error(msg.error || "Whisper worker error"))
          );
          pendingRequests.clear();
        }
      }
    };

    sharedWorker.onerror = (err) => {
      notifyProgress(null);
      const errorObj = new Error(err.message || "Whisper Web Worker failed");
      pendingRequests.forEach((req) => req.reject(errorObj));
      pendingRequests.clear();
      sharedWorker?.terminate();
      sharedWorker = null;
      modelReady = false;
    };
  }
  return sharedWorker;
}

export function subscribeWhisperProgress(
  listener: (pct: number | null) => void
): () => void {
  progressListeners.add(listener);
  return () => {
    progressListeners.delete(listener);
  };
}

export function preloadLocalWhisper(): void {
  if (modelReady) return;
  try {
    const worker = getWorker();
    worker.postMessage({ type: "preload" });
  } catch {
    // Ignore preload failure; handled when transcribing
  }
}

export async function decodeAudioBlobTo16kMono(
  blob: Blob
): Promise<Float32Array> {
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
    source.connect(offlineCtx.destination);
    source.start(0);

    const rendered = await offlineCtx.startRendering();
    return new Float32Array(rendered.getChannelData(0));
  } finally {
    await decodeCtx.close().catch(() => {});
  }
}

export async function transcribeWithLocalWhisper(
  blob: Blob,
  language: AppLanguage
): Promise<string> {
  const audio16k = await decodeAudioBlobTo16kMono(blob);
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
      },
      [audio16k.buffer]
    );
  });
}
