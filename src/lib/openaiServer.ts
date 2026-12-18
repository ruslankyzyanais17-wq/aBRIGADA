import { NextRequest } from "next/server";

export interface ResolvedOpenAiConfig {
  apiKey: string | null;
  model: string;
  baseUrl: string;
  source: "client" | "server" | "none";
}

const ALLOWED_MODELS = new Set([
  "gpt-4o-mini",
  "gpt-4o",
  "gpt-4.1-mini",
  "gpt-4.1",
  "gpt-4-turbo",
  "o4-mini",
]);

function sanitizeBaseUrl(raw?: string | null): string {
  const fallback = (
    process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1"
  ).replace(/\/+$/, "");

  if (!raw || !raw.trim()) return fallback;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "https:") return fallback;
    return parsed.toString().replace(/\/+$/, "");
  } catch {
    return fallback;
  }
}

export function resolveOpenAiConfig(
  request?: NextRequest,
  bodyModel?: string
): ResolvedOpenAiConfig {
  const headerKey = request?.headers.get("x-openai-api-key")?.trim() || "";
  const envKey = process.env.OPENAI_API_KEY?.trim() || "";

  const apiKey = headerKey || envKey || null;
  const source: "client" | "server" | "none" = headerKey
    ? "client"
    : envKey
    ? "server"
    : "none";

  const requestedModel =
    bodyModel?.trim() ||
    request?.headers.get("x-openai-model")?.trim() ||
    process.env.OPENAI_MODEL?.trim() ||
    "gpt-4o-mini";

  const model = ALLOWED_MODELS.has(requestedModel)
    ? requestedModel
    : process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

  const baseUrl = sanitizeBaseUrl(request?.headers.get("x-openai-base-url"));

  return { apiKey, model, baseUrl, source };
}
