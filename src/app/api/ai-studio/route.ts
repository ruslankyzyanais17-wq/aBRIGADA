import { NextRequest, NextResponse } from "next/server";
import {
  AiDetailLevel,
  AiStudioCategory,
  AiStudioRequest,
  AiStudioResponse,
  AiStudioStyle,
  AppLanguage,
} from "@/types/document";

const WORDS_PER_A4_PAGE = 280;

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
    subtitle:
      "Технологическая и организационная документация по СН РК 1.03-00-2022",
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
    subtitle:
      "Акт обследования выявленных дефектов и перечень восстановительных работ",
    code: "ДВ-РК",
  },
  letter: {
    title: "ОФИЦИАЛЬНОЕ ПИСЬМО / СЛУЖЕБНАЯ ЗАПИСКА",
    subtitle: "Деловая корреспонденция участников строительства",
    code: "ИСХ-РК",
  },
  analytics: {
    title: "АНАЛИТИЧЕСКАЯ СВОДКА ПО ХОДУ СТРОИТЕЛЬСТВА",
    subtitle:
      "Управленческий отчет по статусу, срокам, объемам и рискам объекта",
    code: "СВОД-РК",
  },
  custom: {
    title: "ДОКУМЕНТ ПО ПОЛЬЗОВАТЕЛЬСКОМУ ПРОМПТУ",
    subtitle: "Сформировано универсальным AI-помощником aBRIGADA",
    code: "ДОК-РК",
  },
};

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function computeDocStats(content: string): {
  wordCount: number;
  estimatedPages: number;
  sectionsCount: number;
} {
  const wordCount = countWords(content);
  const estimatedPages = Math.max(
    0.5,
    Math.round((wordCount / WORDS_PER_A4_PAGE) * 10) / 10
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

function buildRussianExtendedPool(
  prompt: string,
  objTitle: string,
  today: string
): string[] {
  const topic = prompt.trim();
  return [
    `## 1. Общие положения, назначение и исходные данные\n\n` +
      `Настоящий документ разработан на основании задания: *«${topic}»* для строительного объекта **«${objTitle}»**. ` +
      `Документ регламентирует состав и технологическую последовательность строительно-монтажных работ, организацию строительной площадки, требования к применяемым материалам и конструкциям, методы операционного и лабораторного контроля качества, мероприятия по безопасности и охране труда, а также порядок оформления исполнительной документации и сдачи законченных этапов комиссии.\n\n` +
      `Разработка документа выполнена в строгом соответствии с Законом Республики Казахстан «Об архитектурной, градостроительной и строительной деятельности в РК», требованиями **СН РК 1.03-00-2022** «Строительное производство. Организация строительства предприятий, зданий и сооружений» и действующих межгосударственных стандартов ГОСТ и СТ РК. Документ обязателен к применению линейным инженерно-техническим персоналом подрядчика, инженерами ПТО, службой технического надзора и представителями заказчика.`,

    `## 2. Состав, технология и последовательность выполнения работ\n\n` +
      `Для реализации поставленных задач («${topic}») устанавливается поэтапная технологическая последовательность с разбивкой объекта на захватки:\n\n` +
      `- **Подготовительный этап:** приемка геодезической разбивочной основы (Акт ГРО по СП РК 1.03-102-2014), проверка комплектности рабочей документации со штампом «В производство работ», устройство временных дорог, ограждений, освещения и складов материалов.\n` +
      `- **Входной контроль ресурсов:** проверка каждой партии поступающих бетонных смесей, арматурного проката, ЖБИ, изоляционных и отделочных материалов на соответствие проекту, наличие паспортов качества и сертификатов соответствия СТ РК / ЕАЭС.\n` +
      `- **Основной строительно-монтажный цикл:** выполнение работ строго по технологическим картам с обязательным операционным геодезическим контролем осей, отметок, вертикальности и проектных допусков.\n` +
      `- **Освидетельствование и приемка:** своевременное оформление актов освидетельствования скрытых работ (АОСР) до их закрытия последующими конструкциями, актов промежуточной приемки ответственных конструкций (АППОК) и актов выполненных работ (АВР Форма № 2В).`,

    `## 3. Нормативно-техническая база Республики Казахстан\n\n` +
      `Производство работ, лабораторные испытания и приемка конструкций на объекте «${objTitle}» должны выполняться в строгом соответствии со следующими действующими нормативно-техническими документами РК:\n\n` +
      `1. **СН РК 1.03-00-2022** — Строительное производство. Организация строительства предприятий, зданий и сооружений.\n` +
      `2. **СП РК 1.03-106-2012** — Охрана труда, техника безопасности и состав исполнительной документации в строительстве.\n` +
      `3. **СН РК 5.03-07-2013 и СП РК 5.03-107-2013** — Несущие и ограждающие конструкции (правила производства и приемки бетонных, арматурных и монтажных работ).\n` +
      `4. **СН РК 2.03-30-2017** — Строительство в сейсмических зонах (конструктивные требования к узлам, армированию и сопряжениям).\n` +
      `5. **СП РК 1.03-102-2014** — Геодезические работы в строительстве (допустимые погрешности разбивки и исполнительных съемок).\n` +
      `6. **СН РК 2.02-01-2019** — Пожарная безопасность зданий и сооружений.\n` +
      `7. **ГОСТ 26633-2015, ГОСТ 34028-2016, СТ РК 2463-2014** — Технические условия на тяжелые бетоны, арматурный прокат и товарные бетонные смеси.`,

    `## 4. Схема операционного контроля качества и нормативные допуски\n\n` +
      `Контроль качества на всех этапах организуется по четырехступенчатой системе (входной, операционный, лабораторный и приемочный контроль) с фиксацией результатов в журналах работ и исполнительных схемах:\n\n` +
      `| Этап контроля | Контролируемые параметры | Приборы и методы | Нормативный допуск / Документ |\n` +
      `|---|---|---|---|\n` +
      `| Входной контроль | Класс бетона, марка стали, геометрия ЖБИ, сертификаты СТ РК | Визуальный осмотр, проверка паспортов | 100% партий, Журнал входного контроля |\n` +
      `| Геодезический контроль | Положение главных осей, вертикальность колонн/пилонов/стен, отметки | Электронный тахеометр, нивелир | Оси ≤ 5–8 мм, вертикаль ≤ 15 мм на этаж (СП РК 5.03-107-2013) |\n` +
      `| Армирование и опалубка | Шаг стержней, длина перехлеста (≥ 40d), защитный слой бетона | Рулетка 2-го кл., линейка, шаблон | Шаг ±10 мм, защитный слой +5/−3 мм, АОСР до бетонирования |\n` +
      `| Лабораторный контроль | Прочность бетона (7 и 28 сут.), коэффициент уплотнения грунта | Пресс, ультразвук, плотномер | Распалубка ≥ 70% (пролеты >6 м ≥ 80%), Kупл ≥ 0,95 |\n` +
      `| Приемочный контроль | Полный комплект исполнительной документации и схем | Комиссия (Заказчик, Технадзор, ГИП) | Подписанные АОСР, АППОК, АВР (Форма № 2В) |`,

    `## 5. Календарное планирование, разбивка на захватки и контроль прогресса\n\n` +
      `Для соблюдения директивных сроков строительства на объекте «${objTitle}» применяется поточный метод производства работ с разбивкой типового этажа (или участка) на 2–3 технологические захватки. Пока на первой захватке выполняется выдерживание бетона и набор распалубочной прочности, арматурная и опалубочная бригады переходят на вторую захватку, исключая простои персонала и башенного крана.\n\n` +
      `Контроль выполнения графика ведется еженедельно в процентном выражении (0–100%) по каждой ключевой стадии объекта:\n\n` +
      `- **Стадия 1 (Геодезия и земляные работы):** вынос главных осей, разработка котлована, устройство щебеночной подготовки — подтверждается Актом ГРО и протоколом плотности грунта.\n` +
      `- **Стадия 2 (Фундамент и гидроизоляция):** бетонная подготовка, армирование, бетонирование и двухслойная гидроизоляция — подтверждается пакетом АОСР и лабораторными протоколами.\n` +
      `- **Стадия 3 (Несущий каркас):** возведение колонн, пилонов, стен и перекрытий — приемка каждого яруса оформляется АППОК после подтверждения прочности бетона.\n` +
      `- **Стадии 4–6 (Ограждающие конструкции, инженерные сети, отделка):** закрытие скрытых трасс ЭОМ, ОВ и ВК актами освидетельствования и протоколами испытаний строго до начала отделочных работ.\n\n` +
      `Любая причина остановки работ (ожидание протокола лаборатории, замечание технадзора, задержка поставки материалов) немедленно регистрируется как блокер с назначением ответственного и предельного срока устранения.`,

    `## 6. Потребность в материалах, строительных машинах, механизмах и КИП\n\n` +
      `Бесперебойное выполнение работ обеспечивается своевременной поставкой сертифицированных ресурсов согласно лимитно-заборным картам и графику завоза на 14 календарных дней вперед:\n\n` +
      `1. **Основные строительные материалы:** товарный бетон проектного класса (В25–В35 F150 W6–W8) от аттестованного БСУ, горячекатаный арматурный прокат А500С и А240 (ГОСТ 34028-2016), сертифицированные гидро- и теплоизоляционные материалы, сухие строительные смеси и кабельная продукция ВВГнг(А)-LS.\n` +
      `2. **Машины и механизмы:** башенный либо автомобильный кран (с действующим разрешением на применение в РК и журналом осмотра грузозахватных приспособлений), автобетононасос, глубинные высокочастотные вибраторы с 50% резервом, электросварочные аппараты, компрессоры и виброплиты.\n` +
      `3. **Контрольно-измерительные приборы (КИП):** поверенные в РК электронный тахеометр, оптический/лазерный нивелир, двухметровая контрольная рейка, стальные рулетки 2-го класса точности, пирометр и контактные термометры для контроля температуры бетона, склерометр (молоток Шмидта), мегаомметр (для ЭОМ).`,

    `## 7. Матрица строительных и организационных рисков\n\n` +
      `В целях предотвращения срывов сроков, переделок и отказов технического надзора в приемке этапов устанавливается матрица ключевых рисков и превентивных мер:\n\n` +
      `| № | Категория риска | Описание риска | Вероятность | Влияние | Предупредительные меры (ПТО / Прораб) |\n` +
      `|---|---|---|---|---|---|\n` +
      `| 1 | Технический | Недобор распалубочной прочности бетона при пониженных температурах | Средняя | Высокое | Электропрогрев/термосное выдерживание, температурный лист каждые 4 ч, противоморозные добавки |\n` +
      `| 2 | Документальный | Отказ в подписании АВР из-за незакрытых скрытых работ | Высокая | Высокое | Оформление АОСР и исполнительных схем в день завершения скрытого этапа до его закрытия |\n` +
      `| 3 | Логистический | Задержка поставки арматуры, ЖБИ или сертифицированных комплектующих | Средняя | Высокое | Ведение двухнедельного графика поставок и наличие резервных поставщиков с сертификатами СТ РК |\n` +
      `| 4 | Геодезический | Накопление смещения осей и вертикальности на верхних этажах | Низкая | Критическое | Сквозной контрольный перенос осей независимым геодезистом каждые 3 этажа |\n` +
      `| 5 | Безопасность | Нарушение правил работы на высоте или пожарной безопасности | Низкая | Критическое | Ежедневный допуск по наряду-допуску, 100% контроль СИЗ и ограждений опасных зон |`,

    `## 8. Охрана труда, промышленная и пожарная безопасность (БиОТ РК)\n\n` +
      `Организация безопасного производства работ осуществляется в соответствии с Трудовым кодексом РК, **СП РК 1.03-106-2012** и **СН РК 2.02-01-2019**. К работам допускаются лица не моложе 18 лет, прошедшие медицинский осмотр, вводный и первичный инструктажи на рабочем месте, а также проверку знаний по безопасности и охране труда.\n\n` +
      `- **Работы на высоте:** все перепады по высоте более 1,3 м оборудуются инвентарными защитными ограждениями высотой не менее 1,1 м с бортовой доской; при невозможности установки ограждений применяется сертифицированная страховочная привязь с креплением к анкерным линиям.\n` +
      `- **Электробезопасность:** временное электроснабжение площадки выполняется через распределительные щиты с УЗО (30 мА) и заземлением корпусов оборудования; переносной электроинструмент проверяется перед каждой сменой.\n` +
      `- **Пожарная безопасность:** места проведения сварочных и наплавляемых работ обеспечиваются первичными средствами пожаротушения (огнетушители ОП-5/ОП-8, ящик с песком, кошма) и очищаются от горючих материалов в радиусе не менее 5 м.`,

    `## 9. Особенности производства работ в зимний и переходный периоды РК\n\n` +
      `С учетом резко континентального климата Республики Казахстан при снижении среднесуточной температуры наружного воздуха ниже +5 °C и минимальной суточной ниже 0 °C вводятся обязательные зимние технологические регламенты:\n\n` +
      `- **Подготовка основания и опалубки:** полная очистка арматуры, опалубки и рабочих швов от снега и наледи сжатым воздухом или горячим паром (применение горячей воды для оттаивания непосредственно перед укладкой бетона запрещено).\n` +
      `- **Транспортировка и укладка бетона:** температура бетонной смеси на выходе из автобетоносмесителя должна составлять не ниже +15…+20 °C; продолжительность укладки и вибрирования сокращается до минимума для исключения замораживания смеси.\n` +
      `- **Выдерживание и контроль:** применяется электропрогрев проводом ПНСВ, термоматы или укрытие тепляками с обязательным ведением Журнала температурного контроля (замеры в скважинах каждые 4 часа в первые 3 суток) до достижения критической прочности бетона (не менее 30–50% от проектной в зависимости от класса).`,

    `## 10. Порядок ведения и архивирования исполнительной документации\n\n` +
      `Инженер производственно-технического отдела (ПТО) формирует и поддерживает в актуальном состоянии электронный и бумажный архив исполнительной документации в привязке к объекту и разделам проекта:\n\n` +
      `1. **Общий журнал работ** — заполняется ежедневно производителем работ с фиксацией объемов, погодных условий, партий материалов и замечаний надзора.\n` +
      `2. **Журналы специальных работ** — журнал бетонных работ, журнал сварочных работ, журнал монтажных работ, журнал входного контроля материалов.\n` +
      `3. **Акты освидетельствования и приемки** — АОСР (на все скрытые работы), АППОК (на ответственные несущие конструкции), Акт ГРО, акты испытаний инженерных систем и АВР (Форма № 2В) с приложением Формы № 3КС.\n` +
      `4. **Исполнительные геодезические схемы и лабораторные протоколы** — подписываются исполнителем, геодезистом и представителем технического надзора и хранятся в структурированных папках по видам актов для беспрепятственной сдачи в ГАСК.`,

    `## 11. Экологическая безопасность, обращение с отходами и культура производства\n\n` +
      `На строительной площадке объекта «${objTitle}» обеспечивается строгое соблюдение Экологического кодекса Республики Казахстан:\n\n` +
      `- Выезд автотранспорта с площадки осуществляется исключительно через пункт мойки колес с оборотным водоснабжением для предотвращения выноса грунта на городские магистрали.\n` +
      `- Строительные отходы (бой бетона, обрезки арматуры, упаковка, ТБО) собираются раздельно в промаркированные контейнеры и вывозятся на лицензированные полигоны по договорам со специализированными организациями.\n` +
      `- Запрещается сжигание отходов, слив остатков бетонной смеси, праймеров и ГСМ на рельеф или в ливневую канализацию.`,

    `## 12. Итоговая приемка, сдача объекта в ГАСК и гарантийные обязательства\n\n` +
      `По завершении полного комплекса работ подрядчик передает заказчику и службе технического надзора систематизированный итоговый пакет исполнительной документации для получения заключений о качестве СМР от технического и авторского надзора, декларации о соответствии и оформления Акта приемки объекта в эксплуатацию в установленном законодательством РК порядке. Гарантийный срок на выполненные строительно-монтажные работы и несущие конструкции устанавливается договором подряда и Гражданским кодексом РК (не менее 2 лет на общестроительные работы и в соответствии с нормативами на несущие конструкции).`,
  ];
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
  const { prompt, docCategory, style, projectName, currentContent } = req;
  const meta = CATEGORY_META[docCategory] ?? CATEGORY_META.custom;
  const effectivePages = extractRequestedPagesFromPrompt(
    prompt,
    req.targetPages
  );
  const lower = prompt.toLowerCase();
  const today = new Date().toLocaleDateString("ru-RU");
  const objTitle =
    projectName.trim() || "ЖК «Nomad Residence», Блок А (г. Астана)";

  const targetWordFloor = Math.round(effectivePages * WORDS_PER_A4_PAGE * 0.96);

  // Refinement of existing document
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
      const kept: string[] = [blocks[0]];
      for (let i = 1; i < blocks.length; i += 1) {
        if (countWords(kept.join("\n\n")) >= targetWordFloor) break;
        kept.push(blocks[i]);
      }
      nextContent = kept.join("\n\n");
      edits.push(`документ сокращён до ~${effectivePages} стр.`);
    }

    if (lower.includes("таблиц") || lower.includes("риск")) {
      nextContent += `\n\n## Дополнительный раздел: Матрица рисков и контрольных мер\n\n| № | Риск / отклонение | Вероятность | Влияние на сроки | Предупредительные меры (ПТО / Технадзор) |\n|---|---|---|---|---|\n| 1 | Задержка лабораторного протокола прочности бетона | Средняя | Высокое | Параллельный отбор контрольных кубов на 3, 7 и 28 сутки, резервная аккредитованная лаборатория |\n| 2 | Несвоевременная поставка материалов с сертификатами СТ РК | Средняя | Высокое | Входной контроль и верификация паспортов качества за 5 рабочих дней до начала этапа |\n| 3 | Отклонения геометрии / вертикальности конструкций | Низкая | Критическое | Операционный геодезический контроль тахеометром до и после бетонирования (СП РК 1.03-102-2014) |`;
      edits.push("добавлена таблица рисков и контрольных мер");
    }

    if (lower.includes("подпис") || lower.includes("согласован")) {
      nextContent += `\n\n## Лист согласования и подписей\n\n- **Заказчик:** _____________________ / Руководитель проекта / ${today}\n- **Генподрядчик (ПТО):** _____________________ / Главный инженер / ${today}\n- **Технический надзор:** _____________________ / Аттестованный эксперт / ${today}\n- **Авторский надзор:** _____________________ / ГИП / ${today}`;
      edits.push("добавлен лист согласования и подписей");
    }

    // If user asked to expand to N pages, add remaining sections from pool until targetWordFloor is met
    if (
      lower.includes("увелич") ||
      lower.includes("дополн") ||
      lower.includes("подроб") ||
      countWords(nextContent) < targetWordFloor
    ) {
      const pool = buildRussianExtendedPool(prompt, objTitle, today);
      for (const section of pool) {
        if (countWords(nextContent) >= targetWordFloor) break;
        const heading = section.split("\n")[0];
        if (!nextContent.includes(heading.slice(0, 22))) {
          nextContent += `\n\n${section}`;
        }
      }
      edits.push(`объём доведён до целевых ${effectivePages} стр. A4`);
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
      reply: `Документ обновлен: ${edits.join("; ")}. Итоговый объём: ~${stats.estimatedPages} стр. A4 (${stats.wordCount} слов).`,
      content: nextContent,
      ...stats,
    };
  }

  // Fresh document strictly calibrated to targetPages
  const styleDesc =
    style === "technical_snrk"
      ? "строгий технический (СН РК / СП РК / ГОСТ)"
      : style === "executive"
      ? "управленческий / презентационный"
      : "официально-деловой (РК)";

  const headerBlock =
    `# ${meta.title}\n\n` +
    `**Документ:** ${meta.code}-${new Date().getFullYear()} • **Дата:** ${today}\n` +
    `**Объект:** ${objTitle}\n` +
    `**Стиль изложения:** ${styleDesc} • **Запрошенный объём:** ${effectivePages} стр. A4\n\n` +
    `---`;

  const footerBlock =
    `## Заключение и подписи ответственных сторон\n\n` +
    `Настоящий документ обязателен к исполнению всеми задействованными подразделениями и подрядными организациями на объекте «${objTitle}». Изменения и дополнения оформляются письменным приложением по согласованию сторон.\n\n` +
    `- **Утверждаю (Заказчик):** _______________________ / ФИО / Дата: ${today}\n` +
    `- **Согласовано (Технический надзор):** _______________________ / ФИО / Дата: ${today}\n` +
    `- **Разработал (Инженер ПТО / ГИП):** _______________________ / ФИО / Дата: ${today}`;

  const pool = buildRussianExtendedPool(prompt, objTitle, today);
  const chosen: string[] = [headerBlock];
  const footerWords = countWords(footerBlock);

  for (const section of pool) {
    const currentTotal = countWords(chosen.join("\n\n")) + footerWords;
    if (chosen.length >= 2 && currentTotal >= targetWordFloor) {
      break;
    }
    chosen.push(section);
  }

  // For very large page targets (7–12 pages), add structured stage-by-stage technical appendices to reach exact page count
  let appendixIndex = 1;
  while (
    countWords(chosen.join("\n\n")) + footerWords < targetWordFloor &&
    appendixIndex <= 8
  ) {
    chosen.push(
      `## Приложение ${appendixIndex}. Детальная технологическая карта контроля (Захватка № ${appendixIndex})\n\n` +
        `Для захватки № ${appendixIndex} на объекте «${objTitle}» в рамках задачи «${prompt.trim()}» устанавливается усиленный пооперационный регламент приемки. ` +
        `Перед началом смены производитель работ проверяет готовность фронта работ, наличие проектных отметок и исправность средств подмащивания и механизации. ` +
        `В процессе выполнения работ инженер ПТО и геодезист фиксируют фактические отклонения в исполнительной схеме, отбирают контрольные пробы/образцы для аккредитованной лаборатории и проверяют комплектность сертификатов соответствия СТ РК на использованные партии материалов.\n\n` +
        `- **Ответственный за захватку № ${appendixIndex}:** Начальник участка / производитель работ подрядной организации.\n` +
        `- **Контролирующая сторона:** Аттестованный эксперт технического надзора и представитель авторского надзора.\n` +
        `- **Критерий закрытия захватки:** 100% соответствие проектным допускам СП РК, положительный лабораторный протокол и подписанный пакет АОСР/АППОК.`
    );
    appendixIndex += 1;
  }

  chosen.push(footerBlock);

  const content = chosen.join("\n\n");
  const stats = computeDocStats(content);

  return {
    mode: "mock",
    model: "AI-Студия документов РК (Mock-режим)",
    title: `${meta.title} — ${objTitle}`,
    reply: `Сформировал «${meta.title}» точно под запрошенный объём ${effectivePages} стр. A4 (получилось ~${stats.estimatedPages} стр. A4, ${stats.wordCount} слов, ${stats.sectionsCount} разделов).`,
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
  const targetWordFloor = Math.round(effectivePages * WORDS_PER_A4_PAGE * 0.96);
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
    const header = `# ${title}\n\n**Нысан:** ${objTitle} • **Күні:** ${today} • **Мақсатты көлем:** ${effectivePages} бет A4\n\n---`;
    const footer = `## Қорытынды және тараптардың қолдары\n\nОсы құжат «${objTitle}» нысанындағы барлық мердігерлік ұйымдар үшін міндетті.\n\n- **Тапсырыс беруші:** _______________________ / Аты-жөні / Күні: ${today}\n- **Техникалық қадағалау:** _______________________ / Аты-жөні / Күні: ${today}\n- **Әзірлеген (ӨТБ инженері):** _______________________ / Аты-жөні / Күні: ${today}`;

    const kzPool: string[] = [
      `## 1. Жалпы ережелер және құжаттың мақсаты\n\nОсы құжат келесі тапсырма негізінде әзірленді: *«${req.prompt.trim()}»*. Құжат «${objTitle}» нысанындағы құрылыс-монтаж жұмыстарының құрамын, технологиялық реттілігін, сапаны бақылау талаптарын, қауіпсіздік шараларын және тараптардың жауапкершілігін айқындайды. Барлық нормалар Қазақстан Республикасының ҚР ҚН 1.03-00-2022, ҚР ЕЖ 1.03-106-2012 және МЕМСТ / ҚР СТ стандарттарына сәйкес келеді.`,
      `## 2. Негізгі техникалық талаптар мен жұмыстардың мазмұны\n\n- **Алаңды дайындау және геодезия:** ҚР ЕЖ 1.03-102-2014 бойынша негізгі осьтерді шығару және биіктік реперлерін бекіту.\n- **Кіріс бақылауы:** барлық материалдар мен конструкцияларда ҚР СТ / ЕАЭО сәйкестік сертификаттары мен сапа паспорттары болуы міндетті.\n- **Операциялық бақылау:** ҚР ЕЖ 5.03-107-2013 шектеулері мен сейсмикалық нормалардың (ҚР ҚН 2.03-30-2017) сақталуын бақылау.\n- **Атқарушы құжаттама:** ЖЖКА, ОЖА (№ 2В нысаны), ЖКҚА және зертханалық хаттамаларды уақтылы ресімдеу.`,
      `## 3. Сапаны бақылау және қабылдау кестесі\n\n| Бақылау кезеңі | Тексерілетін параметрлер | Бақылау әдісі | Нормативтік құжат |\n|---|---|---|---|\n| Кіріс бақылауы | Маркасы, класы, ҚР СТ сертификаты | Құжаттық және визуалды | Кіріс бақылау журналы |\n| Операциялық бақылау | Осьтер, белгілер, тіктік, қорғаныс қабаты | Тахеометр, нивелир | ҚР ЕЖ 5.03-107-2013 |\n| Зертханалық бақылау | Бетон беріктігі (7/28 тәул.), тығыздық | Аккредиттелген зертхана | ≥ 100% жобалық беріктік |\n| Қабылдау бақылауы | Атқарушы құжаттама пакеті | Комиссия (Тапсырыс беруші, Техқадағалау) | ЖЖКА, ЖКҚА, ОЖА |`,
      `## 4. Күнтізбелік жоспарлау, учаскелерге бөлу және прогресті бақылау\n\nЖұмыстарды мерзімінде орындау үшін нысан 2–3 технологиялық учаскеге бөлінеді. Әрбір кезеңнің дайындығы апта сайын пайыздық көрсеткіште (0–100%) бақыланады: геодезия және қазаншұңқыр, іргетас пен гидрооқшаулау, монолитті қаңқа, қалау мен қасбет, инженерлік желілер және әрлеу жұмыстары. Тоқтау (блокер) туындаған жағдайда 24 сағат ішінде Тапсырыс беруші мен Техқадағалауға ресми хабарлама беріледі.`,
      `## 5. Тәуекелдер матрицасы және ресурстармен қамтамасыз ету\n\n| № | Тәуекел | Ықтималдығы | Алдын алу шаралары |\n|---|---|---|---|\n| 1 | Зертхана хаттамасының кешігуі | Орташа | 3, 7 және 28 тәулікке параллель үлгілер алу |\n| 2 | Сертификатталған материалдардың кешігуі | Орташа | 14 күн бұрын жеткізу кестесін бекіту |\n| 3 | Геометриялық ауытқулар | Төмен | Әр қабатта тәуелсіз геодезиялық бақылау |\n\nНысан сертификатталған материалдармен, мұнаралы кранмен, тереңдік дірілдеткіштермен және мемлекеттік тексеруден өткен геодезиялық аспаптармен толық қамтамасыз етіледі.`,
      `## 6. Еңбекті қорғау, өрт қауіпсіздігі және қысқы кезең талаптары\n\nЖұмыстар бекітілген ЖӨЖ негізінде, барлық қызметкерлерге нұсқама өткізіліп, сертификатталған ЖҚҚ (каскалар, биіктіктегі сақтандыру белдіктері > 1,3 м) қамтамасыз етілген жағдайда ғана жүргізіледі. Ауа температурасы +5 °C-тан төмендегенде бетонды электрмен қыздыру, температуралық бақылау журналын әр 4 сағат сайын толтыру және мұз бен қардан толық тазарту міндетті.`,
      `## 7. Атқарушы құжаттаманы жүргізу және МСҚБ-ға тапсыру тәртібі\n\nӨТБ инженері жалпы жұмыстар журналын, арнайы журналдарды, ЖЖКА, ЖКҚА, атқарушы геодезиялық сызбаларды, зертхана хаттамаларын және ҚР СТ сертификаттарын жүйелі түрде жинақтап, нысанды пайдалануға қабылдау комиссиясына ұсынады.`,
    ];

    const chosen: string[] = [header];
    const footerWords = countWords(footer);
    for (const sec of kzPool) {
      if (chosen.length >= 2 && countWords(chosen.join("\n\n")) + footerWords >= targetWordFloor) {
        break;
      }
      chosen.push(sec);
    }

    let appIdx = 1;
    while (countWords(chosen.join("\n\n")) + footerWords < targetWordFloor && appIdx <= 8) {
      chosen.push(
        `## Қосымша ${appIdx}. № ${appIdx} учаске бойынша технологиялық бақылау картасы\n\n«${objTitle}» нысанының № ${appIdx} учаскесінде «${req.prompt.trim()}» тапсырмасы аясында күшейтілген операциялық бақылау регламенті белгіленеді. Ауысым басталар алдында учаске басшысы жұмыс майданын, жобалық белгілерді, қалып пен арматураның орналасуын және ЖҚҚ қолданылуын тексереді. Әрбір жасырын кезең аяқталған соң геодезиялық түсірілім орындалып, аккредиттелген зертханаға үлгілер тапсырылады және ЖЖКА/ЖКҚА актілері ресімделеді.`
      );
      appIdx += 1;
    }

    chosen.push(footer);
    const content = chosen.join("\n\n");
    const stats = computeDocStats(content);
    return {
      mode: "mock",
      model: "ҚР AI-Студиясы (Mock-режим)",
      title: `${title} — ${objTitle}`,
      reply: `Сіз сұраған ${effectivePages} бет көлеміне сәйкес «${title}» құжаты дайындалды (~${stats.estimatedPages} бет A4, ${stats.wordCount} сөз, ${stats.sectionsCount} бөлім).`,
      content,
      ...stats,
    };
  }

  // English calibrated generator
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
  const header = `# ${title}\n\n**Site:** ${objTitle} • **Date:** ${today} • **Target Length:** ${effectivePages} pp. A4\n\n---`;
  const footer = `## Approval & Signatures\n\nThis document is binding on all site engineering and contractor teams assigned to **${objTitle}**.\n\n- **Client Representative:** _______________________ / Full Name / Date: ${today}\n- **Technical Supervision:** _______________________ / Full Name / Date: ${today}\n- **Prepared by (PTO Engineer):** _______________________ / Full Name / Date: ${today}`;

  const enPool: string[] = [
    `## 1. Purpose, Scope & Regulatory Basis\n\nThis document has been prepared per your prompt: *"${req.prompt.trim()}"* for **${objTitle}**. It establishes work execution methodology, site organization, material verification requirements, quality assurance tolerances, HSE controls, and executive dossier handover procedures in full compliance with Republic of Kazakhstan building regulations (**SN RK 1.03-00-2022**, **SP RK 1.03-106-2012**, **ST RK**, and **GOST**).`,
    `## 2. Core Technical Requirements & Work Sequence\n\n- **Geodetic Layout & Site Prep:** Stake out and verify main grid axes and elevation benchmarks per **SP RK 1.03-102-2014** and confirm IFC drawings stamped "Issued for Construction".\n- **Incoming Material Verification:** 100% of concrete deliveries, rebar batches, precast members, waterproofing, and MEP cables must carry valid **ST RK / EAEU** certificates and batch passports.\n- **Execution & Tolerances:** Perform field operations strictly per method statements, **SP RK 5.03-107-2013**, and seismic detailing rules (**SN RK 2.03-30-2017**).\n- **Executive Documentation:** Issue and sign AOSR before concealing works, APPOK for load-bearing structures, and AVR (Form 2V) upon stage completion.`,
    `## 3. Quality Control & Acceptance Matrix\n\n| Control Stage | Inspected Parameters | Verification Method | Acceptance Criteria |\n|---|---|---|---|\n| Incoming QC | Grade, batch cert, ST RK compliance | Visual & certificate check | 100% certified batches |\n| Operational QC | Axes, elevations, verticality, cover | Total station, level, 2m straightedge | Within SP RK 5.03-107-2013 |\n| Laboratory QC | Concrete strength (7/28d), compaction | Accredited KZ lab | ≥ 100% design strength / K ≥ 0.95 |\n| Acceptance | Complete executive dossier | Client, Tech & Author Supervision | Signed AOSR / APPOK / AVR |`,
    `## 4. Schedule Governance, Pour Sequencing & Progress Tracking\n\nConstruction works on **${objTitle}** are organized into balanced work zones (pours 1–3) to maintain uninterrupted crane, formwork, and rebar crew utilization. Weekly completion is tracked from 0% to 100% across six primary stages (Geodesy, Foundation, Monolithic Frame, Envelope & Roof, MEP Networks, Finishing & Commissioning). Any stoppage blocker (lab hold, supply slippage, supervision notice) is logged within 24 hours with a named owner and corrective action deadline.`,
    `## 5. Resources, Plant, Equipment & Testing Instruments\n\n- **Materials:** Ready-mix structural concrete (B25–B35 F150 W6–W8), A500C/A240 reinforcing steel (GOST 34028-2016), certified waterproofing membranes, and flame-retardant cables.\n- **Plant & Machinery:** Certified tower/mobile crane, concrete pump, high-frequency immersion vibrators with 50% standby redundancy, welding inverters, and compaction equipment.\n- **Calibrated Instruments:** State-verified electronic total station, optical/laser level, 2 m straightedge, concrete thermometers, rebound hammer, and insulation megohmmeter.`,
    `## 6. Risk Register & Mitigation Plan\n\n| # | Risk Category | Description | Likelihood | Mitigation Actions |\n|---|---|---|---|---|\n| 1 | Technical | Concrete strength lag in cold weather | Medium | Electrical curing / thermal blankets, 4-hour temperature logs, 3/7/28d lab cubes |\n| 2 | Documentation | AVR rejection due to missing AOSR | High | Issue AOSR & as-built survey synchronously before concealing any element |\n| 3 | Supply Chain | Delayed ST RK certified deliveries | Medium | 14-day lookahead procurement schedule with vetted backup suppliers |\n| 4 | Geodesy | Verticality / axis drift on upper floors | Low | Independent control axis transfer every 3 floors |`,
    `## 7. HSE, Fire Safety & Winter Concreting Protocol\n\nAll workers must hold valid safety inductions, medical clearance, and certified PPE. Edges exceeding 1.3 m require 1.1 m guardrails or certified fall-arrest harnesses. Hot works require fire extinguishers and cleared 5 m zones per **SN RK 2.02-01-2019**. When ambient temperatures drop below +5 °C, winter concreting measures (heated mix ≥ +15 °C, snow/ice removal with compressed air, curing logs every 4 hours) are mandatory until critical strength is reached.`,
    `## 8. Executive Dossier Archiving & Commissioning Handover\n\nThe PTO team maintains a structured digital and hard-copy archive containing the General Work Log, Concrete/Welding Logs, AOSR/APPOK/AVR registers, as-built geodetic surveys, accredited laboratory reports, and ST RK material passports ready for final state commissioning (GASK).`,
  ];

  const chosen: string[] = [header];
  const footerWords = countWords(footer);
  for (const sec of enPool) {
    if (chosen.length >= 2 && countWords(chosen.join("\n\n")) + footerWords >= targetWordFloor) {
      break;
    }
    chosen.push(sec);
  }

  let appIdx = 1;
  while (countWords(chosen.join("\n\n")) + footerWords < targetWordFloor && appIdx <= 8) {
    chosen.push(
      `## Appendix ${appIdx}. Detailed Quality Control Checklist (Work Zone #${appIdx})\n\nFor Work Zone #${appIdx} on **${objTitle}** covering *"${req.prompt.trim()}"*, the site superintendent verifies work-front readiness, survey control marks, formwork rigidity, reinforcement cover, and safety barriers prior to shift start. Upon completion of each concealed operation, the surveyor records actual deviations on the as-built drawing, laboratory samples are dispatched, and the corresponding AOSR / APPOK package is routed for formal sign-off by Technical and Author Supervision.`
    );
    appIdx += 1;
  }

  chosen.push(footer);
  const content = chosen.join("\n\n");
  const stats = computeDocStats(content);
  return {
    mode: "mock",
    model: "KZ AI Document Studio (Mock Mode)",
    title: `${title} — ${objTitle}`,
    reply: `Generated "${title}" calibrated to your requested ${effectivePages} pp. A4 target (~${stats.estimatedPages} pp. A4, ${stats.wordCount} words, ${stats.sectionsCount} sections).`,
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
    const targetPages = Math.max(
      1,
      Math.min(12, Number(body.targetPages ?? 2))
    );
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
    const minTargetWords = effectivePages * WORDS_PER_A4_PAGE;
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
ОБЯЗАТЕЛЬНОЕ ТРЕБОВАНИЕ ПО ОБЪЕМУ: итоговый документ должен составлять ровно ~${effectivePages} страниц A4 (НЕ МЕНЕЕ ${minTargetWords} слов! Не обрывай документ на половине объема — раскрой все разделы, таблицы допусков, графики, риски, охрану труда и приложения достаточно глубоко, чтобы достичь ${minTargetWords}–${Math.round(minTargetWords * 1.15)} слов).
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
        max_tokens: Math.min(8000, Math.max(2500, effectivePages * 1200)),
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: JSON.stringify({
              prompt,
              projectName,
              targetPages: effectivePages,
              minWordsRequired: minTargetWords,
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
