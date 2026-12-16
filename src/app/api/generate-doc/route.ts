import { NextRequest, NextResponse } from "next/server";
import { DOCUMENT_TEMPLATES } from "@/data/templates";
import { generateMockDocumentContent } from "@/data/mockAiResponses";
import {
  DocumentTemplateId,
  GenerateDocRequest,
  GenerateDocResponse,
} from "@/types/document";

const SYSTEM_PROMPT_KZ_PTO = `Ты — опытный ведущий инженер ПТО (производственно-технического отдела) в строительной компании Республики Казахстан с 15-летним стажем.
Твоя задача — заполнить содержательную часть исполнительного строительного документа строго по законодательству и нормативной базе Республики Казахстан.

Строгие правила:
1. Пиши сухим, официальным, строгим техническим языком, принятым в исполнительной документации РК — без воды, вступлений и разговорных выражений.
2. Ссылайся ИСКЛЮЧИТЕЛЬНО на актуальные строительные нормативы, действующие в Республике Казахстан: СН РК, СП РК, СТ РК, ПУЭ РК, ГОСТ (межгосударственные стандарты, действующие в РК), Закон РК «Об архитектурной, градостроительной и строительной деятельности». Не используй устаревшие СНиП РФ или российские СП РФ (например, СП 70.13330).
3. Указывай реалистичные марки материалов, классы бетона/арматуры, ссылки на сертификаты соответствия СТ РК / паспорта качества, а также обязательные расчетные контролируемые параметры и нормативные допуски по СН РК / СП РК для конкретной конструкции (колонны, пилоны, стены, фундамент, сваи, перекрытия, кладка, металлоконструкции, сети и т.д.: допуски вертикальности, защитный слой бетона, прочность при распалубке, Kупл, давление опрессовки и др.).
4. Верни ответ строго в формате JSON без markdown-обертки со следующими полями:
{
  "workDescription": "Подробное техническое описание предъявленных к освидетельствованию работ",
  "materials": "Перечень примененных материалов, конструкций и изделий с указанием марок, ГОСТ/СТ РК и документов о качестве",
  "normativeCompliance": "Соответствие проектной документации и перечень актуальных СН РК, СП РК, СТ РК, ГОСТ",
  "nextWorkPermission": "Формулировка разрешения на производство последующих строительно-монтажных работ",
  "suggestedAttachments": "Список рекомендуемых приложений (исполнительные схемы, протоколы испытаний, сертификаты)",
  "normativeCodes": ["СН РК ...", "СП РК ...", "ГОСТ ..."]
}`;

const DOC_TYPE_INSTRUCTIONS: Record<DocumentTemplateId, string> = {
  aosr: "Это Акт освидетельствования скрытых работ (АОСР). Сфокусируйся на приемке скрытых работ ДО их закрытия последующими конструкциями, операционном контроле и разрешении на закрытие скрытых работ.",
  avr: "Это Акт выполненных работ (АВР, Форма № 2В). Сфокусируйся на приемке фактических объемов завершенного этапа СМР по смете/ВОР, отсутствии претензий по качеству и срокам, основании для Формы № 3КС и взаиморасчетов.",
  structures:
    "Это Акт промежуточной приемки ответственных конструкций (АППОК). Сфокусируйся на несущих конструкциях, проверке геометрии, лабораторных протоколах прочности (бетон/сварка), сейсмостойкости и разрешении на загружение конструкции.",
  geodesy:
    "Это Акт освидетельствования геодезической разбивочной основы (Акт ГРО). Сфокусируйся на выносе главных осей в натуру, закреплении реперов, поверенных геодезических приборах (тахеометр, нивелир) и точности по СП РК 1.03-102-2014.",
};

function isValidTemplateId(value: unknown): value is DocumentTemplateId {
  return (
    value === "aosr" ||
    value === "avr" ||
    value === "structures" ||
    value === "geodesy"
  );
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<GenerateDocRequest>;
    const docType: DocumentTemplateId = isValidTemplateId(body.docType)
      ? body.docType
      : "aosr";
    const workName = (body.workName ?? "").trim();
    const objectName = (body.objectName ?? "").trim();

    if (!workName) {
      return NextResponse.json(
        { error: "Укажите «Наименование выполненных работ» для AI-генерации." },
        { status: 400 }
      );
    }

    const apiKey = process.env.OPENAI_API_KEY?.trim();

    // If no LLM API key is configured in .env, serve realistic Kazakhstan Mock mode
    if (!apiKey) {
      await new Promise((resolve) => setTimeout(resolve, 750));
      const mockResult = generateMockDocumentContent(
        docType,
        workName,
        objectName
      );
      return NextResponse.json(mockResult, { status: 200 });
    }

    const baseUrl = (
      process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1"
    ).replace(/\/$/, "");
    const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
    const templateMeta = DOCUMENT_TEMPLATES[docType];

    const userPrompt = [
      `Тип документа: ${templateMeta.title} (${templateMeta.standardRef})`,
      `Специфика данного вида акта: ${DOC_TYPE_INSTRUCTIONS[docType]}`,
      objectName ? `Объект строительства: ${objectName}` : null,
      `Наименование выполненных работ: ${workName}`,
      `Сформируй содержательную часть документа строго под указанный тип акта и наименование работ в формате JSON.`,
    ]
      .filter(Boolean)
      .join("\n");

    const llmResponse = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.25,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT_KZ_PTO },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!llmResponse.ok) {
      const errorText = await llmResponse.text();
      console.error("LLM API error, falling back to KZ mock:", errorText);
      const fallback = generateMockDocumentContent(docType, workName, objectName);
      return NextResponse.json(
        {
          ...fallback,
          model: `Mock-режим РК (fallback после ошибки LLM ${llmResponse.status})`,
        },
        { status: 200 }
      );
    }

    const completion = (await llmResponse.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawContent = completion.choices?.[0]?.message?.content;

    if (!rawContent) {
      const fallback = generateMockDocumentContent(docType, workName, objectName);
      return NextResponse.json(fallback, { status: 200 });
    }

    const parsed = JSON.parse(rawContent) as Partial<GenerateDocResponse>;

    const result: GenerateDocResponse = {
      mode: "llm",
      model,
      workDescription: parsed.workDescription || "",
      materials: parsed.materials || "",
      normativeCompliance: parsed.normativeCompliance || "",
      nextWorkPermission: parsed.nextWorkPermission || "",
      suggestedAttachments: parsed.suggestedAttachments || "",
      normativeCodes: Array.isArray(parsed.normativeCodes)
        ? parsed.normativeCodes
        : [],
    };

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Error in /api/generate-doc:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка при генерации документа." },
      { status: 500 }
    );
  }
}
