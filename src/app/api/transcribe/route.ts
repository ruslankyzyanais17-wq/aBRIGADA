import { NextRequest, NextResponse } from "next/server";
import { resolveOpenAiConfig } from "@/lib/openaiServer";

const LANG_MAP: Record<string, string> = {
  ru: "ru",
  kz: "kk",
  en: "en",
};

const CONSTRUCTION_DOMAIN_PROMPT: Record<string, string> = {
  ru: "Чистая грамотная русская речь с правильной пунктуацией. Строительная документация Республики Казахстан: ППР, АОСР, АВР, ТЗ, СН РК, СП РК, СТ РК, ГОСТ, монолитный железобетон, колонны, фундамент, армирование, бетон B25, технадзор, авторский надзор, ГИП, ПТО, ЭЦП.",
  kk: "Қазақ тіліндегі таза әдеби сөйлеу. Қазақстан Республикасының құрылыс құжаттамасы: ЖӨЖ, АОСР, АВР, ҚН ҚР, ҚЕ ҚР, МЕМСТ, монолитті темірбетон, бағаналар, іргетас, арматуралау.",
  en: "Clear professional English with proper punctuation. Kazakhstan construction documentation: Method Statement (PPR), Hidden Works Act (AOSR), Completion Act (AVR), SN RK, SP RK, GOST, reinforced concrete, columns, foundation, rebar, B25 concrete.",
};

const HALLUCINATION_PATTERNS = [
  /субтитры\s+(?:сделал|создавал|подготовил|добавил)[^.!?]*/gi,
  /продолжение\s+следует\.?/gi,
  /спасибо\s+за\s+просмотр\.?/gi,
  /подписывайтесь\s+на\s+канал\.?/gi,
  /\[(?:музыка|смех|аплодисменты|тишина|music|applause)\]/gi,
];

function cleanRecognizedText(raw: string): string {
  let text = String(raw || "").trim();
  for (const rx of HALLUCINATION_PATTERNS) {
    text = text.replace(rx, " ");
  }
  return text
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
}

type CloudProvider = "groq" | "deepgram" | "openai" | null;

function detectCloudProvider(request?: NextRequest): {
  provider: CloudProvider;
  label: string;
} {
  if (process.env.GROQ_API_KEY?.trim()) {
    return { provider: "groq", label: "Groq Whisper Large v3 • Live" };
  }
  if (process.env.DEEPGRAM_API_KEY?.trim()) {
    return { provider: "deepgram", label: "Deepgram Nova-2 • Live" };
  }
  const openai = resolveOpenAiConfig(request);
  if (openai.apiKey) {
    return { provider: "openai", label: "OpenAI GPT-4o Transcribe • Live" };
  }
  return { provider: null, label: "Whisper AI • Live" };
}

export async function GET(request: NextRequest) {
  const { provider, label } = detectCloudProvider(request);
  return NextResponse.json({
    available: provider !== null,
    provider: provider || "local_whisper",
    label,
  });
}

async function callOpenAiTranscription(params: {
  baseUrl: string;
  apiKey: string;
  audioFile: Blob;
  fileName: string;
  model: string;
  isoLang: string;
  domainPrompt: string;
}): Promise<Response> {
  const form = new FormData();
  form.append("file", params.audioFile, params.fileName);
  form.append("model", params.model);
  form.append("language", params.isoLang);
  form.append("prompt", params.domainPrompt);
  form.append("temperature", "0");

  return fetch(`${params.baseUrl}/audio/transcriptions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${params.apiKey}` },
    body: form,
  });
}

export async function POST(request: NextRequest) {
  const { provider, label } = detectCloudProvider(request);
  if (!provider) {
    return NextResponse.json(
      {
        error:
          "Облачный STT не настроен (укажите GROQ_API_KEY, DEEPGRAM_API_KEY или OPENAI_API_KEY).",
      },
      { status: 503 }
    );
  }

  try {
    const formData = await request.formData();
    const audioFile = formData.get("audio");
    const rawLang = String(formData.get("language") || "ru");
    const isoLang = LANG_MAP[rawLang] || "ru";
    const domainPrompt =
      CONSTRUCTION_DOMAIN_PROMPT[rawLang] || CONSTRUCTION_DOMAIN_PROMPT.ru;

    if (!(audioFile instanceof Blob) || audioFile.size === 0) {
      return NextResponse.json(
        { error: "Аудиозапись пуста." },
        { status: 400 }
      );
    }

    const fileName =
      audioFile instanceof File && audioFile.name
        ? audioFile.name
        : "voice.wav";

    // 1. Groq Whisper Large v3 Turbo (~250ms latency, top RU/KZ accuracy)
    if (provider === "groq") {
      const apiKey = process.env.GROQ_API_KEY!.trim();
      const groqForm = new FormData();
      groqForm.append("file", audioFile, fileName);
      groqForm.append("model", "whisper-large-v3-turbo");
      groqForm.append("language", isoLang);
      groqForm.append("prompt", domainPrompt);
      groqForm.append("temperature", "0");

      const res = await fetch(
        "https://api.groq.com/openai/v1/audio/transcriptions",
        {
          method: "POST",
          headers: { Authorization: `Bearer ${apiKey}` },
          body: groqForm,
        }
      );

      if (!res.ok) {
        const details = await res.text().catch(() => "");
        console.error("Groq Whisper error:", res.status, details);
        return NextResponse.json(
          { error: "Ошибка Groq Whisper API при распознавании речи." },
          { status: 502 }
        );
      }

      const data = (await res.json()) as { text?: string };
      return NextResponse.json({
        text: cleanRecognizedText(data.text || ""),
        provider: "groq",
        label,
      });
    }

    // 2. Deepgram Nova-2
    if (provider === "deepgram") {
      const apiKey = process.env.DEEPGRAM_API_KEY!.trim();
      const audioBytes = await audioFile.arrayBuffer();
      const dgUrl = new URL("https://api.deepgram.com/v1/listen");
      dgUrl.searchParams.set("model", "nova-2");
      dgUrl.searchParams.set("smart_format", "true");
      dgUrl.searchParams.set("punctuate", "true");
      dgUrl.searchParams.set("language", isoLang === "kk" ? "ru" : isoLang);

      const res = await fetch(dgUrl.toString(), {
        method: "POST",
        headers: {
          Authorization: `Token ${apiKey}`,
          "Content-Type": audioFile.type || "audio/wav",
        },
        body: audioBytes,
      });

      if (!res.ok) {
        const details = await res.text().catch(() => "");
        console.error("Deepgram error:", res.status, details);
        return NextResponse.json(
          { error: "Ошибка Deepgram API при распознавании речи." },
          { status: 502 }
        );
      }

      const data = (await res.json()) as {
        results?: {
          channels?: Array<{
            alternatives?: Array<{ transcript?: string }>;
          }>;
        };
      };
      const text =
        data.results?.channels?.[0]?.alternatives?.[0]?.transcript || "";
      return NextResponse.json({
        text: cleanRecognizedText(text),
        provider: "deepgram",
        label,
      });
    }

    // 3. OpenAI GPT-4o Mini Transcribe (with automatic fallback to whisper-1)
    const openai = resolveOpenAiConfig(request);
    const apiKey = openai.apiKey!;
    const baseUrl = openai.baseUrl;
    const primaryModel =
      process.env.OPENAI_STT_MODEL?.trim() || "gpt-4o-mini-transcribe";

    let response = await callOpenAiTranscription({
      baseUrl,
      apiKey,
      audioFile,
      fileName,
      model: primaryModel,
      isoLang,
      domainPrompt,
    });

    if (!response.ok && primaryModel !== "whisper-1") {
      response = await callOpenAiTranscription({
        baseUrl,
        apiKey,
        audioFile,
        fileName,
        model: "whisper-1",
        isoLang,
        domainPrompt,
      });
    }

    if (!response.ok) {
      const details = await response.text().catch(() => "");
      console.error("OpenAI STT error:", response.status, details);
      return NextResponse.json(
        { error: "Не удалось распознать аудио через OpenAI Transcribe API." },
        { status: 502 }
      );
    }

    const data = (await response.json()) as { text?: string };
    return NextResponse.json({
      text: cleanRecognizedText(data.text || ""),
      provider: "openai",
      label,
    });
  } catch (err) {
    console.error("Error in /api/transcribe:", err);
    return NextResponse.json(
      { error: "Ошибка обработки голосовой записи." },
      { status: 500 }
    );
  }
}
