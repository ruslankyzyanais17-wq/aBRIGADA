import {
  pipeline,
  env,
} from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.4.2";

env.allowLocalModels = false;
env.useBrowserCache = true;

const MODEL_ID = "onnx-community/whisper-tiny";

let transcriberPromise = null;
const fileProgressMap = new Map();

function reportAggregateProgress(info) {
  if (!info || typeof info !== "object") return;
  if (info.status === "progress" && info.file) {
    const total = Number(info.total) || 0;
    const loaded = Number(info.loaded) || 0;
    if (total > 0) {
      fileProgressMap.set(info.file, { loaded, total });
      let sumLoaded = 0;
      let sumTotal = 0;
      for (const entry of fileProgressMap.values()) {
        sumLoaded += entry.loaded;
        sumTotal += entry.total;
      }
      if (sumTotal > 0) {
        const pct = Math.min(99, Math.max(1, Math.round((sumLoaded / sumTotal) * 100)));
        self.postMessage({ status: "progress", progress: pct });
      }
    }
  }
}

async function getTranscriber() {
  if (!transcriberPromise) {
    transcriberPromise = (async () => {
      self.postMessage({ status: "loading", progress: 1 });
      try {
        const pipe = await pipeline("automatic-speech-recognition", MODEL_ID, {
          device: "wasm",
          dtype: "q8",
          progress_callback: reportAggregateProgress,
        });
        self.postMessage({ status: "ready" });
        return pipe;
      } catch (q8Err) {
        console.warn("Whisper q8 load failed, retrying default wasm:", q8Err);
        const pipe = await pipeline("automatic-speech-recognition", MODEL_ID, {
          device: "wasm",
          progress_callback: reportAggregateProgress,
        });
        self.postMessage({ status: "ready" });
        return pipe;
      }
    })().catch((err) => {
      transcriberPromise = null;
      throw err;
    });
  }
  return transcriberPromise;
}

self.onmessage = async (event) => {
  const { type, audio, language, requestId } = event.data || {};

  if (type === "preload") {
    try {
      await getTranscriber();
    } catch (err) {
      self.postMessage({
        status: "error",
        requestId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
    return;
  }

  if (type === "transcribe") {
    try {
      const transcriber = await getTranscriber();
      self.postMessage({ status: "transcribing", requestId });

      const result = await transcriber(audio, {
        language: language || "russian",
        task: "transcribe",
        chunk_length_s: 30,
        stride_length_s: 5,
        return_timestamps: false,
      });

      const rawText = Array.isArray(result)
        ? result.map((r) => r?.text || "").join(" ")
        : result?.text || "";

      self.postMessage({
        status: "complete",
        requestId,
        text: String(rawText).trim(),
      });
    } catch (err) {
      self.postMessage({
        status: "error",
        requestId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
};
