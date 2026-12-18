"use client";

export type ChatGptModel =
  | "gpt-4o-mini"
  | "gpt-4o"
  | "gpt-4.1-mini"
  | "gpt-4.1";

export interface OpenAiClientConfig {
  apiKey: string;
  model: ChatGptModel;
  baseUrl: string;
}

const STORAGE_KEY = "abrigada_chatgpt_config_v1";
const CHANGE_EVENT = "abrigada:chatgpt-config-changed";

export const CHATGPT_MODELS: Array<{
  id: ChatGptModel;
  label: string;
  descRu: string;
  descKz: string;
  descEn: string;
}> = [
  {
    id: "gpt-4o-mini",
    label: "GPT-4o mini",
    descRu: "Быстрый и экономичный (рекомендуется)",
    descKz: "Жылдам әрі үнемді (ұсынылады)",
    descEn: "Fast & cost-effective (recommended)",
  },
  {
    id: "gpt-4o",
    label: "GPT-4o",
    descRu: "Флагманская точность для сложных ППР и норм РК",
    descKz: "Күрделі ЖӨЖ және ҚР нормалары үшін жоғары дәлдік",
    descEn: "Flagship accuracy for complex specs & codes",
  },
  {
    id: "gpt-4.1-mini",
    label: "GPT-4.1 mini",
    descRu: "Улучшенная логика и работа с длинными документами",
    descKz: "Ұзын құжаттармен жұмыс істеуге жетілдірілген",
    descEn: "Enhanced reasoning & long document generation",
  },
  {
    id: "gpt-4.1",
    label: "GPT-4.1",
    descRu: "Максимальное качество для инженерного анализа",
    descKz: "Инженерлік талдау үшін максималды сапа",
    descEn: "Maximum quality for engineering analysis",
  },
];

const DEFAULT_CONFIG: OpenAiClientConfig = {
  apiKey: "",
  model: "gpt-4o-mini",
  baseUrl: "https://api.openai.com/v1",
};

export function loadOpenAiConfig(): OpenAiClientConfig {
  if (typeof window === "undefined") return DEFAULT_CONFIG;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<OpenAiClientConfig>;
    return {
      apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey.trim() : "",
      model:
        parsed.model === "gpt-4o" ||
        parsed.model === "gpt-4.1-mini" ||
        parsed.model === "gpt-4.1"
          ? parsed.model
          : "gpt-4o-mini",
      baseUrl:
        typeof parsed.baseUrl === "string" && parsed.baseUrl.trim()
          ? parsed.baseUrl.trim()
          : DEFAULT_CONFIG.baseUrl,
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function saveOpenAiConfig(config: OpenAiClientConfig): void {
  if (typeof window === "undefined") return;
  try {
    const clean: OpenAiClientConfig = {
      apiKey: config.apiKey.trim(),
      model: config.model,
      baseUrl: config.baseUrl.trim() || DEFAULT_CONFIG.baseUrl,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: clean }));
  } catch {
    // Ignore storage quota issues
  }
}

export function clearOpenAiApiKey(): void {
  const current = loadOpenAiConfig();
  saveOpenAiConfig({ ...current, apiKey: "" });
}

export function subscribeOpenAiConfig(
  listener: (config: OpenAiClientConfig) => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => listener(loadOpenAiConfig());
  window.addEventListener(CHANGE_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(CHANGE_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

/**
 * Returns optional headers for forwarding the user's configured ChatGPT (OpenAI)
 * settings to aBRIGADA backend routes. If no client key is set, backend routes
 * automatically fall back to server-side OPENAI_API_KEY from environment variables.
 */
export function getOpenAiHeaders(): Record<string, string> {
  const cfg = loadOpenAiConfig();
  const headers: Record<string, string> = {};
  if (cfg.apiKey) {
    headers["x-openai-api-key"] = cfg.apiKey;
  }
  if (cfg.model) {
    headers["x-openai-model"] = cfg.model;
  }
  if (cfg.baseUrl && cfg.baseUrl !== DEFAULT_CONFIG.baseUrl) {
    headers["x-openai-base-url"] = cfg.baseUrl;
  }
  return headers;
}
