import { NextRequest, NextResponse } from "next/server";

const LANG_MAP: Record<string, string> = {
  ru: "ru",
  kz: "kk",
  en: "en",
};

export async function GET() {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  return NextResponse.json({
    available: Boolean(apiKey),
    provider: apiKey ? "whisper" : "browser_only",
  });
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Серверное распознавание (Whisper) не настроено: укажите OPENAI_API_KEY в переменных окружения.",
      },
      { status: 503 }
    );
  }

  try {
    const formData = await request.formData();
    const audioFile = formData.get("audio");
    const rawLang = String(formData.get("language") || "ru");
    const whisperLang = LANG_MAP[rawLang] || "ru";

    if (!(audioFile instanceof Blob) || audioFile.size === 0) {
      return NextResponse.json(
        { error: "Аудиозапись пуста. Попробуйте сказать чуть громче." },
        { status: 400 }
      );
    }

    const baseUrl = (
      process.env.OPENAI_BASE_URL || "https://api.openai.com/v1"
    ).replace(/\/+$/, "");

    const upstreamForm = new FormData();
    const fileName =
      audioFile instanceof File && audioFile.name
        ? audioFile.name
        : "voice.webm";
    upstreamForm.append("file", audioFile, fileName);
    upstreamForm.append("model", "whisper-1");
    upstreamForm.append("language", whisperLang);

    const response = await fetch(`${baseUrl}/audio/transcriptions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: upstreamForm,
    });

    if (!response.ok) {
      const details = await response.text().catch(() => "");
      console.error("Whisper transcription error:", response.status, details);
      return NextResponse.json(
        { error: "Не удалось распознать аудио через Whisper API." },
        { status: 502 }
      );
    }

    const data = (await response.json()) as { text?: string };
    return NextResponse.json({
      text: (data.text || "").trim(),
      provider: "whisper",
    });
  } catch (err) {
    console.error("Error in /api/transcribe:", err);
    return NextResponse.json(
      { error: "Ошибка обработки голосовой записи." },
      { status: 500 }
    );
  }
}
