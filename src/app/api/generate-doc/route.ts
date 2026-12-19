import { NextRequest, NextResponse } from "next/server";
import { resolveOpenAiConfig } from "@/lib/openaiServer";
import { generateMockDocumentContent } from "@/data/mockAiResponses";
import { generateLocalizedMockDocumentContent } from "@/data/localizedMockAi";
import { getLocalizedTemplate } from "@/lib/i18n/translations";
import {
  buildEstimateInjectSnippets,
  formatEstimateForLlm,
} from "@/lib/estimatePromptHelper";
import {
  AiEstimateContextPayload,
  AppLanguage,
  DocumentTemplateId,
  GenerateDocRequest,
  GenerateDocResponse,
} from "@/types/document";

const LANGUAGE_DIRECTIVES: Record<AppLanguage, string> = {
  ru: "Отвечай строго на русском языке, используя официальную строительную терминологию РК (СН РК, СП РК, СТ РК, ПУЭ РК, ГОСТ).",
  kz: "Жауапты тек ресми әдеби қазақ тілінде, Қазақстан Республикасының құрылыс саласындағы дәл техникалық терминологиясын (ҚР ҚН, ҚР ЕЖ, ҚР СТ, ҚР ЭОҚ, МЕМСТ) қолданып жаз. Барлық JSON мәндері қазақ тілінде болуы міндетті.",
  en: "Write strictly in formal engineering English using Republic of Kazakhstan construction code citations (SN RK, SP RK, ST RK, PUE RK, GOST). Every JSON value must be in clear, professional English.",
};

const SYSTEM_PROMPT_KZ_PTO = `Ты — опытный ведущий инженер ПТО (производственно-технического отдела) в строительной компании Республики Казахстан с 15-летним стажем.
Твоя задача — заполнить содержательную часть исполнительного строительного документа строго по законодательству и нормативной базе Республики Казахстан.

Строгие правила:
1. Пиши сухим, официальным, строгим техническим языком, принятым в исполнительной документации РК — без воды, вступлений и разговорных выражений.
2. Ссылайся ИСКЛЮЧИТЕЛЬНО на актуальные строительные нормативы, действующие в Республике Казахстан: СН РК, СП РК, СТ РК, ПУЭ РК, ГОСТ (межгосударственные стандарты, действующие в РК), Закон РК «Об архитектурной, градостроительной и строительной деятельности». Не используй устаревшие СНиП РФ или российские СП РФ (например, СП 70.13330).
3. Указывай реалистичные марки материалов, классы бетона/арматуры, ссылки на сертификаты соответствия СТ РК / паспорта качества, а также обязательные расчетные контролируемые параметры и нормативные допуски по СН РК / СП РК для конкретной конструкции.
4. Если ниже передана загруженная смета (ВОР), ОБЯЗАТЕЛЬНО подставь фактические объёмы бетона (м³), арматуры (т), опалубки (м²), шифры расценок и стоимость из сметы.
5. Верни ответ строго в формате JSON без markdown-обертки со следующими полями:
{
  "workDescription": "...",
  "materials": "...",
  "normativeCompliance": "...",
  "nextWorkPermission": "...",
  "suggestedAttachments": "...",
  "normativeCodes": ["..."]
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

function isValidLanguage(value: unknown): value is AppLanguage {
  return value === "ru" || value === "kz" || value === "en";
}

function getMockByLanguage(
  docType: DocumentTemplateId,
  workName: string,
  language: AppLanguage,
  objectName?: string,
  estimateContext?: AiEstimateContextPayload | null
): GenerateDocResponse {
  const base =
    language === "ru"
      ? generateMockDocumentContent(docType, workName, objectName)
      : generateLocalizedMockDocumentContent(
          docType,
          workName,
          language,
          objectName
        );

  if (!estimateContext || estimateContext.fileNames.length === 0) {
    return base;
  }

  const snippets = buildEstimateInjectSnippets(
    estimateContext,
    workName,
    language
  );
  return {
    ...base,
    workDescription: `${base.workDescription} ${snippets.workVolumeNote}`,
    materials: `${base.materials}\n${snippets.materialsNote}`,
    suggestedAttachments: `${base.suggestedAttachments}; ${snippets.attachmentNote}`,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<GenerateDocRequest>;
    const docType: DocumentTemplateId = isValidTemplateId(body.docType)
      ? body.docType
      : "aosr";
    const language: AppLanguage = isValidLanguage(body.language)
      ? body.language
      : "ru";
    const workName = (body.workName ?? "").trim();
    const objectName = (body.objectName ?? "").trim();
    const estimateContext = body.estimateContext ?? null;

    if (!workName) {
      const errMsg =
        language === "kz"
          ? "AI-генерация үшін «Орындалған жұмыстардың атауын» көрсетіңіз."
          : language === "en"
          ? 'Please specify "Title of Completed Works" for AI generation.'
          : "Укажите «Наименование выполненных работ» для AI-генерации.";
      return NextResponse.json({ error: errMsg }, { status: 400 });
    }

    const { apiKey, baseUrl, model } = resolveOpenAiConfig(request);

    if (!apiKey) {
      await new Promise((resolve) => setTimeout(resolve, 650));
      const mockResult = getMockByLanguage(
        docType,
        workName,
        language,
        objectName,
        estimateContext
      );
      return NextResponse.json(mockResult, { status: 200 });
    }

    const templateMeta = getLocalizedTemplate(docType, language);
    const estimateBlock = formatEstimateForLlm(estimateContext);

    const userPrompt = [
      `Язык ответа: ${LANGUAGE_DIRECTIVES[language]}`,
      `Тип документа: ${templateMeta.title} (${templateMeta.standardRef})`,
      `Специфика данного вида акта: ${DOC_TYPE_INSTRUCTIONS[docType]}`,
      objectName ? `Объект строительства: ${objectName}` : null,
      `Наименование выполненных работ: ${workName}`,
      estimateBlock || null,
      `Сформируй содержательную часть документа строго под указанный тип акта, наименование работ, данные загруженной сметы (если указана) и язык ответа в формате JSON.`,
    ]
      .filter(Boolean)
      .join("\n\n");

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
          {
            role: "system",
            content: `${SYSTEM_PROMPT_KZ_PTO}\n\n${LANGUAGE_DIRECTIVES[language]}`,
          },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!llmResponse.ok) {
      const errorText = await llmResponse.text();
      console.error("LLM API error, falling back to KZ mock:", errorText);
      const fallback = getMockByLanguage(
        docType,
        workName,
        language,
        objectName,
        estimateContext
      );
      return NextResponse.json(
        {
          ...fallback,
          model: `${fallback.model} (fallback ${llmResponse.status})`,
        },
        { status: 200 }
      );
    }

    const completion = (await llmResponse.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawContent = completion.choices?.[0]?.message?.content;

    if (!rawContent) {
      const fallback = getMockByLanguage(
        docType,
        workName,
        language,
        objectName,
        estimateContext
      );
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
      { error: "Internal error while generating document." },
      { status: 500 }
    );
  }
}
