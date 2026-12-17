import { AppLanguage, SignatoryRole } from "@/types/document";

export const SIGNATORY_ROLE_LABELS: Record<
  AppLanguage,
  Record<SignatoryRole, string>
> = {
  ru: {
    gip: "ГИП (Главный инженер проекта)",
    authorSupervision: "Авторский надзор",
    techSupervision: "Технический надзор",
    customer: "Заказчик",
    contractor: "Подрядчик (Генподрядчик)",
    subcontractor: "Субподрядчик",
    siteManager: "Начальник участка / Прораб",
    ptoEngineer: "Инженер ПТО",
    geodesist: "Инженер-геодезист",
  },
  kz: {
    gip: "ЖБИ (Жобаның бас инженері)",
    authorSupervision: "Авторлық қадағалау",
    techSupervision: "Техникалық қадағалау",
    customer: "Тапсырыс беруші",
    contractor: "Мердігер (Бас мердігер)",
    subcontractor: "Қосалқы мердігер",
    siteManager: "Учаске бастығы / Прораб",
    ptoEngineer: "ӨТБ инженері",
    geodesist: "Инженер-геодезист",
  },
  en: {
    gip: "Chief Project Engineer (GIP)",
    authorSupervision: "Author's Supervision",
    techSupervision: "Technical Supervision",
    customer: "Client (Employer)",
    contractor: "General Contractor",
    subcontractor: "Subcontractor",
    siteManager: "Site Manager / Foreman",
    ptoEngineer: "PTO Engineer",
    geodesist: "Surveyor / Geodesist",
  },
};

export const SIGNATORY_ROLE_ORDER: SignatoryRole[] = [
  "gip",
  "authorSupervision",
  "techSupervision",
  "customer",
  "contractor",
  "subcontractor",
  "siteManager",
  "ptoEngineer",
  "geodesist",
];

export interface ProfileI18n {
  navProfile: string;
  navSignIn: string;
  dbConnectedFooter: string;
  auth: {
    titleLogin: string;
    titleRegister: string;
    subtitle: string;
    tabLogin: string;
    tabRegister: string;
    emailLabel: string;
    passwordLabel: string;
    passwordHint: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    organizationLabel: string;
    organizationPlaceholder: string;
    positionLabel: string;
    positionPlaceholder: string;
    binLabel: string;
    cityLabel: string;
    submitLogin: string;
    submitRegister: string;
    submitting: string;
    benefitsTitle: string;
    benefits: string[];
    continueAsGuest: string;
  };
  profile: {
    guestTitle: string;
    guestSubtitle: string;
    guestCta: string;
    logoutBtn: string;
    goToDrive: string;
    newActBtn: string;
    statDocs: string;
    statSigned: string;
    statSignatories: string;
    statProjects: string;
    statCerts: string;
    tabDocs: string;
    tabSignatories: string;
    tabProjects: string;
    tabCerts: string;
    tabAccount: string;
    docsSearchPlaceholder: string;
    docsEmpty: string;
    openA4: string;
    deleteConfirm: string;
    signatoriesTitle: string;
    signatoriesSubtitle: string;
    addSignatoryBtn: string;
    editSignatoryTitle: string;
    newSignatoryTitle: string;
    allRoles: string;
    roleLabel: string;
    fullNameLabel: string;
    positionLabel: string;
    orgLabel: string;
    binLabel: string;
    attestationLabel: string;
    attestationPlaceholder: string;
    orderInfoLabel: string;
    orderInfoPlaceholder: string;
    phoneLabel: string;
    emailLabel: string;
    isDefaultLabel: string;
    defaultBadge: string;
    saveBtn: string;
    cancelBtn: string;
    projectsTitle: string;
    projectsSubtitle: string;
    addProjectBtn: string;
    projectNameLabel: string;
    projectAddressLabel: string;
    projectCityLabel: string;
    cadastralLabel: string;
    permitLabel: string;
    customerOrgLabel: string;
    contractorOrgLabel: string;
    projectStatusLabel: string;
    projectStatuses: Record<"active" | "completed" | "paused", string>;
    certsTitle: string;
    certsSubtitle: string;
    addCertBtn: string;
    materialNameLabel: string;
    standardCodeLabel: string;
    certNumberLabel: string;
    supplierLabel: string;
    validUntilLabel: string;
    accountTitle: string;
    accountSaved: string;
    auditTitle: string;
    auditEmpty: string;
  };
  constructorDb: {
    pickSignatoryPlaceholder: string;
    saveSignatoryQuickBtn: string;
    savedToDbBadge: string;
    myProjectsGroup: string;
    presetProjectsGroup: string;
    insertCertLabel: string;
    dbSyncBanner: string;
    guestSyncBanner: string;
    signInLink: string;
  };
}

export const PROFILE_TRANSLATIONS: Record<AppLanguage, ProfileI18n> = {
  ru: {
    navProfile: "Профиль и база",
    navSignIn: "Войти / Регистрация",
    dbConnectedFooter: "База данных: SQLite (сохранение в профиль)",
    auth: {
      titleLogin: "Вход в личный кабинет ПТО",
      titleRegister: "Регистрация в aBRIGADA",
      subtitle:
        "Сохраняйте все исполнительные акты в личной базе данных, ведите справочник подписантов (ГИП, авторский и технический надзор) и ускоряйте оформление документов РК.",
      tabLogin: "Вход",
      tabRegister: "Регистрация",
      emailLabel: "Электронная почта (Email)",
      passwordLabel: "Пароль",
      passwordHint: "Минимум 6 символов",
      fullNameLabel: "ФИО",
      fullNamePlaceholder: "Например: Ахметов Нурлан Серикович",
      organizationLabel: "Организация (ТОО / АО)",
      organizationPlaceholder: "ТОО «Астана-Монолит Строй»",
      positionLabel: "Должность",
      positionPlaceholder: "Инженер ПТО / Руководитель проекта / ГИП",
      binLabel: "БИН организации",
      cityLabel: "Населенный пункт (область, город, село)",
      submitLogin: "Войти в профиль",
      submitRegister: "Создать аккаунт и базу ПТО",
      submitting: "Подождите...",
      benefitsTitle: "Что доступно сразу после регистрации:",
      benefits: [
        "Личная база данных SQLite — все сохранённые акты и папки привязаны к вашему профилю",
        "Справочник участников и подписантов (ГИП, авторский надзор, технадзор, заказчик, подрядчик) с подстановкой в 1 клик",
        "Справочник ваших объектов строительства (с разрешением ГАСК и кадастровым номером)",
        "Реестр паспортов качества и сертификатов материалов (СТ РК / ГОСТ) + журнал действий ЭДО",
      ],
      continueAsGuest: "Продолжить без входа (демо-режим)",
    },
    profile: {
      guestTitle: "Войдите или зарегистрируйтесь для работы с личной базой данных",
      guestSubtitle:
        "После входа вы сможете хранить все документы в базе, управлять подписантами (ГИП, авторский и технический надзор), объектами строительства и сертификатами материалов.",
      guestCta: "Войти / Зарегистрироваться",
      logoutBtn: "Выйти",
      goToDrive: "Файловый менеджер",
      newActBtn: "+ Новый акт",
      statDocs: "Документов",
      statSigned: "Подписано",
      statSignatories: "Подписантов",
      statProjects: "Объектов",
      statCerts: "Сертификатов",
      tabDocs: "Мои документы",
      tabSignatories: "Участники и подписанты",
      tabProjects: "Объекты строительства",
      tabCerts: "Сертификаты материалов",
      tabAccount: "Профиль и журнал",
      docsSearchPlaceholder: "Поиск по номеру акта, работам или объекту...",
      docsEmpty: "У вас пока нет сохранённых документов. Создайте первый акт!",
      openA4: "Открыть A4",
      deleteConfirm: "Удалить эту запись?",
      signatoriesTitle: "Участники строительства и подписанты",
      signatoriesSubtitle:
        "Укажите, кто является ГИП, авторским надзором, техническим надзором, заказчиком или подрядчиком — и подставляйте их в любой акт за 1 клик.",
      addSignatoryBtn: "+ Добавить участника",
      editSignatoryTitle: "Редактирование участника",
      newSignatoryTitle: "Новый участник / подписант",
      allRoles: "Все роли",
      roleLabel: "Роль в проекте",
      fullNameLabel: "ФИО",
      positionLabel: "Должность",
      orgLabel: "Организация",
      binLabel: "БИН",
      attestationLabel: "Аттестат / лицензия",
      attestationPlaceholder: "Например: Аттестат эксперта ТН № 01482",
      orderInfoLabel: "Приказ / договор о назначении",
      orderInfoPlaceholder: "Приказ № 14-П от 12.01.2026",
      phoneLabel: "Телефон",
      emailLabel: "Email",
      isDefaultLabel: "Подставлять по умолчанию в новые документы для этой роли",
      defaultBadge: "По умолчанию",
      saveBtn: "Сохранить",
      cancelBtn: "Отмена",
      projectsTitle: "Объекты строительства",
      projectsSubtitle:
        "Сохраняйте реквизиты ваших строек (адрес, кадастровый номер, уведомление ГАСК), чтобы быстро выбирать их при создании актов.",
      addProjectBtn: "+ Добавить объект",
      projectNameLabel: "Наименование объекта",
      projectAddressLabel: "Адрес объекта",
      projectCityLabel: "Город",
      cadastralLabel: "Кадастровый номер",
      permitLabel: "Уведомление ГАСК / разрешение",
      customerOrgLabel: "Организация-заказчик",
      contractorOrgLabel: "Генподрядчик",
      projectStatusLabel: "Статус объекта",
      projectStatuses: {
        active: "В строительстве",
        completed: "Завершён",
        paused: "Приостановлен",
      },
      certsTitle: "Паспорта качества и сертификаты (СТ РК / ГОСТ)",
      certsSubtitle:
        "База проверенных материалов с номерами сертификатов для быстрой вставки в раздел «Примененные материалы» любого акта.",
      addCertBtn: "+ Добавить сертификат",
      materialNameLabel: "Наименование материала / изделия",
      standardCodeLabel: "Стандарт (СТ РК / ГОСТ)",
      certNumberLabel: "№ паспорта качества / сертификата",
      supplierLabel: "Поставщик / завод-изготовитель",
      validUntilLabel: "Действителен до",
      accountTitle: "Настройки профиля инженера",
      accountSaved: "Профиль успешно сохранён",
      auditTitle: "Журнал действий ЭДО (последние события)",
      auditEmpty: "Событий пока нет.",
    },
    constructorDb: {
      pickSignatoryPlaceholder: "— Выбрать подписанта из вашей базы —",
      saveSignatoryQuickBtn: "В базу",
      savedToDbBadge: "Сохранено в базу",
      myProjectsGroup: "Ваши объекты из базы данных",
      presetProjectsGroup: "Типовые объекты РК",
      insertCertLabel: "Вставить сертификат из вашей базы:",
      dbSyncBanner: "Синхронизировано с вашей базой данных",
      guestSyncBanner: "Гостевой режим (LocalStorage). Для сохранения в базу:",
      signInLink: "Войти / Регистрация",
    },
  },

  kz: {
    navProfile: "Профиль және база",
    navSignIn: "Кіру / Тіркелу",
    dbConnectedFooter: "Дерекқор: SQLite (профильде сақтау)",
    auth: {
      titleLogin: "ӨТБ жеке кабинетіне кіру",
      titleRegister: "aBRIGADA жүйесінде тіркелу",
      subtitle:
        "Барлық атқарушылық актілерді жеке дерекқорда сақтаңыз, қол қоюшылар тізімін (ЖБИ, авторлық және техникалық қадағалау) жүргізіңіз және ҚР құжаттарын жылдам рәсімдеңіз.",
      tabLogin: "Кіру",
      tabRegister: "Тіркелу",
      emailLabel: "Электрондық пошта (Email)",
      passwordLabel: "Құпиясөз",
      passwordHint: "Кемінде 6 таңба",
      fullNameLabel: "ТАӘ",
      fullNamePlaceholder: "Мысалы: Ахметов Нұрлан Серікұлы",
      organizationLabel: "Ұйым (ЖШС / АҚ)",
      organizationPlaceholder: "«Астана-Монолит Құрылыс» ЖШС",
      positionLabel: "Лауазымы",
      positionPlaceholder: "ӨТБ инженері / Жоба жетекшісі / ЖБИ",
      binLabel: "Ұйымның БСН",
      cityLabel: "Елді мекен (облыс, қала, ауыл)",
      submitLogin: "Профильге кіру",
      submitRegister: "Аккаунт және ӨТБ базасын құру",
      submitting: "Күте тұрыңыз...",
      benefitsTitle: "Тіркелгеннен кейін бірден қолжетімді мүмкіндіктер:",
      benefits: [
        "Жеке SQLite дерекқоры — барлық сақталған актілер мен қалталар профиліңізге бекітіледі",
        "Қатысушылар мен қол қоюшылар анықтамалығы (ЖБИ, авторлық қадағалау, техқадағалау, тапсырыс беруші, мердігер) 1 басу арқылы толтырумен",
        "Құрылыс нысандарының реестрі (МҚББ хабарламасы және кадастрлық нөмірмен)",
        "Материалдардың сапа паспорттары мен сертификаттар реестрі (ҚР СТ / МЕМСТ) + ЭҚА әрекеттер журналы",
      ],
      continueAsGuest: "Кірусіз жалғастыру (демо-режим)",
    },
    profile: {
      guestTitle: "Жеке дерекқормен жұмыс істеу үшін кіріңіз немесе тіркеліңіз",
      guestSubtitle:
        "Кіргеннен кейін барлық құжаттарды базада сақтап, қол қоюшыларды (ЖБИ, авторлық және техникалық қадағалау), құрылыс нысандарын және материал сертификаттарын басқара аласыз.",
      guestCta: "Кіру / Тіркелу",
      logoutBtn: "Шығу",
      goToDrive: "Файл менеджері",
      newActBtn: "+ Жаңа акт",
      statDocs: "Құжаттар",
      statSigned: "Қол қойылды",
      statSignatories: "Қол қоюшылар",
      statProjects: "Нысандар",
      statCerts: "Сертификаттар",
      tabDocs: "Менің құжаттарым",
      tabSignatories: "Қатысушылар мен қол қоюшылар",
      tabProjects: "Құрылыс нысандары",
      tabCerts: "Материал сертификаттары",
      tabAccount: "Профиль және журнал",
      docsSearchPlaceholder: "Акт нөмірі, жұмыстар немесе нысан бойынша іздеу...",
      docsEmpty: "Әзірге сақталған құжаттар жоқ. Алғашқы актіні құрыңыз!",
      openA4: "A4 ашу",
      deleteConfirm: "Бұл жазбаны жою керек пе?",
      signatoriesTitle: "Құрылысқа қатысушылар және қол қоюшылар",
      signatoriesSubtitle:
        "Кім ЖБИ, авторлық қадағалау, техникалық қадағалау, тапсырыс беруші немесе мердігер екенін көрсетіп, кез келген актіге 1 басу арқылы енгізіңіз.",
      addSignatoryBtn: "+ Қатысушы қосу",
      editSignatoryTitle: "Қатысушыны өңдеу",
      newSignatoryTitle: "Жаңа қатысушы / қол қоюшы",
      allRoles: "Барлық рөлдер",
      roleLabel: "Жобадағы рөлі",
      fullNameLabel: "ТАӘ",
      positionLabel: "Лауазымы",
      orgLabel: "Ұйым",
      binLabel: "БСН",
      attestationLabel: "Аттестат / лицензия",
      attestationPlaceholder: "Мысалы: ТҚ сарапшысы аттестаты № 01482",
      orderInfoLabel: "Тағайындау туралы бұйрық / шарт",
      orderInfoPlaceholder: "12.01.2026 ж. № 14-Б бұйрық",
      phoneLabel: "Телефон",
      emailLabel: "Email",
      isDefaultLabel: "Жаңа құжаттарда осы рөл үшін әдепкі бойынша қою",
      defaultBadge: "Әдепкі",
      saveBtn: "Сақтау",
      cancelBtn: "Бас тарту",
      projectsTitle: "Құрылыс нысандары",
      projectsSubtitle:
        "Акт құру кезінде жылдам таңдау үшін нысан деректемелерін (мекенжай, кадастрлық нөмір, МҚББ рұқсаты) сақтаңыз.",
      addProjectBtn: "+ Нысан қосу",
      projectNameLabel: "Нысан атауы",
      projectAddressLabel: "Нысан мекенжайы",
      projectCityLabel: "Қала",
      cadastralLabel: "Кадастрлық нөмір",
      permitLabel: "МҚББ хабарламасы / рұқсат",
      customerOrgLabel: "Тапсырыс беруші ұйым",
      contractorOrgLabel: "Бас мердігер",
      projectStatusLabel: "Нысан мәртебесі",
      projectStatuses: {
        active: "Құрылыс үстінде",
        completed: "Аяқталған",
        paused: "Тоқтатылған",
      },
      certsTitle: "Сапа паспорттары мен сертификаттар (ҚР СТ / МЕМСТ)",
      certsSubtitle:
        "Кез келген актінің «Қолданылған материалдар» бөліміне жылдам қосуға арналған тексерілген материалдар базасы.",
      addCertBtn: "+ Сертификат қосу",
      materialNameLabel: "Материал / бұйым атауы",
      standardCodeLabel: "Стандарт (ҚР СТ / МЕМСТ)",
      certNumberLabel: "Сапа паспорты / сертификат №",
      supplierLabel: "Жеткізуші / өндіруші зауыт",
      validUntilLabel: "Жарамдылық мерзімі",
      accountTitle: "Инженер профилінің баптаулары",
      accountSaved: "Профиль сәтті сақталды",
      auditTitle: "ЭҚА әрекеттер журналы (соңғы оқиғалар)",
      auditEmpty: "Әзірге оқиғалар жоқ.",
    },
    constructorDb: {
      pickSignatoryPlaceholder: "— Базадан қол қоюшыны таңдау —",
      saveSignatoryQuickBtn: "Базаға",
      savedToDbBadge: "Базаға сақталды",
      myProjectsGroup: "Сіздің дерекқордағы нысандарыңыз",
      presetProjectsGroup: "ҚР үлгілік нысандары",
      insertCertLabel: "Базадан сертификат қосу:",
      dbSyncBanner: "Жеке дерекқорыңызбен синхрондалған",
      guestSyncBanner: "Қонақ режимі (LocalStorage). Базада сақтау үшін:",
      signInLink: "Кіру / Тіркелу",
    },
  },

  en: {
    navProfile: "Profile & DB",
    navSignIn: "Sign In / Register",
    dbConnectedFooter: "Database: SQLite (saved to account)",
    auth: {
      titleLogin: "Sign in to your PTO Account",
      titleRegister: "Create your aBRIGADA Account",
      subtitle:
        "Store all as-built acts in your personal database, manage signatories (GIP, Author's & Technical Supervision), and speed up Kazakhstan construction documentation.",
      tabLogin: "Sign In",
      tabRegister: "Register",
      emailLabel: "Email Address",
      passwordLabel: "Password",
      passwordHint: "At least 6 characters",
      fullNameLabel: "Full Name",
      fullNamePlaceholder: "e.g. Nurlan Akhmetov",
      organizationLabel: "Organization (LLP / JSC)",
      organizationPlaceholder: "Astana-Monolit Stroy LLP",
      positionLabel: "Job Title",
      positionPlaceholder: "PTO Engineer / Project Manager / GIP",
      binLabel: "Company BIN",
      cityLabel: "Locality (region, city, village)",
      submitLogin: "Sign In",
      submitRegister: "Create Account & PTO Database",
      submitting: "Please wait...",
      benefitsTitle: "Included immediately after registration:",
      benefits: [
        "Personal SQLite database — all saved documents and folders stay linked to your profile",
        "Participants & Signatories directory (GIP, Author's Supervision, Technical Supervision, Client, Contractor) with 1-click autofill",
        "Construction Sites registry (with GASK permit & cadastral numbers)",
        "Material Quality Passports & Certificates registry (ST RK / GOST) + EDM Audit Log",
      ],
      continueAsGuest: "Continue as guest (demo mode)",
    },
    profile: {
      guestTitle: "Sign in or register to unlock your personal database",
      guestSubtitle:
        "Save all your acts in SQLite, manage project participants & signatories (GIP, Author's/Technical Supervision), construction sites, and material certificates.",
      guestCta: "Sign In / Register",
      logoutBtn: "Sign Out",
      goToDrive: "File Manager",
      newActBtn: "+ New Act",
      statDocs: "Documents",
      statSigned: "Signed",
      statSignatories: "Signatories",
      statProjects: "Projects",
      statCerts: "Certificates",
      tabDocs: "My Documents",
      tabSignatories: "Participants & Signatories",
      tabProjects: "Construction Sites",
      tabCerts: "Material Certificates",
      tabAccount: "Account & Audit Log",
      docsSearchPlaceholder: "Search by act number, works, or site...",
      docsEmpty: "No saved documents yet. Create your first act!",
      openA4: "Open A4",
      deleteConfirm: "Delete this record?",
      signatoriesTitle: "Project Participants & Signatories",
      signatoriesSubtitle:
        "Specify who is GIP, Author's Supervision, Technical Supervision, Client, or Contractor — and autofill them into any act in 1 click.",
      addSignatoryBtn: "+ Add Participant",
      editSignatoryTitle: "Edit Participant",
      newSignatoryTitle: "New Participant / Signatory",
      allRoles: "All Roles",
      roleLabel: "Project Role",
      fullNameLabel: "Full Name",
      positionLabel: "Position",
      orgLabel: "Organization",
      binLabel: "BIN",
      attestationLabel: "Attestation / License No.",
      attestationPlaceholder: "e.g. Tech Supervision Expert Cert #01482",
      orderInfoLabel: "Appointment Order / Contract",
      orderInfoPlaceholder: "Order #14-P dated 12.01.2026",
      phoneLabel: "Phone",
      emailLabel: "Email",
      isDefaultLabel: "Auto-fill by default in new acts for this role",
      defaultBadge: "Default",
      saveBtn: "Save",
      cancelBtn: "Cancel",
      projectsTitle: "Construction Projects",
      projectsSubtitle:
        "Save your construction site details (address, cadastral number, GASK permit) for 1-click selection in new acts.",
      addProjectBtn: "+ Add Site",
      projectNameLabel: "Project Name",
      projectAddressLabel: "Site Address",
      projectCityLabel: "City",
      cadastralLabel: "Cadastral Number",
      permitLabel: "GASK Notification / Permit",
      customerOrgLabel: "Client Organization",
      contractorOrgLabel: "General Contractor",
      projectStatusLabel: "Project Status",
      projectStatuses: {
        active: "Active",
        completed: "Completed",
        paused: "Paused",
      },
      certsTitle: "Material Quality Passports & Certificates (ST RK / GOST)",
      certsSubtitle:
        "Reusable database of verified materials and certificates for 1-click insertion into Section 2 of any act.",
      addCertBtn: "+ Add Certificate",
      materialNameLabel: "Material / Product Name",
      standardCodeLabel: "Standard (ST RK / GOST)",
      certNumberLabel: "Quality Passport / Certificate No.",
      supplierLabel: "Supplier / Manufacturer",
      validUntilLabel: "Valid Until",
      accountTitle: "Engineer Account Settings",
      accountSaved: "Profile saved successfully",
      auditTitle: "EDM Activity Audit Log (recent events)",
      auditEmpty: "No events recorded yet.",
    },
    constructorDb: {
      pickSignatoryPlaceholder: "— Select signatory from your database —",
      saveSignatoryQuickBtn: "Save to DB",
      savedToDbBadge: "Saved to DB",
      myProjectsGroup: "Your Projects from Database",
      presetProjectsGroup: "Standard RK Presets",
      insertCertLabel: "Insert certificate from your database:",
      dbSyncBanner: "Synced with your SQLite database",
      guestSyncBanner: "Guest mode (LocalStorage). To save to database:",
      signInLink: "Sign In / Register",
    },
  },
};
