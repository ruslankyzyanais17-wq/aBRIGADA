import { NextRequest, NextResponse } from "next/server";
import { resolveOpenAiConfig } from "@/lib/openaiServer";

const LANG_MAP: Record<string, string> = {
  ru: "ru",
  kz: "kk",
  en: "en",
};

const CONSTRUCTION_DOMAIN_PROMPT: Record<string, string> = {
  ru: "Строительная документация Республики Казахстан: ППР, АОСР, АВР, ТЗ, СН РК, СП РК, СТ РК, ГОСТ, монолитный железобетон, колонны, фундамент, армирование, бетон B25, технадзор, авторский надзор, ГИП, ПТО, ЭЦП.",
  kk: "Қазақстан Республикасының құрылыс құжаттамасы: ЖӨЖ, АОСР, АВР, ҚН ҚР, ҚЕ ҚР, МЕМСТ, монолитті темірбетон, бағаналар, іргетас, арматуралау, техникалық қадағалау, авторлық қадағалау.",
  en: "Kazakhstan construction documentation: Method Statement (PPR), Hidden Works Act (AOSR), Completion Act (AVR), SN RK, SP RK, GOST, monolithic reinforced concrete, columns, foundation, rebar, B25 concrete, technical supervision.",
};

type CloudProvider = "groq" | "deepgram" | "openai" | null;

function detectCloudProvider(request?: NextRequest): {
  provider: CloudProvider;
  label: string;
} {
  if (process.env.GROQ_API_KEY?.trim()) {
    return { provider: "groq", label: "Groq Whisper Large v3 Turbo" };
  }
  if (process.env.DEEPGRAM_API_KEY?.trim()) {
    return { provider: "deepgram", label: "Deepgram Nova-2" };
  }
  const openai = resolveOpenAiConfig(request);
  if (openai.apiKey) {
    return { provider: "openai", label: "OpenAI Whisper (ChatGPT)" };
  }
  return { provider: null, label: "Local Whisper AI" };
}

export async function GET(request: NextRequest) {
  const { provider, label } = detectCloudProvider(request);
  return NextResponse.json({
    available: provider !== null,
    provider: provider || "local_whisper",
    label,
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
        { error: "Аудиозапись пуста. Попробуйте сказать чуть громче." },
        { status: 400 }
      );
    }

    const fileName =
      audioFile instanceof File && audioFile.name
        ? audioFile.name
        : "voice.webm";

    // 1. Groq Whisper Large v3 Turbo (ultra-fast & top accuracy for RU/KZ/EN)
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
        text: (data.text || "").trim(),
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
          "Content-Type": audioFile.type || "audio/webm",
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
        text: text.trim(),
        provider: "deepgram",
        label,
      });
    }

    // 3. OpenAI Whisper / GPT-4o Transcribe
    const openai = resolveOpenAiConfig(request);
    const apiKey = openai.apiKey!;
    const baseUrl = openai.baseUrl;
    const sttModel = process.env.OPENAI_STT_MODEL?.trim() || "whisper-1";

    const upstreamForm = new FormData();
    upstreamForm.append("file", audioFile, fileName);
    upstreamForm.append("model", sttModel);
    upstreamForm.append("language", isoLang);
    upstreamForm.append("prompt", domainPrompt);
    upstreamForm.append("temperature", "0");

    const response = await fetch(`${baseUrl}/audio/transcriptions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: upstreamForm,
    });

    if (!response.ok) {
      const details = await response.text().catch(() => "");
      console.error("OpenAI STT error:", response.status, details);
      return NextResponse.json(
        { error: "Не удалось распознать аудио через OpenAI Whisper API." },
        { status: 502 }
      );
    }

    const data = (await response.json()) as { text?: string };
    return NextResponse.json({
      text: (data.text || "").trim(),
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
