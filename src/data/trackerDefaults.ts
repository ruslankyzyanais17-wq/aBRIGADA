import {
  ConstructionStageId,
  ConstructionTask,
  TrackerColumnId,
} from "@/types/document";

export interface StageDefinition {
  id: ConstructionStageId;
  order: number;
  label: string;
  shortLabel: string;
  description: string;
}

export const CONSTRUCTION_STAGES: StageDefinition[] = [
  {
    id: "geodesy",
    order: 1,
    label: "1. Геодезия и котлован",
    shortLabel: "Геодезия",
    description: "Вынос главных осей, разбивочная основа, разработка котлована",
  },
  {
    id: "foundation",
    order: 2,
    label: "2. Фундамент и гидроизоляция",
    shortLabel: "Фундамент",
    description: "Подбетонка, армирование, фундаментная плита, гидроизоляция",
  },
  {
    id: "frame",
    order: 3,
    label: "3. Монолитный каркас",
    shortLabel: "Каркас",
    description: "Колонны, пилоны, диафрагмы жесткости, плиты перекрытия",
  },
  {
    id: "envelope",
    order: 4,
    label: "4. Кладка, фасад и кровля",
    shortLabel: "Кладка / Кровля",
    description: "Наружные стены, перегородки, утепление фасада и кровля",
  },
  {
    id: "mep",
    order: 5,
    label: "5. Инженерные сети (ЭОМ, ОВ, ВК)",
    shortLabel: "Инженерка",
    description: "Электроснабжение, отопление, водопровод, вентиляция",
  },
  {
    id: "finishing",
    order: 6,
    label: "6. Отделка и сдача ГАСК",
    shortLabel: "Отделка и сдача",
    description: "Стяжки, отделочные работы, благоустройство и приемка объекта",
  },
];

export interface TrackerColumnDef {
  id: TrackerColumnId;
  title: string;
  subtitle: string;
  accentClass: string;
  badgeClass: string;
  headerDotClass: string;
}

export const TRACKER_COLUMNS: TrackerColumnDef[] = [
  {
    id: "planned",
    title: "Запланировано",
    subtitle: "Ожидает старта",
    accentClass: "border-t-slate-400",
    badgeClass: "bg-slate-100 text-slate-700",
    headerDotClass: "bg-slate-400",
  },
  {
    id: "in_progress",
    title: "В работе",
    subtitle: "Ведутся СМР сейчас",
    accentClass: "border-t-sky-600",
    badgeClass: "bg-sky-50 text-sky-800",
    headerDotClass: "bg-sky-500",
  },
  {
    id: "blocked",
    title: "Остановлено / Блокер",
    subtitle: "Где процесс остановился",
    accentClass: "border-t-red-600",
    badgeClass: "bg-red-50 text-red-700",
    headerDotClass: "bg-red-500",
  },
  {
    id: "review",
    title: "На проверке (Технадзор)",
    subtitle: "Приемка и подписание актов",
    accentClass: "border-t-amber-500",
    badgeClass: "bg-amber-50 text-amber-800",
    headerDotClass: "bg-amber-500",
  },
  {
    id: "done",
    title: "Выполнено",
    subtitle: "Принято на 100%",
    accentClass: "border-t-emerald-600",
    badgeClass: "bg-emerald-50 text-emerald-800",
    headerDotClass: "bg-emerald-500",
  },
];

export const DEFAULT_TRACKER_PROJECT_KEY = "nomad-residence-block-a";

export const INITIAL_TRACKER_TASKS: ConstructionTask[] = [
  {
    id: "task-nomad-01",
    projectKey: DEFAULT_TRACKER_PROJECT_KEY,
    projectName: "ЖК «Nomad Residence», Блок А (16 этажей)",
    title: "Геодезическая разбивка главных осей и разработка котлована",
    description:
      "Вынесены главные оси А–Д / 1–8, закреплён исходный репер, выполнена разработка и зачистка дна котлована.",
    stage: "geodesy",
    status: "done",
    progress: 100,
    priority: "high",
    assignee: "Искаков Д.К. (Геодезист)",
    dueDate: "2026-12-02",
    blockerReason: "",
    linkedTemplateId: "geodesy",
    checklist: [
      { id: "c1", text: "Вынос главных осей здания в натуру", done: true },
      { id: "c2", text: "Закрепление высотного репера", done: true },
      { id: "c3", text: "Подписание Акта ГРО с технадзором", done: true },
    ],
    createdAt: "2026-12-01T08:00:00.000Z",
    updatedAt: "2026-12-02T16:00:00.000Z",
  },
  {
    id: "task-nomad-02",
    projectKey: DEFAULT_TRACKER_PROJECT_KEY,
    projectName: "ЖК «Nomad Residence», Блок А (16 этажей)",
    title: "Устройство монолитной фундаментной плиты В25 и гидроизоляции",
    description:
      "Выполнена бетонная подготовка В7,5, армирование А500С, бетонирование фундаментной плиты и двухслойная оклеечная гидроизоляция.",
    stage: "foundation",
    status: "done",
    progress: 100,
    priority: "critical",
    assignee: "Ахметов Н.С. (Нач. участка)",
    dueDate: "2026-12-10",
    blockerReason: "",
    linkedTemplateId: "aosr",
    checklist: [
      { id: "c1", text: "Подбетонка и уплотнение щебня (Kупл ≥ 0,95)", done: true },
      { id: "c2", text: "Приемка арматурного каркаса (АОСР)", done: true },
      { id: "c3", text: "Бетонирование БСТ В25 F150 W6", done: true },
      { id: "c4", text: "Гидроизоляция Техноэласт ЭПП в 2 слоя", done: true },
    ],
    createdAt: "2026-12-03T08:00:00.000Z",
    updatedAt: "2026-12-10T17:30:00.000Z",
  },
  {
    id: "task-nomad-03",
    projectKey: DEFAULT_TRACKER_PROJECT_KEY,
    projectName: "ЖК «Nomad Residence», Блок А (16 этажей)",
    title: "Бетонирование железобетонных колонн и пилонов 3-го этажа",
    description:
      "Сборка арматурных каркасов колонн 500×500 и пилонов 300×1200 мм, установка щитовой опалубки, укладка бетона В30.",
    stage: "frame",
    status: "in_progress",
    progress: 68,
    priority: "high",
    assignee: "Ахметов Н.С. (Монолитная бригада №2)",
    dueDate: "2026-12-22",
    blockerReason: "",
    linkedTemplateId: "structures",
    checklist: [
      { id: "c1", text: "Вынос осей колонн и пилонов на отм. +6.600", done: true },
      { id: "c2", text: "Вязка каркасов колонн в осях А–В", done: true },
      { id: "c3", text: "Установка опалубки и проверка вертикальности", done: true },
      { id: "c4", text: "Укладка бетона В30 по захваткам 1–2", done: false },
    ],
    createdAt: "2026-12-12T08:00:00.000Z",
    updatedAt: "2026-12-18T10:15:00.000Z",
  },
  {
    id: "task-nomad-04",
    projectKey: DEFAULT_TRACKER_PROJECT_KEY,
    projectName: "ЖК «Nomad Residence», Блок А (16 этажей)",
    title: "Распалубка и загружение плиты перекрытия отм. +6.600",
    description:
      "Демонтаж телескопических стоек и начало складирования арматуры для 4-го этажа.",
    stage: "frame",
    status: "blocked",
    progress: 45,
    priority: "critical",
    assignee: "Искаков Д.К. (Технадзор / Лаборатория)",
    dueDate: "2026-12-19",
    blockerReason:
      "Остановлено технадзором: ожидается протокол лабораторных испытаний контрольных кубов бетона (7 суток, набор прочности ≥ 70%) и подпись авторского надзора в АППОК.",
    linkedTemplateId: "structures",
    checklist: [
      { id: "c1", text: "Отбор контрольных кубов бетона на объекте", done: true },
      { id: "c2", text: "Получить протокол прочности ≥ 70% из лаборатории", done: false },
      { id: "c3", text: "Подписать АППОК с технадзором и ГИП", done: false },
    ],
    createdAt: "2026-12-14T08:00:00.000Z",
    updatedAt: "2026-12-18T12:00:00.000Z",
  },
  {
    id: "task-nomad-05",
    projectKey: DEFAULT_TRACKER_PROJECT_KEY,
    projectName: "ЖК «Nomad Residence», Блок А (16 этажей)",
    title: "Кладка наружных стен из газоблока D500 (1–2 этажи)",
    description:
      "Кладка стеновых блоков с порядовой анкеровкой и армированием сеткой, подготовка АОСР на скрытое армирование.",
    stage: "envelope",
    status: "review",
    progress: 90,
    priority: "medium",
    assignee: "Сериков Т.А. (Подрядчик каменных работ)",
    dueDate: "2026-12-20",
    blockerReason: "",
    linkedTemplateId: "aosr",
    checklist: [
      { id: "c1", text: "Кладка стен 1-го этажа с армированием", done: true },
      { id: "c2", text: "Кладка стен 2-го этажа и монтаж перемычек", done: true },
      { id: "c3", text: "Подписание АОСР и АВР у технадзора", done: false },
    ],
    createdAt: "2026-12-13T08:00:00.000Z",
    updatedAt: "2026-12-18T09:00:00.000Z",
  },
  {
    id: "task-nomad-06",
    projectKey: DEFAULT_TRACKER_PROJECT_KEY,
    projectName: "ЖК «Nomad Residence», Блок А (16 этажей)",
    title: "Скрытая прокладка кабельных линий 0,4 кВ и контура заземления (подвал)",
    description:
      "Монтаж силовых кабелей ВВГнг(А)-LS в ПВХ-трубах и замеры сопротивления изоляции.",
    stage: "mep",
    status: "in_progress",
    progress: 40,
    priority: "medium",
    assignee: "ТОО «ЭнергоМонтаж РК»",
    dueDate: "2026-12-26",
    blockerReason: "",
    linkedTemplateId: "aosr",
    checklist: [
      { id: "c1", text: "Штробление и прокладка негорючих гофротруб", done: true },
      { id: "c2", text: "Затяжка силовых линий и маркировка", done: false },
      { id: "c3", text: "Протокол электролаборатории (> 50 МОм)", done: false },
    ],
    createdAt: "2026-12-15T08:00:00.000Z",
    updatedAt: "2026-12-18T11:30:00.000Z",
  },
  {
    id: "task-nomad-07",
    projectKey: DEFAULT_TRACKER_PROJECT_KEY,
    projectName: "ЖК «Nomad Residence», Блок А (16 этажей)",
    title: "Устройство полусухой стяжки полов и штукатурка МОП (1–3 этажи)",
    description:
      "Запланировано после завершения скрытых трасс ЭОМ и гидравлических испытаний отопления.",
    stage: "finishing",
    status: "planned",
    progress: 0,
    priority: "low",
    assignee: "ТОО «Отделка-Сервис»",
    dueDate: "2027-01-15",
    blockerReason: "",
    linkedTemplateId: "avr",
    checklist: [
      { id: "c1", text: "Вынос отметок чистого пола +1,000", done: false },
      { id: "c2", text: "Укладка звукоизоляции и демпферной ленты", done: false },
      { id: "c3", text: "Устройство полусухой стяжки 70 мм", done: false },
    ],
    createdAt: "2026-12-16T08:00:00.000Z",
    updatedAt: "2026-12-16T08:00:00.000Z",
  },
  {
    id: "task-alatau-01",
    projectKey: "alatau-tower-2",
    projectName: "Бизнес-центр «Alatau Tower», корпус 2",
    title: "Армирование и бетонирование колонн 3-го этажа (сейсмика 9 баллов)",
    description:
      "Усиленное поперечное армирование приопорных зон по СН РК 2.03-30-2017, бетон В35.",
    stage: "frame",
    status: "in_progress",
    progress: 75,
    priority: "critical",
    assignee: "Нурпеисов Б.М. (Прораб)",
    dueDate: "2026-12-21",
    blockerReason: "",
    linkedTemplateId: "structures",
    checklist: [
      { id: "c1", text: "Проверка шага хомутов 100 мм в сейсмозонах", done: true },
      { id: "c2", text: "Бетонирование колонн В35", done: true },
      { id: "c3", text: "Ультразвуковой контроль прочности", done: false },
    ],
    createdAt: "2026-12-12T08:00:00.000Z",
    updatedAt: "2026-12-18T08:00:00.000Z",
  },
  {
    id: "task-alatau-02",
    projectKey: "alatau-tower-2",
    projectName: "Бизнес-центр «Alatau Tower», корпус 2",
    title: "Монтаж вентилируемого фасада и испытание анкеров на вырыв",
    description:
      "Подготовка к навеске кронштейнов и минераловатной теплоизоляции.",
    stage: "envelope",
    status: "blocked",
    progress: 20,
    priority: "high",
    assignee: "ТОО «Almaty Facade Group»",
    dueDate: "2026-12-28",
    blockerReason:
      "Остановлено: задержка поставки сертифицированных фасадных анкеров (ожидается партия с сертификатом СТ РК).",
    linkedTemplateId: "aosr",
    checklist: [
      { id: "c1", text: "Геодезическая съемка плоскости фасада", done: true },
      { id: "c2", text: "Поставка анкеров и испытания на вырыв", done: false },
    ],
    createdAt: "2026-12-14T08:00:00.000Z",
    updatedAt: "2026-12-18T11:00:00.000Z",
  },
];
