import { NextRequest, NextResponse } from "next/server";
import { resolveOpenAiConfig } from "@/lib/openaiServer";
import {
  buildEstimateInjectSnippets,
  formatEstimateForLlm,
} from "@/lib/estimatePromptHelper";
import { generateMockDocumentContent } from "@/data/mockAiResponses";
import { generateLocalizedMockDocumentContent } from "@/data/localizedMockAi";
import { getLocalizedTemplate } from "@/lib/i18n/translations";
import {
  AiAssistRequest,
  AiAssistResponse,
  AiDetailLevel,
  AppLanguage,
  DocumentTemplateId,
  EditableAiDocField,
} from "@/types/document";

const ALL_EDITABLE_FIELDS: EditableAiDocField[] = [
  "workDescription",
  "materials",
  "normativeCompliance",
  "nextWorkPermission",
  "attachments",
];

function isValidTemplateId(v: unknown): v is DocumentTemplateId {
  return v === "aosr" || v === "avr" || v === "structures" || v === "geodesy";
}

function isValidLanguage(v: unknown): v is AppLanguage {
  return v === "ru" || v === "kz" || v === "en";
}

function isValidDetailLevel(v: unknown): v is AiDetailLevel {
  return v === "concise" || v === "standard" || v === "detailed";
}

function sanitizeTargetFields(input: unknown): EditableAiDocField[] {
  if (!Array.isArray(input) || input.length === 0) {
    return ["workDescription", "materials", "normativeCompliance", "nextWorkPermission"];
  }
  const filtered = input.filter((k): k is EditableAiDocField =>
    ALL_EDITABLE_FIELDS.includes(k as EditableAiDocField)
  );
  return filtered.length > 0 ? filtered : ["workDescription", "materials"];
}

function condenseText(text: string): string {
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length <= 2) return text;
  return sentences.slice(0, 2).join(" ");
}

function runSmartMockAssist(req: {
  docType: DocumentTemplateId;
  language: AppLanguage;
  prompt: string;
  targetFields: EditableAiDocField[];
  detailLevel: AiDetailLevel;
  currentDoc: AiAssistRequest["currentDoc"];
}): AiAssistResponse {
  const { docType, language, prompt, targetFields, detailLevel, currentDoc } = req;
  const lower = prompt.toLowerCase();
  const effectiveWorkName =
    currentDoc.workName.trim() || prompt.trim() || "Строительно-монтажные работы";

  const baseGenerated =
    language === "ru"
      ? generateMockDocumentContent(docType, effectiveWorkName, currentDoc.objectName)
      : generateLocalizedMockDocumentContent(
          docType,
          effectiveWorkName,
          language,
          currentDoc.objectName
        );

  // Audit / Check errors mode
  if (
    lower.includes("провер") ||
    lower.includes("ошиб") ||
    lower.includes("аудит") ||
    lower.includes("check") ||
    lower.includes("тексер")
  ) {
    const missing: string[] = [];
    if (!currentDoc.workName.trim()) missing.push("Наименование работ");
    if (!currentDoc.workDescription.trim()) missing.push("Описание работ");
    if (!currentDoc.materials.trim()) missing.push("Материалы и сертификаты СТ РК/ГОСТ");
    if (!currentDoc.normativeCompliance.trim())
      missing.push("Ссылки на СН РК / СП РК / ГОСТ");
    if (!currentDoc.nextWorkPermission.trim())
      missing.push("Разрешение на последующие работы");

    const updatedFields: Partial<Record<EditableAiDocField, string>> = {};
    const appliedKeys: EditableAiDocField[] = [];

    // Auto-fill any empty selected fields during audit
    const baseMap: Record<EditableAiDocField, string> = {
      workDescription: baseGenerated.workDescription,
      materials: baseGenerated.materials,
      normativeCompliance: baseGenerated.normativeCompliance,
      nextWorkPermission: baseGenerated.nextWorkPermission,
      attachments: baseGenerated.suggestedAttachments,
    };

    for (const key of targetFields) {
      if (!currentDoc[key]?.trim()) {
        updatedFields[key] = baseMap[key];
        appliedKeys.push(key);
      }
    }

    const reply =
      language === "kz"
        ? missing.length === 0
          ? "ӨТБ тексеруі аяқталды: барлық негізгі бөлімдер толтырылған, материалдар мен ҚР нормаларына сілтемелер бар. Техқадағалауға тапсыру алдында партия паспорттарының нөмірлері мен атқарушы геодезиялық сызбаларды тексеріңіз."
          : `ӨТБ тексеруі толтырылмаған бөлімдерді анықтады (${missing.length}). ${
              appliedKeys.length > 0
                ? `Таңдалған ${appliedKeys.length} бос өріс ҚР нормалары бойынша дайындалды.`
                : "Автотолтыру үшін жоғарыдан қажетті өрістерді белгілеңіз."
            }`
        : language === "en"
        ? missing.length === 0
          ? "PTO audit complete: all mandatory sections are populated with material references and Kazakhstan regulatory codes. Verify batch passport numbers and attached survey schemes before submitting to Technical Supervision."
          : `PTO audit found ${missing.length} incomplete section(s). ${
              appliedKeys.length > 0
                ? `Prepared compliant drafts for ${appliedKeys.length} empty selected field(s).`
                : "Select the fields above to auto-fill them."
            }`
        : missing.length === 0
        ? "Проверка ПТО завершена: все ключевые разделы заполнены, присутствуют ссылки на материалы и нормативы РК. Для идеальной сдачи технадзору убедитесь, что указаны актуальные номера паспортов партий, даты начала/окончания работ и приложены исполнительные геодезические схемы."
        : `Проверка ПТО выявила незаполненные обязательные разделы: ${missing.join(", ")}. ${
            appliedKeys.length > 0
              ? `Я подготовил заполнение для ${appliedKeys.length} пустых выбранных полей по нормам РК.`
              : "Отметьте нужные поля выше, чтобы я заполнил их автоматически."
          }`;

    return {
      mode: "mock",
      model:
        language === "kz"
          ? "ҚР ӨТБ AI-Көмекшісі (Mock-режим)"
          : language === "en"
          ? "KZ PTO AI Assistant (Mock Mode)"
          : "AI-Ассистент ПТО РК (Mock-режим)",
      reply,
      updatedFields,
      appliedKeys,
    };
  }

  const baseMap: Record<EditableAiDocField, string> = {
    workDescription: currentDoc.workDescription.trim() || baseGenerated.workDescription,
    materials: currentDoc.materials.trim() || baseGenerated.materials,
    normativeCompliance:
      currentDoc.normativeCompliance.trim() || baseGenerated.normativeCompliance,
    nextWorkPermission:
      currentDoc.nextWorkPermission.trim() || baseGenerated.nextWorkPermission,
    attachments:
      currentDoc.attachments.trim() || baseGenerated.suggestedAttachments,
  };

  const regenerateRequested =
    lower.includes("заново") ||
    lower.includes("с нуля") ||
    lower.includes("заполн") ||
    lower.includes("сгенерир") ||
    lower.includes("regenerate");

  if (regenerateRequested) {
    baseMap.workDescription = baseGenerated.workDescription;
    baseMap.materials = baseGenerated.materials;
    baseMap.normativeCompliance = baseGenerated.normativeCompliance;
    baseMap.nextWorkPermission = baseGenerated.nextWorkPermission;
    baseMap.attachments = baseGenerated.suggestedAttachments;
  }

  const updatedFields: Partial<Record<EditableAiDocField, string>> = {};
  const changesSummary: string[] = [];

  // Extract explicit user corrections (concrete grade, rebar, axes, elevation, seismic, shorter, detailed)
  const concreteMatch = prompt.match(/\b([ВB]\s?(?:15|20|22[.,]5|25|30|35|40|45))\b/i);
  const rebarDiaMatch = prompt.match(/(?:Ø|d|диаметр(?:ом)?\s*)(\d{1,2})\s*(?:мм)?/i);
  const axesMatch = prompt.match(/(?:оси|осях|ось)\s+([А-ЯЁA-Z0-9\-\/–,\s]{1,18})/i);
  const elevMatch = prompt.match(/(?:отм\.?|отметк[аеу])\s*([+\-−]?\d+[.,]\d+)/i);
  const wantsSeismic =
    lower.includes("сейсм") || lower.includes("балл") || lower.includes("2.03-30");
  const wantsConcise =
    detailLevel === "concise" ||
    lower.includes("короч") ||
    lower.includes("сократ") ||
    lower.includes("кратк") ||
    lower.includes("без воды");
  const wantsDetailed =
    detailLevel === "detailed" ||
    lower.includes("подробн") ||
    lower.includes("расчет") ||
    lower.includes("расчёт") ||
    lower.includes("допуск") ||
    lower.includes("лаборатор");
  const wantsNormsBoost =
    lower.includes("норм") || lower.includes("сн рк") || lower.includes("гост");

  for (const field of targetFields) {
    let val = baseMap[field];

    if (concreteMatch) {
      const targetGrade = concreteMatch[1]
        .toUpperCase()
        .replace("B", "В")
        .replace(/\s+/g, "");
      if (field === "workDescription" || field === "materials") {
        if (/\b[ВB]\s?(?:15|20|22[.,]5|25|30|35|40|45)\b/i.test(val)) {
          val = val.replace(/\b[ВB]\s?(?:15|20|22[.,]5|25|30|35|40|45)\b/gi, targetGrade);
        } else {
          val = `${val} (класс бетона: ${targetGrade} F150 W6).`;
        }
        if (!changesSummary.includes(`класс бетона → ${targetGrade}`)) {
          changesSummary.push(`класс бетона → ${targetGrade}`);
        }
      }
    }

    if (rebarDiaMatch && (field === "materials" || field === "workDescription")) {
      const dia = rebarDiaMatch[1];
      val = `${val}\nУточнение по армированию: рабочая арматура А500С Ø${dia} мм (ГОСТ 34028-2016).`;
      if (!changesSummary.includes(`арматура Ø${dia} мм`)) {
        changesSummary.push(`арматура Ø${dia} мм`);
      }
    }

    if (axesMatch && field === "workDescription") {
      const axes = axesMatch[1].trim().replace(/[.,;]+$/, "");
      val = `${val} Привязка участка работ: в осях ${axes}.`;
      changesSummary.push(`привязка по осям ${axes}`);
    }

    if (elevMatch && field === "workDescription") {
      const elev = elevMatch[1].trim();
      val = `${val} Проектная отметка: ${elev} м.`;
      changesSummary.push(`отметка ${elev} м`);
    }

    if (wantsSeismic) {
      if (field === "normativeCompliance" && !val.includes("СН РК 2.03-30-2017")) {
        val = `${val} Дополнительно подтверждено соблюдение антисейсмических требований по СН РК 2.03-30-2017 «Строительство в сейсмических зонах» и СП РК EN 1998-1.`;
        changesSummary.push("сейсмонормы СН РК 2.03-30-2017");
      }
      if (field === "workDescription" && !val.toLowerCase().includes("сейсм")) {
        val = `${val} Выдержаны антисейсмические конструктивные требования (учащенный шаг поперечных хомутов ≤ 100 мм в приопорных зонах и анкеровка выпусков).`;
      }
    }

    if (wantsNormsBoost && field === "normativeCompliance") {
      if (!val.includes("СН РК 1.03-00-2022")) {
        val = `${val} Соблюдены требования СН РК 1.03-00-2022, СП РК 1.03-106-2012 и Закона РК «Об архитектурной, градостроительной и строительной деятельности».`;
      }
      if (!changesSummary.includes("усилены ссылки на нормы РК")) {
        changesSummary.push("усилены ссылки на нормы РК");
      }
    }

    if (wantsDetailed) {
      if (field === "workDescription" && !val.includes("Операционный контроль")) {
        val = `${val} Операционный контроль выполнен на всех этапах: проверены геометрия, привязки к разбивочным осям, качество подготовки поверхности и соблюдение технологических перерывов; скрытых дефектов не выявлено.`;
      }
      if (field === "attachments" && !val.includes("Протокол лабораторных")) {
        val = `${val}\n• Протоколы лабораторных испытаний прочности (7 и 28 суток) аккредитованной лаборатории РК.`;
      }
      if (!changesSummary.includes("повышена техническая детализация")) {
        changesSummary.push("повышена техническая детализация");
      }
    } else if (wantsConcise) {
      val = condenseText(val);
      if (!changesSummary.includes("текст сокращен до лаконичной формулировки")) {
        changesSummary.push("текст сокращен до лаконичной формулировки");
      }
    }

    // If user wrote a custom addition instruction not caught by shortcuts, weave it cleanly into the primary selected field
    const isCustomInstruction =
      changesSummary.length === 0 && !regenerateRequested && prompt.trim().length > 4;

    if (isCustomInstruction && field === targetFields[0]) {
      const cleanedInstruction = prompt
        .trim()
        .replace(/^(добавь|укажи|допиши|вставь|измени|напиши)\s+/i, "");
      val = `${val}\nДополнительное уточнение (по запросу ПТО): ${cleanedInstruction}.`;
      changesSummary.push("внесена пользовательская корректировка");
    }

    updatedFields[field] = val.trim();
  }

  const fieldNamesByLang: Record<AppLanguage, Record<EditableAiDocField, string>> = {
    ru: {
      workDescription: "Описание работ",
      materials: "Материалы",
      normativeCompliance: "Нормы РК",
      nextWorkPermission: "Разрешение на последующие работы",
      attachments: "Приложения",
    },
    kz: {
      workDescription: "Жұмыс сипаттамасы",
      materials: "Материалдар",
      normativeCompliance: "ҚР нормалары",
      nextWorkPermission: "Келесі жұмыстарға рұқсат",
      attachments: "Қосымшалар",
    },
    en: {
      workDescription: "Work Description",
      materials: "Materials",
      normativeCompliance: "KZ Norms",
      nextWorkPermission: "Next Work Approval",
      attachments: "Attachments",
    },
  };

  const editedLabels = targetFields
    .map((k) => fieldNamesByLang[language][k])
    .join(", ");

  const replyText =
    language === "kz"
      ? `Таңдалған бөлімдер жаңартылды (${editedLabels}). Мәтіндер таңдалған көлем мен ҚР құрылыс стандарттарына (ҚР ҚН / ҚР ЕЖ / МЕМСТ) сәйкес түзетілді.`
      : language === "en"
      ? `Updated selected sections (${editedLabels}). Content has been refined according to your prompt, detail level, and Kazakhstan construction norms (SN RK / SP RK / GOST).`
      : `Обновил выбранные разделы (${editedLabels}). ${
          changesSummary.length > 0
            ? `Выполнено: ${changesSummary.join("; ")}.`
            : "Формулировки переработаны под выбранный режим детализации и стандарты РК."
        }`;

  return {
    mode: "mock",
    model:
      language === "kz"
        ? "ҚР ӨТБ AI-Көмекшісі (Mock-режим)"
        : language === "en"
        ? "KZ PTO AI Assistant (Mock Mode)"
        : "AI-Ассистент ПТО РК (Mock-режим)",
    reply: replyText,
    updatedFields,
    appliedKeys: targetFields,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<AiAssistRequest>;
    const docType: DocumentTemplateId = isValidTemplateId(body.docType)
      ? body.docType
      : "aosr";
    const language: AppLanguage = isValidLanguage(body.language)
      ? body.language
      : "ru";
    const detailLevel: AiDetailLevel = isValidDetailLevel(body.detailLevel)
      ? body.detailLevel
      : "standard";
    const targetFields = sanitizeTargetFields(body.targetFields);
    const prompt = (body.prompt ?? "").trim();

    if (!prompt) {
      return NextResponse.json(
        { error: "Введите запрос для AI-ассистента." },
        { status: 400 }
      );
    }

    const currentDoc: AiAssistRequest["currentDoc"] = {
      objectName: body.currentDoc?.objectName ?? "",
      workName: body.currentDoc?.workName ?? "",
      workDescription: body.currentDoc?.workDescription ?? "",
      materials: body.currentDoc?.materials ?? "",
      normativeCompliance: body.currentDoc?.normativeCompliance ?? "",
      nextWorkPermission: body.currentDoc?.nextWorkPermission ?? "",
      attachments: body.currentDoc?.attachments ?? "",
    };

    const estimateContext = body.estimateContext ?? null;
    const { apiKey, baseUrl, model } = resolveOpenAiConfig(request);

    if (!apiKey) {
      await new Promise((resolve) => setTimeout(resolve, 480));
      const baseResp = runSmartMockAssist({
        docType,
        language,
        prompt,
        targetFields,
        detailLevel,
        currentDoc,
      });

      if (estimateContext && estimateContext.fileNames.length > 0) {
        const snippets = buildEstimateInjectSnippets(
          estimateContext,
          `${currentDoc.workName} ${prompt}`,
          language
        );
        const updatedFields = { ...baseResp.updatedFields };
        if (targetFields.includes("workDescription") && updatedFields.workDescription) {
          updatedFields.workDescription = `${updatedFields.workDescription} ${snippets.workVolumeNote}`;
        }
        if (targetFields.includes("materials") && updatedFields.materials) {
          updatedFields.materials = `${updatedFields.materials}\n${snippets.materialsNote}`;
        }
        if (targetFields.includes("attachments") && updatedFields.attachments) {
          updatedFields.attachments = `${updatedFields.attachments}; ${snippets.attachmentNote}`;
        }
        return NextResponse.json({
          ...baseResp,
          reply: `${baseResp.reply} (${estimateContext.fileNames.join(", ")})`,
          updatedFields,
        });
      }

      return NextResponse.json(baseResp);
    }

    const templateMeta = getLocalizedTemplate(docType, language);
    const estimateBlock = formatEstimateForLlm(estimateContext);

    const detailDirective =
      detailLevel === "concise"
        ? "Стиль: максимально кратко и лаконично (1–2 предложения на раздел), без лишних слов."
        : detailLevel === "detailed"
        ? "Стиль: максимально подробно с инженерными допусками, классами материалов, лабораторными протоколами и ссылками на СН РК / СП РК."
        : "Стиль: стандартный официальный стиль ПТО РК.";

    const systemPrompt = `Ты — встроенный интерактивный AI-ассистент инженера ПТО в Республике Казахстан.
Пользователь редактирует строительный документ: ${templateMeta.title} (${templateMeta.standardRef}).
Ты должен отредактировать ТОЛЬКО указанные пользователем целевые поля (${targetFields.join(", ")}), строго следуя его инструкции и нормативам РК (СН РК, СП РК, СТ РК, ПУЭ РК, ГОСТ).
Если ниже передана загруженная смета, ОБЯЗАТЕЛЬНО подставь фактические объёмы (м³ бетона, т арматуры, м² опалубки, марки, шифры расценок) из сметы.
${detailDirective}

Верни строго JSON без markdown:
{
  "reply": "Краткое пояснение пользователю, какие именно правки внесены (1–2 предложения)",
  "updatedFields": {
    // Только ключи из [${targetFields.map((f) => `"${f}"`).join(", ")}] с обновленным текстом
  }
}${estimateBlock ? `\n\n${estimateBlock}` : ""}`;

    const llmRes = await fetch(`${baseUrl}/chat/completions`, {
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
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: JSON.stringify({
              language,
              instruction: prompt,
              targetFields,
              currentDoc,
            }),
          },
        ],
      }),
    });

    if (!llmRes.ok) {
      return NextResponse.json(
        runSmartMockAssist({
          docType,
          language,
          prompt,
          targetFields,
          detailLevel,
          currentDoc,
        })
      );
    }

    const completion = (await llmRes.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = completion.choices?.[0]?.message?.content;
    if (!raw) {
      return NextResponse.json(
        runSmartMockAssist({
          docType,
          language,
          prompt,
          targetFields,
          detailLevel,
          currentDoc,
        })
      );
    }

    const parsed = JSON.parse(raw) as {
      reply?: string;
      updatedFields?: Partial<Record<EditableAiDocField, string>>;
    };

    const safeUpdated: Partial<Record<EditableAiDocField, string>> = {};
    const appliedKeys: EditableAiDocField[] = [];
    for (const key of targetFields) {
      const value = parsed.updatedFields?.[key];
      if (typeof value === "string" && value.trim()) {
        safeUpdated[key] = value.trim();
        appliedKeys.push(key);
      }
    }

    const responsePayload: AiAssistResponse = {
      mode: "llm",
      model,
      reply: parsed.reply || "Изменения подготовлены по вашему запросу.",
      updatedFields: safeUpdated,
      appliedKeys,
    };

    return NextResponse.json(responsePayload);
  } catch (error) {
    console.error("Error in /api/ai-assist:", error);
    return NextResponse.json(
      { error: "Ошибка при работе AI-ассистента." },
      { status: 500 }
    );
  }
}
