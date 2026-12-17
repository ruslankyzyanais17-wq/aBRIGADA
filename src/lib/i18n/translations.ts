import {
  AppLanguage,
  DocumentStatus,
  DocumentTemplateId,
  DocumentTemplateMeta,
  Folder,
  ParticipantRole,
} from "@/types/document";
import { DEFAULT_FOLDER_IDS, INITIAL_DEFAULT_FOLDERS } from "@/data/defaultFolders";
import { DOCUMENT_TEMPLATES, KZ_CONSTRUCTION_OBJECTS, QUICK_WORK_PRESETS } from "@/data/templates";

export interface TranslationDictionary {
  meta: {
    pageTitle: string;
    htmlLang: string;
    langName: string;
  };
  shell: {
    brandSubtitle: string;
    navFileManager: string;
    navTemplates: string;
    navBuilder: string;
    normsBadge: string;
    createDoc: string;
    openMenu: string;
    langSwitcherTitle: string;
    footerLeft: string;
    footerRight: string;
  };
  status: Record<DocumentStatus, string>;
  roles: Record<ParticipantRole, string>;
  fileManager: {
    pageTitle: string;
    pageSubtitle: string;
    loading: string;
    kpiTotal: string;
    kpiDrafts: string;
    kpiReview: string;
    kpiSigned: string;
    storageTitle: string;
    newFolder: string;
    createSubfolderBtn: string;
    allDocuments: string;
    foldersAndSections: string;
    dragHintActive: string;
    dragHintFooter: string;
    dropHere: string;
    dropToMoveHere: string;
    collapseFolder: string;
    expandFolder: string;
    folderActionsAria: string;
    docActionsAria: string;
    breadcrumbsAria: string;
    backToAll: string;
    templateBadgePrefix: string;
    autoSort: string;
    autoSortTitle: string;
    addDocument: string;
    createInFolderPrefix: string;
    selectedForDistribution: string;
    targetFolderAria: string;
    moveBtn: string;
    byActType: string;
    clearSelection: string;
    searchPlaceholder: string;
    filterByTypeAria: string;
    allTypes: string;
    filterByStatusAria: string;
    allStatuses: string;
    resetDemo: string;
    resetDemoTitle: string;
    subfoldersHeading: string;
    foldersHeading: string;
    dragCardHint: string;
    docsShortCount: string;
    subfoldersShortCount: string;
    documentsHeading: string;
    tableHint: string;
    selectAllAria: string;
    colDocumentWork: string;
    colFolder: string;
    colType: string;
    colDate: string;
    colStatus: string;
    colActions: string;
    loadingStorage: string;
    noDocsFilteredTitle: string;
    emptyFolderTitle: string;
    emptyFolderSubtitle: string;
    dragFileTitle: string;
    signedShort: string;
    quickEditBtn: string;
    quickEditTitle: string;
    openA4Btn: string;
    openA4Title: string;
    menuQuickEdit: string;
    menuOpenA4: string;
    menuRename: string;
    menuMoveTree: string;
    menuDeleteDoc: string;
    menuCreateSubfolder: string;
    menuDeleteFolder: string;
    undo: string;
    closeToastAria: string;
    toastMovedOne: (folderName: string) => string;
    toastMovedMany: (count: number, folderName: string) => string;
    toastAutoSortedSelected: (count: number) => string;
    toastAutoSortedAll: string;
    toastDocSavedInFolder: (docName: string, folderName: string) => string;
    toastDocUpdated: (docName: string) => string;
    openFolderHint: string;
  };
  modals: {
    closeWindowAria: string;
    cancel: string;
    save: string;
    createFolderTitle: string;
    createSubfolderTitle: string;
    renameFolderTitle: string;
    insideFolderSubtitle: (parentName: string) => string;
    rootFolderSubtitle: string;
    renameFolderSubtitle: string;
    folderNameLabel: string;
    folderNamePlaceholder: string;
    recommendedTemplateLabel: string;
    noTemplateBinding: string;
    recommendedTemplateHint: string;
    createFolderSubmit: string;
    renameDocTitle: string;
    regNumberSubtitle: (num: string) => string;
    fileNameLabel: string;
    fileNamePlaceholder: string;
    saveNameSubmit: string;
    moveDocTitle: string;
    fileSubtitle: (name: string) => string;
    currentBadge: string;
    moveHereSubmit: string;
    deleteFolderTitle: string;
    deleteDocTitle: string;
    warningNotEmpty: string;
    warningNestedBody: (subfolders: number, docs: number) => string;
    confirmDeleteFolder: string;
    confirmDeleteDoc: string;
    deleteForever: string;
    pickTemplateTitle: string;
    pickTemplateInFolderSubtitle: (folderName: string) => string;
    pickTemplateAutoSubtitle: string;
    recommendedForFolder: string;
    createAction: string;
  };
  quickEdit: {
    title: string;
    closeAria: string;
    folderLabel: string;
    fileNameLabel: string;
    defaultPrefix: string;
    actNumberLabel: string;
    docDateLabel: string;
    actTypeLabel: string;
    statusLabel: string;
    objectLabel: string;
    workNameLabel: string;
    contentHeading: string;
    fullA4Link: string;
    saveChanges: string;
  };
  templatesPage: {
    title: string;
    subtitle: string;
    primaryBadge: string;
    normativeBasePrefix: string;
    cardFooter: string;
    createActBtn: string;
  };
  constructor: {
    loadingPage: string;
    initializing: string;
    backBtn: string;
    backToFolderTitle: string;
    folderPrefix: string;
    autoSavePrefix: string;
    statusPrefix: string;
    statusAria: string;
    saveBtn: string;
    printBtn: string;
    printTitle: string;
    downloadPdfBtn: string;
    generatingPdf: string;
    section1Title: string;
    templateLabel: string;
    actNumberLabel: string;
    presetObjectLabel: string;
    presetObjectPlaceholder: string;
    objectNamePlaceholder: string;
    objectAddressLabel: string;
    objectAddressPlaceholder: string;
    cityLabel: string;
    cityPlaceholder: string;
    actDateLabel: string;
    workStartDateLabel: string;
    workEndDateLabel: string;
    section2Title: string;
    normsShort: string;
    workNameLabel: string;
    workNamePlaceholder: string;
    presetsLabel: string;
    templateChangedPrefix: string;
    templateChangedSuffix: string;
    aiErrorMissingWork: string;
    aiErrorGeneric: string;
    aiErrorFallback: string;
    aiLoadingLabel: (shortTitle: string) => string;
    aiRegenerateLabel: (shortTitle: string) => string;
    aiGenerateLabel: (shortTitle: string) => string;
    aiSuccessTitle: string;
    aiScenarioPrefix: string;
    workDescPlaceholder: string;
    materialsPlaceholder: string;
    normativePlaceholder: string;
    nextWorkPlaceholder: string;
    attachmentsLabel: string;
    attachmentsPlaceholder: string;
    copiesLabel: string;
    section3Title: string;
    livePreviewLabel: string;
    zoomOutTitle: string;
    zoomInTitle: string;
    zoomResetTitle: string;
  };
  participant: {
    signed: string;
    awaitingSignature: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    positionLabel: string;
    positionPlaceholder: string;
    organizationLabel: string;
    organizationPlaceholder: string;
    connectingNca: string;
    revokeEds: string;
    signEds: string;
    ncaAuthority: string;
    canvasLabel: string;
    canvasClear: string;
    canvasPlaceholder: string;
  };
  a4: {
    countryHeader: string;
    docKindHeader: string;
    objectLabel: string;
    addressLabel: string;
    cityFallback: string;
    commissionIntro: string;
    introActions: Record<DocumentTemplateId, string>;
    introClosing: string;
    workNameEmptyHint: string;
    workDescEmptyHint: string;
    materialsEmptyHint: string;
    normativeEmptyHint: string;
    workStartLabel: string;
    workEndLabel: string;
    attachmentsLabel: string;
    copiesTextBefore: string;
    copiesTextAfter: string;
    signaturesTitle: string;
    positionFallback: string;
    signaturePlaceholder: string;
    signatureAltPrefix: string;
    edsStampTitle: string;
    fullNameFallback: string;
    footerSystem: string;
    footerDocId: string;
  };
}

export const TRANSLATIONS: Record<AppLanguage, TranslationDictionary> = {
  ru: {
    meta: {
      pageTitle: "aBRIGADA — ЭДО в строительстве РК с AI-ассистентом ПТО",
      htmlLang: "ru",
      langName: "Русский",
    },
    shell: {
      brandSubtitle: "ЭДО Строительство • РК",
      navFileManager: "Файловый менеджер",
      navTemplates: "Библиотека шаблонов",
      navBuilder: "Конструктор (АОСР)",
      normsBadge: "СН РК / СП РК / ГОСТ",
      createDoc: "Создать документ",
      openMenu: "Открыть меню",
      langSwitcherTitle: "Переключение языка интерфейса",
      footerLeft:
        "aBRIGADA MVP — Цифровой документооборот ПТО для строительства в Республике Казахстан",
      footerRight: "Хранение MVP: LocalStorage • ЭЦП: NCALayer (демо-модуль)",
    },
    status: {
      draft: "Черновик",
      review: "На согласовании",
      signed: "Подписан",
    },
    roles: {
      customer: "Заказчик",
      contractor: "Подрядчик (Генподрядчик)",
      techSupervision: "Технический надзор",
      authorSupervision: "Авторский надзор",
    },
    fileManager: {
      pageTitle: "Файловый менеджер ПТО",
      pageSubtitle:
        "Открывайте разделы, распределяйте документы по папкам перетаскиванием (Drag & Drop) или через список и редактируйте файлы прямо внутри",
      loading: "Загрузка файлового менеджера...",
      kpiTotal: "Всего:",
      kpiDrafts: "Черновики:",
      kpiReview: "Согласование:",
      kpiSigned: "Подписано:",
      storageTitle: "Хранилище ПТО",
      newFolder: "Новая папка",
      createSubfolderBtn: "+ Создать подпапку",
      allDocuments: "Все документы",
      foldersAndSections: "Папки и разделы (Drag & Drop)",
      dragHintActive: "Отпустите файл на нужной папке",
      dragHintFooter:
        "Нажмите на папку, чтобы открыть её, или перетащите файл на нужный раздел",
      dropHere: "Сюда",
      dropToMoveHere: "Отпустите для перемещения сюда",
      collapseFolder: "Свернуть папку",
      expandFolder: "Развернуть папку",
      folderActionsAria: "Действия для папки",
      docActionsAria: "Действия для документа",
      breadcrumbsAria: "Навигация по папкам",
      backToAll: "Все папки",
      templateBadgePrefix: "Шаблон:",
      autoSort: "Автосортировка",
      autoSortTitle:
        "Автоматически разложить все документы по базовым папкам по типу акта",
      addDocument: "+ Добавить документ",
      createInFolderPrefix: "+ Создать",
      selectedForDistribution: "Выбрано документов для распределения:",
      targetFolderAria: "Целевая папка для перемещения",
      moveBtn: "Переместить",
      byActType: "По типу акта",
      clearSelection: "Снять выделение",
      searchPlaceholder:
        "Поиск папок и документов по названию, номеру или объекту...",
      filterByTypeAria: "Фильтр по типу документа",
      allTypes: "Все типы",
      filterByStatusAria: "Фильтр по статусу",
      allStatuses: "Все статусы",
      resetDemo: "Сброс демо",
      resetDemoTitle: "Восстановить базовые папки и демо-документы",
      subfoldersHeading: "Подпапки",
      foldersHeading: "Папки",
      dragCardHint: "Нажмите на папку для входа или перетащите сюда файл",
      docsShortCount: "док.",
      subfoldersShortCount: "подпап.",
      documentsHeading: "Документы",
      tableHint:
        "Нажмите на строку для быстрого редактирования или «Открыть A4» для полного бланка",
      selectAllAria: "Выбрать все документы",
      colDocumentWork: "Документ / Работы",
      colFolder: "Папка (распределение)",
      colType: "Тип",
      colDate: "Дата",
      colStatus: "Статус",
      colActions: "Редактирование",
      loadingStorage: "Загрузка хранилища...",
      noDocsFilteredTitle: "Документы по фильтру не найдены",
      emptyFolderTitle: "В этой папке пока нет документов",
      emptyFolderSubtitle:
        "Создайте новый акт прямо в этом разделе или перетащите файлы из другого раздела.",
      dragFileTitle: "Перетащите файл в нужную папку",
      signedShort: "подп.",
      quickEditBtn: "Редактировать",
      quickEditTitle: "Быстро отредактировать реквизиты, текст и папку файла",
      openA4Btn: "A4",
      openA4Title: "Открыть полный A4-конструктор с AI и подписями",
      menuQuickEdit: "Быстрое редактирование здесь",
      menuOpenA4: "Открыть в A4-конструкторе",
      menuRename: "Переименовать",
      menuMoveTree: "Переместить в папку (дерево)",
      menuDeleteDoc: "Удалить документ",
      menuCreateSubfolder: "Создать подпапку внутри",
      menuDeleteFolder: "Удалить папку",
      undo: "Отменить",
      closeToastAria: "Закрыть уведомление",
      toastMovedOne: (folderName) => `Документ перемещен в папку «${folderName}»`,
      toastMovedMany: (count, folderName) =>
        `Перемещено документов (${count}) в папку «${folderName}»`,
      toastAutoSortedSelected: (count) =>
        `Выбранные документы (${count}) распределены по базовым папкам РК`,
      toastAutoSortedAll:
        "Все документы автоматически распределены по базовым папкам РК",
      toastDocSavedInFolder: (docName, folderName) =>
        `Документ «${docName}» сохранен (папка: «${folderName}»)`,
      toastDocUpdated: (docName) => `Документ «${docName}» обновлен`,
      openFolderHint: "Открыть",
    },
    modals: {
      closeWindowAria: "Закрыть окно",
      cancel: "Отмена",
      save: "Сохранить",
      createFolderTitle: "Создать новую папку",
      createSubfolderTitle: "Создать подпапку",
      renameFolderTitle: "Переименовать папку",
      insideFolderSubtitle: (parentName) => `Внутри папки «${parentName}»`,
      rootFolderSubtitle: "Будет создана в корне хранилища",
      renameFolderSubtitle: "Укажите новое название папки",
      folderNameLabel: "Название папки",
      folderNamePlaceholder: "Например: Объект ЖК Астана — Блок А",
      recommendedTemplateLabel: "Рекомендуемый шаблон РК (необязательно)",
      noTemplateBinding: "Без привязки (любой шаблон)",
      recommendedTemplateHint:
        "При добавлении документа в эту папку выбранный шаблон будет подсвечен как рекомендуемый.",
      createFolderSubmit: "Создать папку",
      renameDocTitle: "Переименовать документ",
      regNumberSubtitle: (num) => `Регистрационный номер: ${num}`,
      fileNameLabel: "Название файла в хранилище",
      fileNamePlaceholder: "Введите название документа",
      saveNameSubmit: "Сохранить название",
      moveDocTitle: "Переместить документ",
      fileSubtitle: (name) => `Файл: «${name}»`,
      currentBadge: "текущая",
      moveHereSubmit: "Переместить сюда",
      deleteFolderTitle: "Удалить папку?",
      deleteDocTitle: "Удалить документ?",
      warningNotEmpty: "Внимание: папка не пуста!",
      warningNestedBody: (subfolders, docs) =>
        `Внутри находятся ${subfolders} подпапок и ${docs} документов. При удалении папки все вложенные подпапки и документы будут удалены безвозвратно.`,
      confirmDeleteFolder:
        "Вы действительно хотите удалить эту папку? Это действие нельзя отменить.",
      confirmDeleteDoc:
        "Вы действительно хотите удалить этот документ из хранилища? Это действие нельзя отменить.",
      deleteForever: "Удалить навсегда",
      pickTemplateTitle: "Выберите шаблон документа (Стандарты РК)",
      pickTemplateInFolderSubtitle: (folderName) =>
        `Новый файл будет сохранен в папку «${folderName}»`,
      pickTemplateAutoSubtitle:
        "Документ будет автоматически распределен в базовую папку по типу акта",
      recommendedForFolder: "Рекомендуемый для этой папки",
      createAction: "Создать",
    },
    quickEdit: {
      title: "Быстрое редактирование файла",
      closeAria: "Закрыть панель редактирования",
      folderLabel: "Папка расположения файла",
      fileNameLabel: "Название файла в менеджере",
      defaultPrefix: "По умолчанию:",
      actNumberLabel: "Номер акта",
      docDateLabel: "Дата документа",
      actTypeLabel: "Тип акта (РК)",
      statusLabel: "Статус",
      objectLabel: "Объект строительства",
      workNameLabel: "Наименование выполненных работ",
      contentHeading: "Содержательная часть акта",
      fullA4Link: "Полный A4-конструктор (AI + Подписи)",
      saveChanges: "Сохранить изменения",
    },
    templatesPage: {
      title: "Библиотека шаблонов (Стандарты РК)",
      subtitle:
        "Унифицированные бланки исполнительной документации для строительных объектов Республики Казахстан с поддержкой AI-заполнения и Live Preview A4.",
      primaryBadge: "Базовый модуль MVP",
      normativeBasePrefix: "Нормативная база:",
      cardFooter: "Формат A4 • AI ПТО • ЭЦП NCALayer",
      createActBtn: "Создать акт",
    },
    constructor: {
      loadingPage: "Загрузка конструктора документа...",
      initializing: "Инициализация конструктора документа...",
      backBtn: "Назад",
      backToFolderTitle: "Вернуться в папку",
      folderPrefix: "Папка: ",
      autoSavePrefix: "Автосохранение → ",
      statusPrefix: "Статус: ",
      statusAria: "Статус документа",
      saveBtn: "Сохранить",
      printBtn: "Печать",
      printTitle: "Открыть печать A4",
      downloadPdfBtn: "Скачать PDF",
      generatingPdf: "Генерация PDF...",
      section1Title: "1. Основные реквизиты и объект строительства",
      templateLabel: "Шаблон документа (РК)",
      actNumberLabel: "Номер акта",
      presetObjectLabel: "Выбор объекта строительства (типовые объекты РК)",
      presetObjectPlaceholder:
        "— Выберите объект из справочника или введите вручную ниже —",
      objectNamePlaceholder: "Наименование объекта строительства",
      objectAddressLabel: "Адрес объекта",
      objectAddressPlaceholder: "г. Астана, район Есиль...",
      cityLabel: "Город",
      cityPlaceholder: "г. Астана",
      actDateLabel: "Дата составления акта",
      workStartDateLabel: "Дата начала работ",
      workEndDateLabel: "Дата окончания работ",
      section2Title: "2. Содержательная часть и AI-ассистент ПТО (РК)",
      normsShort: "СН РК • СП РК • СТ РК • ГОСТ",
      workNameLabel: "Наименование выполненных работ",
      workNamePlaceholder:
        "Например: Устройство монолитного железобетонного фундамента",
      presetsLabel: "Примеры для теста:",
      templateChangedPrefix: "Вид акта изменен на",
      templateChangedSuffix:
        "Нажмите кнопку ниже, чтобы перегенерировать текстовку под новый вид документа и наименование работ.",
      aiErrorMissingWork:
        "Введите «Наименование выполненных работ» (или выберите быстрый пример ниже), чтобы AI заполнил документ.",
      aiErrorGeneric: "Ошибка генерации AI",
      aiErrorFallback:
        "Не удалось выполнить AI-генерацию. Попробуйте еще раз.",
      aiLoadingLabel: (shortTitle) =>
        `AI формирует «${shortTitle}» по нормам РК...`,
      aiRegenerateLabel: (shortTitle) =>
        `Сгенерировать заново под «${shortTitle}» (по нормам РК)`,
      aiGenerateLabel: (shortTitle) =>
        `Заполнить «${shortTitle}» с помощью AI (по нормам РК)`,
      aiSuccessTitle: "AI успешно заполнил разделы документа",
      aiScenarioPrefix: "Сценарий:",
      workDescPlaceholder:
        "Подробный состав, оси, отметки и технология выполненных работ...",
      materialsPlaceholder:
        "Марки бетона, арматуры, материалов, номера паспортов качества и сертификатов СТ РК / ГОСТ...",
      normativePlaceholder:
        "Ссылки на рабочие чертежи и актуальные СН РК, СП РК, СТ РК, ГОСТ...",
      nextWorkPlaceholder:
        "Формулировка разрешения комиссии на следующий этап СМР...",
      attachmentsLabel:
        "Приложения (исполнительные схемы, протоколы лаборатории)",
      attachmentsPlaceholder: "1. Исполнительная геодезическая схема...",
      copiesLabel: "Экземпляров",
      section3Title:
        "3. Участники строительства и подписи (Canvas + ЭЦП NCALayer)",
      livePreviewLabel: "Live Preview • Лист A4 (210 × 297 мм)",
      zoomOutTitle: "Уменьшить масштаб",
      zoomInTitle: "Увеличить масштаб",
      zoomResetTitle: "Сбросить масштаб",
    },
    participant: {
      signed: "Подписано",
      awaitingSignature: "Ожидает подписи",
      fullNameLabel: "ФИО представителя",
      fullNamePlaceholder: "Например: Ахметов Нурлан Серикович",
      positionLabel: "Должность",
      positionPlaceholder: "Инженер ПТО / Прораб",
      organizationLabel: "Наименование организации",
      organizationPlaceholder: "ТОО «...»",
      connectingNca: "Подключение к NCALayer...",
      revokeEds: "Отозвать ЭЦП (NCALayer)",
      signEds: "Подписать ЭЦП (NCALayer)",
      ncaAuthority: "НУЦ РК",
      canvasLabel: "Графическая подпись (нарисуйте мышью или тачпадом)",
      canvasClear: "Очистить",
      canvasPlaceholder: "Поставьте подпись здесь",
    },
    a4: {
      countryHeader: "Республика Казахстан",
      docKindHeader: "Исполнительная строительная документация",
      objectLabel: "Объект строительства:",
      addressLabel: "Адрес объекта:",
      cityFallback: "г. Астана",
      commissionIntro: "Настоящий акт составлен представителями:",
      introActions: {
        aosr: "произвели осмотр скрытых работ, выполненных подрядной организацией",
        avr: "произвели приемку выполненных строительно-монтажных работ, произведенных подрядной организацией",
        structures:
          "произвели осмотр и промежуточную приемку ответственных конструкций, выполненных подрядной организацией",
        geodesy:
          "произвели освидетельствование и приемку геодезической разбивочной основы, подготовленной организацией",
      },
      introClosing: ", и составили настоящий акт о нижеследующем:",
      workNameEmptyHint:
        "[Укажите наименование выполненных работ в левой панели]",
      workDescEmptyHint:
        "Описание предъявленных к освидетельствованию работ будет автоматически заполнено после нажатия «Заполнить с помощью AI (по нормам РК)».",
      materialsEmptyHint:
        "Перечень примененных материалов, конструкций и изделий с указанием паспортов качества и сертификатов СТ РК / ГОСТ.",
      normativeEmptyHint:
        "Ссылки на проектную документацию и действующие нормативы РК (СН РК, СП РК, СТ РК, ГОСТ).",
      workStartLabel: "Дата начала работ:",
      workEndLabel: "Дата окончания работ:",
      attachmentsLabel: "Приложения к акту:",
      copiesTextBefore: "Настоящий акт составлен в",
      copiesTextAfter: "экземплярах, имеющих одинаковую юридическую силу.",
      signaturesTitle: "Подписи представителей комиссии:",
      positionFallback: "Должность",
      signaturePlaceholder: "подпись",
      signatureAltPrefix: "Подпись:",
      edsStampTitle: "ПОДПИСАНО ЭЦП (НУЦ РК)",
      fullNameFallback: "Ф.И.О.",
      footerSystem:
        "Сформировано в системе ЭДО aBRIGADA (Республика Казахстан)",
      footerDocId: "ID документа:",
    },
  },

  kz: {
    meta: {
      pageTitle:
        "aBRIGADA — ҚР құрылыс саласындағы AI-көмекшісі бар ЭҚА платформасы",
      htmlLang: "kk",
      langName: "Қазақша",
    },
    shell: {
      brandSubtitle: "ЭҚА Құрылыс • ҚР",
      navFileManager: "Файл менеджері",
      navTemplates: "Үлгілер кітапханасы",
      navBuilder: "Конструктор (ЖЖАА)",
      normsBadge: "ҚР ҚН / ҚР ЕЖ / МЕМСТ",
      createDoc: "Құжат құру",
      openMenu: "Мәзірді ашу",
      langSwitcherTitle: "Интерфейс тілін ауыстыру",
      footerLeft:
        "aBRIGADA MVP — Қазақстан Республикасындағы құрылыс ӨТБ (ПТО) цифрлық құжат айналымы",
      footerRight: "MVP сақтау орны: LocalStorage • ЭЦҚ: NCALayer (демо-модуль)",
    },
    status: {
      draft: "Жоба",
      review: "Келісуде",
      signed: "Қол қойылды",
    },
    roles: {
      customer: "Тапсырыс беруші",
      contractor: "Мердігер (Бас мердігер)",
      techSupervision: "Техникалық қадағалау",
      authorSupervision: "Авторлық қадағалау",
    },
    fileManager: {
      pageTitle: "ӨТБ (ПТО) файл менеджері",
      pageSubtitle:
        "Бөлімдерді ашыңыз, құжаттарды қалталар бойынша сүйреп апару (Drag & Drop) немесе тізім арқылы реттеңіз және файлдарды тікелей осы жерде өңдеңіз",
      loading: "Файл менеджері жүктелуде...",
      kpiTotal: "Барлығы:",
      kpiDrafts: "Жобалар:",
      kpiReview: "Келісуде:",
      kpiSigned: "Қол қойылды:",
      storageTitle: "ӨТБ қоймасы",
      newFolder: "Жаңа қалта",
      createSubfolderBtn: "+ Ішкі қалта құру",
      allDocuments: "Барлық құжаттар",
      foldersAndSections: "Қалталар мен бөлімдер (Drag & Drop)",
      dragHintActive: "Файлды қажетті қалтаға тастаңыз",
      dragHintFooter:
        "Ішіне кіру үшін қалтаны басыңыз немесе файлды тиісті бөлімге сүйреп апарыңыз",
      dropHere: "Осында",
      dropToMoveHere: "Осында көшіру үшін жіберіңіз",
      collapseFolder: "Қалтаны жию",
      expandFolder: "Қалтаны ашу",
      folderActionsAria: "Қалта әрекеттері",
      docActionsAria: "Құжат әрекеттері",
      breadcrumbsAria: "Қалталар бойынша шарлау",
      backToAll: "Барлық қалталар",
      templateBadgePrefix: "Үлгі:",
      autoSort: "Автосұрыптау",
      autoSortTitle:
        "Барлық құжаттарды акт түріне қарай базалық қалталарға автоматты бөлу",
      addDocument: "+ Құжат қосу",
      createInFolderPrefix: "+ Құру:",
      selectedForDistribution: "Бөлу үшін таңдалған құжаттар:",
      targetFolderAria: "Көшіруге арналған қалта",
      moveBtn: "Көшіру",
      byActType: "Акт түрі бойынша",
      clearSelection: "Таңдауды алып тастау",
      searchPlaceholder:
        "Қалталар мен құжаттарды атауы, нөмірі немесе нысан бойынша іздеу...",
      filterByTypeAria: "Құжат түрі бойынша сүзгі",
      allTypes: "Барлық түрлер",
      filterByStatusAria: "Мәртебе бойынша сүзгі",
      allStatuses: "Барлық мәртебелер",
      resetDemo: "Демоны қалпына келтіру",
      resetDemoTitle: "Базалық қалталар мен демо-құжаттарды қалпына келтіру",
      subfoldersHeading: "Ішкі қалталар",
      foldersHeading: "Қалталар",
      dragCardHint: "Ішіне кіру үшін қалтаны басыңыз немесе файлды осында сүйреңіз",
      docsShortCount: "құжат",
      subfoldersShortCount: "ішкі қалта",
      documentsHeading: "Құжаттар",
      tableHint:
        "Жылдам өңдеу үшін жолды басыңыз немесе толық бланк үшін «A4» таңдаңыз",
      selectAllAria: "Барлық құжаттарды таңдау",
      colDocumentWork: "Құжат / Жұмыстар",
      colFolder: "Қалта (бөлу)",
      colType: "Түрі",
      colDate: "Күні",
      colStatus: "Мәртебесі",
      colActions: "Өңдеу",
      loadingStorage: "Қойма жүктелуде...",
      noDocsFilteredTitle: "Сүзгі бойынша құжаттар табылмады",
      emptyFolderTitle: "Бұл қалтада әзірге құжаттар жоқ",
      emptyFolderSubtitle:
        "Осы бөлімде жаңа акт құрыңыз немесе басқа бөлімнен файлдарды сүйреп әкеліңіз.",
      dragFileTitle: "Файлды қажетті қалтаға сүйреп апарыңыз",
      signedShort: "қол",
      quickEditBtn: "Өңдеу",
      quickEditTitle: "Файл деректемелерін, мәтінін және қалтасын жылдам өңдеу",
      openA4Btn: "A4",
      openA4Title: "AI және қол қою мүмкіндігі бар толық A4-конструкторды ашу",
      menuQuickEdit: "Осы жерде жылдам өңдеу",
      menuOpenA4: "A4-конструкторда ашу",
      menuRename: "Атын өзгерту",
      menuMoveTree: "Қалтаға көшіру (ағаш)",
      menuDeleteDoc: "Құжатты жою",
      menuCreateSubfolder: "Ішінде ішкі қалта құру",
      menuDeleteFolder: "Қалтаны жою",
      undo: "Болдырмау",
      closeToastAria: "Хабарламаны жабу",
      toastMovedOne: (folderName) => `Құжат «${folderName}» қалтасына көшірілді`,
      toastMovedMany: (count, folderName) =>
        `${count} құжат «${folderName}» қалтасына көшірілді`,
      toastAutoSortedSelected: (count) =>
        `Таңдалған ${count} құжат ҚР базалық қалталарына бөлінді`,
      toastAutoSortedAll:
        "Барлық құжаттар ҚР базалық қалталарына автоматты түрде бөлінді",
      toastDocSavedInFolder: (docName, folderName) =>
        `«${docName}» құжаты сақталды (қалта: «${folderName}»)`,
      toastDocUpdated: (docName) => `«${docName}» құжаты жаңартылды`,
      openFolderHint: "Ашу",
    },
    modals: {
      closeWindowAria: "Терезені жабу",
      cancel: "Бас тарту",
      save: "Сақтау",
      createFolderTitle: "Жаңа қалта құру",
      createSubfolderTitle: "Ішкі қалта құру",
      renameFolderTitle: "Қалтаның атын өзгерту",
      insideFolderSubtitle: (parentName) => `«${parentName}» қалтасының ішінде`,
      rootFolderSubtitle: "Қойманың түбірінде құрылады",
      renameFolderSubtitle: "Қалтаның жаңа атауын енгізіңіз",
      folderNameLabel: "Қалта атауы",
      folderNamePlaceholder: "Мысалы: ТК Астана нысаны — А блогы",
      recommendedTemplateLabel: "Ұсынылатын ҚР үлгісі (міндетті емес)",
      noTemplateBinding: "Бекітусіз (кез келген үлгі)",
      recommendedTemplateHint:
        "Осы қалтаға құжат қосқанда таңдалған үлгі ұсынылатын ретінде белгіленеді.",
      createFolderSubmit: "Қалта құру",
      renameDocTitle: "Құжаттың атын өзгерту",
      regNumberSubtitle: (num) => `Тіркеу нөмірі: ${num}`,
      fileNameLabel: "Қоймадағы файл атауы",
      fileNamePlaceholder: "Құжат атауын енгізіңіз",
      saveNameSubmit: "Атауды сақтау",
      moveDocTitle: "Құжатты көшіру",
      fileSubtitle: (name) => `Файл: «${name}»`,
      currentBadge: "ағымдағы",
      moveHereSubmit: "Осында көшіру",
      deleteFolderTitle: "Қалтаны жою керек пе?",
      deleteDocTitle: "Құжатты жою керек пе?",
      warningNotEmpty: "Назар аударыңыз: қалта бос емес!",
      warningNestedBody: (subfolders, docs) =>
        `Ішінде ${subfolders} ішкі қалта және ${docs} құжат бар. Қалтаны жойғанда барлық ішкі қалталар мен құжаттар біржола өшіріледі.`,
      confirmDeleteFolder:
        "Бұл қалтаны шынымен жойғыңыз келе ме? Бұл әрекетті қайтару мүмкін емес.",
      confirmDeleteDoc:
        "Бұл құжатты қоймадан шынымен жойғыңыз келе ме? Бұл әрекетті қайтару мүмкін емес.",
      deleteForever: "Біржола жою",
      pickTemplateTitle: "Құжат үлгісін таңдаңыз (ҚР стандарттары)",
      pickTemplateInFolderSubtitle: (folderName) =>
        `Жаңа файл «${folderName}» қалтасына сақталады`,
      pickTemplateAutoSubtitle:
        "Құжат акт түріне қарай базалық қалтаға автоматты түрде орналастырылады",
      recommendedForFolder: "Осы қалтаға ұсынылады",
      createAction: "Құру",
    },
    quickEdit: {
      title: "Файлды жылдам өңдеу",
      closeAria: "Өңдеу панелін жабу",
      folderLabel: "Файл орналасқан қалта",
      fileNameLabel: "Менеджердегі файл атауы",
      defaultPrefix: "Әдепкі бойынша:",
      actNumberLabel: "Акт нөмірі",
      docDateLabel: "Құжат күні",
      actTypeLabel: "Акт түрі (ҚР)",
      statusLabel: "Мәртебесі",
      objectLabel: "Құрылыс нысаны",
      workNameLabel: "Орындалған жұмыстардың атауы",
      contentHeading: "Актінің мазмұндық бөлігі",
      fullA4Link: "Толық A4-конструктор (AI + Қолдар)",
      saveChanges: "Өзгерістерді сақтау",
    },
    templatesPage: {
      title: "Үлгілер кітапханасы (ҚР стандарттары)",
      subtitle:
        "Қазақстан Республикасының құрылыс нысандарына арналған AI-толтыру және A4 Live Preview қолдауы бар біріздендірілген атқарушылық құжаттама бланкілері.",
      primaryBadge: "Негізгі MVP модулі",
      normativeBasePrefix: "Нормативтік база:",
      cardFooter: "A4 форматы • AI ӨТБ • ЭЦҚ NCALayer",
      createActBtn: "Акт құру",
    },
    constructor: {
      loadingPage: "Құжат конструкторы жүктелуде...",
      initializing: "Құжат конструкторы іске қосылуда...",
      backBtn: "Артқа",
      backToFolderTitle: "Қалтаға оралу",
      folderPrefix: "Қалта: ",
      autoSavePrefix: "Автосақтау → ",
      statusPrefix: "Мәртебе: ",
      statusAria: "Құжат мәртебесі",
      saveBtn: "Сақтау",
      printBtn: "Басып шығару",
      printTitle: "A4 басып шығаруды ашу",
      downloadPdfBtn: "PDF жүктеу",
      generatingPdf: "PDF жасалуда...",
      section1Title: "1. Негізгі деректемелер және құрылыс нысаны",
      templateLabel: "Құжат үлгісі (ҚР)",
      actNumberLabel: "Акт нөмірі",
      presetObjectLabel: "Құрылыс нысанын таңдау (ҚР үлгілік нысандары)",
      presetObjectPlaceholder:
        "— Анықтамалықтан нысанды таңдаңыз немесе төменге қолмен енгізіңіз —",
      objectNamePlaceholder: "Құрылыс нысанының атауы",
      objectAddressLabel: "Нысан мекенжайы",
      objectAddressPlaceholder: "Астана қ., Есіл ауданы...",
      cityLabel: "Қала",
      cityPlaceholder: "Астана қ.",
      actDateLabel: "Акт жасалған күн",
      workStartDateLabel: "Жұмыстардың басталу күні",
      workEndDateLabel: "Жұмыстардың аяқталу күні",
      section2Title: "2. Мазмұндық бөлік және AI ӨТБ көмекшісі (ҚР)",
      normsShort: "ҚР ҚН • ҚР ЕЖ • ҚР СТ • МЕМСТ",
      workNameLabel: "Орындалған жұмыстардың атауы",
      workNamePlaceholder:
        "Мысалы: Монолитті темірбетон іргетасын орнату",
      presetsLabel: "Тестілеуге арналған мысалдар:",
      templateChangedPrefix: "Акт түрі мынаған өзгертілді:",
      templateChangedSuffix:
        "Жаңа құжат түрі мен жұмыс атауына сәйкес мәтінді қайта генерациялау үшін төмендегі батырманы басыңыз.",
      aiErrorMissingWork:
        "AI құжатты толтыруы үшін «Орындалған жұмыстардың атауын» енгізіңіз (немесе төмендегі жылдам мысалды таңдаңыз).",
      aiErrorGeneric: "AI генерация қатесі",
      aiErrorFallback:
        "AI-генерацияны орындау мүмкін болмады. Қайта байқап көріңіз.",
      aiLoadingLabel: (shortTitle) =>
        `AI ҚР нормалары бойынша «${shortTitle}» қалыптастыруда...`,
      aiRegenerateLabel: (shortTitle) =>
        `«${shortTitle}» үшін қайта генерациялау (ҚР нормалары бойынша)`,
      aiGenerateLabel: (shortTitle) =>
        `«${shortTitle}» құжатын AI көмегімен толтыру (ҚР нормалары бойынша)`,
      aiSuccessTitle: "AI құжат бөлімдерін сәтті толтырды",
      aiScenarioPrefix: "Сценарий:",
      workDescPlaceholder:
        "Орындалған жұмыстардың толық құрамы, осьтері, белгілері және технологиясы...",
      materialsPlaceholder:
        "Бетон, арматура, материал маркалары, сапа паспорттары мен ҚР СТ / МЕМСТ сертификат нөмірлері...",
      normativePlaceholder:
        "Жұмыс сызбалары мен қолданыстағы ҚР ҚН, ҚР ЕЖ, ҚР СТ, МЕМСТ сілтемелері...",
      nextWorkPlaceholder:
        "Комиссияның келесі ҚМЖ кезеңіне рұқсат беру тұжырымдамасы...",
      attachmentsLabel:
        "Қосымшалар (атқарушылық сызбалар, зертхана хаттамалары)",
      attachmentsPlaceholder: "1. Атқарушылық геодезиялық сызба...",
      copiesLabel: "Дана саны",
      section3Title:
        "3. Құрылысқа қатысушылар және қолдар (Canvas + ЭЦҚ NCALayer)",
      livePreviewLabel: "Live Preview • A4 парағы (210 × 297 мм)",
      zoomOutTitle: "Масштабты кішірейту",
      zoomInTitle: "Масштабты үлкейту",
      zoomResetTitle: "Масштабты қалпына келтіру",
    },
    participant: {
      signed: "Қол қойылды",
      awaitingSignature: "Қол күтуде",
      fullNameLabel: "Өкілдің ТАӘ",
      fullNamePlaceholder: "Мысалы: Ахметов Нұрлан Серікұлы",
      positionLabel: "Лауазымы",
      positionPlaceholder: "ӨТБ инженері / Прораб",
      organizationLabel: "Ұйым атауы",
      organizationPlaceholder: "«...» ЖШС",
      connectingNca: "NCALayer-ге қосылуда...",
      revokeEds: "ЭЦҚ-ны қайтарып алу (NCALayer)",
      signEds: "ЭЦҚ арқылы қол қою (NCALayer)",
      ncaAuthority: "ҚР ҰКО",
      canvasLabel: "Графикалық қол (тінтуірмен немесе тачпадпен салыңыз)",
      canvasClear: "Тазалау",
      canvasPlaceholder: "Қолыңызды осында қойыңыз",
    },
    a4: {
      countryHeader: "Қазақстан Республикасы",
      docKindHeader: "Атқарушылық құрылыс құжаттамасы",
      objectLabel: "Құрылыс нысаны:",
      addressLabel: "Нысан мекенжайы:",
      cityFallback: "Астана қ.",
      commissionIntro: "Осы акт мына өкілдермен жасалды:",
      introActions: {
        aosr: "мердігер ұйым орындаған жасырын жұмыстарға тексеру жүргізді",
        avr: "мердігер ұйым орындаған құрылыс-монтаж жұмыстарын қабылдауды жүргізді",
        structures:
          "мердігер ұйым орындаған жауапты конструкцияларды тексеру және аралық қабылдау жүргізді",
        geodesy:
          "ұйым дайындаған геодезиялық бөлу негізін куәландыру және қабылдау жүргізді",
      },
      introClosing: " және төмендегілер туралы осы актіні жасады:",
      workNameEmptyHint:
        "[Сол жақ панельде орындалған жұмыстардың атауын көрсетіңіз]",
      workDescEmptyHint:
        "Куәландыруға ұсынылған жұмыстардың сипаттамасы «AI көмегімен толтыру (ҚР нормалары бойынша)» батырмасын басқаннан кейін автоматты түрде толтырылады.",
      materialsEmptyHint:
        "Қолданылған материалдардың, конструкциялар мен бұйымдардың сапа паспорттары мен ҚР СТ / МЕМСТ сертификаттары көрсетілген тізбесі.",
      normativeEmptyHint:
        "Жобалық құжаттамаға және ҚР қолданыстағы нормативтеріне (ҚР ҚН, ҚР ЕЖ, ҚР СТ, МЕМСТ) сілтемелер.",
      workStartLabel: "Жұмыстардың басталу күні:",
      workEndLabel: "Жұмыстардың аяқталу күні:",
      attachmentsLabel: "Актіге қосымшалар:",
      copiesTextBefore: "Осы акт бірдей заңды күші бар",
      copiesTextAfter: "данада жасалды.",
      signaturesTitle: "Комиссия өкілдерінің қолдары:",
      positionFallback: "Лауазымы",
      signaturePlaceholder: "қолы",
      signatureAltPrefix: "Қолы:",
      edsStampTitle: "ЭЦҚ-МЕН ҚОЛ ҚОЙЫЛҒАН (ҚР ҰКО)",
      fullNameFallback: "Т.А.Ә.",
      footerSystem:
        "aBRIGADA ЭҚА жүйесінде қалыптастырылды (Қазақстан Республикасы)",
      footerDocId: "Құжат ID:",
    },
  },

  en: {
    meta: {
      pageTitle:
        "aBRIGADA — Construction EDM Platform (Kazakhstan) with AI PTO Assistant",
      htmlLang: "en",
      langName: "English",
    },
    shell: {
      brandSubtitle: "Construction EDM • Kazakhstan",
      navFileManager: "File Manager",
      navTemplates: "Template Library",
      navBuilder: "Builder (CWIA)",
      normsBadge: "SN RK / SP RK / GOST",
      createDoc: "New Document",
      openMenu: "Open menu",
      langSwitcherTitle: "Switch interface language",
      footerLeft:
        "aBRIGADA MVP — Digital PTO Document Management for Construction in Kazakhstan",
      footerRight: "MVP Storage: LocalStorage • EDS: NCALayer (demo module)",
    },
    status: {
      draft: "Draft",
      review: "In Review",
      signed: "Signed",
    },
    roles: {
      customer: "Client (Employer)",
      contractor: "Contractor (General Contractor)",
      techSupervision: "Technical Supervision",
      authorSupervision: "Author's Supervision",
    },
    fileManager: {
      pageTitle: "PTO File Manager",
      pageSubtitle:
        "Open sections, organize documents across folders via Drag & Drop or dropdowns, and edit files directly inside each folder",
      loading: "Loading file manager...",
      kpiTotal: "Total:",
      kpiDrafts: "Drafts:",
      kpiReview: "In Review:",
      kpiSigned: "Signed:",
      storageTitle: "PTO Storage",
      newFolder: "New Folder",
      createSubfolderBtn: "+ New Subfolder",
      allDocuments: "All Documents",
      foldersAndSections: "Folders & Sections (Drag & Drop)",
      dragHintActive: "Drop file onto target folder",
      dragHintFooter:
        "Click any folder to open it, or drag files onto a section",
      dropHere: "Drop here",
      dropToMoveHere: "Release to move here",
      collapseFolder: "Collapse folder",
      expandFolder: "Expand folder",
      folderActionsAria: "Folder actions",
      docActionsAria: "Document actions",
      breadcrumbsAria: "Folder navigation",
      backToAll: "All Folders",
      templateBadgePrefix: "Template:",
      autoSort: "Auto-Sort",
      autoSortTitle:
        "Automatically distribute all documents into default folders by act type",
      addDocument: "+ Add Document",
      createInFolderPrefix: "+ New",
      selectedForDistribution: "Documents selected for distribution:",
      targetFolderAria: "Target folder",
      moveBtn: "Move",
      byActType: "By Act Type",
      clearSelection: "Clear selection",
      searchPlaceholder:
        "Search folders and documents by title, number, or project...",
      filterByTypeAria: "Filter by document type",
      allTypes: "All Types",
      filterByStatusAria: "Filter by status",
      allStatuses: "All Statuses",
      resetDemo: "Reset Demo",
      resetDemoTitle: "Restore default folders and demo documents",
      subfoldersHeading: "Subfolders",
      foldersHeading: "Folders",
      dragCardHint: "Click a folder to open it or drag a file onto a folder card",
      docsShortCount: "docs",
      subfoldersShortCount: "subfolders",
      documentsHeading: "Documents",
      tableHint:
        "Click any row for quick editing or click A4 to open the full document builder",
      selectAllAria: "Select all documents",
      colDocumentWork: "Document / Works",
      colFolder: "Folder",
      colType: "Type",
      colDate: "Date",
      colStatus: "Status",
      colActions: "Editing",
      loadingStorage: "Loading storage...",
      noDocsFilteredTitle: "No documents match the current filters",
      emptyFolderTitle: "This folder has no documents yet",
      emptyFolderSubtitle:
        "Create a new act right inside this folder or drag files from another section.",
      dragFileTitle: "Drag file to another folder",
      signedShort: "signed",
      quickEditBtn: "Edit",
      quickEditTitle: "Quickly edit metadata, text, and folder assignment",
      openA4Btn: "A4",
      openA4Title: "Open full A4 document builder with AI & signatures",
      menuQuickEdit: "Quick edit here",
      menuOpenA4: "Open in A4 builder",
      menuRename: "Rename",
      menuMoveTree: "Move to folder (tree)",
      menuDeleteDoc: "Delete document",
      menuCreateSubfolder: "Create subfolder inside",
      menuDeleteFolder: "Delete folder",
      undo: "Undo",
      closeToastAria: "Close notification",
      toastMovedOne: (folderName) => `Document moved to "${folderName}"`,
      toastMovedMany: (count, folderName) =>
        `Moved ${count} documents to "${folderName}"`,
      toastAutoSortedSelected: (count) =>
        `Selected ${count} documents sorted into default RK folders`,
      toastAutoSortedAll:
        "All documents were automatically sorted into default RK folders",
      toastDocSavedInFolder: (docName, folderName) =>
        `Document "${docName}" saved (folder: "${folderName}")`,
      toastDocUpdated: (docName) => `Document "${docName}" updated`,
      openFolderHint: "Open",
    },
    modals: {
      closeWindowAria: "Close dialog",
      cancel: "Cancel",
      save: "Save",
      createFolderTitle: "Create New Folder",
      createSubfolderTitle: "Create Subfolder",
      renameFolderTitle: "Rename Folder",
      insideFolderSubtitle: (parentName) => `Inside "${parentName}"`,
      rootFolderSubtitle: "Will be created in the storage root",
      renameFolderSubtitle: "Enter a new folder name",
      folderNameLabel: "Folder Name",
      folderNamePlaceholder: "e.g. Astana Residential Complex — Block A",
      recommendedTemplateLabel: "Recommended RK Template (optional)",
      noTemplateBinding: "No binding (any template)",
      recommendedTemplateHint:
        "When adding a document to this folder, the selected template will be highlighted as recommended.",
      createFolderSubmit: "Create Folder",
      renameDocTitle: "Rename Document",
      regNumberSubtitle: (num) => `Registration number: ${num}`,
      fileNameLabel: "File Name in Storage",
      fileNamePlaceholder: "Enter document name",
      saveNameSubmit: "Save Name",
      moveDocTitle: "Move Document",
      fileSubtitle: (name) => `File: "${name}"`,
      currentBadge: "current",
      moveHereSubmit: "Move Here",
      deleteFolderTitle: "Delete folder?",
      deleteDocTitle: "Delete document?",
      warningNotEmpty: "Warning: folder is not empty!",
      warningNestedBody: (subfolders, docs) =>
        `Contains ${subfolders} subfolders and ${docs} documents. Deleting this folder will permanently remove all nested subfolders and documents.`,
      confirmDeleteFolder:
        "Are you sure you want to delete this folder? This action cannot be undone.",
      confirmDeleteDoc:
        "Are you sure you want to delete this document from storage? This action cannot be undone.",
      deleteForever: "Delete Permanently",
      pickTemplateTitle: "Choose Document Template (RK Standards)",
      pickTemplateInFolderSubtitle: (folderName) =>
        `New file will be saved in "${folderName}"`,
      pickTemplateAutoSubtitle:
        "Document will be automatically routed to the default folder for its act type",
      recommendedForFolder: "Recommended for this folder",
      createAction: "Create",
    },
    quickEdit: {
      title: "Quick File Editor",
      closeAria: "Close edit panel",
      folderLabel: "File Folder Location",
      fileNameLabel: "Display File Name",
      defaultPrefix: "Default:",
      actNumberLabel: "Act Number",
      docDateLabel: "Document Date",
      actTypeLabel: "Act Type (RK)",
      statusLabel: "Status",
      objectLabel: "Construction Project",
      workNameLabel: "Title of Completed Works",
      contentHeading: "Act Content Sections",
      fullA4Link: "Full A4 Builder (AI + Signatures)",
      saveChanges: "Save Changes",
    },
    templatesPage: {
      title: "Template Library (Kazakhstan Standards)",
      subtitle:
        "Standardized as-built construction documentation forms for projects in Kazakhstan with AI auto-fill and live A4 preview.",
      primaryBadge: "Core MVP Module",
      normativeBasePrefix: "Regulatory standard:",
      cardFooter: "A4 Format • AI PTO • NCALayer EDS",
      createActBtn: "Create Act",
    },
    constructor: {
      loadingPage: "Loading document builder...",
      initializing: "Initializing document builder...",
      backBtn: "Back",
      backToFolderTitle: "Back to folder",
      folderPrefix: "Folder: ",
      autoSavePrefix: "Auto-save → ",
      statusPrefix: "Status: ",
      statusAria: "Document status",
      saveBtn: "Save",
      printBtn: "Print",
      printTitle: "Print A4 sheet",
      downloadPdfBtn: "Download PDF",
      generatingPdf: "Generating PDF...",
      section1Title: "1. Core Details & Construction Site",
      templateLabel: "Document Template (RK)",
      actNumberLabel: "Act Number",
      presetObjectLabel: "Select Construction Project (RK Presets)",
      presetObjectPlaceholder:
        "— Select a preset project or type manually below —",
      objectNamePlaceholder: "Construction project name",
      objectAddressLabel: "Site Address",
      objectAddressPlaceholder: "Astana, Yesil District...",
      cityLabel: "City",
      cityPlaceholder: "Astana",
      actDateLabel: "Act Issue Date",
      workStartDateLabel: "Work Start Date",
      workEndDateLabel: "Work Completion Date",
      section2Title: "2. Technical Content & AI PTO Assistant (RK)",
      normsShort: "SN RK • SP RK • ST RK • GOST",
      workNameLabel: "Title of Completed Works",
      workNamePlaceholder:
        "e.g. Monolithic reinforced concrete foundation installation",
      presetsLabel: "Quick test presets:",
      templateChangedPrefix: "Document type changed to",
      templateChangedSuffix:
        "Click the button below to regenerate technical text tailored to the new act type and work title.",
      aiErrorMissingWork:
        'Enter "Title of Completed Works" (or pick a quick preset below) so AI can fill the document.',
      aiErrorGeneric: "AI generation error",
      aiErrorFallback: "Failed to run AI generation. Please try again.",
      aiLoadingLabel: (shortTitle) =>
        `AI is generating "${shortTitle}" per RK standards...`,
      aiRegenerateLabel: (shortTitle) =>
        `Regenerate for "${shortTitle}" (RK standards)`,
      aiGenerateLabel: (shortTitle) =>
        `Fill "${shortTitle}" with AI (RK standards)`,
      aiSuccessTitle: "AI successfully populated document sections",
      aiScenarioPrefix: "Matched scenario:",
      workDescPlaceholder:
        "Detailed scope, grid axes, elevations, and work methodology...",
      materialsPlaceholder:
        "Concrete grades, rebar classes, materials, quality certificates ST RK / GOST...",
      normativePlaceholder:
        "References to design drawings and active SN RK, SP RK, ST RK, GOST codes...",
      nextWorkPlaceholder:
        "Commission approval wording permitting subsequent construction works...",
      attachmentsLabel: "Attachments (as-built surveys, lab test reports)",
      attachmentsPlaceholder: "1. As-built geodetic survey...",
      copiesLabel: "Copies",
      section3Title:
        "3. Project Participants & Signatures (Canvas + NCALayer EDS)",
      livePreviewLabel: "Live Preview • A4 Sheet (210 × 297 mm)",
      zoomOutTitle: "Zoom out",
      zoomInTitle: "Zoom in",
      zoomResetTitle: "Reset zoom",
    },
    participant: {
      signed: "Signed",
      awaitingSignature: "Awaiting signature",
      fullNameLabel: "Representative Full Name",
      fullNamePlaceholder: "e.g. Nurlan Akhmetov",
      positionLabel: "Title / Position",
      positionPlaceholder: "PTO Engineer / Site Manager",
      organizationLabel: "Organization Name",
      organizationPlaceholder: 'LLP "..."',
      connectingNca: "Connecting to NCALayer...",
      revokeEds: "Revoke EDS (NCALayer)",
      signEds: "Sign with EDS (NCALayer)",
      ncaAuthority: "NCA RK",
      canvasLabel: "Handwritten signature (draw with mouse or trackpad)",
      canvasClear: "Clear",
      canvasPlaceholder: "Sign here",
    },
    a4: {
      countryHeader: "Republic of Kazakhstan",
      docKindHeader: "As-Built Construction Documentation",
      objectLabel: "Construction Project:",
      addressLabel: "Site Address:",
      cityFallback: "Astana",
      commissionIntro: "This Act has been executed by representatives of:",
      introActions: {
        aosr: "have inspected the concealed works performed by the contractor",
        avr: "have inspected and accepted the completed construction and installation works performed by the contractor",
        structures:
          "have inspected and conducted intermediate acceptance of the critical load-bearing structures executed by the contractor",
        geodesy:
          "have inspected and accepted the geodetic setting-out control network prepared by",
      },
      introClosing: ", and have drawn up this Act as follows:",
      workNameEmptyHint:
        "[Enter the title of completed works in the left panel]",
      workDescEmptyHint:
        'Description of works submitted for inspection will be automatically populated after clicking "Fill with AI (RK standards)".',
      materialsEmptyHint:
        "List of applied materials, structures, and products with quality passports and ST RK / GOST certificates.",
      normativeEmptyHint:
        "References to design documentation and applicable Republic of Kazakhstan standards (SN RK, SP RK, ST RK, GOST).",
      workStartLabel: "Work start date:",
      workEndLabel: "Work completion date:",
      attachmentsLabel: "Attachments to Act:",
      copiesTextBefore: "This Act is executed in",
      copiesTextAfter: "counterparts having equal legal force.",
      signaturesTitle: "Signatures of Commission Representatives:",
      positionFallback: "Position",
      signaturePlaceholder: "signature",
      signatureAltPrefix: "Signature:",
      edsStampTitle: "SIGNED WITH EDS (NCA RK)",
      fullNameFallback: "Full Name",
      footerSystem:
        "Generated in aBRIGADA EDM System (Republic of Kazakhstan)",
      footerDocId: "Document ID:",
    },
  },
};

/* ============================================================================
 * Localized Default Folder Names
 * ========================================================================== */

const DEFAULT_FOLDER_NAMES_BY_ID: Record<
  string,
  Record<AppLanguage, string>
> = {
  [DEFAULT_FOLDER_IDS.aosr]: {
    ru: "Акты скрытых работ (АОСР)",
    kz: "Жасырын жұмыстар актілері (ЖЖАА)",
    en: "Concealed Works Acts (CWIA)",
  },
  [DEFAULT_FOLDER_IDS.avr]: {
    ru: "Акты выполненных работ (АВР)",
    kz: "Орындалған жұмыстар актілері (ОЖА)",
    en: "Completed Works Acts (CCW)",
  },
  [DEFAULT_FOLDER_IDS.structures]: {
    ru: "Акты ответственных конструкций",
    kz: "Жауапты конструкциялар актілері",
    en: "Critical Structures Acts",
  },
  [DEFAULT_FOLDER_IDS.geodesy]: {
    ru: "Геодезическая документация",
    kz: "Геодезиялық құжаттама",
    en: "Geodetic Documentation",
  },
};

const INITIAL_RU_FOLDER_NAMES = new Map(
  INITIAL_DEFAULT_FOLDERS.map((f) => [f.id, f.name])
);

/**
 * Returns localized display name for default system folders unless user renamed them.
 */
export function getLocalizedFolderName(
  folder: Folder,
  language: AppLanguage
): string {
  const baseId = folder.id.split("__")[0];
  const defaultRuName = INITIAL_RU_FOLDER_NAMES.get(baseId);
  const localizedMap = DEFAULT_FOLDER_NAMES_BY_ID[baseId];
  if (defaultRuName && localizedMap && folder.name === defaultRuName) {
    return localizedMap[language];
  }
  return folder.name;
}

/* ============================================================================
 * Localized Document Templates (RU / KZ / EN)
 * ========================================================================== */

const LOCALIZED_TEMPLATES: Record<
  AppLanguage,
  Record<DocumentTemplateId, DocumentTemplateMeta>
> = {
  ru: DOCUMENT_TEMPLATES,
  kz: {
    aosr: {
      id: "aosr",
      shortTitle: "ЖЖАА",
      title: "Жасырын жұмыстарды куәландыру актісі (ЖЖАА)",
      officialHeader: "ЖАСЫРЫН ЖҰМЫСТАРДЫ КУӘЛАНДЫРУ АКТІСІ",
      standardRef: "ҚР ҚН 1.03-00-2022 / ҚР ЕЖ 1.03-106-2012",
      category: "Атқарушылық құжаттама",
      description:
        "Келесі конструкциялармен және құрылыс кезеңдерімен жабылатын жұмыстарды (іргетас, арматуралау, гидрооқшаулау, жасырын желілер) қабылдауға арналған міндетті құжат.",
      isPrimary: true,
      defaultNextWorkHint:
        "Жобаға сәйкес келесі құрылыс-монтаж жұмыстарын жүргізуге рұқсат етіледі.",
      sectionTitles: {
        workDescription: "1. Куәландыруға мына жұмыстар ұсынылды",
        materials:
          "2. Жұмыстарды орындау кезінде қолданылған материалдар, конструкциялар мен бұйымдар",
        normativeCompliance:
          "3. Жұмыстар жобалық құжаттама бойынша орындалды және ҚР нормативтік талаптарына сәйкес келеді",
        nextWorkPermission:
          "4. Комиссия шешімі және келесі жұмыстарды жүргізуге рұқсат",
      },
    },
    avr: {
      id: "avr",
      shortTitle: "ОЖА",
      title: "Орындалған жұмыстар актісі (ОЖА)",
      officialHeader: "ОРЫНДАЛҒАН ҚҰРЫЛЫС-МОНТАЖ ЖҰМЫСТАРЫН ҚАБЫЛДАУ АКТІСІ",
      standardRef: "№ 2В нысаны / ҚР ҚН 1.03-00-2022",
      category: "Есептілік және ҚМЖ қабылдау",
      description:
        "Тапсырыс беруші мен Мердігер арасындағы есеп айырысу үшін орындалған құрылыс-монтаж жұмыстарының нақты көлемін, сапасын және жобалық-сметалық құжаттамаға сәйкестігін растайды.",
      defaultNextWorkHint:
        "Орындалған жұмыстар толық көлемде қабылданды, сапасы мен мерзімі бойынша шағым жоқ.",
      sectionTitles: {
        workDescription:
          "1. Қабылдауға ұсынылған орындалған жұмыстардың құрамы мен көлемдері",
        materials:
          "2. Қолданылған құрылыс материалдары, жабдықтар және сертификаттар",
        normativeCompliance:
          "3. Жобалық-сметалық құжаттамаға және ҚР нормаларына сәйкестігі",
        nextWorkPermission:
          "4. Комиссияның қабылдау және келесі кезеңге рұқсат беру туралы қорытындысы",
      },
    },
    structures: {
      id: "structures",
      shortTitle: "ЖКАҚА",
      title: "Жауапты конструкцияларды аралық қабылдау актісі",
      officialHeader: "ЖАУАПТЫ КОНСТРУКЦИЯЛАРДЫ АРАЛЫҚ ҚАБЫЛДАУ АКТІСІ",
      standardRef: "ҚР ҚН 1.03-00-2022 / ҚР ЕЖ 5.03-107-2013",
      category: "Тірек конструкциялары",
      description:
        "Ғимараттың қауіпсіздігі солардың беріктігіне байланысты тірек конструкцияларын (бағаналар, ригельдер, жабын плиталары, іргетас плиталары, металл фермалар) қабылдау кезінде ресімделеді.",
      defaultNextWorkHint:
        "Жауапты конструкциялар қабылданды. Жүктеме түсіруге және келесі жұмыстарды орындауға рұқсат етіледі.",
      sectionTitles: {
        workDescription:
          "1. Қабылдауға мына жауапты конструкциялар ұсынылды",
        materials:
          "2. Қолданылған материалдар, бетон қоспалары, металл илемі және сынақ хаттамалары",
        normativeCompliance:
          "3. ТБК/МК жұмыс сызбаларына және Қазақстан Республикасының нормативтеріне сәйкестігі",
        nextWorkPermission:
          "4. Комиссияның конструкцияларды қабылдау және келесі жұмыстарға рұқсат беру шешімі",
      },
    },
    geodesy: {
      id: "geodesy",
      shortTitle: "ГБН актісі",
      title: "Геодезиялық бөлу негізін куәландыру актісі",
      officialHeader:
        "НЫСАННЫҢ ГЕОДЕЗИЯЛЫҚ БӨЛУ НЕГІЗІН КУӘЛАНДЫРУ АКТІСІ",
      standardRef: "ҚР ЕЖ 1.03-102-2014",
      category: "Геодезиялық бақылау",
      description:
        "Құрылыс жұмыстарын бастамас бұрын жергілікті жерде бекітілген геодезиялық бөлу желісінің пункттерін, ғимараттың негізгі осьтерін және биіктік реперлерін қабылдауды тіркейді.",
      defaultNextWorkHint:
        "Геодезиялық бөлу негізі құрылыс-монтаж жұмыстарын жүргізу үшін қабылданды.",
      sectionTitles: {
        workDescription:
          "1. Ұсынылған геодезиялық бөлу негізінің және бекітілген белгілердің құрамы",
        materials:
          "2. Қолданылған геодезиялық аспаптар, тексеру сертификаттары және реперлік белгілер",
        normativeCompliance:
          "3. Құрылым дәлдігі және ҚР ЕЖ 1.03-102-2014 талаптарына сәйкестігі",
        nextWorkPermission:
          "4. Комиссия қорытындысы және бөлу негізін өндіріске беру",
      },
    },
  },
  en: {
    aosr: {
      id: "aosr",
      shortTitle: "CWIA",
      title: "Concealed Works Inspection Act (CWIA / AOSR)",
      officialHeader: "CONCEALED WORKS INSPECTION ACT",
      standardRef: "SN RK 1.03-00-2022 / SP RK 1.03-106-2012",
      category: "As-Built Documentation",
      description:
        "Mandatory acceptance act for works covered by subsequent structures and construction stages (foundations, reinforcement, waterproofing, concealed utilities).",
      isPrimary: true,
      defaultNextWorkHint:
        "Subsequent construction and installation works are permitted in accordance with the design.",
      sectionTitles: {
        workDescription: "1. Works submitted for inspection",
        materials: "2. Applied materials, structures, and products",
        normativeCompliance:
          "3. Compliance with design documentation and RK regulatory standards",
        nextWorkPermission:
          "4. Commission decision and approval for subsequent works",
      },
    },
    avr: {
      id: "avr",
      shortTitle: "CCW",
      title: "Certificate of Completed Works (CCW / AVR)",
      officialHeader:
        "CERTIFICATE OF ACCEPTANCE OF COMPLETED CONSTRUCTION WORKS",
      standardRef: "Form No. 2V / SN RK 1.03-00-2022",
      category: "Reporting & Works Acceptance",
      description:
        "Confirms actual scope, quality, and compliance of completed construction and installation works with design estimates for Client–Contractor settlements.",
      defaultNextWorkHint:
        "Completed works are accepted in full with no claims regarding quality or schedule.",
      sectionTitles: {
        workDescription:
          "1. Scope and quantities of completed works submitted for acceptance",
        materials: "2. Used construction materials, equipment, and certificates",
        normativeCompliance:
          "3. Compliance with design estimates and RK regulations",
        nextWorkPermission:
          "4. Commission acceptance conclusion and clearance for next stage",
      },
    },
    structures: {
      id: "structures",
      shortTitle: "CSAA",
      title: "Intermediate Acceptance Act for Critical Structures",
      officialHeader:
        "INTERMEDIATE ACCEPTANCE ACT FOR CRITICAL LOAD-BEARING STRUCTURES",
      standardRef: "SN RK 1.03-00-2022 / SP RK 5.03-107-2013",
      category: "Load-Bearing Structures",
      description:
        "Issued upon acceptance of structural elements (columns, beams, floor slabs, foundation rafts, steel trusses) critical to overall building safety.",
      defaultNextWorkHint:
        "Critical structures are accepted. Loading and subsequent works are permitted.",
      sectionTitles: {
        workDescription: "1. Critical structures submitted for acceptance",
        materials:
          "2. Applied materials, concrete mixes, structural steel, and test reports",
        normativeCompliance:
          "3. Compliance with structural drawings and Republic of Kazakhstan codes",
        nextWorkPermission:
          "4. Commission acceptance decision and permission for further works",
      },
    },
    geodesy: {
      id: "geodesy",
      shortTitle: "GSN Act",
      title: "Geodetic Setting-Out Network Inspection Act",
      officialHeader:
        "INSPECTION ACT FOR GEODETIC SETTING-OUT CONTROL NETWORK",
      standardRef: "SP RK 1.03-102-2014",
      category: "Geodetic Control",
      description:
        "Records acceptance of site geodetic control monuments, principal building axes, and elevation benchmarks prior to construction works.",
      defaultNextWorkHint:
        "Geodetic setting-out network is accepted for construction works.",
      sectionTitles: {
        workDescription:
          "1. Scope of geodetic setting-out network and fixed markers",
        materials:
          "2. Geodetic instruments used, calibration certificates, and benchmarks",
        normativeCompliance:
          "3. Survey accuracy and compliance with SP RK 1.03-102-2014",
        nextWorkPermission:
          "4. Commission conclusion and handover of setting-out control to site",
      },
    },
  },
};

export function getLocalizedTemplate(
  templateId: DocumentTemplateId,
  language: AppLanguage
): DocumentTemplateMeta {
  return LOCALIZED_TEMPLATES[language][templateId];
}

export function getLocalizedTemplates(
  language: AppLanguage
): DocumentTemplateMeta[] {
  return [
    LOCALIZED_TEMPLATES[language].aosr,
    LOCALIZED_TEMPLATES[language].avr,
    LOCALIZED_TEMPLATES[language].structures,
    LOCALIZED_TEMPLATES[language].geodesy,
  ];
}

/* ============================================================================
 * Localized Quick Work Presets & Construction Objects
 * ========================================================================== */

const LOCALIZED_PRESETS: Record<
  AppLanguage,
  Array<{ label: string; workName: string }>
> = {
  ru: QUICK_WORK_PRESETS,
  kz: [
    {
      label: "Т/б бағаналар",
      workName:
        "А–Д осьтеріндегі 3-қабаттың 500x500 мм темірбетон бағаналарын орнату",
    },
    {
      label: "Пилондар / диафрагмалар",
      workName: "Қалыңдығы 300 мм В30 монолитті темірбетон пилондарды орнату",
    },
    {
      label: "Монолит қабырғалар",
      workName:
        "-2.400 белгісіндегі қалыңдығы 300 мм жертөле монолит қабырғаларын бетондау",
    },
    {
      label: "Іргетас",
      workName: "В25 монолитті темірбетон іргетасын орнату",
    },
    {
      label: "Жабын плитасы",
      workName: "+3.300 белгісіндегі жабын плитасын монтаждау және арматуралау",
    },
    {
      label: "Қадалар",
      workName: "Ø600 мм бұрғылап-құйылатын қадаларды орнату",
    },
    {
      label: "Қабырға қалау",
      workName: "Арматураланған газоблоктан сыртқы қабырғаларды қалау",
    },
    {
      label: "Гидрооқшаулау",
      workName: "Жертөле қабырғаларына орамды жабыстырмалы гидрооқшаулау орнату",
    },
    {
      label: "Электр монтаж",
      workName: "0,4 кВ кабель желілерін жасырын тарту және жерге тұйықтау контуры",
    },
  ],
  en: [
    {
      label: "RC Columns",
      workName:
        "Installation of 500x500 mm reinforced concrete columns on 3rd floor, axes A–D",
    },
    {
      label: "Pylons / Shear Walls",
      workName: "Construction of 300 mm monolithic RC pylons, grade B30",
    },
    {
      label: "Monolithic Walls",
      workName:
        "Concreting of 300 mm monolithic basement walls at elevation -2.400 m",
    },
    {
      label: "Foundation",
      workName: "Construction of monolithic reinforced concrete foundation B25",
    },
    {
      label: "Floor Slab",
      workName:
        "Reinforcement and installation of floor slab at elevation +3.300 m",
    },
    {
      label: "Bored Piles",
      workName: "Installation of Ø600 mm cast-in-place bored piles",
    },
    {
      label: "Masonry Walls",
      workName: "External autoclaved aerated concrete block masonry with reinforcement",
    },
    {
      label: "Waterproofing",
      workName: "Installation of torch-on roll waterproofing for basement walls",
    },
    {
      label: "Electrical Works",
      workName: "Concealed laying of 0.4 kV power cables and grounding loop",
    },
  ],
};

export function getLocalizedPresets(language: AppLanguage) {
  return LOCALIZED_PRESETS[language];
}

const LOCALIZED_OBJECTS: Record<
  AppLanguage,
  Array<{ name: string; address: string; city: string }>
> = {
  ru: KZ_CONSTRUCTION_OBJECTS,
  kz: [
    {
      name: "«Nomad Residence» ТК, А блогы (16 қабат)",
      address:
        "Астана қ., Есіл ауданы, Сығанақ көш. мен Тұран даңғ. қиылысы, 14-учаске",
      city: "Астана қ.",
    },
    {
      name: "«Alatau Tower» бизнес-орталығы, 2-корпус",
      address: "Алматы қ., Бостандық ауданы, Әл-Фараби даңғ., 77/8",
      city: "Алматы қ.",
    },
    {
      name: "1200 орындық жалпы білім беретін мектеп (Жайлы мектеп)",
      address: "Астана қ., Нұра ауданы, Үркер тұрғын алабы, 42-учаске",
      city: "Астана қ.",
    },
    {
      name: "«Silk Road Terminal» логистикалық хабы, № 3 қойма корпусы",
      address: "Шымкент қ., «Тассай» индустриялық аймағы, 19-учаске",
      city: "Шымкент қ.",
    },
  ],
  en: [
    {
      name: 'Nomad Residence Residential Complex, Block A (16 floors)',
      address:
        "Astana, Yesil District, Syganak St. & Turan Ave. intersection, Plot 14",
      city: "Astana",
    },
    {
      name: "Alatau Tower Business Center, Building 2",
      address: "Almaty, Bostandyk District, 77/8 Al-Farabi Ave.",
      city: "Almaty",
    },
    {
      name: "General Secondary School for 1,200 Students (Comfortable School)",
      address: "Astana, Nura District, Urker Residential Area, Plot 42",
      city: "Astana",
    },
    {
      name: "Silk Road Terminal Logistics Hub, Warehouse Building No. 3",
      address: "Shymkent, Tassai Industrial Zone, Plot 19",
      city: "Shymkent",
    },
  ],
};

export function getLocalizedObjects(language: AppLanguage) {
  return LOCALIZED_OBJECTS[language];
}

/* ============================================================================
 * Localized Date Formatters
 * ========================================================================== */

export function formatLocalizedDate(
  isoDate: string,
  language: AppLanguage
): string {
  if (!isoDate) {
    if (language === "kz") return "«___» __________ 20__ ж.";
    if (language === "en") return "____ / ____ / 20__";
    return "«___» __________ 20__ г.";
  }
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;

  if (language === "en") {
    return parsed.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }
  return parsed.toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatLocalizedOfficialActDate(
  isoDate: string,
  language: AppLanguage
): string {
  if (!isoDate) {
    if (language === "kz") return "«___» _______________ 20__ ж.";
    if (language === "en") return "____________ ____, 20__";
    return "«___» _______________ 20__ г.";
  }
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  const day = String(parsed.getDate()).padStart(2, "0");
  const year = parsed.getFullYear();

  if (language === "kz") {
    const kzMonths = [
      "қаңтар",
      "ақпан",
      "наурыз",
      "сәуір",
      "мамыр",
      "маусым",
      "шілде",
      "тамыз",
      "қыркүйек",
      "қазан",
      "қараша",
      "желтоқсан",
    ];
    return `${year} ж. «${day}» ${kzMonths[parsed.getMonth()]}`;
  }

  if (language === "en") {
    const enMonths = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];
    return `${enMonths[parsed.getMonth()]} ${Number(day)}, ${year}`;
  }

  const ruMonths = [
    "января",
    "февраля",
    "марта",
    "апреля",
    "мая",
    "июня",
    "июля",
    "августа",
    "сентября",
    "октября",
    "ноября",
    "декабря",
  ];
  return `«${day}» ${ruMonths[parsed.getMonth()]} ${year} г.`;
}
