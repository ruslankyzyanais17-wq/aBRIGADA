"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  FileCheck2,
  FileSpreadsheet,
  HardHat,
  Layers,
  Menu,
  Minus,
  Play,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import {
  SaasCompanyAccount,
  loadSaasCompany,
  loginDemoCompany,
} from "@/lib/pto/companyStore";

type LandingLang = "ru" | "kz";

const STEPS_RU = [
  {
    num: "01",
    title: "Загрузка смет (SANA Excel/PDF) и альбомов РП любых марок",
    desc: "Загрузите локальную смету и рабочий проект по любым маркам — АС, КЖ, КМ, КМД, ОВ, ВК, ЭОМ. Система сама разложит дерево по разделам, подразделам и позициям с табличными цифрами в тенге.",
    tag: "Смета + Рабочий проект",
  },
  {
    num: "02",
    title: "Автопривязка графических схем к подразделам",
    desc: "Из PDF-альбома извлекаются оригинальные страницы чертежей: планы, разрезы, сечения и аксонометрии. Текстовые спецификации отфильтровываются, а нужные листы привязываются к подразделам в 1 клик.",
    tag: "Оригинальные листы PDF",
  },
  {
    num: "03",
    title: "Внесение факта, накладных и сертификатов бухгалтерией",
    desc: "Бухгалтер привязывает накладные, фактические объёмы, цены, сертификаты качества СТ РК и субподрядчиков к конкретным подразделам сметы.",
    tag: "Бухгалтерия и паспорта",
  },
  {
    num: "04",
    title: "Генерация PDF-пакета АСР в 1 клик",
    desc: "Отметьте выполненные позиции галочками — платформа мгновенно соберёт единый PDF на печать: бланк АСР РК с реквизитами 4 сторон + оригинальные схемы РП + сертификаты качества.",
    tag: "Единый пакет А4",
  },
  {
    num: "05",
    title: "Сводный АВР (Форма 2 / Приложение 3-1) с накрутками РК",
    desc: "Объединяйте закрытые подразделы из одного или нескольких разделов (АС + ОВ + ВК) в готовый Excel или PDF с авторасчётом ОПЗ, сметной прибыли, непредвиденных, Кпер, К и НДС 16%.",
    tag: "Форма 2 • Excel / PDF",
  },
  {
    num: "06",
    title: "Онлайн-контроль переплат и приёмка материалов на объекте",
    desc: "Руководитель сразу видит перерасход в тенге, а прораб на стройке принимает материалы по заявке с телефона и прикрепляет фото накладной с камеры с автоматической фиксацией недостач.",
    tag: "Контроль в реальном времени",
  },
];

const STEPS_KZ = [
  {
    num: "01",
    title: "Сметаларды (SANA Excel/PDF) және кез келген ЖЖ альбомдарын жүктеу",
    desc: "АС, КЖ, КМ, ОВ, ВК, ЭОМ бөлімдері бойынша смета мен жобаны жүктеңіз. Жүйе барлық позициялар мен теңгедегі сомаларды автоматты түрде бөледі.",
    tag: "Смета + Жұмыс жобасы",
  },
  {
    num: "02",
    title: "Графикалық сызбаларды бөлімшелерге бекіту",
    desc: "PDF альбомынан жоспарлар, қималар мен схемалардың түпнұсқа беттері алынады, ал мәтіндік спецификациялар сүзіледі.",
    tag: "PDF түпнұсқа беттері",
  },
  {
    num: "03",
    title: "Бухгалтерияның факт, жүкқұжат және сертификаттарды енгізуі",
    desc: "Бухгалтер нақты көлемдерді, бағаларды, сапа сертификаттарын және қосалқы мердігерлерді бөлімшеге тіркейді.",
    tag: "Бухгалтерия және паспорттар",
  },
  {
    num: "04",
    title: "1 басу арқылы АСР PDF-пакетін қалыптастыру",
    desc: "Орындалған жұмыстарды белгілеңіз — жүйе 4 тараптың деректемелерімен дайын АСР бланкін, ЖЖ сызбаларын және сертификаттарды біріктіреді.",
    tag: "Бірыңғай А4 пакет",
  },
  {
    num: "05",
    title: "Жиынтық АВР (Форма 2 / Қосымша 3-1) ҚР есебімен",
    desc: "Бір немесе бірнеше бөлім бойынша жабылған жұмыстарды ҚҚС 16% және коэффициенттермен Excel/PDF форматына шығарыңыз.",
    tag: "Форма 2 • Excel / PDF",
  },
  {
    num: "06",
    title: "Артық төлемді онлайн бақылау және нысанда материал қабылдау",
    desc: "Басшы артық шығынды бірден көреді, ал прораб телефон камерасымен жүкқұжатты суретке түсіріп, жетіспеушілікті тіркейді.",
    tag: "Нақты уақыттағы бақылау",
  },
];

const AI_TASKS = [
  {
    id: "overpay",
    ruTitle: "Найти переплаты по объекту",
    kzTitle: "Нысан бойынша артық төлемдерді табу",
    ruDesc: "Сравнит смету с фактом бухгалтерии и покажет все отклонения в ₸",
    kzDesc: "Смета мен нақты шығынды салыстырып, айырмашылықты ₸ көрсетеді",
  },
  {
    id: "project",
    ruTitle: "Сверить факт с проектом",
    kzTitle: "Фактіні жобамен салыстыру",
    ruDesc: "Найдёт недорасход материалов и позиции без закрытых актов АСР",
    kzDesc: "Материал жетіспеушілігін және АСР жабылмаған жұмыстарды анықтайды",
  },
  {
    id: "director",
    ruTitle: "Собрать отчёт руководителю",
    kzTitle: "Басшыға есеп дайындау",
    ruDesc: "Сформирует сводную таблицу по разделам АС, ОВ, ВК за период",
    kzDesc: "АС, ОВ, ВК бөлімдері бойынша жиынтық кесте құрастырады",
  },
  {
    id: "shortage",
    ruTitle: "Проверить недостачи",
    kzTitle: "Жетіспеушіліктерді тексеру",
    ruDesc: "Покажет расхождения между отправкой снабженца и приёмкой прораба",
    kzDesc: "Жабдықтау мен прораб қабылдауы арасындағы айырманы көрсетеді",
  },
];

const COMPARISON_ROWS = [
  {
    ru: "Активные строительные объекты",
    kz: "Белсенді құрылыс нысандары",
    start: "До 2",
    business: "Безлимит",
  },
  {
    ru: "Сотрудники компании",
    kz: "Компания қызметкерлері",
    start: "До 5",
    business: "Безлимит",
  },
  {
    ru: "Загрузка смет (SANA Excel/PDF) и любых разделов РП",
    kz: "Сметаларды (SANA) және кез келген ЖЖ бөлімдерін жүктеу",
    start: true,
    business: true,
  },
  {
    ru: "Генерация АСР (с чертежами и сертификатами) и АВР (Форма 2)",
    kz: "АСР (сызбалар мен сертификаттар) және АВР (Форма 2) құру",
    start: true,
    business: true,
  },
  {
    ru: "Веб-версия для офиса и мобильное приложение для стройки",
    kz: "Кеңсеге арналған веб-нұсқа және мобильді қосымша",
    start: true,
    business: true,
  },
  {
    ru: "Базовый контроль «План vs Факт» по смете",
    kz: "Смета бойынша базалық «Жоспар vs Факт» бақылауы",
    start: true,
    business: true,
  },
  {
    ru: "Онлайн-аналитика переплат и недорасхода с красной подсветкой",
    kz: "Артық төлем мен кем шығынды онлайн талдау",
    start: false,
    business: true,
  },
  {
    ru: "ИИ-помощник и конструктор отчётов для руководителя",
    kz: "ЖИ-көмекші және басшыға арналған есеп конструкторы",
    start: false,
    business: true,
  },
  {
    ru: "Модуль «Снабжение и приёмка» с фото накладной и контролем недостач",
    kz: "«Жабдықтау және қабылдау» модулі (фото және жетіспеушілік бақылауы)",
    start: false,
    business: true,
  },
];

export function SaasLandingPage() {
  const router = useRouter();
  const [lang, setLang] = useState<LandingLang>("ru");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [selectedAiTask, setSelectedAiTask] = useState("overpay");
  const [uploadedPreviewFile, setUploadedPreviewFile] = useState<string | null>(
    null
  );
  const [existingCompany, setExistingCompany] =
    useState<SaasCompanyAccount | null>(null);

  useEffect(() => {
    setExistingCompany(loadSaasCompany());
  }, []);

  const steps = lang === "kz" ? STEPS_KZ : STEPS_RU;
  const activeStep = steps[activeStepIdx] ?? steps[0];

  const handleOpenDemo = () => {
    loginDemoCompany();
    router.push("/pto");
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col antialiased selection:bg-blue-600 selection:text-white">
      {/* ==================== 1. THIN TOP ANNOUNCEMENT STRIP ==================== */}
      <div className="bg-slate-50 border-b border-slate-200 px-4 py-2 text-center text-xs text-slate-600">
        <span>
          {lang === "kz"
            ? "Прорабтар мен басшыларға арналған мобильді қосымша қолжетімді — "
            : "Доступно мобильное приложение для прорабов и руководителей — "}
        </span>
        <a
          href="#highlights"
          className="font-semibold text-blue-600 hover:text-blue-700 underline underline-offset-2"
        >
          {lang === "kz" ? "Толығырақ" : "Подробнее"}
        </a>
      </div>

      {/* ==================== 2. CLEAN SINGLE-ROW HEADER ==================== */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
              <HardHat className="w-4 h-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900">
              aBRIGADA
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#how-it-works" className="hover:text-slate-900">
              {lang === "kz" ? "Мүмкіндіктер" : "Возможности"}
            </a>
            <a href="#ai-assistant" className="hover:text-slate-900">
              {lang === "kz" ? "ЖИ-көмекші" : "ИИ-помощник"}
            </a>
            <a href="#pricing" className="hover:text-slate-900">
              {lang === "kz" ? "Тарифтер" : "Тарифы"}
            </a>
          </nav>

          <div className="hidden sm:flex items-center gap-2.5">
            {/* Language Toggle РУС | ҚАЗ */}
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setLang("ru")}
                className={`px-2 py-1 rounded-md transition-colors ${
                  lang === "ru"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                РУС
              </button>
              <button
                type="button"
                onClick={() => setLang("kz")}
                className={`px-2 py-1 rounded-md transition-colors ${
                  lang === "kz"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                ҚАЗ
              </button>
            </div>

            {existingCompany ? (
              <Link
                href="/pto"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
              >
                <span>{lang === "kz" ? "Кабинетке кіру" : "Открыть кабинет"}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/register?mode=login"
                  className="px-3.5 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-50 transition-colors"
                >
                  {lang === "kz" ? "Кіру" : "Войти"}
                </Link>
                <Link
                  href="/register"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
                >
                  {lang === "kz" ? "Тегін көру" : "Попробовать бесплатно"}
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Меню"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Язык / Тіл</span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setLang("ru")}
                  className={`px-2.5 py-1 rounded-md ${
                    lang === "ru" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                  }`}
                >
                  РУС
                </button>
                <button
                  type="button"
                  onClick={() => setLang("kz")}
                  className={`px-2.5 py-1 rounded-md ${
                    lang === "kz" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                  }`}
                >
                  ҚАЗ
                </button>
              </div>
            </div>
            <div className="space-y-1 text-sm font-medium text-slate-700">
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg hover:bg-slate-50"
              >
                {lang === "kz" ? "Мүмкіндіктер" : "Возможности"}
              </a>
              <a
                href="#ai-assistant"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg hover:bg-slate-50"
              >
                {lang === "kz" ? "ЖИ-көмекші" : "ИИ-помощник"}
              </a>
              <a
                href="#pricing"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg hover:bg-slate-50"
              >
                {lang === "kz" ? "Тарифтер" : "Тарифы"}
              </a>
            </div>
            <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
              <Link
                href="/register?mode=login"
                onClick={() => setMobileMenuOpen(false)}
                className="text-center px-3 py-2.5 rounded-lg border border-slate-200 text-sm font-semibold text-slate-900"
              >
                {lang === "kz" ? "Кіру" : "Войти"}
              </Link>
              <Link
                href="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="text-center px-3 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold"
              >
                {lang === "kz" ? "Тегін көру" : "Попробовать"}
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* ==================== 3. AIRY HERO SECTION ==================== */}
        <section className="pt-14 pb-20 sm:pt-20 sm:pb-24 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-xs font-medium text-slate-600">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                <span>
                  {lang === "kz"
                    ? "ҚР стандарттары • SANA сметалары • Теңге ₸"
                    : "Стандарты РК • Выгрузки SANA • Валюта ₸"}
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12]">
                {lang === "kz"
                  ? "Құрылыстағы ӨТБ, АСР және артық төлемді бақылау — бір терезеде"
                  : "ПТО, АСР и контроль переплат на стройке — в одном окне"}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                {lang === "kz"
                  ? "SANA сметалары мен жұмыс жобасын жүктеңіз. Орындалған көлемдерді телефоннан белгілеп, дайын АСР, АВР және артық шығын талдауын 1 минутта алыңыз."
                  : "Загружайте сметы SANA и рабочие проекты РП. Закрывайте объёмы с телефона и получайте готовые АСР, сводные АВР и контроль переплат без таблиц и звонков."}
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-xs transition-colors"
                >
                  <span>
                    {lang === "kz"
                      ? "3 күн тегін сынап көру"
                      : "Попробовать 3 дня бесплатно"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <a
                  href="#pricing"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-900 text-sm font-semibold transition-colors"
                >
                  <span>{lang === "kz" ? "Тарифтерді көру" : "Смотреть тарифы"}</span>
                </a>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleOpenDemo}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  <Play className="w-3.5 h-3.5 fill-blue-600" />
                  <span>
                    {lang === "kz"
                      ? "Демо-аккаунтқа кіру (АС, ОВ, ВК бөлімдерімен)"
                      : "Войти в демо-аккаунт с готовым объектом (АС, ОВ, ВК)"}
                  </span>
                </button>
              </div>
            </div>

            {/* Clean Armeta Mockup: Web + Smartphone */}
            <div className="lg:col-span-6 relative">
              <div className="relative mx-auto max-w-xl">
                {/* Desktop Clean Frame */}
                <div className="rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5 overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                    </div>
                    <span className="text-slate-500 font-medium">
                      Смета и АСР • Раздел АС
                    </span>
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold">
                      Бизнес
                    </span>
                  </div>

                  <div className="p-4 sm:p-5 space-y-3 bg-white">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900">
                        ФЛ-2000 • Монолитный фундамент
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium">
                        Схемы РП (2)
                      </span>
                    </div>

                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
                      <div className="px-3 py-2.5 flex items-center justify-between gap-2 bg-emerald-50/35">
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate">
                            Бетон В25 W6 F150
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            51,25 м³ • 2 485 625 ₸
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10.5px] font-semibold shrink-0">
                          ОК • АСР
                        </span>
                      </div>

                      <div className="px-3 py-2.5 flex items-center justify-between gap-2 bg-red-50/35">
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                            Арматура А240 Ø10
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            План 0,52 т → Факт 0,62 т
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10.5px] font-bold tabular-nums shrink-0">
                          +48 500 ₸
                        </span>
                      </div>

                      <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate">
                            Обмазочная гидроизоляция
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            219,58 м² • 329 370 ₸
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10.5px] font-semibold shrink-0">
                          ОК
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                        <div className="text-[10px] text-slate-500">Бюджет</div>
                        <div className="text-xs font-bold text-slate-900 tabular-nums mt-0.5">
                          18 450 000 ₸
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                        <div className="text-[10px] text-slate-500">Факт</div>
                        <div className="text-xs font-bold text-slate-900 tabular-nums mt-0.5">
                          18 709 100 ₸
                        </div>
                      </div>
                      <div className="rounded-xl bg-red-50 border border-red-200 p-2.5">
                        <div className="text-[10px] text-red-700 font-medium">
                          Перерасход
                        </div>
                        <div className="text-xs font-bold text-red-700 tabular-nums mt-0.5">
                          +259 100 ₸
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Floating Smartphone Card */}
                <div className="hidden sm:block absolute -bottom-7 -right-4 w-52 rounded-3xl border border-slate-300 bg-white shadow-2xl overflow-hidden">
                  <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-[10px]">
                    <span className="font-bold text-slate-900">На объекте</span>
                    <span className="text-blue-600 font-semibold">Прораб</span>
                  </div>
                  <div className="p-2.5 space-y-2">
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-2 space-y-1">
                      <div className="text-[10px] font-bold text-slate-900">
                        Приёмка • ФЛ-2000
                      </div>
                      <div className="text-[9.5px] text-slate-600 tabular-nums">
                        Арматура А400 — 1,28 т
                      </div>
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[9px] font-semibold">
                        <Camera className="w-2.5 h-2.5" />
                        Фото накладной
                      </div>
                    </div>
                    <div className="w-full py-1.5 rounded-lg bg-blue-600 text-white text-center text-[10px] font-semibold">
                      Собрать АСР (PDF)
                    </div>
                  </div>
                  <div className="px-2 py-1.5 bg-white border-t border-slate-200 grid grid-cols-4 text-center text-[8.5px] font-medium text-slate-500">
                    <span className="text-blue-600 font-bold">Смета</span>
                    <span>Снабж.</span>
                    <span>Перепл.</span>
                    <span>Меню</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 4. HIGHLIGHTS: «ГЛАВНОЕ О ПРОГРАММЕ» (3 CARDS) ==================== */}
        <section
          id="highlights"
          className="py-16 sm:py-20 bg-slate-50 border-y border-slate-200"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="max-w-2xl space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                {lang === "kz" ? "Бағдарлама туралы" : "Главное о программе"}
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {lang === "kz"
                  ? "Күрделі ERP орнына қарапайым әрі түсінікті жүйе"
                  : "Чистый инструмент вместо тяжёлых ERP и разрозненных таблиц"}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  icon: FileCheck2,
                  title:
                    lang === "kz"
                      ? "АСР және АВР 1 басуда"
                      : "АСР и АВР в 1 клик",
                  desc:
                    lang === "kz"
                      ? "4 тараптың деректемелері, түпнұсқа ЖЖ сызбалары мен сертификаттары бар бірыңғай PDF және Форма 2."
                      : "Единый PDF-пакет АСР с реквизитами 4 сторон, оригинальными листами РП и сертификатами + сводный АВР (Форма 2).",
                },
                {
                  icon: Layers,
                  title:
                    lang === "kz"
                      ? "Кез келген ЖЖ және SANA бөлімдері"
                      : "Любые разделы РП и смет SANA",
                  desc:
                    lang === "kz"
                      ? "АС, КЖ, КМ, КМД, ОВ, ВК, ЭОМ және жеке бөлімдер. Excel және PDF форматындағы сметаларды нақты оқу."
                      : "АС, КЖ, КМ, КМД, ОВ, ВК, ЭОМ и любые свои марки. Точный парсинг 9-колоночных выгрузок SANA в Excel и PDF.",
                },
                {
                  icon: Smartphone,
                  title:
                    lang === "kz"
                      ? "Кеңсеге веб + нысанға мобильді нұсқа"
                      : "Веб для офиса + Мобильное приложение для стройки",
                  desc:
                    lang === "kz"
                      ? "ӨТБ мен бухгалтерия компьютерде жұмыс істейді, ал прораб пен басшы телефоннан бақылап, накладнойды суретке түсіреді."
                      : "ПТО и бухгалтерия работают с широкими таблицами на компьютере, а прораб и директор закрывают объёмы и фото накладных с телефона.",
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.title}
                    className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3"
                  >
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {card.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {card.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ==================== 5. INTERACTIVE STEPS 01 — 06 ==================== */}
        <section id="how-it-works" className="py-16 sm:py-22 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="max-w-2xl space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                {lang === "kz" ? "Қалай жұмыс істейді" : "Как это работает"}
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {lang === "kz"
                  ? "Сметадан бастап дайын АСР, АВР және бақылауға дейін 6 қадам"
                  : "От загрузки сметы до готовых актов и контроля бюджета за 6 шагов"}
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Interactive Step List */}
              <div className="lg:col-span-7 space-y-2">
                {steps.map((st, idx) => {
                  const active = idx === activeStepIdx;
                  return (
                    <button
                      key={st.num}
                      type="button"
                      onClick={() => setActiveStepIdx(idx)}
                      className={`w-full text-left px-4 py-3.5 rounded-xl border transition-all flex items-start gap-3.5 ${
                        active
                          ? "bg-slate-50 border-blue-600 ring-1 ring-blue-600/20"
                          : "bg-white border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <span
                        className={`text-xs font-bold tabular-nums px-2 py-1 rounded-md shrink-0 ${
                          active
                            ? "bg-blue-600 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {st.num}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900">
                          {st.title}
                        </div>
                        {active && (
                          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed lg:hidden">
                            {st.desc}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Step Clean Detail Panel */}
              <div className="hidden lg:flex lg:col-span-5 flex-col justify-between rounded-2xl bg-slate-50 border border-slate-200 p-7 min-h-[340px]">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-xs font-semibold text-blue-600">
                      {activeStep.tag}
                    </span>
                    <span className="text-3xl font-bold text-slate-200 tabular-nums">
                      {activeStep.num}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 leading-snug">
                    {activeStep.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {activeStep.desc}
                  </p>
                </div>

                <div className="pt-6 border-t border-slate-200 flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    Шаг {activeStepIdx + 1} из 6
                  </span>
                  <button
                    type="button"
                    onClick={handleOpenDemo}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    <span>Посмотреть в демо-кабинете</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 6. AI ASSISTANT: READY TASKS (2-STEP ARMETA LAYOUT) ==================== */}
        <section
          id="ai-assistant"
          className="py-16 sm:py-22 bg-slate-50 border-y border-slate-200"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="max-w-2xl space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                {lang === "kz" ? "ЖИ-көмекші" : "ИИ-помощник: готовые задачи"}
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {lang === "kz"
                  ? "Сценарийді таңдап, файлды жүктеңіз — есеп 10 секундта дайын"
                  : "Выберите задачу и загрузите файлы — отчёт готов за секунды"}
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Step 1: Task Cards */}
              <div className="lg:col-span-7 space-y-3">
                <div className="text-xs font-semibold text-slate-500">
                  1. {lang === "kz" ? "Дайын сценарийді таңдаңыз" : "Выберите готовый сценарий"}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {AI_TASKS.map((task) => {
                    const active = selectedAiTask === task.id;
                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => setSelectedAiTask(task.id)}
                        className={`text-left rounded-2xl border p-4 transition-all space-y-1.5 ${
                          active
                            ? "bg-white border-blue-600 ring-1 ring-blue-600/20 shadow-xs"
                            : "bg-white border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {lang === "kz" ? task.kzTitle : task.ruTitle}
                          </span>
                          {active && (
                            <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {lang === "kz" ? task.kzDesc : task.ruDesc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Clean Upload Dropzone */}
              <div className="lg:col-span-5 flex flex-col space-y-3">
                <div className="text-xs font-semibold text-slate-500">
                  2. {lang === "kz" ? "Смета немесе жүкқұжатты жүктеңіз" : "Прикрепите смету SANA или накладные"}
                </div>
                <div className="flex-1 rounded-2xl bg-white border border-slate-200 p-6 flex flex-col justify-between gap-5">
                  <label className="flex-1 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 hover:bg-blue-50/40 hover:border-blue-400 transition-colors p-6 flex flex-col items-center justify-center text-center gap-2 cursor-pointer">
                    <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-blue-600">
                      <Upload className="w-5 h-5" />
                    </div>
                    <div className="text-sm font-semibold text-slate-900">
                      {uploadedPreviewFile
                        ? uploadedPreviewFile
                        : lang === "kz"
                        ? "Файлды осында тастаңыз (Excel, PDF)"
                        : "Перетащите файлы сюда или нажмите для выбора"}
                    </div>
                    <div className="text-xs text-slate-500">
                      Excel (.xlsx, .xls), PDF сметы SANA, сканы накладных
                    </div>
                    <input
                      type="file"
                      accept=".xlsx,.xls,.csv,.pdf"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) setUploadedPreviewFile(f.name);
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={handleOpenDemo}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
                  >
                    <Bot className="w-4 h-4" />
                    <span>
                      {lang === "kz"
                        ? "ЖИ-талдауды ашу"
                        : "Запустить ИИ-анализ в кабинете"}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 7. PRICING (2 PLANS + COMPARISON TABLE) ==================== */}
        <section id="pricing" className="py-16 sm:py-24 bg-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                {lang === "kz" ? "Тарифтер" : "Тарифы"}
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {lang === "kz"
                  ? "Ашық жазылым теңгемен — жасырын төлемсіз"
                  : "Понятные тарифы в тенге — без скрытых доплат"}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {/* START — 5 000 ₸ */}
              <div className="rounded-2xl border border-slate-200 bg-white p-7 flex flex-col justify-between">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      «Старт»
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Подрядчики и небольшие строительные компании
                    </p>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-4xl font-bold text-slate-900 tabular-nums">
                      5 000 ₸
                    </span>
                    <span className="text-sm text-slate-500">/ мес</span>
                  </div>
                  <ul className="space-y-2.5 text-sm text-slate-700 pt-3 border-t border-slate-100">
                    {[
                      "До 2 активных объектов и до 5 сотрудников",
                      "Любые разделы смет SANA и альбомов РП",
                      "Генерация АСР и сводных АВР (PDF / Excel)",
                      "Базовый контроль «План vs Факт»",
                      "Веб-версия и мобильное приложение",
                    ].map((f) => (
                      <li key={f} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/register?plan=start"
                  className="mt-8 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-300 text-slate-900 hover:bg-slate-50 text-sm font-semibold transition-colors"
                >
                  <span>Выбрать «Старт»</span>
                </Link>
              </div>

              {/* BUSINESS — 10 000 ₸ */}
              <div className="relative rounded-2xl border-2 border-blue-600 bg-white p-7 flex flex-col justify-between shadow-lg shadow-blue-600/5">
                <span className="absolute -top-3 right-6 inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-blue-600 text-white text-[11px] font-semibold">
                  <Sparkles className="w-3 h-3" />
                  Основной
                </span>

                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      «Бизнес»
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Генподрядчики и полный онлайн-контроль стройки
                    </p>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-4xl font-bold text-slate-900 tabular-nums">
                      10 000 ₸
                    </span>
                    <span className="text-sm text-slate-500">/ мес</span>
                  </div>
                  <ul className="space-y-2.5 text-sm text-slate-700 pt-3 border-t border-slate-100">
                    {[
                      "Безлимит объектов и сотрудников компании",
                      "Всё из тарифа «Старт»",
                      "Онлайн-аналитика переплат и недорасхода с красной подсветкой",
                      "ИИ-помощник и конструктор отчётов для руководителя",
                      "Модуль «Снабжение и приёмка» с фото накладной и контролем недостач",
                    ].map((f, i) => (
                      <li key={f} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                        <span className={i >= 2 ? "font-medium text-slate-900" : ""}>
                          {f}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/register?plan=business"
                  className="mt-8 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
                >
                  <span>Выбрать «Бизнес»</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Concise «Что входит» Comparison Table */}
            <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white">
              <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 text-sm font-bold text-slate-900">
                {lang === "kz" ? "Тарифтерге не кіреді" : "Что входит в тарифы"}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 text-xs">
                      <th className="px-5 py-3 text-left font-semibold">
                        Функция
                      </th>
                      <th className="px-4 py-3 text-center font-semibold w-32 tabular-nums">
                        Старт (5 000 ₸)
                      </th>
                      <th className="px-4 py-3 text-center font-semibold w-36 text-blue-600 tabular-nums">
                        Бизнес (10 000 ₸)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {COMPARISON_ROWS.map((row) => (
                      <tr key={row.ru}>
                        <td className="px-5 py-3 text-slate-700">
                          {lang === "kz" ? row.kz : row.ru}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {typeof row.start === "string" ? (
                            <span className="font-semibold text-slate-900 tabular-nums">
                              {row.start}
                            </span>
                          ) : row.start ? (
                            <Check className="w-4 h-4 text-emerald-600 mx-auto" />
                          ) : (
                            <Minus className="w-4 h-4 text-slate-300 mx-auto" />
                          )}
                        </td>
                        <td className="px-4 py-3 text-center bg-blue-50/30">
                          {typeof row.business === "string" ? (
                            <span className="font-semibold text-blue-700 tabular-nums">
                              {row.business}
                            </span>
                          ) : (
                            <Check className="w-4 h-4 text-blue-600 mx-auto" />
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ==================== 8. CLEAN FOOTER ==================== */}
      <footer className="border-t border-slate-200 bg-slate-50 py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-slate-600">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-slate-900">
                aBRIGADA — ПТО, АСР и контроль переплат для строительства РК
              </div>
              <div className="text-slate-500">
                support@abrigada.kz • +7 (7172) 70-24-26 • г. Астана, Казахстан
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a href="#pricing" className="hover:text-slate-900">
              Публичная оферта
            </a>
            <a href="#pricing" className="hover:text-slate-900">
              Политика конфиденциальности
            </a>
            <Link
              href="/files"
              className="hover:text-slate-900"
            >
              Архив ЭДО
            </Link>
            <Link
              href="/register"
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold"
            >
              Регистрация
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
