import {
  AiEstimateContextPayload,
  AppLanguage,
  EstimateItem,
} from "@/types/document";

function formatNumber(n: number): string {
  return new Intl.NumberFormat("ru-RU", {
    maximumFractionDigits: 2,
  }).format(n);
}

/**
 * Formats uploaded estimate data into a structured grounding block for LLM / ChatGPT prompts.
 */
export function formatEstimateForLlm(
  ctx?: AiEstimateContextPayload | null
): string {
  if (!ctx || ctx.fileNames.length === 0) return "";

  const s = ctx.summary;
  const totals: string[] = [];
  if (s.concreteM3 > 0) {
    totals.push(
      `Бетон всего: ${formatNumber(s.concreteM3)} м³${
        s.concreteGrades.length > 0
          ? ` (марки/классы: ${s.concreteGrades.join(", ")})`
          : ""
      }`
    );
  }
  if (s.rebarTons > 0) {
    totals.push(
      `Арматура / металл всего: ${formatNumber(s.rebarTons)} т${
        s.rebarGrades.length > 0
          ? ` (классы: ${s.rebarGrades.join(", ")})`
          : ""
      }`
    );
  }
  if (s.formworkM2 > 0) {
    totals.push(`Опалубка: ${formatNumber(s.formworkM2)} м²`);
  }
  if (s.waterproofingM2 > 0) {
    totals.push(`Гидроизоляция: ${formatNumber(s.waterproofingM2)} м²`);
  }
  if (s.earthworkM3 > 0) {
    totals.push(`Земляные работы: ${formatNumber(s.earthworkM3)} м³`);
  }
  if (s.masonryM3 > 0) {
    totals.push(`Кладка: ${formatNumber(s.masonryM3)} м³`);
  }
  if (s.cableMeters > 0) {
    totals.push(`Кабель / электромонтаж: ${formatNumber(s.cableMeters)} м`);
  }
  if (s.totalCostKzt > 0) {
    totals.push(`Сметная стоимость по позициям: ${formatNumber(s.totalCostKzt)} ₸`);
  }

  const itemLines = ctx.items.slice(0, 40).map((it, idx) => {
    const costPart = it.totalPrice ? ` | ${formatNumber(it.totalPrice)} ₸` : "";
    const codePart = it.code ? `[${it.code}] ` : "";
    return `${idx + 1}. ${codePart}${it.name} — ${formatNumber(it.quantity)} ${it.unit}${costPart}`;
  });

  return [
    `=== ЗАГРУЖЕННАЯ СМЕТА / ИСХОДНЫЕ ДАННЫЕ ПРОЕКТА ===`,
    `Файлы: ${ctx.fileNames.join(", ")}`,
    totals.length > 0 ? `Сводные объёмы:\n- ${totals.join("\n- ")}` : "",
    itemLines.length > 0
      ? `Позиции сметы / ВОР:\n${itemLines.join("\n")}`
      : "",
    ctx.rawText && itemLines.length < 5
      ? `Исходный текст документа:\n${ctx.rawText.slice(0, 5000)}`
      : "",
    `ИНСТРУКЦИЯ: ОБЯЗАТЕЛЬНО используй фактические объёмы (м³ бетона, т арматуры, м² опалубки и т.д.), марки материалов, шифры расценок и стоимость из этой сметы. Не придумывай другие объёмы, если они есть в смете!`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

/**
 * Selects estimate items most relevant to the current workName/prompt (falls back to all top items).
 */
export function selectRelevantEstimateItems(
  ctx: AiEstimateContextPayload,
  queryText: string
): EstimateItem[] {
  const lower = queryText.toLowerCase();
  const tokens = lower
    .split(/[^a-zа-яёәіңғүұқөһ0-9]+/i)
    .filter((w) => w.length >= 4);

  if (tokens.length === 0) return ctx.items.slice(0, 12);

  const scored = ctx.items.map((item) => {
    const hay = `${item.name} ${item.code}`.toLowerCase();
    let score = 0;
    for (const tok of tokens) {
      if (hay.includes(tok)) score += 2;
    }
    if (/бетон|монолит|колон|фундамент|плит|перекрыт/.test(lower) && item.category === "concrete") {
      score += 3;
    }
    if (/арматур|армир|каркас|колон|фундамент|плит/.test(lower) && item.category === "rebar") {
      score += 2;
    }
    if (/опалуб/.test(lower) && item.category === "formwork") score += 3;
    if (/гидроизол/.test(lower) && item.category === "waterproofing") score += 3;
    if (/котлован|землян|грунт/.test(lower) && item.category === "earthwork") score += 3;
    return { item, score };
  });

  const matched = scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((s) => s.item);

  return matched.length > 0 ? matched.slice(0, 12) : ctx.items.slice(0, 12);
}

/**
 * Generates a structured Markdown BOQ / estimate section to embed directly inside AI Studio documents.
 */
export function buildEstimateMarkdownSection(
  ctx: AiEstimateContextPayload,
  language: AppLanguage
): string {
  const s = ctx.summary;
  const heading =
    language === "kz"
      ? "## Жүктелген смета бойынша ресурстар мен көлемдер ведомості"
      : language === "en"
      ? "## Bill of Quantities & Material Volumes (From Uploaded Estimate)"
      : "## Ведомость объёмов работ и потребности материалов (по загруженной смете)";

  const intro =
    language === "kz"
      ? `Дереккөз файлдар: **${ctx.fileNames.join(", ")}**. Құжатта сметадан алынған нақты көлемдер пайдаланылды:`
      : language === "en"
      ? `Source estimate files: **${ctx.fileNames.join(", ")}**. Exact quantities extracted from the uploaded project estimate:`
      : `Источник исходных данных: **${ctx.fileNames.join(", ")}**. В настоящем документе учтены фактические объёмы из загруженной сметы:`;

  const bullets: string[] = [];
  if (s.concreteM3 > 0) {
    bullets.push(
      language === "kz"
        ? `- **Бетон көлемі:** ${formatNumber(s.concreteM3)} м³${s.concreteGrades.length ? ` (${s.concreteGrades.join(", ")})` : ""}`
        : language === "en"
        ? `- **Total Concrete Volume:** ${formatNumber(s.concreteM3)} m³${s.concreteGrades.length ? ` (${s.concreteGrades.join(", ")})` : ""}`
        : `- **Общий объём бетона:** ${formatNumber(s.concreteM3)} м³${s.concreteGrades.length ? ` (классы/марки: ${s.concreteGrades.join(", ")})` : ""}`
    );
  }
  if (s.rebarTons > 0) {
    bullets.push(
      language === "kz"
        ? `- **Арматура және металл:** ${formatNumber(s.rebarTons)} т${s.rebarGrades.length ? ` (${s.rebarGrades.join(", ")})` : ""}`
        : language === "en"
        ? `- **Reinforcement Steel / Rebar:** ${formatNumber(s.rebarTons)} t${s.rebarGrades.length ? ` (${s.rebarGrades.join(", ")})` : ""}`
        : `- **Арматурная сталь / металлопрокат:** ${formatNumber(s.rebarTons)} т${s.rebarGrades.length ? ` (классы: ${s.rebarGrades.join(", ")})` : ""}`
    );
  }
  if (s.formworkM2 > 0) {
    bullets.push(`- **Опалубка / щитовые системы:** ${formatNumber(s.formworkM2)} м²`);
  }
  if (s.waterproofingM2 > 0) {
    bullets.push(`- **Гидроизоляция:** ${formatNumber(s.waterproofingM2)} м²`);
  }
  if (s.earthworkM3 > 0) {
    bullets.push(`- **Земляные работы:** ${formatNumber(s.earthworkM3)} м³`);
  }
  if (s.masonryM3 > 0) {
    bullets.push(`- **Кладочные работы:** ${formatNumber(s.masonryM3)} м³`);
  }
  if (s.cableMeters > 0) {
    bullets.push(`- **Кабельная продукция:** ${formatNumber(s.cableMeters)} м`);
  }
  if (s.totalCostKzt > 0) {
    bullets.push(
      language === "kz"
        ? `- **Сметалық құны:** ${formatNumber(s.totalCostKzt)} ₸`
        : language === "en"
        ? `- **Estimated Cost:** ${formatNumber(s.totalCostKzt)} KZT`
        : `- **Сметная стоимость по позициям:** ${formatNumber(s.totalCostKzt)} ₸`
    );
  }

  const rows = ctx.items.slice(0, 14).map((it) => {
    const cleanName = it.name.replace(/\|/g, "/").slice(0, 95);
    const code = it.code || "—";
    const qty = `${formatNumber(it.quantity)} ${it.unit}`;
    const cost = it.totalPrice ? `${formatNumber(it.totalPrice)} ₸` : "—";
    return `| ${code} | ${cleanName} | ${qty} | ${cost} |`;
  });

  const tableHeader =
    language === "kz"
      ? "| Шифр | Жұмыс / материал атауы | Көлемі | Құны |\n| --- | --- | --- | --- |"
      : language === "en"
      ? "| Code | Work / Material Item | Quantity | Cost |\n| --- | --- | --- | --- |"
      : "| Шифр | Наименование работ и материалов | Объём | Стоимость |\n| --- | --- | --- | --- |";

  return [
    heading,
    intro,
    bullets.length > 0 ? bullets.join("\n") : "",
    rows.length > 0 ? `${tableHeader}\n${rows.join("\n")}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

/**
 * Generates exact summary lines for Document Builder (/api/generate-doc and /api/ai-assist)
 * so generated АОСР / АВР / АППОК acts directly quote actual estimate quantities.
 */
export function buildEstimateInjectSnippets(
  ctx: AiEstimateContextPayload,
  workName: string,
  language: AppLanguage
): {
  workVolumeNote: string;
  materialsNote: string;
  attachmentNote: string;
} {
  const relevant = selectRelevantEstimateItems(ctx, workName);
  const s = ctx.summary;

  const lines = relevant.slice(0, 5).map((it) => {
    const code = it.code ? ` (${it.code})` : "";
    const cost = it.totalPrice ? `, сумма ${formatNumber(it.totalPrice)} ₸` : "";
    return `${it.name}${code} — ${formatNumber(it.quantity)} ${it.unit}${cost}`;
  });

  const keyParts: string[] = [];
  if (s.concreteM3 > 0) {
    keyParts.push(
      `бетон ${formatNumber(s.concreteM3)} м³${
        s.concreteGrades.length ? ` (${s.concreteGrades.join(", ")})` : ""
      }`
    );
  }
  if (s.rebarTons > 0) {
    keyParts.push(
      `арматура ${formatNumber(s.rebarTons)} т${
        s.rebarGrades.length ? ` (${s.rebarGrades.join(", ")})` : ""
      }`
    );
  }
  if (s.formworkM2 > 0) keyParts.push(`опалубка ${formatNumber(s.formworkM2)} м²`);
  if (s.waterproofingM2 > 0) {
    keyParts.push(`гидроизоляция ${formatNumber(s.waterproofingM2)} м²`);
  }

  if (language === "kz") {
    return {
      workVolumeNote: `Жүктелген смета деректері бойынша (${ctx.fileNames.join(", ")}): ${
        lines.join("; ") || keyParts.join(", ")
      }.`,
      materialsNote: `Смета бойынша нақты көлемдер (${ctx.fileNames.join(", ")}): ${
        keyParts.join("; ") || lines.join("; ")
      }.`,
      attachmentNote: `Сметалық ведомость / ВОР көшірмесі (${ctx.fileNames.join(", ")})`,
    };
  }

  if (language === "en") {
    return {
      workVolumeNote: `Per uploaded project estimate (${ctx.fileNames.join(", ")}): ${
        lines.join("; ") || keyParts.join(", ")
      }.`,
      materialsNote: `Verified quantities from uploaded estimate (${ctx.fileNames.join(", ")}): ${
        keyParts.join("; ") || lines.join("; ")
      }.`,
      attachmentNote: `Extract from uploaded project estimate / BOQ (${ctx.fileNames.join(", ")})`,
    };
  }

  return {
    workVolumeNote: `Фактические объёмы приняты по загруженной смете (${ctx.fileNames.join(", ")}): ${
      lines.join("; ") || keyParts.join(", ")
    }.`,
    materialsNote: `По данным загруженной сметы (${ctx.fileNames.join(", ")}): ${
      keyParts.join("; ") || lines.join("; ")
    }.`,
    attachmentNote: `Выписка из локальной сметы / ВОР (${ctx.fileNames.join(", ")})`,
  };
}

/**
 * Answers direct estimate queries accurately even in Demo / Offline ChatGPT mode!
 */
export function buildEstimateOfflineChatAnswer(
  question: string,
  ctx: AiEstimateContextPayload,
  language: AppLanguage
): string {
  const s = ctx.summary;
  const lower = question.toLowerCase();
  const relevant = selectRelevantEstimateItems(ctx, question);

  const summaryLines: string[] = [];
  if (s.concreteM3 > 0) {
    summaryLines.push(
      `- **Бетон (итого):** ${formatNumber(s.concreteM3)} м³${
        s.concreteGrades.length ? ` — марки/классы: ${s.concreteGrades.join(", ")}` : ""
      }`
    );
  }
  if (s.rebarTons > 0) {
    summaryLines.push(
      `- **Арматура / металлопрокат (итого):** ${formatNumber(s.rebarTons)} т (${formatNumber(
        s.rebarTons * 1000
      )} кг)${s.rebarGrades.length ? ` — классы: ${s.rebarGrades.join(", ")}` : ""}`
    );
  }
  if (s.formworkM2 > 0) {
    summaryLines.push(`- **Опалубка:** ${formatNumber(s.formworkM2)} м²`);
  }
  if (s.waterproofingM2 > 0) {
    summaryLines.push(`- **Гидроизоляция:** ${formatNumber(s.waterproofingM2)} м²`);
  }
  if (s.earthworkM3 > 0) {
    summaryLines.push(`- **Земляные работы:** ${formatNumber(s.earthworkM3)} м³`);
  }
  if (s.masonryM3 > 0) {
    summaryLines.push(`- **Кладка:** ${formatNumber(s.masonryM3)} м³`);
  }
  if (s.cableMeters > 0) {
    summaryLines.push(`- **Кабель / электромонтаж:** ${formatNumber(s.cableMeters)} м`);
  }
  if (s.totalCostKzt > 0) {
    summaryLines.push(`- **Итого сметная стоимость:** ${formatNumber(s.totalCostKzt)} ₸`);
  }

  const matchedLines = relevant.slice(0, 8).map((it, idx) => {
    const code = it.code ? `\`${it.code}\` ` : "";
    const cost = it.totalPrice ? ` — **${formatNumber(it.totalPrice)} ₸**` : "";
    return `${idx + 1}. ${code}${it.name}: **${formatNumber(it.quantity)} ${it.unit}**${cost}`;
  });

  if (language === "en") {
    return `**Analysis of Uploaded Estimate (${ctx.fileNames.join(", ")}):**

${summaryLines.length ? `### Key Totals\n${summaryLines.join("\n")}\n\n` : ""}### Matching Estimate Positions (${relevant.length} found)
${matchedLines.join("\n")}`;
  }

  if (language === "kz") {
    return `**Жүктелген смета бойынша талдау (${ctx.fileNames.join(", ")}):**

${summaryLines.length ? `### Негізгі жиынтық көлемдер\n${summaryLines.join("\n")}\n\n` : ""}### Сәйкес келетін смета позициялары
${matchedLines.join("\n")}`;
  }

  const extraTip =
    lower.includes("бетон") && s.concreteM3 > 0
      ? `\n\n> **Расчёт с технологическим запасом +3% (по СП РК):** ориентировочная потребность товарного бетона к заказу на БСУ составляет **${formatNumber(
          s.concreteM3 * 1.03
        )} м³**.`
      : "";

  return `**Данные из загруженной сметы (${ctx.fileNames.join(", ")}):**

${summaryLines.length ? `### Сводные объёмы по смете\n${summaryLines.join("\n")}\n\n` : ""}### Позиции сметы по вашему запросу (${relevant.length} поз.)
${matchedLines.join("\n")}${extraTip}`;
}
