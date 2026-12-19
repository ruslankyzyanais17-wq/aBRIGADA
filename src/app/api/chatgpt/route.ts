import { NextRequest, NextResponse } from "next/server";
import { AiEstimateContextPayload, AppLanguage } from "@/types/document";
import { resolveOpenAiConfig } from "@/lib/openaiServer";
import {
  buildEstimateOfflineChatAnswer,
  formatEstimateForLlm,
} from "@/lib/estimatePromptHelper";

type ChatGptMode = "pto_engineer" | "norms_expert" | "general";

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

const LANGUAGE_RULES: Record<AppLanguage, string> = {
  ru: "Отвечай строго на русском языке, чётко, структурированно и по делу.",
  kz: "Жауапты тек қазақ тілінде, нақты, құрылымдалған және ресми техникалық стильде жаз.",
  en: "Respond strictly in clear, structured, professional English.",
};

const MODE_PROMPTS: Record<ChatGptMode, string> = {
  pto_engineer: `Ты — ChatGPT, встроенный в строительную ЭДО-платформу aBRIGADA (Республика Казахстан) в роли ведущего инженера ПТО и руководителя строительства.
Помогай с исполнительной документацией (АОСР, АВР, ППР, ТЗ, АППОК, ГРО), расчетами объемов и расхода материалов, проверкой актов, подготовкой писем заказчику и технадзору.
Опирайся на актуальную нормативную базу РК: СН РК, СП РК, СТ РК, ПУЭ РК, ГОСТ.`,
  norms_expert: `Ты — ChatGPT, эксперт по строительным нормам и правилам Республики Казахстан (СН РК, СП РК, СТ РК, ГОСТ, Закон РК «Об архитектурной, градостроительной и строительной деятельности»).
Давай точные нормативные ссылки, допуски, требования к контролю качества, лабораторным испытаниям и приемке работ в РК. Не ссылайся на устаревшие СНиП РФ.`,
  general: `Ты — ChatGPT (OpenAI), универсальный AI-ассистент, встроенный в платформу aBRIGADA.
Отвечай ясно, структурированно (с Markdown-списками и таблицами при необходимости) на любые вопросы пользователя: инженерные, управленческие, сметные, юридические или общие.`,
};

function buildOfflineDemoReply(
  userPrompt: string,
  language: AppLanguage
): string {
  const lower = userPrompt.toLowerCase();

  if (language === "kz") {
    return `**Демо-жауап (OpenAI API кілті қосылмаған):**

Сіздің сұрауыңыз: *«${userPrompt.slice(0, 140)}»*

Нақты **ChatGPT (GPT-4o / GPT-4o-mini / GPT-4.1)** үлгісімен тікелей сөйлесу үшін:
1. Сол жақтағы **«OpenAI API кілті»** блогына өз \`sk-...\` кілтіңізді енгізіп, **«Тексеру және сақтау»** батырмасын басыңыз;
2. Немесе Vercel жобасының Environment Variables бөліміне \`OPENAI_API_KEY\` айнымалысын қосыңыз.

Қосылғаннан кейін ChatGPT платформаның барлық модульдерінде (Чат, AI-Студия, Акт конструкторы, Whisper дауыс тану) бірден іске қосылады.`;
  }

  if (language === "en") {
    return `**Demo response (OpenAI API key not connected yet):**

Your prompt: *"${userPrompt.slice(0, 140)}"*

To enable live **ChatGPT (GPT-4o / GPT-4o-mini / GPT-4.1)** answers:
1. Paste your OpenAI \`sk-...\` key into the **OpenAI API Key** panel on the left and click **Verify & Save**;
2. Or add \`OPENAI_API_KEY\` to your Vercel project Environment Variables.

Once connected, live ChatGPT will power this chat, AI Document Studio, the Document Builder, and OpenAI Whisper voice recognition automatically.`;
  }

  if (lower.includes("бетон") || lower.includes("плит") || lower.includes("колон")) {
    return `**Инженерная справка ПТО РК (демо-режим без OpenAI ключа):**

По вашему запросу (*«${userPrompt.slice(0, 120)}»*):
- **Нормативы РК:** СП РК 5.03-107-2013 (Несущие и ограждающие конструкции), СТ РК ГОСТ Р 53231 (Контроль прочности бетона), ГОСТ 7473-2010 (Смеси бетонные).
- **Ориентировочный запас бетона:** к геометрическому объему ($V = L \\times B \\times H$) закладывают технологический коэффициент потерь 1,02–1,03 (+2–3%).
- **Контроль приемки:** отбор контрольных кубов 100×100×100 мм (серия 3 шт. на партию/захватку), проверка осадки конуса, журнал бетонных работ и АОСР на армирование до укладки смеси.

> Чтобы получать полные живые ответы от **ChatGPT (GPT-4o / GPT-4.1)** на любые вопросы, вставьте ваш OpenAI API-ключ (\`sk-...\`) в панель **«Настройки ChatGPT»** слева или добавьте \`OPENAI_API_KEY\` в Vercel.`;
  }

  return `**Демо-режим ChatGPT (OpenAI API-ключ пока не подключён):**

Ваш запрос получен: *«${userPrompt.slice(0, 140)}»*

Чтобы включить полноценный **живой ChatGPT (GPT-4o / GPT-4o-mini / GPT-4.1)**:
1. Вставьте ваш ключ OpenAI (\`sk-...\`) в блок **«Подключение ChatGPT (OpenAI)»** слева и нажмите **«Проверить и сохранить»**;
2. Или добавьте переменную \`OPENAI_API_KEY\` в настройках проекта на **Vercel**.

После подключения настоящий ChatGPT сразу заработает здесь, в **AI-Студии документов**, в **конструкторе актов (АОСР/АВР)** и в **голосовом помощнике (OpenAI Whisper)**.`;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      messages?: ChatTurn[];
      language?: AppLanguage;
      mode?: ChatGptMode;
      model?: string;
      estimateContext?: AiEstimateContextPayload | null;
    };

    const language: AppLanguage =
      body.language === "kz" || body.language === "en" ? body.language : "ru";
    const mode: ChatGptMode =
      body.mode === "norms_expert" || body.mode === "general"
        ? body.mode
        : "pto_engineer";

    const history = Array.isArray(body.messages)
      ? body.messages
          .filter(
            (m): m is ChatTurn =>
              (m?.role === "user" || m?.role === "assistant") &&
              typeof m?.content === "string" &&
              m.content.trim().length > 0
          )
          .slice(-20)
      : [];

    const lastUserMessage = [...history]
      .reverse()
      .find((m) => m.role === "user")?.content;

    if (!lastUserMessage) {
      return NextResponse.json(
        { error: "Введите сообщение для ChatGPT." },
        { status: 400 }
      );
    }

    const estimateContext = body.estimateContext ?? null;
    const cfg = resolveOpenAiConfig(request, body.model);

    if (!cfg.apiKey) {
      await new Promise((r) => setTimeout(r, 400));
      const reply =
        estimateContext && estimateContext.fileNames.length > 0
          ? buildEstimateOfflineChatAnswer(
              lastUserMessage,
              estimateContext,
              language
            )
          : buildOfflineDemoReply(lastUserMessage, language);
      return NextResponse.json({
        reply,
        model:
          estimateContext && estimateContext.fileNames.length > 0
            ? "aBRIGADA Estimate Analyzer (Local)"
            : "aBRIGADA Demo (No OpenAI Key)",
        source: "demo",
      });
    }

    const estimateBlock = formatEstimateForLlm(estimateContext);
    const systemPrompt = `${MODE_PROMPTS[mode]}\n\n${LANGUAGE_RULES[language]}${
      estimateBlock ? `\n\n${estimateBlock}` : ""
    }`;

    const llmRes = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        temperature: mode === "norms_expert" ? 0.25 : 0.55,
        max_tokens: 2500,
        messages: [
          { role: "system", content: systemPrompt },
          ...history.map((m) => ({ role: m.role, content: m.content })),
        ],
      }),
    });

    if (!llmRes.ok) {
      const errText = await llmRes.text().catch(() => "");
      console.error("ChatGPT API error:", llmRes.status, errText);
      let friendly = `Ошибка OpenAI API (${llmRes.status}).`;
      if (llmRes.status === 401) {
        friendly =
          "Неверный OpenAI API-ключ (401). Проверьте ключ в настройках ChatGPT.";
      } else if (llmRes.status === 429) {
        friendly =
          "Превышен лимит запросов или исчерпан баланс OpenAI (429). Проверьте баланс на platform.openai.com.";
      } else if (llmRes.status === 404) {
        friendly = `Модель ${cfg.model} недоступна для вашего аккаунта OpenAI. Выберите GPT-4o mini.`;
      }
      return NextResponse.json({ error: friendly }, { status: 502 });
    }

    const data = (await llmRes.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { total_tokens?: number };
    };

    const reply = data.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      return NextResponse.json(
        { error: "ChatGPT вернул пустой ответ. Повторите запрос." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      reply,
      model: cfg.model,
      source: cfg.source,
      totalTokens: data.usage?.total_tokens ?? null,
    });
  } catch (err) {
    console.error("Error in /api/chatgpt:", err);
    return NextResponse.json(
      { error: "Внутренняя ошибка при обращении к ChatGPT." },
      { status: 500 }
    );
  }
}
