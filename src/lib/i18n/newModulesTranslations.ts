import {
  AiDetailLevel,
  AiStudioCategory,
  AiStudioStyle,
  AppLanguage,
  ConstructionStageId,
  EditableAiDocField,
  TaskPriority,
  TrackerColumnId,
} from "@/types/document";

export interface NewModulesI18n {
  aiSidebar: {
    toggleBtn: string;
    toggleTitle: string;
    title: string;
    subtitle: string;
    undo: string;
    undoTitle: string;
    closeAria: string;
    fieldsTitle: string;
    autoApply: string;
    detailLabel: string;
    details: Record<AiDetailLevel, string>;
    fields: Record<EditableAiDocField, string>;
    welcome: string;
    appliedBadge: string;
    applyBtn: string;
    thinking: string;
    placeholder: string;
    sendAria: string;
    errorFallback: string;
    quickCommands: Array<{ label: string; prompt: string }>;
  };
  tracker: {
    pageTitle: string;
    pageSubtitle: string;
    selectProjectAria: string;
    resetDemo: string;
    resetDemoTitle: string;
    newTaskBtn: string;
    overallReadiness: string;
    stagesOf: (done: number, total: number) => string;
    currentStagePrefix: string;
    inWorkShort: string;
    stoppedShort: string;
    blockersTitle: string;
    noBlockersTitle: string;
    noBlockersSubtitle: string;
    pausedBadge: string;
    activeWorksTitle: string;
    noActiveWorks: string;
    pipelineTitle: string;
    pipelineSubtitle: string;
    showAllStages: string;
    stagePrefix: string;
    stopTag: string;
    nowTag: string;
    tasksUnit: string;
    kanbanTitle: string;
    readinessLabel: string;
    stopPrefix: string;
    actBtn: string;
    actBtnTitle: string;
    addCardBtn: string;
    editTaskAria: string;
    stages: Record<ConstructionStageId, { label: string; shortLabel: string }>;
    columns: Record<TrackerColumnId, { title: string; subtitle: string }>;
    priorities: Record<TaskPriority, string>;
    modal: {
      createTitle: string;
      editTitle: string;
      objectPrefix: string;
      taskTitleLabel: string;
      taskTitlePlaceholder: string;
      stageLabel: string;
      columnLabel: string;
      progressLabel: string;
      blockerLabel: string;
      blockerRequiredHint: string;
      blockerOptionalHint: string;
      blockerPlaceholder: string;
      priorityLabel: string;
      assigneeLabel: string;
      assigneePlaceholder: string;
      dueDateLabel: string;
      linkedActLabel: string;
      noLink: string;
      actOptions: Record<"aosr" | "avr" | "structures" | "geodesy", string>;
      descriptionLabel: string;
      descriptionPlaceholder: string;
      checklistLabel: string;
      checklistPlaceholder: string;
      addBtn: string;
      deleteBtn: string;
      cancelBtn: string;
      saveBtn: string;
    };
  };
  studio: {
    pageTitle: string;
    pageSubtitle: string;
    newDocBtn: string;
    copyBtn: string;
    copiedBtn: string;
    downloadMdBtn: string;
    downloadPdfBtn: string;
    paramsTitle: string;
    targetPrefix: string;
    pageUnitShort: string;
    docTypeLabel: string;
    projectContextLabel: string;
    projectContextPlaceholder: string;
    pagesLabel: string;
    customPagesTitle: string;
    detailLabel: string;
    details: Record<AiDetailLevel, string>;
    styleLabel: string;
    styles: Record<AiStudioStyle, string>;
    chatHeader: string;
    chatSubheader: string;
    welcome: string;
    resetWelcome: string;
    generating: string;
    placeholderNew: string;
    placeholderRefine: string;
    defaultDocTitle: string;
    wordsUnit: string;
    sectionsUnit: string;
    previewTab: string;
    editorTab: string;
    emptyTitle: string;
    emptySubtitle: string;
    errorFallback: string;
    categories: Record<AiStudioCategory, string>;
    examples: Array<{
      label: string;
      category: AiStudioCategory;
      pages: number;
      prompt: string;
    }>;
  };
}

export const NEW_MODULES_I18N: Record<AppLanguage, NewModulesI18n> = {
  ru: {
    aiSidebar: {
      toggleBtn: "AI-Ассистент",
      toggleTitle: "Показать или скрыть правую панель AI-ассистента",
      title: "AI-Ассистент документа",
      subtitle: "Гибкая настройка и правка полей на лету",
      undo: "Отмена",
      undoTitle: "Отменить последнюю AI-правку",
      closeAria: "Скрыть панель AI",
      fieldsTitle: "Какие поля редактирует AI:",
      autoApply: "Автоприменение",
      detailLabel: "Объем:",
      details: {
        concise: "Кратко",
        standard: "Стандарт ПТО",
        detailed: "Подробно",
      },
      fields: {
        workDescription: "Описание работ",
        materials: "Материалы / СТ РК",
        normativeCompliance: "Нормы РК",
        nextWorkPermission: "Разрешение",
        attachments: "Приложения",
      },
      welcome:
        "Привет! Я встроенный AI-ассистент ПТО. Отметьте выше нужные поля и напишите, что нужно заполнить или исправить (например: «Замени бетон на В35, укажи оси А–Г и добавь сейсмику РК»).",
      appliedBadge: "Применено в бланк A4",
      applyBtn: "Применить в документ",
      thinking: "AI корректирует выбранные поля...",
      placeholder: "Напишите правку: «Замени бетон на В35, укажи оси А–Г...»",
      sendAria: "Отправить запрос AI",
      errorFallback: "Не удалось выполнить запрос к AI-ассистенту.",
      quickCommands: [
        {
          label: "Заполнить выбранные поля",
          prompt:
            "Сгенерируй заново и заполни выбранные поля строго по нормам РК",
        },
        {
          label: "Добавить сейсмику РК",
          prompt:
            "Добавь антисейсмические требования и ссылки на СН РК 2.03-30-2017",
        },
        {
          label: "Сделать подробнее",
          prompt:
            "Сделай формулировки подробнее с допусками, лабораторным контролем и расчетами",
        },
        {
          label: "Сократить без воды",
          prompt:
            "Сократи текст, оставь только четкие технические факты без воды",
        },
        {
          label: "Проверить ошибки ПТО",
          prompt:
            "Проверь документ на ошибки и незаполненные обязательные поля ПТО",
        },
      ],
    },
    tracker: {
      pageTitle: "Ход строительства и Trello-планировщик",
      pageSubtitle:
        "Отслеживайте стадию объекта, процент готовности, текущие СМР и точки остановки (блокеры) на интерактивной Kanban-доске",
      selectProjectAria: "Выбор объекта строительства",
      resetDemo: "Сброс демо",
      resetDemoTitle: "Восстановить демо-задачи",
      newTaskBtn: "Новая задача",
      overallReadiness: "Общая готовность объекта",
      stagesOf: (done, total) => `${done} из ${total} этапов`,
      currentStagePrefix: "Текущая стадия: ",
      inWorkShort: "В работе:",
      stoppedShort: "Остановлено:",
      blockersTitle: "Где остановилась стройка (Блокеры)",
      noBlockersTitle: "Остановок и критических блокеров нет",
      noBlockersSubtitle: "Строительство идет по графику",
      pausedBadge: "На паузе",
      activeWorksTitle: "Какие работы ведутся сейчас",
      noActiveWorks: "Нет активных работ в колонке «В работе»",
      pipelineTitle: "Стадии строительства объекта (прогресс по этапам)",
      pipelineSubtitle:
        "Нажмите на любую стадию, чтобы отфильтровать карточки на Trello-доске ниже",
      showAllStages: "Показать все стадии",
      stagePrefix: "Этап",
      stopTag: "Стоп",
      nowTag: "Сейчас",
      tasksUnit: "задач",
      kanbanTitle:
        "Планировщик работ (Trello Kanban — перетаскивайте карточки между статусами)",
      readinessLabel: "Готовность",
      stopPrefix: "Остановка: ",
      actBtn: "Акт",
      actBtnTitle: "Создать исполнительный акт по этой работе",
      addCardBtn: "Добавить карточку",
      editTaskAria: "Редактировать задачу",
      stages: {
        geodesy: { label: "1. Геодезия и котлован", shortLabel: "Геодезия" },
        foundation: {
          label: "2. Фундамент и гидроизоляция",
          shortLabel: "Фундамент",
        },
        frame: { label: "3. Монолитный каркас", shortLabel: "Каркас" },
        envelope: {
          label: "4. Кладка, фасад и кровля",
          shortLabel: "Кладка / Кровля",
        },
        mep: {
          label: "5. Инженерные сети (ЭОМ, ОВ, ВК)",
          shortLabel: "Инженерка",
        },
        finishing: {
          label: "6. Отделка и сдача ГАСК",
          shortLabel: "Отделка и сдача",
        },
      },
      columns: {
        planned: { title: "Запланировано", subtitle: "Ожидает старта" },
        in_progress: { title: "В работе", subtitle: "Ведутся СМР сейчас" },
        blocked: {
          title: "Остановлено / Блокер",
          subtitle: "Где процесс остановился",
        },
        review: {
          title: "На проверке (Технадзор)",
          subtitle: "Приемка и подписание актов",
        },
        done: { title: "Выполнено", subtitle: "Принято на 100%" },
      },
      priorities: {
        low: "Низкий",
        medium: "Средний",
        high: "Высокий",
        critical: "Критический",
      },
      modal: {
        createTitle: "Новая задача строительства",
        editTitle: "Редактирование карточки этапа",
        objectPrefix: "Объект: ",
        taskTitleLabel: "Наименование работы / задачи *",
        taskTitlePlaceholder:
          "Например: Бетонирование пилонов 4-го этажа в осях А–Г",
        stageLabel: "Стадия строительства",
        columnLabel: "Колонка статуса (Trello)",
        progressLabel: "Прогресс выполнения работы",
        blockerLabel: "Причина остановки / блокер",
        blockerRequiredHint: "(обязательно для анализа простоя)",
        blockerOptionalHint: "(если есть)",
        blockerPlaceholder:
          "Например: Ожидание протокола лаборатории / задержка поставки арматуры / замечание технадзора...",
        priorityLabel: "Приоритет",
        assigneeLabel: "Ответственный / Подрядчик",
        assigneePlaceholder: "Прораб / ТОО...",
        dueDateLabel: "Плановый срок",
        linkedActLabel: "Связанный исполнительный акт",
        noLink: "Без привязки",
        actOptions: {
          aosr: "АОСР — Скрытые работы",
          avr: "АВР — Выполненные работы",
          structures: "АППОК — Ответственные конструкции",
          geodesy: "Акт ГРО — Геодезия",
        },
        descriptionLabel: "Краткое описание",
        descriptionPlaceholder: "Оси, отметки, объем СМР...",
        checklistLabel: "Чеклист этапов работы (автоматически пересчитывает %)",
        checklistPlaceholder: "Добавить подзадачу в чеклист...",
        addBtn: "Добавить",
        deleteBtn: "Удалить задачу",
        cancelBtn: "Отмена",
        saveBtn: "Сохранить",
      },
    },
    studio: {
      pageTitle: "AI-Помощник по документам (Промпт-студия)",
      pageSubtitle:
        "Отдельный универсальный ИИ-помощник: задавайте тип документа, количество страниц, структуру и содержание произвольным промптом",
      newDocBtn: "Новый документ",
      copyBtn: "Копировать",
      copiedBtn: "Скопировано",
      downloadMdBtn: "Скачать .md",
      downloadPdfBtn: "Скачать PDF (A4)",
      paramsTitle: "Параметры генерации документа",
      targetPrefix: "Цель: ",
      pageUnitShort: "стр.",
      docTypeLabel: "Тип документа",
      projectContextLabel: "Объект строительства (контекст)",
      projectContextPlaceholder: "ЖК «Nomad Residence», Блок А...",
      pagesLabel: "Объем / Количество страниц A4",
      customPagesTitle: "Произвольное число страниц (1–12)",
      detailLabel: "Детализация",
      details: {
        concise: "Краткий",
        standard: "Стандартный",
        detailed: "Развёрнутый",
      },
      styleLabel: "Стиль документа",
      styles: {
        official_kz: "Официально-деловой (РК)",
        technical_snrk: "Технический (СН РК / ГОСТ)",
        executive: "Управленческий / Отчет",
      },
      chatHeader: "Диалог с AI-помощником",
      chatSubheader: "Промпты по объему и содержанию",
      welcome:
        "Привет! Я отдельный универсальный AI-помощник для любых строительных и деловых документов (помимо исполнительных актов). Задайте тип документа, нужное количество страниц, стиль и напишите промпт — я сформирую и помогу доработать документ.",
      resetWelcome:
        "Холст очищен. Задайте параметры объёма и напишите новый промпт!",
      generating: "AI генерирует документ по вашим параметрам...",
      placeholderNew:
        "Опишите нужный документ: тему, содержание, количество страниц, таблицы...",
      placeholderRefine:
        "Уточните задачу: «Увеличь до 5 страниц и добавь таблицу рисков и блок подписей»...",
      defaultDocTitle: "Новый документ AI-студии",
      wordsUnit: "слов",
      sectionsUnit: "разд.",
      previewTab: "Просмотр A4",
      editorTab: "Редактор",
      emptyTitle: "Готовый документ появится здесь",
      emptySubtitle:
        "Выберите тип документа и желаемое количество страниц слева, затем введите промпт или нажмите на один из готовых примеров (например, «ППР на монолит (3 стр.)»).",
      errorFallback: "Не удалось сформировать документ.",
      categories: {
        tz: "Техническое задание (ТЗ)",
        ppr: "ППР (Проект производства работ)",
        explanatory: "Пояснительная записка",
        inspection: "Отчет технадзора",
        defect: "Дефектная ведомость",
        letter: "Письмо / Служебная записка",
        analytics: "Сводный отчет по объекту",
        custom: "Свободный документ по промпту",
      },
      examples: [
        {
          label: "ППР на монолит (3 стр.)",
          category: "ppr",
          pages: 3,
          prompt:
            "Составь ППР на устройство монолитного каркаса (колонны, пилоны и перекрытия) объёмом 3 страницы с таблицей допусков по СП РК 5.03-107-2013 и мерами БиОТ.",
        },
        {
          label: "Дефектная ведомость (2 стр.)",
          category: "defect",
          pages: 2,
          prompt:
            "Подготовь дефектную ведомость на 2 страницы по результатам обследования трещин в стяжке пола и отслоения штукатурки с перечнем восстановительных работ.",
        },
        {
          label: "ТЗ на электромонтаж (5 стр.)",
          category: "tz",
          pages: 5,
          prompt:
            "Напиши подробное Техническое задание на 5 страниц для подрядчика по электромонтажным работам 0,4 кВ, заземлению и молниезащите по ПУЭ РК с матрицей рисков и приемкой.",
        },
        {
          label: "Письмо заказчику (1 стр.)",
          category: "letter",
          pages: 1,
          prompt:
            "Напиши официальное письмо Заказчику объемом 1 страница о необходимости согласования замены марки бетона с В25 на В30 и корректировки графика работ.",
        },
      ],
    },
  },

  kz: {
    aiSidebar: {
      toggleBtn: "AI-Көмекші",
      toggleTitle: "Оң жақтағы AI-көмекші панелін көрсету немесе жасыру",
      title: "Құжаттың AI-Көмекшісі",
      subtitle: "Өрістерді икемді баптау және тікелей түзету",
      undo: "Болдырмау",
      undoTitle: "Соңғы AI түзетуін болдырмау",
      closeAria: "AI панелін жасыру",
      fieldsTitle: "AI өңдейтін өрістер:",
      autoApply: "Автоқолдану",
      detailLabel: "Көлемі:",
      details: {
        concise: "Қысқаша",
        standard: "ӨТБ стандарты",
        detailed: "Толық",
      },
      fields: {
        workDescription: "Жұмыс сипаттамасы",
        materials: "Материалдар / ҚР СТ",
        normativeCompliance: "ҚР нормалары",
        nextWorkPermission: "Рұқсат",
        attachments: "Қосымшалар",
      },
      welcome:
        "Сәлем! Мен кіріктірілген ӨТБ AI-көмекшісімін. Жоғарыдан қажетті өрістерді таңдап, нені толтыру немесе түзету керектігін жазыңыз (мысалы: «Бетонды В35 класына ауыстыр, А–Г осьтерін және ҚР сейсмикасын қос»).",
      appliedBadge: "A4 бланкіне қолданылды",
      applyBtn: "Құжатқа қолдану",
      thinking: "AI таңдалған өрістерді түзетуде...",
      placeholder:
        "Түзетуді жазыңыз: «Бетонды В35-ке ауыстыр, А–Г осьтерін көрсет...»",
      sendAria: "AI-ға сұрау жіберу",
      errorFallback: "AI-көмекшіге сұрау жіберу сәтсіз аяқталды.",
      quickCommands: [
        {
          label: "Таңдалған өрістерді толтыру",
          prompt:
            "Таңдалған өрістерді ҚР құрылыс нормаларына сәйкес қайта толтыр",
        },
        {
          label: "ҚР сейсмикасын қосу",
          prompt:
            "ҚР ҚН 2.03-30-2017 бойынша сейсмикаға төзімділік талаптарын қос",
        },
        {
          label: "Толығырақ жазу",
          prompt:
            "Мәтінді инженерлік шектеулермен, зертханалық бақылаумен толығырақ ет",
        },
        {
          label: "Қысқарту (артық сөзсіз)",
          prompt: "Мәтінді артық сөзсіз нақты техникалық фактілерге дейін қысқарт",
        },
        {
          label: "ӨТБ қателерін тексеру",
          prompt:
            "Құжаттағы қателер мен толтырылмаған міндетті ӨТБ өрістерін тексер",
        },
      ],
    },
    tracker: {
      pageTitle: "Құрылыс барысы және Trello-жоспарлаушы",
      pageSubtitle:
        "Нысан сатысын, дайындық пайызын, ағымдағы ҚМЖ барысын және тоқтау нүктелерін (блокерлерді) Kanban тақтасында бақылаңыз",
      selectProjectAria: "Құрылыс нысанын таңдау",
      resetDemo: "Демоны қалпына келтіру",
      resetDemoTitle: "Демо тапсырмаларды қалпына келтіру",
      newTaskBtn: "Жаңа тапсырма",
      overallReadiness: "Нысанның жалпы дайындығы",
      stagesOf: (done, total) => `${total} кезеңнің ${done}-і дайын`,
      currentStagePrefix: "Ағымдағы саты: ",
      inWorkShort: "Жұмыста:",
      stoppedShort: "Тоқтатылды:",
      blockersTitle: "Құрылыс қай жерде тоқтады (Блокерлер)",
      noBlockersTitle: "Тоқтаулар мен сыни блокерлер жоқ",
      noBlockersSubtitle: "Құрылыс кесте бойынша жүріп жатыр",
      pausedBadge: "Тоқтауда",
      activeWorksTitle: "Қазір қандай жұмыстар жүргізілуде",
      noActiveWorks: "«Жұмыста» бағанында белсенді жұмыстар жоқ",
      pipelineTitle: "Құрылыс сатылары (кезеңдер бойынша прогресс)",
      pipelineSubtitle:
        "Төмендегі Trello тақтасын сүзу үшін кез келген сатыны басыңыз",
      showAllStages: "Барлық сатыларды көрсету",
      stagePrefix: "Саты",
      stopTag: "Тоқтау",
      nowTag: "Қазір",
      tasksUnit: "тапсырма",
      kanbanTitle:
        "Жұмыс жоспарлаушы (Trello Kanban — карточкаларды мәртебелер арасында сүйреңіз)",
      readinessLabel: "Дайындық",
      stopPrefix: "Тоқтау себебі: ",
      actBtn: "Акт",
      actBtnTitle: "Осы жұмыс бойынша атқарушы акт жасау",
      addCardBtn: "Карточка қосу",
      editTaskAria: "Тапсырманы өңдеу",
      stages: {
        geodesy: { label: "1. Геодезия және қазаншұңқыр", shortLabel: "Геодезия" },
        foundation: {
          label: "2. Іргетас және гидрооқшаулау",
          shortLabel: "Іргетас",
        },
        frame: { label: "3. Монолитті қаңқа", shortLabel: "Қаңқа" },
        envelope: {
          label: "4. Қалау, қасбет және шатыр",
          shortLabel: "Қалау / Шатыр",
        },
        mep: {
          label: "5. Инженерлік желілер (ЭЖ, ЖЖ, СҚ)",
          shortLabel: "Инженерия",
        },
        finishing: {
          label: "6. Әрлеу және МСҚБ тапсыру",
          shortLabel: "Әрлеу және тапсыру",
        },
      },
      columns: {
        planned: { title: "Жоспарланған", subtitle: "Басталуын күтуде" },
        in_progress: { title: "Жұмыста", subtitle: "Қазір ҚМЖ жүргізілуде" },
        blocked: {
          title: "Тоқтатылды / Блокер",
          subtitle: "Процесс қай жерде тоқтады",
        },
        review: {
          title: "Тексеруде (Техқадағалау)",
          subtitle: "Қабылдау және актілерге қол қою",
        },
        done: { title: "Орындалды", subtitle: "100% қабылданды" },
      },
      priorities: {
        low: "Төмен",
        medium: "Орташа",
        high: "Жоғары",
        critical: "Шұғыл",
      },
      modal: {
        createTitle: "Жаңа құрылыс тапсырмасы",
        editTitle: "Кезең карточкасын өңдеу",
        objectPrefix: "Нысан: ",
        taskTitleLabel: "Жұмыс / тапсырма атауы *",
        taskTitlePlaceholder:
          "Мысалы: А–Г осьтерінде 4-қабат пилондарды бетондау",
        stageLabel: "Құрылыс сатысы",
        columnLabel: "Мәртебе бағаны (Trello)",
        progressLabel: "Орындалу прогресі",
        blockerLabel: "Тоқтау себебі / блокер",
        blockerRequiredHint: "(тоқтауды талдау үшін міндетті)",
        blockerOptionalHint: "(бар болса)",
        blockerPlaceholder:
          "Мысалы: Зертхана хаттамасын күту / арматура жеткізілуінің кешігуі...",
        priorityLabel: "Басымдық",
        assigneeLabel: "Жауапты / Мердігер",
        assigneePlaceholder: "Прораб / ЖШС...",
        dueDateLabel: "Жоспарлы мерзімі",
        linkedActLabel: "Байланысты атқарушы акт",
        noLink: "Байланыссыз",
        actOptions: {
          aosr: "ЖЖКА — Жасырын жұмыстар",
          avr: "ОЖА — Орындалған жұмыстар",
          structures: "ЖКҚА — Жауапты конструкциялар",
          geodesy: "ГБНА — Геодезия",
        },
        descriptionLabel: "Қысқаша сипаттама",
        descriptionPlaceholder: "Осьтер, белгілер, ҚМЖ көлемі...",
        checklistLabel: "Жұмыс чеклисті (% автоматты есептеледі)",
        checklistPlaceholder: "Чеклистке тармақ қосу...",
        addBtn: "Қосу",
        deleteBtn: "Тапсырманы жою",
        cancelBtn: "Болдырмау",
        saveBtn: "Сақтау",
      },
    },
    studio: {
      pageTitle: "Құжаттар бойынша AI-Көмекші (Промпт-студия)",
      pageSubtitle:
        "Жеке әмбебап AI-көмекші: құжат түрін, бет санын, құрылымы мен мазмұнын еркін промптпен беріңіз",
      newDocBtn: "Жаңа құжат",
      copyBtn: "Көшіру",
      copiedBtn: "Көшірілді",
      downloadMdBtn: ".md жүктеу",
      downloadPdfBtn: "PDF жүктеу (A4)",
      paramsTitle: "Құжат генерациясының параметрлері",
      targetPrefix: "Мақсат: ",
      pageUnitShort: "бет",
      docTypeLabel: "Құжат түрі",
      projectContextLabel: "Құрылыс нысаны (контекст)",
      projectContextPlaceholder: "«Nomad Residence» ТК, А блогы...",
      pagesLabel: "Көлем / A4 бет саны",
      customPagesTitle: "Еркін бет саны (1–12)",
      detailLabel: "Егжей-тегжейлігі",
      details: {
        concise: "Қысқаша",
        standard: "Стандартты",
        detailed: "Толық",
      },
      styleLabel: "Құжат стилі",
      styles: {
        official_kz: "Ресми-іскерлік (ҚР)",
        technical_snrk: "Техникалық (ҚР ҚН / МЕМСТ)",
        executive: "Басқарушылық / Есеп",
      },
      chatHeader: "AI-көмекшімен диалог",
      chatSubheader: "Көлем және мазмұн бойынша промпттар",
      welcome:
        "Сәлем! Мен кез келген құрылыс және іскерлік құжаттарға арналған жеке әмбебап AI-көмекшімін. Құжат түрін, бет санын, стилін таңдап, промпт жазыңыз — мен дайындап, жетілдіруге көмектесемін.",
      resetWelcome:
        "Тазартылды. Көлем параметрлерін таңдап, жаңа промпт жазыңыз!",
      generating: "AI сіздің параметрлеріңіз бойынша құжат жасауда...",
      placeholderNew:
        "Қажетті құжатты сипаттаңыз: тақырыбы, мазмұны, бет саны, кестелер...",
      placeholderRefine:
        "Тапсырманы нақтылаңыз: «5 бетке дейін кеңейтіп, тәуекелдер кестесін қос»...",
      defaultDocTitle: "AI-студияның жаңа құжаты",
      wordsUnit: "сөз",
      sectionsUnit: "бөлім",
      previewTab: "A4 алдын ала қарау",
      editorTab: "Редактор",
      emptyTitle: "Дайын құжат осында пайда болады",
      emptySubtitle:
        "Сол жақтан құжат түрін және бет санын таңдап, промпт жазыңыз немесе дайын мысалдардың бірін басыңыз.",
      errorFallback: "Құжатты жасау мүмкін болмады.",
      categories: {
        tz: "Техникалық тапсырма (ТТ)",
        ppr: "Жұмыс өндірісінің жобасы (ЖӨЖ)",
        explanatory: "Түсіндірме жазба",
        inspection: "Техқадағалау есебі",
        defect: "Ақаулық ведомосы",
        letter: "Ресми хат / Қызметтік жазба",
        analytics: "Нысан бойынша жиынтық есеп",
        custom: "Еркін промпт бойынша құжат",
      },
      examples: [
        {
          label: "Монолит ЖӨЖ (3 бет)",
          category: "ppr",
          pages: 3,
          prompt:
            "ҚР ЕЖ 5.03-107-2013 шектеулер кестесімен және еңбекті қорғау шараларымен монолитті қаңқаға (бағаналар, пилондар, жабындар) 3 беттік ЖӨЖ құрастыр.",
        },
        {
          label: "Ақаулық ведомосы (2 бет)",
          category: "defect",
          pages: 2,
          prompt:
            "Еден төсеміндегі жарықтар мен сылақтың ажырауын тексеру нәтижелері бойынша қалпына келтіру жұмыстары тізбесімен 2 беттік ақаулық ведомосын дайында.",
        },
        {
          label: "Электрмонтаж ТТ (5 бет)",
          category: "tz",
          pages: 5,
          prompt:
            "ҚР ЭОҚ бойынша 0,4 кВ электрмонтаж, жерге тұйықтау және найзағайдан қорғау жұмыстарына тәуекел матрицасымен 5 беттік Техникалық тапсырма жаз.",
        },
        {
          label: "Тапсырыс берушіге хат (1 бет)",
          category: "letter",
          pages: 1,
          prompt:
            "Бетон маркасын В25-тен В30-ға ауыстыруды және жұмыс кестесін түзетуді келісу туралы Тапсырыс берушіге 1 беттік ресми хат жаз.",
        },
      ],
    },
  },

  en: {
    aiSidebar: {
      toggleBtn: "AI Assistant",
      toggleTitle: "Show or hide right-side AI Assistant panel",
      title: "Document AI Co-Pilot",
      subtitle: "Flexible field setup & direct AI corrections",
      undo: "Undo",
      undoTitle: "Undo last AI edit",
      closeAria: "Hide AI panel",
      fieldsTitle: "Fields AI can edit:",
      autoApply: "Auto-apply",
      detailLabel: "Length:",
      details: {
        concise: "Concise",
        standard: "PTO Standard",
        detailed: "Detailed",
      },
      fields: {
        workDescription: "Work Description",
        materials: "Materials / ST RK",
        normativeCompliance: "KZ Norms",
        nextWorkPermission: "Next Work Approval",
        attachments: "Attachments",
      },
      welcome:
        'Hi! I am your embedded PTO AI Assistant. Select the target fields above and type what to fill or refine (e.g., "Change concrete to B35, specify axes A–D, and add KZ seismic requirements").',
      appliedBadge: "Applied to A4 form",
      applyBtn: "Apply to Document",
      thinking: "AI is refining selected fields...",
      placeholder: 'Type an edit: "Change concrete to B35, specify axes A–D..."',
      sendAria: "Send AI request",
      errorFallback: "Failed to complete AI assistant request.",
      quickCommands: [
        {
          label: "Fill selected fields",
          prompt:
            "Regenerate and fill selected fields strictly according to KZ building norms",
        },
        {
          label: "Add KZ seismic norms",
          prompt:
            "Add seismic compliance requirements and references to SN RK 2.03-30-2017",
        },
        {
          label: "Make more detailed",
          prompt:
            "Expand wording with engineering tolerances, lab testing, and calculations",
        },
        {
          label: "Make concise",
          prompt:
            "Shorten text and keep only crisp technical facts without fluff",
        },
        {
          label: "Audit PTO errors",
          prompt:
            "Check document for errors and missing mandatory PTO fields",
        },
      ],
    },
    tracker: {
      pageTitle: "Construction Progress & Trello Planner",
      pageSubtitle:
        "Track site stage, completion %, active works, and exact stoppage blockers on an interactive Kanban board",
      selectProjectAria: "Select construction site",
      resetDemo: "Reset demo",
      resetDemoTitle: "Restore demo construction tasks",
      newTaskBtn: "New Task",
      overallReadiness: "Overall Site Readiness",
      stagesOf: (done, total) => `${done} of ${total} tasks done`,
      currentStagePrefix: "Current stage: ",
      inWorkShort: "In progress:",
      stoppedShort: "Stopped:",
      blockersTitle: "Where Construction Stopped (Blockers)",
      noBlockersTitle: "No stoppages or critical blockers",
      noBlockersSubtitle: "Construction is proceeding on schedule",
      pausedBadge: "Paused",
      activeWorksTitle: "Works In Progress Right Now",
      noActiveWorks: 'No active tasks in "In Progress" column',
      pipelineTitle: "Construction Stages (Progress by Stage)",
      pipelineSubtitle:
        "Click any stage to filter cards on the Trello Kanban board below",
      showAllStages: "Show all stages",
      stagePrefix: "Stage",
      stopTag: "Stopped",
      nowTag: "Active",
      tasksUnit: "tasks",
      kanbanTitle:
        "Work Planner (Trello Kanban — drag & drop cards between statuses)",
      readinessLabel: "Progress",
      stopPrefix: "Blocker: ",
      actBtn: "Act",
      actBtnTitle: "Create executive act for this work",
      addCardBtn: "Add card",
      editTaskAria: "Edit task",
      stages: {
        geodesy: { label: "1. Geodesy & Excavation", shortLabel: "Geodesy" },
        foundation: {
          label: "2. Foundation & Waterproofing",
          shortLabel: "Foundation",
        },
        frame: { label: "3. Monolithic Frame", shortLabel: "Frame" },
        envelope: {
          label: "4. Masonry, Facade & Roof",
          shortLabel: "Masonry / Roof",
        },
        mep: {
          label: "5. MEP Networks (El, HVAC, Water)",
          shortLabel: "MEP Systems",
        },
        finishing: {
          label: "6. Finishing & Commissioning",
          shortLabel: "Finishing",
        },
      },
      columns: {
        planned: { title: "Planned", subtitle: "Awaiting start" },
        in_progress: { title: "In Progress", subtitle: "Active site works" },
        blocked: {
          title: "Stopped / Blocker",
          subtitle: "Where progress halted",
        },
        review: {
          title: "Under Review (Tech Sup.)",
          subtitle: "Inspection & sign-off",
        },
        done: { title: "Completed", subtitle: "Accepted 100%" },
      },
      priorities: {
        low: "Low",
        medium: "Medium",
        high: "High",
        critical: "Critical",
      },
      modal: {
        createTitle: "New Construction Task",
        editTitle: "Edit Stage Card",
        objectPrefix: "Site: ",
        taskTitleLabel: "Work / Task Title *",
        taskTitlePlaceholder:
          "e.g., Concreting 4th-floor pylons along axes A–D",
        stageLabel: "Construction Stage",
        columnLabel: "Status Column (Trello)",
        progressLabel: "Work Completion Progress",
        blockerLabel: "Stoppage Reason / Blocker",
        blockerRequiredHint: "(required for stoppage tracking)",
        blockerOptionalHint: "(optional)",
        blockerPlaceholder:
          "e.g., Waiting for 7-day concrete lab report / rebar delivery delay / tech supervision hold...",
        priorityLabel: "Priority",
        assigneeLabel: "Assignee / Contractor",
        assigneePlaceholder: "Site Manager / LLC...",
        dueDateLabel: "Target Due Date",
        linkedActLabel: "Linked Executive Act",
        noLink: "None",
        actOptions: {
          aosr: "AOSR — Concealed Works",
          avr: "AVR — Completed Works",
          structures: "APPOK — Critical Structures",
          geodesy: "Geodesy Act — Survey Grid",
        },
        descriptionLabel: "Short Description",
        descriptionPlaceholder: "Axes, elevations, scope...",
        checklistLabel: "Work Checklist (auto-recalculates %)",
        checklistPlaceholder: "Add checklist sub-item...",
        addBtn: "Add",
        deleteBtn: "Delete Task",
        cancelBtn: "Cancel",
        saveBtn: "Save",
      },
    },
    studio: {
      pageTitle: "AI Document Assistant (Prompt Studio)",
      pageSubtitle:
        "Standalone universal AI assistant: specify document type, page count, structure, and content with any custom prompt",
      newDocBtn: "New Document",
      copyBtn: "Copy",
      copiedBtn: "Copied",
      downloadMdBtn: "Download .md",
      downloadPdfBtn: "Download PDF (A4)",
      paramsTitle: "Document Generation Parameters",
      targetPrefix: "Target: ",
      pageUnitShort: "pp.",
      docTypeLabel: "Document Type",
      projectContextLabel: "Construction Site (Context)",
      projectContextPlaceholder: 'RC "Nomad Residence", Block A...',
      pagesLabel: "Volume / Target A4 Page Count",
      customPagesTitle: "Custom page count (1–12)",
      detailLabel: "Detail Level",
      details: {
        concise: "Concise",
        standard: "Standard",
        detailed: "Detailed",
      },
      styleLabel: "Writing Style",
      styles: {
        official_kz: "Official Business (KZ)",
        technical_snrk: "Technical (SN RK / GOST)",
        executive: "Executive / Management Report",
      },
      chatHeader: "AI Assistant Chat",
      chatSubheader: "Prompts for volume & content",
      welcome:
        "Hi! I am a standalone universal AI assistant for any construction or corporate document beyond executive acts. Choose a document type, target page count, and style, then enter your prompt — I will generate and refine it for you.",
      resetWelcome:
        "Canvas cleared. Set your page count parameters and enter a new prompt!",
      generating: "AI is generating your document...",
      placeholderNew:
        "Describe your document: topic, contents, page count, tables...",
      placeholderRefine:
        'Refine it: "Expand to 5 pages and add a risk table and signature block"...',
      defaultDocTitle: "New AI Studio Document",
      wordsUnit: "words",
      sectionsUnit: "sec.",
      previewTab: "A4 Preview",
      editorTab: "Editor",
      emptyTitle: "Your generated document will appear here",
      emptySubtitle:
        "Pick a document type and desired page count on the left, then enter a prompt or click one of the ready-made examples.",
      errorFallback: "Failed to generate document.",
      categories: {
        tz: "Terms of Reference (ToR)",
        ppr: "Method Statement / Work Execution Plan (WEP)",
        explanatory: "Explanatory Note",
        inspection: "Technical Supervision Report",
        defect: "Defect List / Snag Report",
        letter: "Official Letter / Memo",
        analytics: "Site Progress Executive Summary",
        custom: "Custom Prompt Document",
      },
      examples: [
        {
          label: "Monolithic WEP (3 pp.)",
          category: "ppr",
          pages: 3,
          prompt:
            "Draft a 3-page Work Execution Plan for a monolithic concrete frame (columns, pylons, slabs) with SP RK 5.03-107-2013 tolerances table and HSE rules.",
        },
        {
          label: "Defect Report (2 pp.)",
          category: "defect",
          pages: 2,
          prompt:
            "Prepare a 2-page Defect List inspecting floor screed cracks and plaster delamination with corrective actions.",
        },
        {
          label: "Electrical ToR (5 pp.)",
          category: "tz",
          pages: 5,
          prompt:
            "Write a detailed 5-page Terms of Reference for 0.4 kV electrical installation, earthing, and lightning protection under PUE RK with a risk matrix and handover checklist.",
        },
        {
          label: "Client Letter (1 p.)",
          category: "letter",
          pages: 1,
          prompt:
            "Write a 1-page official letter to the Client requesting approval to upgrade concrete grade from B25 to B30 and adjust the schedule.",
        },
      ],
    },
  },
};

/* ============================================================================
 * Localized Demo Tracker Task Text Overlay (for KZ & EN when viewing seed tasks)
 * ========================================================================== */

const DEMO_TASK_TRANSLATIONS: Record<
  string,
  Record<
    Exclude<AppLanguage, "ru">,
    {
      title: string;
      description: string;
      assignee: string;
      blockerReason: string;
      projectName: string;
      checklist: string[];
    }
  >
> = {
  "task-nomad-01": {
    kz: {
      projectName: "«Nomad Residence» ТК, А блогы (16 қабат)",
      title: "Негізгі осьтерді геодезиялық бөлу және қазаншұңқыр қазу",
      description:
        "А–Д / 1–8 негізгі осьтері шығарылды, бастапқы репер бекітілді, қазаншұңқыр түбі тазартылды.",
      assignee: "Искаков Д.К. (Геодезист)",
      blockerReason: "",
      checklist: [
        "Ғимараттың негізгі осьтерін жергілікті жерге шығару",
        "Биіктік реперін бекіту",
        "Техқадағалаумен ГБНА актісіне қол қою",
      ],
    },
    en: {
      projectName: 'RC "Nomad Residence", Block A (16 floors)',
      title: "Geodetic axis layout and foundation pit excavation",
      description:
        "Main axes A–D / 1–8 staked out, benchmark fixed, and pit bottom leveled and compacted.",
      assignee: "Iskakov D.K. (Surveyor)",
      blockerReason: "",
      checklist: [
        "Stake out primary building axes on site",
        "Fix elevation benchmark",
        "Sign Geodetic Survey Act with Tech Supervision",
      ],
    },
  },
  "task-nomad-02": {
    kz: {
      projectName: "«Nomad Residence» ТК, А блогы (16 қабат)",
      title: "В25 монолитті іргетас плитасын және гидрооқшаулауды орнату",
      description:
        "В7,5 бетон дайындығы, А500С арматуралау, іргетас плитасын бетондау және екі қабатты гидрооқшаулау орындалды.",
      assignee: "Ахметов Н.С. (Учаске басшысы)",
      blockerReason: "",
      checklist: [
        "Бетон дайындығы және қиыршық тасты тығыздау (Kупл ≥ 0,95)",
        "Арматура қаңқасын қабылдау (ЖЖКА)",
        "БСТ В25 F150 W6 бетондау",
        "Техноэласт ЭПП 2 қабатты гидрооқшаулау",
      ],
    },
    en: {
      projectName: 'RC "Nomad Residence", Block A (16 floors)',
      title: "Monolithic B25 foundation slab & 2-layer waterproofing",
      description:
        "Lean concrete B7.5, A500C rebar cage, B25 slab pouring, and 2-layer bitumen-polymer waterproofing completed.",
      assignee: "Akhmetov N.S. (Site Manager)",
      blockerReason: "",
      checklist: [
        "Sub-base compaction (K ≥ 0.95) & lean concrete",
        "Rebar cage concealed works inspection (AOSR)",
        "Concrete pouring BST B25 F150 W6",
        "2-layer roll waterproofing",
      ],
    },
  },
  "task-nomad-03": {
    kz: {
      projectName: "«Nomad Residence» ТК, А блогы (16 қабат)",
      title: "3-қабаттың темірбетон бағаналары мен пилондарды бетондау",
      description:
        "500×500 бағаналар мен 300×1200 мм пилондардың арматура қаңқасын жинау, қалып орнату және В30 бетонын құю.",
      assignee: "Ахметов Н.С. (№2 монолит бригадасы)",
      blockerReason: "",
      checklist: [
        "+6.600 белгісінде бағана мен пилон осьтерін шығару",
        "А–В осьтерінде бағана қаңқаларын байлау",
        "Қалыпты орнату және тіктігін тексеру",
        "1–2 учаскелер бойынша В30 бетонын құю",
      ],
    },
    en: {
      projectName: 'RC "Nomad Residence", Block A (16 floors)',
      title: "Concreting 3rd-floor RC columns and pylons",
      description:
        "Rebar assembly for 500×500 columns and 300×1200 mm pylons, formwork installation, and B30 concrete pouring.",
      assignee: "Akhmetov N.S. (Monolithic Crew #2)",
      blockerReason: "",
      checklist: [
        "Layout column & pylon axes at elev. +6.600",
        "Assemble rebar cages along axes A–C",
        "Install formwork & verify verticality",
        "Pour B30 concrete across pours 1–2",
      ],
    },
  },
  "task-nomad-04": {
    kz: {
      projectName: "«Nomad Residence» ТК, А блогы (16 қабат)",
      title: "+6.600 белгісіндегі жабын плитасын қалыптан босату және жүктеу",
      description:
        "Телескопиялық тіректерді шешу және 4-қабатқа арматура жинауды бастау.",
      assignee: "Искаков Д.К. (Техқадағалау / Зертхана)",
      blockerReason:
        "Техқадағалаумен тоқтатылды: бетонның бақылау текшелерін 7 тәуліктік сынау хаттамасы (беріктік ≥ 70%) және ЖКҚА-ға авторлық қадағалау қолы күтілуде.",
      checklist: [
        "Нысанда бақылау бетон текшелерін алу",
        "Зертханадан ≥ 70% беріктік хаттамасын алу",
        "Техқадағалау және БЖИ-мен ЖКҚА-ға қол қою",
      ],
    },
    en: {
      projectName: 'RC "Nomad Residence", Block A (16 floors)',
      title: "Stripping formwork & loading slab at elev. +6.600",
      description:
        "Remove shoring props and begin staging rebar for the 4th floor.",
      assignee: "Iskakov D.K. (Tech Supervision / Lab)",
      blockerReason:
        "Paused by Tech Supervision: awaiting 7-day concrete cube lab test report (strength ≥ 70%) and Author Supervision sign-off on APPOK.",
      checklist: [
        "Sample concrete test cubes on site",
        "Obtain ≥ 70% lab strength certificate",
        "Sign APPOK with Tech & Author Supervision",
      ],
    },
  },
  "task-nomad-05": {
    kz: {
      projectName: "«Nomad Residence» ТК, А блогы (16 қабат)",
      title: "D500 газоблоктан сыртқы қабырғаларды қалау (1–2 қабаттар)",
      description:
        "Қатар бойынша анкерлеу және тормен арматуралау, жасырын арматуралауға ЖЖКА дайындау.",
      assignee: "Сериков Т.А. (Қалау мердігері)",
      blockerReason: "",
      checklist: [
        "1-қабат қабырғаларын арматуралаумен қалау",
        "2-қабат қабырғалары мен маңдайшаларды орнату",
        "Техқадағалауда ЖЖКА және ОЖА-ға қол қою",
      ],
    },
    en: {
      projectName: 'RC "Nomad Residence", Block A (16 floors)',
      title: "Exterior AAC D500 block masonry walls (floors 1–2)",
      description:
        "Block masonry with mesh reinforcement and anchors, preparing AOSR for concealed masonry reinforcement.",
      assignee: "Serikov T.A. (Masonry Contractor)",
      blockerReason: "",
      checklist: [
        "1st-floor wall masonry with mesh reinforcement",
        "2nd-floor wall masonry & lintels",
        "Sign AOSR & AVR with Tech Supervision",
      ],
    },
  },
  "task-nomad-06": {
    kz: {
      projectName: "«Nomad Residence» ТК, А блогы (16 қабат)",
      title: "0,4 кВ кабель желілерін жасырын тарту және жерге тұйықтау (жертөле)",
      description:
        "ПВХ құбырларда ВВГнг(А)-LS күштік кабельдерін монтаждау және оқшаулау кедергісін өлшеу.",
      assignee: "«ЭнергоМонтаж РК» ЖШС",
      blockerReason: "",
      checklist: [
        "Ойық жасау және жанбайтын гофрқұбырларды төсеу",
        "Күштік желілерді тарту және таңбалау",
        "Электр зертханасы хаттамасы (> 50 МОм)",
      ],
    },
    en: {
      projectName: 'RC "Nomad Residence", Block A (16 floors)',
      title: "Concealed 0.4 kV cable lines & earthing loop (basement)",
      description:
        "Installation of flame-retardant cables in PVC conduits and insulation resistance testing.",
      assignee: "EnergoMontazh RK LLC",
      blockerReason: "",
      checklist: [
        "Wall chasing & non-combustible conduit layout",
        "Power cable pulling & circuit labeling",
        "Electrical lab insulation report (> 50 MOhm)",
      ],
    },
  },
  "task-nomad-07": {
    kz: {
      projectName: "«Nomad Residence» ТК, А блогы (16 қабат)",
      title: "Жартылай құрғақ еден төсемі және ЖПО сылағы (1–3 қабаттар)",
      description:
        "Жасырын электр трассалары мен жылу жүйесін гидравликалық сынаудан кейін жоспарланған.",
      assignee: "«Отделка-Сервис» ЖШС",
      blockerReason: "",
      checklist: [
        "+1,000 таза еден белгілерін шығару",
        "Дыбыс оқшаулау және демпфер таспасын төсеу",
        "70 мм жартылай құрғақ төсем орнату",
      ],
    },
    en: {
      projectName: 'RC "Nomad Residence", Block A (16 floors)',
      title: "Semi-dry floor screed & common area plastering (floors 1–3)",
      description:
        "Scheduled after concealed electrical runs and heating pressure tests are signed off.",
      assignee: "Otdelka-Service LLC",
      blockerReason: "",
      checklist: [
        "Set +1.000 finished floor elevation marks",
        "Install acoustic underlay & perimeter strip",
        "Pour 70 mm semi-dry floor screed",
      ],
    },
  },
  "task-alatau-01": {
    kz: {
      projectName: "«Alatau Tower» бизнес-орталығы, 2-корпус",
      title: "3-қабат бағаналарын арматуралау және бетондау (9 балл сейсмика)",
      description:
        "ҚР ҚН 2.03-30-2017 бойынша тірек аймақтарын күшейтілген көлденең арматуралау, В35 бетоны.",
      assignee: "Нұрпейісов Б.М. (Прораб)",
      blockerReason: "",
      checklist: [
        "Сейсмикалық аймақтарда қамыт қадамын (100 мм) тексеру",
        "В35 бағаналарын бетондау",
        "Беріктікті ультрадыбыстық бақылау",
      ],
    },
    en: {
      projectName: 'Business Center "Alatau Tower", Bldg 2',
      title: "3rd-floor column rebar & concreting (9-point seismic zone)",
      description:
        "Enhanced transverse stirrup spacing per SN RK 2.03-30-2017 using B35 concrete.",
      assignee: "Nurpeisov B.M. (Foreman)",
      blockerReason: "",
      checklist: [
        "Verify 100 mm stirrup spacing in seismic zones",
        "Pour B35 columns",
        "Ultrasonic concrete strength check",
      ],
    },
  },
  "task-alatau-02": {
    kz: {
      projectName: "«Alatau Tower» бизнес-орталығы, 2-корпус",
      title: "Желдетілетін қасбетті монтаждау және анкерлерді сынау",
      description:
        "Кронштейндер мен минералды мақта жылытқышын орнатуға дайындық.",
      assignee: "«Almaty Facade Group» ЖШС",
      blockerReason:
        "Тоқтатылды: ҚР СТ сертификаты бар қасбеттік анкерлер партиясының жеткізілуі кешігуде.",
      checklist: [
        "Қасбет жазықтығының геодезиялық түсірілімі",
        "Анкерлерді жеткізу және жұлуға сынау",
      ],
    },
    en: {
      projectName: 'Business Center "Alatau Tower", Bldg 2',
      title: "Ventilated facade installation & anchor pull-out tests",
      description:
        "Preparation for bracket mounting and mineral wool thermal insulation.",
      assignee: "Almaty Facade Group LLC",
      blockerReason:
        "Paused: delayed delivery of ST RK certified facade anchors.",
      checklist: [
        "Geodetic survey of exterior wall plane",
        "Anchor delivery & on-site pull-out testing",
      ],
    },
  },
};

export function localizeTrackerTask<
  T extends {
    id: string;
    title: string;
    description: string;
    assignee: string;
    blockerReason: string;
    projectName: string;
    checklist: Array<{ id: string; text: string; done: boolean }>;
  }
>(task: T, language: AppLanguage): T {
  if (language === "ru") return task;
  const entry = DEMO_TASK_TRANSLATIONS[task.id]?.[language];
  if (!entry) return task;

  return {
    ...task,
    projectName: entry.projectName,
    title: entry.title,
    description: entry.description,
    assignee: entry.assignee,
    blockerReason: entry.blockerReason,
    checklist: task.checklist.map((item, idx) => ({
      ...item,
      text: entry.checklist[idx] ?? item.text,
    })),
  };
}
