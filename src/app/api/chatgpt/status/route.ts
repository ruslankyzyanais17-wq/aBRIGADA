import { NextRequest, NextResponse } from "next/server";
import { resolveOpenAiConfig } from "@/lib/openaiServer";

export async function GET(request: NextRequest) {
  const cfg = resolveOpenAiConfig(request);
  return NextResponse.json({
    connected: Boolean(cfg.apiKey),
    source: cfg.source,
    defaultModel: cfg.model,
    serverConfigured: Boolean(process.env.OPENAI_API_KEY?.trim()),
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      model?: string;
    };
    const cfg = resolveOpenAiConfig(request, body.model);

    if (!cfg.apiKey) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "API-ключ OpenAI не указан. Введите ваш ключ (sk-...) или задайте OPENAI_API_KEY в переменных окружения Vercel.",
        },
        { status: 400 }
      );
    }

    const res = await fetch(`${cfg.baseUrl}/models`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
      },
    });

    if (!res.ok) {
      let message = `OpenAI API вернул ошибку ${res.status}.`;
      if (res.status === 401) {
        message =
          "Неверный API-ключ OpenAI (401 Unauthorized). Проверьте ключ sk-... на platform.openai.com.";
      } else if (res.status === 429) {
        message =
          "Превышен лимит или исчерпан баланс OpenAI (429). Проверьте Billing на platform.openai.com.";
      }
      return NextResponse.json({ ok: false, error: message }, { status: 400 });
    }

    return NextResponse.json({
      ok: true,
      model: cfg.model,
      source: cfg.source,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? `Ошибка подключения к OpenAI: ${err.message}`
            : "Не удалось подключиться к OpenAI API.",
      },
      { status: 500 }
    );
  }
}
