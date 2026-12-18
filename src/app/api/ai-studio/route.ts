import { NextRequest, NextResponse } from "next/server";
import {
  AiDetailLevel,
  AiStudioCategory,
  AiStudioRequest,
  AiStudioResponse,
  AiStudioStyle,
  AppLanguage,
} from "@/types/document";

const CATEGORY_META: Record<
  AiStudioCategory,
  { title: string; subtitle: string; code: string }
> = {
  tz: {
    title: "ТЕХНИЧЕСКОЕ ЗАДАНИЕ",
    subtitle: "На выполнение строительно-монтажных / проектных работ",
    code: "ТЗ-РК",
  },
  ppr: {
    title: "ПРОЕКТ ПРОИЗВОДСТВА РАБОТ (ППР)",
    subtitle: "Технологическая и организационная документация по СН РК 1.03-00-2022",
    code: "ППР-РК",
  },
  explanatory: {
    title: "ПОЯСНИТЕЛЬНАЯ ЗАПИСКА",
    subtitle: "Технико-экономическое и нормативное обоснование решений",
    code: "ПЗ-РК",
  },
  inspection: {
    title: "ОТЧЕТ ТЕХНИЧЕСКОГО НАДЗОРА",
    subtitle: "Результаты строительного контроля и инспекции объекта",
    code: "ОТН-РК",
  },
  defect: {
    title: "ДЕФЕКТНАЯ ВЕДОМОСТЬ",
    subtitle: "Акт обследования выявленных дефектов и перечень восстановительных работ",
    code: "ДВ-РК",
  },
  letter: {
    title: "ОФИЦИАЛЬНОЕ ПИСЬМО / СЛУЖЕБНАЯ ЗАПИСКА",
    subtitle: "Деловая корреспонденция участников строительства",
    code: "ИСХ-РК",
  },
  analytics: {
    title: "АНАЛИТИЧЕСКАЯ СВОДКА ПО ХОДУ СТРОИТЕЛЬСТВА",
    subtitle: "Управленческий отчет по статусу, срокам, объемам и рискам объекта",
    code: "СВОД-РК",
  },
  custom: {
    title: "ДОКУМЕНТ ПО ПОЛЬЗОВАТЕЛЬСКОМУ ПРОМПТУ",
    subtitle: "Сформировано универсальным AI-помощником aBRIGADA",
    code: "ДОК-РК",
  },
};

function computeDocStats(content: string): {
  wordCount: number;
  estimatedPages: number;
  sectionsCount: number;
} {
  const words = content
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const wordCount = words.length;
  const estimatedPages = Math.max(
    0.5,
    Math.round((wordCount / 280) * 10) / 10
  );
  const sectionsCount = (content.match(/^##\s+/gm) || []).length;
  return { wordCount, estimatedPages, sectionsCount };
}

function extractRequestedPagesFromPrompt(
  prompt: string,
  fallbackPages: number
): number {
  const match = prompt.match(
    /(\d{1,2})\s*(?:стр\.?|страниц[аыу]?|pages?|бет)/i
  );
  if (match) {
    const num = Number(match[1]);
    if (num >= 1 && num <= 15) return num;
  }
  return Math.max(1, Math.min(12, fallbackPages || 2));
}

function buildSmartMockStudioDocument(req: {
  prompt: string;
  docCategory: AiStudioCategory;
  targetPages: number;
  detailLevel: AiDetailLevel;
  style: AiStudioStyle;
  projectName: string;
  currentContent: string;
}): AiStudioResponse {
  const {
    prompt,
    docCategory,
    detailLevel,
    style,
    projectName,
    currentContent,
  } = req;
  const meta = CATEGORY_META[docCategory] ?? CATEGORY_META.custom;
  const effectivePages = extractRequestedPagesFromPrompt(
    prompt,
    req.targetPages
  );
  const lower = prompt.toLowerCase();
  const today = new Date().toLocaleDateString("ru-RU");
  const objTitle =
    projectName.trim() || "ЖК «Nomad Residence», Блок А (г. Астана)";

  // Check if user is asking to refine an existing document
  const isRefinement =
    Boolean(currentContent.trim()) &&
    (lower.includes("добавь") ||
      lower.includes("сократ") ||
      lower.includes("увелич") ||
      lower.includes("таблиц") ||
      lower.includes("риск") ||
      lower.includes("подпис") ||
      lower.includes("вывод") ||
      lower.includes("дополн") ||
      lower.includes("перепиш"));

  if (isRefinement && currentContent.trim()) {
    let nextContent = currentContent.trim();
    const edits: string[] = [];

    if (lower.includes("сократ") || lower.includes("короч")) {
      const blocks = nextContent.split(/\n(?=##\s+)/);
      nextContent = blocks
        .slice(0, Math.max(2, Math.min(blocks.length, effectivePages + 1)))
        .map((b) => {
          const lines = b.split("\n");
          return lines.slice(0, 8).join("\n");
        })
        .join("\n\n");
      edits.push(`документ сокращён до ~${effectivePages} стр.`);
    }

    if (lower.includes("таблиц") || lower.includes("риск")) {
      nextContent += `\n\n## Дополнительный раздел: Матрица рисков и контрольных мер\n\n| № | Риск / отклонение | Вероятность | Влияние на сроки | Предупредительные меры (ПТО / Технадзор) |\n|---|---|---|---|---|\n| 1 | Задержка лабораторного протокола прочности бетона | Средняя | Высокое | Параллельный отбор контрольных кубов на 3, 7 и 28 сутки, резервная аккредитованная лаборатория |\n| 2 | Несвоевременная поставка материалов с сертификатами СТ РК | Средняя | Высокое | Входной контроль и верификация паспортов качества за 5 рабочих дней до начала этапа |\n| 3 | Отклонения геометрии / вертикальности конструкций | Низкая | Критическое | Операционный геодезический контроль тахеометром до и после бетонирования (СП РК 1.03-102-2014) |`;
      edits.push("добавлена таблица рисков и контрольных мер");
    }

    if (lower.includes("подпис") || lower.includes("согласован")) {
      nextContent += `\n\n## Лист согласования и подписей\n\n- **Заказчик:** _____________________ / Руководитель проекта / «___» __________ 2026 г.\n- **Генподрядчик (ПТО):** _____________________ / Главный инженер / «___» __________ 2026 г.\n- **Технический надзор:** _____________________ / Аттестованный эксперт / «___» __________ 2026 г.\n- **Авторский надзор:** _____________________ / ГИП / «___» __________ 2026 г.`;
      edits.push("добавлен лист согласования и подписей");
    }

    if (lower.includes("увелич") || lower.includes("дополн") || lower.includes("подроб")) {
      nextContent += `\n\n## Расширенный технический блок (уточнение по запросу)\n\nВ рамках расширения документа до целевого объёма **${effectivePages} стр. A4** дополнительно регламентируются следующие требования:\n\n1. **Порядок входного и операционного контроля:** все поступающие на строительную площадку материалы, изделия и конструкции подлежат обязательному входному контролю с регистрацией в Журнале входного контроля и проверкой сертификатов соответствия СТ РК / ЕАЭС.\n2. **Документальное сопровождение этапов:** по завершении каждого скрытого этапа оформляются АОСР и исполнительные геодезические схемы с привязкой к главным осям объекта.\n3. **Контроль сроков и ответственности:** при выявлении факторов, останавливающих производство работ (блокеры), подрядчик в течение 24 часов уведомляет Заказчика и Технический надзор с фиксацией причин простоя и плана корректирующих мероприятий.`;
      edits.push(`добавлено расширенное техническое обоснование (цель: ${effectivePages} стр.)`);
    }

    if (edits.length === 0) {
      nextContent += `\n\n## Уточнение по запросу пользователя\n\nПо вашему указанию («${prompt.trim()}») в документ внесены соответствующие дополнения с сохранением официального стиля и требований строительной нормативной базы Республики Казахстан.`;
      edits.push("внесено пользовательское дополнение");
    }

    const stats = computeDocStats(nextContent);
    return {
      mode: "mock",
      model: "AI-Студия документов РК (Mock-режим)",
      title: `${meta.title} — ${objTitle}`,
      reply: `Документ обновлен: ${edits.join("; ")}. Текущий объем: ~${stats.estimatedPages} стр. A4 (${stats.wordCount} слов).`,
      content: nextContent,
      ...stats,
    };
  }

  // Fresh document generation scaled proportionally to targetPages
  const styleDesc =
    style === "technical_snrk"
      ? "строгий технический (СН РК / СП РК / ГОСТ)"
      : style === "executive"
      ? "управленческий / презентационный"
      : "официально-деловой (РК)";

  const sections: string[] = [];

  sections.push(
    `# ${meta.title}\n\n` +
      `**Документ:** ${meta.code}-${new Date().getFullYear()} • **Дата:** ${today}\n` +
      `**Объект:** ${objTitle}\n` +
      `**Стиль изложения:** ${styleDesc} • **Запрошенный объём:** ${effectivePages} стр. A4\n\n` +
      `---`
  );

  // Section 1: Always present
  sections.push(
    `## 1. Общие положения и предмет документа\n\n` +
      `Настоящий документ подготовлен на основании запроса: *«${prompt.trim()}»*. ` +
      `Документ определяет состав работ, организационно-технологические требования, порядок контроля качества, критерии приемки и распределение ответственности участников строительства на объекте «${objTitle}».\n\n` +
      `Все положения настоящего документа разработаны в соответствии с Законом Республики Казахстан «Об архитектурной, градостроительной и строительной деятельности в РК», СН РК 1.03-00-2022 «Строительное производство» и действующими межгосударственными стандартами ГОСТ и СТ РК.`
  );

  // Section 2: Core content & technical requirements
  sections.push(
    `## 2. Основные требования, состав и содержание работ\n\n` +
      `Для реализации поставленных задач («${prompt.trim()}») устанавливаются следующие обязательные требования:\n\n` +
      `- **Организация площадки и подготовка:** выполнение геодезической разбивки осей и высотных реперов по СП РК 1.03-102-2014, обеспечение проектной документацией со штампом «В производство работ».\n` +
      `- **Материалы и входной контроль:** применение сертифицированных строительных материалов, конструкций и изделий с обязательным наличием паспортов качества и сертификатов соответствия СТ РК / ТР ТС.\n` +
      `- **Технологическая последовательность:** строгое соблюдение технологических карт, проектных допусков, режимов выдерживания и операционного контроля на каждом этапе.\n` +
      `- **Исполнительная документация:** своевременное оформление АОСР, АВР (Форма № 2В), актов промежуточной приемки ответственных конструкций (АППОК), исполнительных схем и лабораторных протоколов.`
  );

  // Page 2+ sections
  if (effectivePages >= 2 || detailLevel !== "concise") {
    sections.push(
      `## 3. Нормативно-техническая база Республики Казахстан\n\n` +
        `При выполнении и приемке работ необходимо руководствоваться следующими актуальными нормативами РК:\n\n` +
        `1. **СН РК 1.03-00-2022** — Строительное производство. Организация строительства предприятий, зданий и сооружений.\n` +
        `2. **СП РК 1.03-106-2012** — Исполнительная документация и охрана труда в строительстве.\n` +
        `3. **СП РК 5.03-107-2013 / СН РК 5.03-07-2013** — Несущие и ограждающие конструкции.\n` +
        `4. **СН РК 2.03-30-2017** — Строительство в сейсмических зонах (применительно к сейсмичности площадки).\n` +
        `5. **СП РК 1.03-102-2014** — Геодезические работы в строительстве.\n` +
        `6. **ГОСТ 26633-2015, ГОСТ 34028-2016, СТ РК 2463-2014** — Технические условия на бетоны, арматурный прокат и строительные изделия.`
    );

    sections.push(
      `## 4. Контроль качества, допуски и приемка этапов\n\n` +
        `| Этап контроля | Проверяемые параметры | Метод контроля | Допустимые значения / Документ |\n` +
        `|---|---|---|---|\n` +
        `| Входной контроль | Марка, класс, комплектность, сертификаты СТ РК | Визуальный и документарный | 100% партий, Журнал входного контроля |\n` +
        `| Операционный контроль | Оси, отметки, вертикальность, защитный слой, швы | Тахеометр, нивелир, 2-м рейка | В пределах СП РК 5.03-107-2013 |\n` +
        `| Лабораторный контроль | Прочность бетона (7/28 сут.), уплотнение грунта, изоляция | Аккредитованная лаборатория | ≥ 100% проектной прочности / Kупл ≥ 0,95 |\n` +
        `| Приемочный контроль | Полный пакет исполнительной документации | Комиссия (Заказчик, Технадзор, ГИП) | Подписанные АОСР, АППОК, АВР |`
    );
  }

  // Page 3+ sections
  if (effectivePages >= 3 || detailLevel === "detailed") {
    sections.push(
      `## 5. Календарное планирование, мониторинг прогресса и управление остановками\n\n` +
        `Для обеспечения прозрачности хода строительства и исключения скрытых простоев вводится поэтапный контроль готовности в процентах (0–100%) по ключевым стадиям объекта:\n\n` +
        `- **Стадия 1 (Геодезия и земляные работы):** вынос главных осей, разработка котлована и уплотнение основания — обязательное закрытие Актом ГРО и протоколом плотности грунта.\n` +
        `- **Стадия 2 (Фундамент и гидроизоляция):** бетонная подготовка, армирование, бетонирование фундамента и оклеечная гидроизоляция — закрытие пакетом АОСР.\n` +
        `- **Стадия 3 (Несущий каркас):** колонны, пилоны, диафрагмы жесткости и плиты перекрытия — контроль прочности бетона и подписание АППОК до загружения.\n` +
        `- **Стадия 4–6 (Кладка, инженерные сети и отделка):** поэтапное закрытие скрытых трасс ЭОМ/ОВ/ВК до начала отделочных работ.\n\n` +
        `При возникновении блокеров (ожидание лабораторных испытаний, замечание технического или авторского надзора, задержка поставок) ответственный производитель работ фиксирует причину остановки и срок устранения в системе планирования объекта.`
    );

    sections.push(
      `## 6. Охрана труда, промышленная и пожарная безопасность\n\n` +
        `Производство работ допускается только при наличии утвержденного ППР, проведении вводного и целевого инструктажей персонала, обеспечении работников сертифицированными СИЗ (каски, страховочные привязи при работе на высоте > 1,3 м, защитная обувь и жилеты), ограждении опасных зон и соблюдении требований СН РК 2.02-01-2019 по пожарной безопасности на строительной площадке.`
    );
  }

  // Page 5+ extended sections (Risk Matrix + Resources + Financial/Reporting Protocol)
  if (effectivePages >= 5) {
    sections.push(
      `## 7. Анализ проектных и строительных рисков (Матрица управления)\n\n` +
        `| № | Категория риска | Описание потенциальной проблемы | Вероятность | Мероприятия по снижению риска |\n` +
        `|---|---|---|---|---|\n` +
        `| 1 | Технический | Недобор прочности бетона в зимний/переходный период | Средняя | Прогрев бетона, контроль температурного листа каждые 4 часа, противоморозные добавки |\n` +
        `| 2 | Документальный | Отказ технадзора в подписании АВР из-за отсутствия АОСР | Высокая | Оформление АОСР синхронно с выполнением скрытых работ до их закрытия |\n` +
        `| 3 | Логистический | Срыв поставки сертифицированных материалов и ЖБИ | Средняя | Формирование резервного пула поставщиков РК и графика поставок на 14 дней вперед |\n` +
        `| 4 | Геодезический | Накопление погрешности осей по высоте здания | Низкая | Контрольная сквозная поверка осей на каждом 3-м этаже независимым геодезистом |`
    );

    sections.push(
      `## 8. Требования к ресурсам, механизации и кадровому составу\n\n` +
        `Подрядная организация обязуется обеспечить объект достаточным количеством квалифицированного ИТР и рабочего персонала, прошедшего обучение и проверку знаний по безопасности и охране труда в РК:\n\n` +
        `- **Инженерно-технический состав:** начальник участка (прораб), инженер ПТО, инженер-геодезист, ответственный по БиОТ.\n` +
        `- **Контрольно-измерительные приборы:** поверенные электронный тахеометр, оптический/лазерный нивелир, 2-метровая контрольная рейка, рулетки 2-го класса точности, термометры для контроля бетонной смеси, мегаомметр (для ЭОМ).\n` +
        `- **Строительные машины и механизмы:** башенный/автомобильный кран с действующим разрешением ЧС РК, глубинные вибраторы (с резервом 50%), автобетононасос, средства малой механизации.`
    );
  }

  // Page 7+ ultra-extended sections (Handover checklist & appendices)
  if (effectivePages >= 7) {
    sections.push(
      `## 9. Порядок формирования и сдачи итогового пакета документации в ГАСК\n\n` +
        `По завершении всех строительно-монтажных работ формируется систематизированный архив исполнительной документации в электронном и бумажном виде, включающий:\n\n` +
        `1. Общий журнал работ, журнал авторского надзора и журнал технического надзора.\n` +
        `2. Полный реестр актов освидетельствования скрытых работ (АОСР) и актов промежуточной приемки ответственных конструкций (АППОК).\n` +
        `3. Исполнительные геодезические схемы по всем конструктивным элементам и наружным инженерным сетям.\n` +
        `4. Протоколы аккредитованных строительных и электротехнических лабораторий, акты гидравлических и пневматических испытаний.\n` +
        `5. Систематизированную папку паспортов качества и сертификатов соответствия СТ РК на все примененные материалы и оборудование.\n` +
        `6. Заключения о качестве строительно-монтажных работ от технического и авторского надзора и Акт приемки объекта в эксплуатацию.`
    );
  }

  // Final Conclusion & Signatures
  sections.push(
    `## Заключение и подписи ответственных сторон\n\n` +
      `Настоящий документ обязателен к исполнению всеми задействованными подразделениями и подрядными организациями на объекте «${objTitle}». Изменения и дополнения оформляются письменным приложением по согласованию сторон.\n\n` +
      `- **Утверждаю (Заказчик):** _______________________ / ФИО / Дата: ${today}\n` +
      `- **Согласовано (Технический надзор):** _______________________ / ФИО / Дата: ${today}\n` +
      `- **Разработал (Инженер ПТО / ГИП):** _______________________ / ФИО / Дата: ${today}`
  );

  const content = sections.join("\n\n");
  const stats = computeDocStats(content);

  return {
    mode: "mock",
    model: "AI-Студия документов РК (Mock-режим)",
    title: `${meta.title} — ${objTitle}`,
    reply: `Сформировал документ «${meta.title}» по вашему запросу (${stats.sectionsCount} разделов, ~${stats.estimatedPages} стр. A4, ${stats.wordCount} слов). Вы можете дописать уточняющий промпт (например, добавить таблицу, увеличить/сократить объем или отредактировать любой раздел).`,
    content,
    ...stats,
  };
}

function buildLocalizedMockStudioDocument(req: {
  prompt: string;
  docCategory: AiStudioCategory;
  targetPages: number;
  detailLevel: AiDetailLevel;
  style: AiStudioStyle;
  language: AppLanguage;
  projectName: string;
  currentContent: string;
}): AiStudioResponse {
  if (req.language === "ru") {
    return buildSmartMockStudioDocument(req);
  }

  const effectivePages = extractRequestedPagesFromPrompt(
    req.prompt,
    req.targetPages
  );
  const objTitle =
    req.projectName.trim() ||
    (req.language === "kz"
      ? "«Nomad Residence» ТК, А блогы (Астана қ.)"
      : 'RC "Nomad Residence", Block A (Astana)');
  const today = new Date().toLocaleDateString(
    req.language === "en" ? "en-GB" : "kk-KZ"
  );

  if (req.language === "kz") {
    const kzTitles: Record<AiStudioCategory, string> = {
      tz: "ТЕХНИКАЛЫҚ ТАПСЫРМА",
      ppr: "ЖҰМЫС ӨНДІРІСІНІҢ ЖОБАСЫ (ЖӨЖ)",
      explanatory: "ТҮСІНДІРМЕ ЖАЗБА",
      inspection: "ТЕХНИКАЛЫҚ ҚАДАҒАЛАУ ЕСЕБІ",
      defect: "АҚАУЛЫҚ ВЕДОМОСЫ",
      letter: "РЕСМИ ХАТ / ҚЫЗМЕТТІК ЖАЗБА",
      analytics: "ҚҰРЫЛЫС БАРЫСЫ БОЙЫНША ЖИЫНТЫҚ ЕСЕП",
      custom: "ПАЙДАЛАНУШЫ ПРОМПТЫ БОЙЫНША ҚҰЖАТ",
    };
    const title = kzTitles[req.docCategory] ?? kzTitles.custom;
    const sections: string[] = [
      `# ${title}\n\n**Нысан:** ${objTitle} • **Күні:** ${today} • **Мақсатты көлем:** ${effectivePages} бет A4\n\n---`,
      `## 1. Жалпы ережелер және құжаттың мақсаты\n\nОсы құжат келесі сұрау негізінде әзірленді: *«${req.prompt.trim()}»*. Құжат «${objTitle}» нысанындағы құрылыс-монтаж жұмыстарының құрамын, технологиялық талаптарын, сапаны бақылау тәртібін және тараптардың жауапкершілігін айқындайды. Барлық талаптар Қазақстан Республикасының ҚР ҚН 1.03-00-2022, ҚР ЕЖ 1.03-106-2012 және қолданыстағы МЕМСТ / ҚР СТ стандарттарына сәйкес келеді.`,
      `## 2. Негізгі техникалық талаптар мен жұмыстардың мазмұны\n\n- **Алаңды дайындау және геодезия:** ҚР ЕЖ 1.03-102-2014 бойынша негізгі осьтерді шығару және биіктік реперлерін бекіту.\n- **Кіріс бақылауы:** барлық материалдар мен конструкцияларда ҚР СТ / ЕАЭО сәйкестік сертификаттары мен сапа паспорттары болуы міндетті.\n- **Операциялық бақылау:** ҚР ЕЖ 5.03-107-2013 шектеулері мен сейсмикалық нормалардың (ҚР ҚН 2.03-30-2017) сақталуын бақылау.\n- **Атқарушы құжаттама:** ЖЖКА, ОЖА (№ 2В нысаны), ЖКҚА және зертханалық хаттамаларды уақтылы ресімдеу.`,
    ];

    if (effectivePages >= 2 || req.detailLevel !== "concise") {
      sections.push(
        `## 3. Сапаны бақылау және қабылдау кестесі\n\n| Бақылау кезеңі | Тексерілетін параметрлер | Бақылау әдісі | Нормативтік құжат |\n|---|---|---|---|\n| Кіріс бақылауы | Маркасы, класы, ҚР СТ сертификаты | Құжаттық және визуалды | Кіріс бақылау журналы |\n| Операциялық бақылау | Осьтер, белгілер, тіктік, қорғаныс қабаты | Тахеометр, нивелир | ҚР ЕЖ 5.03-107-2013 |\n| Зертханалық бақылау | Бетон беріктігі (7/28 тәул.), тығыздық | Аккредиттелген зертхана | ≥ 100% жобалық беріктік |\n| Қабылдау бақылауы | Атқарушы құжаттама пакеті | Комиссия (Тапсырыс беруші, Техқадағалау) | ЖЖКА, ЖКҚА, ОЖА |`
      );
    }

    if (effectivePages >= 3 || req.detailLevel === "detailed") {
      sections.push(
        `## 4. Еңбекті қорғау, қауіпсіздік және тәуекелдерді басқару\n\nЖұмыстар бекітілген ЖӨЖ негізінде, барлық қызметкерлерге нұсқама өткізіліп, сертификатталған ЖҚҚ (каскалар, биіктіктегі сақтандыру белдіктері) қамтамасыз етілген жағдайда ғана жүргізіледі. Тоқтау (блокер) туындаған кезде 24 сағат ішінде Тапсырыс беруші мен Техникалық қадағалауға хабарланады.`
      );
    }

    if (effectivePages >= 5) {
      sections.push(
        `## 5. Тәуекелдер матрицасы және ресурстар\n\n| № | Тәуекел | Ықтималдығы | Алдын алу шаралары |\n|---|---|---|---|\n| 1 | Зертхана хаттамасының кешігуі | Орташа | 3, 7 және 28 тәулікке параллель үлгілер алу |\n| 2 | Сертификатталған материалдардың кешігуі | Орташа | 14 күн бұрын жеткізу кестесін бекіту |\n| 3 | Геометриялық ауытқулар | Төмен | Әр қабатта тәуелсіз геодезиялық бақылау |`
      );
    }

    sections.push(
      `## Қорытынды және тараптардың қолдары\n\n- **Тапсырыс беруші:** _______________________ / Аты-жөні / Күні: ${today}\n- **Техникалық қадағалау:** _______________________ / Аты-жөні / Күні: ${today}\n- **Әзірлеген (ӨТБ инженері):** _______________________ / Аты-жөні / Күні: ${today}`
    );

    const content = sections.join("\n\n");
    const stats = computeDocStats(content);
    return {
      mode: "mock",
      model: "ҚР AI-Студиясы (Mock-режим)",
      title: `${title} — ${objTitle}`,
      reply: `Сіздің промптыңыз бойынша «${title}» құжаты дайындалды (~${stats.estimatedPages} бет A4, ${stats.wordCount} сөз). Қосымша бөлім немесе кесте қосу үшін нақтылау жаза аласыз.`,
      content,
      ...stats,
    };
  }

  // English Mock Studio Document
  const enTitles: Record<AiStudioCategory, string> = {
    tz: "TERMS OF REFERENCE (ToR)",
    ppr: "WORK EXECUTION PLAN (METHOD STATEMENT)",
    explanatory: "TECHNICAL EXPLANATORY NOTE",
    inspection: "TECHNICAL SUPERVISION INSPECTION REPORT",
    defect: "DEFECT LIST & REMEDIATION SCHEDULE",
    letter: "OFFICIAL LETTER / MEMORANDUM",
    analytics: "CONSTRUCTION PROGRESS EXECUTIVE SUMMARY",
    custom: "CUSTOM AI STUDIO DOCUMENT",
  };
  const title = enTitles[req.docCategory] ?? enTitles.custom;
  const sections: string[] = [
    `# ${title}\n\n**Site:** ${objTitle} • **Date:** ${today} • **Target Length:** ${effectivePages} pp. A4\n\n---`,
    `## 1. Purpose and Scope\n\nThis document has been prepared per your prompt: *"${req.prompt.trim()}"*. It defines technical scope, execution sequence, quality assurance tolerances, and stakeholder responsibilities for **${objTitle}** in compliance with Republic of Kazakhstan building regulations (**SN RK 1.03-00-2022**, **SP RK 1.03-106-2012**, **ST RK**, and **GOST**).`,
    `## 2. Core Technical Requirements\n\n- **Site Survey & Layout:** Establish and verify main grid axes and elevation benchmarks per **SP RK 1.03-102-2014**.\n- **Incoming Material Control:** 100% of supplied materials and precast elements must carry valid **ST RK / EAEU** conformity certificates and manufacturer quality passports.\n- **Execution & Tolerances:** Adhere strictly to approved IFC drawings, **SP RK 5.03-107-2013**, and seismic design rules (**SN RK 2.03-30-2017**).\n- **Executive Documentation:** Timely issuance and sign-off of AOSR, AVR (Form 2V), APPOK, as-built surveys, and accredited lab reports.`,
  ];

  if (effectivePages >= 2 || req.detailLevel !== "concise") {
    sections.push(
      `## 3. Quality Control & Acceptance Matrix\n\n| Control Stage | Inspected Parameters | Verification Method | Acceptance Criteria |\n|---|---|---|---|\n| Incoming QC | Grade, batch cert, ST RK compliance | Visual & certificate check | 100% certified batches |\n| Operational QC | Axes, elevations, verticality, concrete cover | Total station, level, 2m straightedge | Within SP RK 5.03-107-2013 |\n| Laboratory QC | Concrete strength (7/28d), compaction | Accredited KZ lab | ≥ 100% design strength / K ≥ 0.95 |\n| Acceptance | Complete executive dossier | Client, Tech & Author Supervision | Signed AOSR / APPOK / AVR |`
    );
  }

  if (effectivePages >= 3 || req.detailLevel === "detailed") {
    sections.push(
      `## 4. HSE, Schedule Tracking & Blocker Governance\n\nAll field operations require approved WEP documentation, mandatory safety inductions, certified PPE, and fall protection above 1.3 m. Any stoppage blocker (lab hold, supply delay, supervision notice) must be logged within 24 hours with root cause and recovery plan.`
    );
  }

  if (effectivePages >= 5) {
    sections.push(
      `## 5. Risk Register & Mitigation Plan\n\n| # | Risk | Likelihood | Mitigation Actions |\n|---|---|---|---|\n| 1 | Delayed concrete lab report | Medium | Cast parallel 3/7/28-day cubes with backup accredited lab |\n| 2 | Certified material delivery slippage | Medium | Maintain 14-day lookahead procurement schedule |\n| 3 | Verticality / geometry drift | Low | Independent geodetic verification every floor |`
    );
  }

  sections.push(
    `## Approval & Signatures\n\n- **Client Representative:** _______________________ / Full Name / Date: ${today}\n- **Technical Supervision:** _______________________ / Full Name / Date: ${today}\n- **Prepared by (PTO Engineer):** _______________________ / Full Name / Date: ${today}`
  );

  const content = sections.join("\n\n");
  const stats = computeDocStats(content);
  return {
    mode: "mock",
    model: "KZ AI Document Studio (Mock Mode)",
    title: `${title} — ${objTitle}`,
    reply: `Generated "${title}" tailored to your prompt (~${stats.estimatedPages} pp. A4, ${stats.wordCount} words). You can send follow-up instructions to expand, shorten, or add custom tables.`,
    content,
    ...stats,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<AiStudioRequest>;
    const prompt = (body.prompt ?? "").trim();

    if (!prompt) {
      return NextResponse.json(
        { error: "Введите промпт-задание для AI-помощника." },
        { status: 400 }
      );
    }

    const docCategory: AiStudioCategory = body.docCategory || "custom";
    const targetPages = Math.max(1, Math.min(12, Number(body.targetPages ?? 2)));
    const detailLevel: AiDetailLevel = body.detailLevel || "standard";
    const style: AiStudioStyle = body.style || "official_kz";
    const language: AppLanguage =
      body.language === "kz" || body.language === "en" ? body.language : "ru";
    const projectName = (body.projectName ?? "").trim();
    const currentContent = (body.currentContent ?? "").trim();

    const apiKey = process.env.OPENAI_API_KEY?.trim();

    if (!apiKey) {
      await new Promise((resolve) => setTimeout(resolve, 650));
      return NextResponse.json(
        buildLocalizedMockStudioDocument({
          prompt,
          docCategory,
          targetPages,
          detailLevel,
          style,
          language,
          projectName,
          currentContent,
        })
      );
    }

    const baseUrl = (
      process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1"
    ).replace(/\/$/, "");
    const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
    const effectivePages = extractRequestedPagesFromPrompt(prompt, targetPages);
    const targetWords = effectivePages * 300;
    const meta = CATEGORY_META[docCategory] ?? CATEGORY_META.custom;

    const langRule =
      language === "kz"
        ? "Пиши строго на официальном казахском языке."
        : language === "en"
        ? "Write strictly in formal professional English."
        : "Пиши строго на официальном русском языке с учетом нормативов Республики Казахстан (СН РК, СП РК, СТ РК, ГОСТ).";

    const systemPrompt = `Ты — универсальный профессиональный AI-ассистент по разработке и редактированию строительной, проектной и корпоративной документации в Республике Казахстан.
Категория документа: ${meta.title} (${meta.subtitle}).
${langRule}
Целевой объем: примерно ${effectivePages} страниц A4 (ориентировочно ${targetWords} слов).
Детализация: ${detailLevel}. Стиль: ${style}.

Правила:
1. Строго выполняй требования пользователя по объему, количеству страниц, структуре, таблицам и содержанию.
2. Если передан текущий текст документа (currentContent), бережно отредактируй/дополни его по новому запросу пользователя.
3. Оформляй документ аккуратным структурированным Markdown (# заголовок, ## разделы, списки, таблицы).
4. Верни строго JSON:
{
  "title": "Краткое название документа",
  "reply": "Краткий комментарий пользователю (1–2 предложения) о выполненной задаче и объеме",
  "content": "Полный текст документа в Markdown"
}`;

    const llmRes = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.35,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: JSON.stringify({
              prompt,
              projectName,
              targetPages: effectivePages,
              currentContent: currentContent || null,
            }),
          },
        ],
      }),
    });

    if (!llmRes.ok) {
      return NextResponse.json(
        buildLocalizedMockStudioDocument({
          prompt,
          docCategory,
          targetPages,
          detailLevel,
          style,
          language,
          projectName,
          currentContent,
        })
      );
    }

    const completion = (await llmRes.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = completion.choices?.[0]?.message?.content;
    if (!raw) {
      return NextResponse.json(
        buildLocalizedMockStudioDocument({
          prompt,
          docCategory,
          targetPages,
          detailLevel,
          style,
          language,
          projectName,
          currentContent,
        })
      );
    }

    const parsed = JSON.parse(raw) as {
      title?: string;
      reply?: string;
      content?: string;
    };

    const content = (parsed.content ?? "").trim();
    const stats = computeDocStats(content);

    const payload: AiStudioResponse = {
      mode: "llm",
      model,
      title: parsed.title || meta.title,
      reply: parsed.reply || "Документ сформирован по вашему запросу.",
      content,
      ...stats,
    };

    return NextResponse.json(payload);
  } catch (error) {
    console.error("Error in /api/ai-studio:", error);
    return NextResponse.json(
      { error: "Внутренняя ошибка AI-помощника." },
      { status: 500 }
    );
  }
}
