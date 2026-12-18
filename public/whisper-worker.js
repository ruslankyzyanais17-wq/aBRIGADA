import {
  pipeline,
  env,
} from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.4.2";

env.allowLocalModels = false;
env.useBrowserCache = true;

const MODEL_PROFILES = {
  small: {
    id: "onnx-community/whisper-small",
    label: "Whisper Small (244M)",
    webgpuDtype: {
      encoder_model: "fp32",
      decoder_model_merged: "q4",
    },
    wasmDtype: "q8",
  },
  turbo: {
    id: "onnx-community/whisper-large-v3-turbo",
    label: "Whisper Large v3 Turbo (809M)",
    webgpuDtype: {
      encoder_model: "fp16",
      decoder_model_merged: "q4",
    },
    wasmDtype: "q4",
  },
};

const HALLUCINATION_PATTERNS = [
  /субтитры\s+(?:сделал|создавал|подготовил|добавил)[^.!?]*/gi,
  /продолжение\s+следует\.?/gi,
  /спасибо\s+за\s+просмотр\.?/gi,
  /подписывайтесь\s+на\s+канал\.?/gi,
  /\[(?:музыка|смех|аплодисменты|тишина|music|applause)\]/gi,
  /\((?:музыка|смех|аплодисменты|тишина|music)\)/gi,
];

function cleanTranscript(raw) {
  let text = String(raw || "").trim();
  for (const rx of HALLUCINATION_PATTERNS) {
    text = text.replace(rx, " ");
  }
  // Normalize common Kazakhstan construction acronyms
  text = text
    .replace(/\bп\.?\s?п\.?\s?р\.?\b/gi, "ППР")
    .replace(/\bа\.?\s?о\.?\s?с\.?\s?р\.?\b/gi, "АОСР")
    .replace(/\bа\.?\s?в\.?\s?р\.?\b/gi, "АВР")
    .replace(/\bсн\s*рк\b/gi, "СН РК")
    .replace(/\bсп\s*рк\b/gi, "СП РК")
    .replace(/\bст\s*рк\b/gi, "СТ РК")
    .replace(/\bгост\b/gi, "ГОСТ")
    .replace(/\bп\.?\s?т\.?\s?о\.?\b/gi, "ПТО")
    .replace(/\bг\.?\s?и\.?\s?п\.?\b/gi, "ГИП")
    .replace(/\bэцп\b/gi, "ЭЦП")
    .replace(/\s{2,}/g, " ")
    .trim();
  return text;
}

let activeProfileKey = null;
let activeDevice = "wasm";
let transcriberPromise = null;
const fileProgressMap = new Map();

async function detectWebGPU() {
  try {
    if (typeof navigator !== "undefined" && "gpu" in navigator && navigator.gpu) {
      const adapter = await navigator.gpu.requestAdapter();
      return Boolean(adapter);
    }
  } catch {
    // WebGPU unavailable
  }
  return false;
}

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
        const pct = Math.min(
          99,
          Math.max(1, Math.round((sumLoaded / sumTotal) * 100))
        );
        self.postMessage({ status: "progress", progress: pct });
      }
    }
  }
}

async function getTranscriber(requestedProfile = "small") {
  const profileKey = requestedProfile === "turbo" ? "turbo" : "small";
  const profile = MODEL_PROFILES[profileKey];

  if (transcriberPromise && activeProfileKey === profileKey) {
    return transcriberPromise;
  }

  // Switching model profile
  activeProfileKey = profileKey;
  fileProgressMap.clear();

  transcriberPromise = (async () => {
    self.postMessage({
      status: "loading",
      progress: 1,
      modelLabel: profile.label,
    });

    const hasWebGPU = await detectWebGPU();

    if (hasWebGPU) {
      try {
        activeDevice = "webgpu";
        const gpuPipe = await pipeline(
          "automatic-speech-recognition",
          profile.id,
          {
            device: "webgpu",
            dtype: profile.webgpuDtype,
            progress_callback: reportAggregateProgress,
          }
        );
        self.postMessage({
          status: "ready",
          device: "webgpu",
          modelLabel: `${profile.label} • GPU`,
        });
        return gpuPipe;
      } catch (gpuErr) {
        console.warn("WebGPU Whisper init failed, falling back to WASM:", gpuErr);
        fileProgressMap.clear();
      }
    }

    activeDevice = "wasm";
    try {
      const wasmPipe = await pipeline(
        "automatic-speech-recognition",
        profile.id,
        {
          device: "wasm",
          dtype: profile.wasmDtype,
          progress_callback: reportAggregateProgress,
        }
      );
      self.postMessage({
        status: "ready",
        device: "wasm",
        modelLabel: `${profile.label} • CPU`,
      });
      return wasmPipe;
    } catch (quantErr) {
      console.warn("Quantized WASM init failed, retrying default wasm:", quantErr);
      fileProgressMap.clear();
      const fallbackPipe = await pipeline(
        "automatic-speech-recognition",
        profile.id,
        {
          device: "wasm",
          progress_callback: reportAggregateProgress,
        }
      );
      self.postMessage({
        status: "ready",
        device: "wasm",
        modelLabel: `${profile.label} • CPU`,
      });
      return fallbackPipe;
    }
  })().catch((err) => {
    transcriberPromise = null;
    activeProfileKey = null;
    throw err;
  });

  return transcriberPromise;
}

self.onmessage = async (event) => {
  const { type, audio, language, modelProfile, requestId } = event.data || {};

  if (type === "preload") {
    try {
      await getTranscriber(modelProfile || "small");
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
      const transcriber = await getTranscriber(modelProfile || "small");
      self.postMessage({
        status: "transcribing",
        requestId,
        device: activeDevice,
      });

      const result = await transcriber(audio, {
        language: language || "russian",
        task: "transcribe",
        chunk_length_s: 30,
        stride_length_s: 5,
        return_timestamps: false,
        no_repeat_ngram_size: 3,
        repetition_penalty: 1.15,
        condition_on_prev_tokens: false,
      });

      const rawText = Array.isArray(result)
        ? result.map((r) => r?.text || "").join(" ")
        : result?.text || "";

      self.postMessage({
        status: "complete",
        requestId,
        text: cleanTranscript(rawText),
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
