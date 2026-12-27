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
  Laptop,
  Menu,
  Package,
  Play,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import {
  SAAS_PLANS,
  SaasCompanyAccount,
  loadSaasCompany,
  loginDemoCompany,
} from "@/lib/pto/companyStore";

export function SaasLandingPage() {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [existingCompany, setExistingCompany] =
    useState<SaasCompanyAccount | null>(null);

  useEffect(() => {
    setExistingCompany(loadSaasCompany());
  }, []);

  const handleOpenDemo = () => {
    loginDemoCompany();
    router.push("/pto");
  };

  return (
    <div className="min-h-screen bg-white text-graphite-900 flex flex-col selection:bg-navy-900 selection:text-white">
      {/* ==================== 1. CLEAN SAAS HEADER ==================== */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-graphite-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-navy-900 text-white flex items-center justify-center shadow-sm group-hover:bg-navy-800 transition-colors">
              <HardHat className="w-5 h-5" />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-base font-extrabold tracking-tight text-navy-950">
                aBRIGADA{" "}
                <span className="text-sky-700 font-semibold">• PTO.kz</span>
              </span>
              <span className="text-[10.5px] font-medium text-graphite-500">
                Автоматизация ПТО и смет РК
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-graphite-600">
            <a
              href="#how-it-works"
              className="hover:text-navy-950 transition-colors"
            >
              Возможности
            </a>
            <a
              href="#web-mobile"
              className="hover:text-navy-950 transition-colors"
            >
              Мобильное приложение
            </a>
            <a
              href="#pricing"
              className="hover:text-navy-950 transition-colors"
            >
              Тарифы
            </a>
          </nav>

          <div className="hidden sm:flex items-center gap-2.5">
            {existingCompany ? (
              <Link
                href="/pto"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold shadow-sm transition-colors"
              >
                <span>Открыть кабинет</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/register?mode=login"
                  className="px-3.5 py-2 rounded-xl text-sm font-semibold text-graphite-700 hover:text-navy-950 hover:bg-graphite-50 transition-colors"
                >
                  Войти
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  <span>Попробовать бесплатно</span>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-xl text-graphite-600 hover:bg-graphite-100"
            aria-label="Открыть меню"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-graphite-100 px-4 py-4 space-y-2 shadow-sm">
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-graphite-700 hover:bg-graphite-50"
            >
              Возможности
            </a>
            <a
              href="#web-mobile"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-graphite-700 hover:bg-graphite-50"
            >
              Мобильное приложение
            </a>
            <a
              href="#pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-graphite-700 hover:bg-graphite-50"
            >
              Тарифы
            </a>
            <div className="pt-2 border-t border-graphite-100 flex flex-col gap-2">
              <Link
                href="/register?mode=login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center px-4 py-2.5 rounded-xl border border-graphite-200 text-sm font-semibold text-navy-950"
              >
                Войти
              </Link>
              <Link
                href="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center px-4 py-2.5 rounded-xl bg-navy-900 text-white text-sm font-semibold"
              >
                Попробовать бесплатно
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* ==================== 2. HERO SECTION ==================== */}
        <section className="relative overflow-hidden bg-gradient-to-b from-slate-50/90 via-white to-white pt-12 pb-16 sm:pt-18 sm:pb-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-navy-50 border border-navy-100 text-xs font-semibold text-navy-900">
                <ShieldCheck className="w-3.5 h-3.5 text-sky-700" />
                <span>Стандарты РК • Выгрузки SANA • Валюта ₸</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-navy-950 leading-[1.12]">
                ПТО, АСР и контроль переплат на стройке —{" "}
                <span className="text-sky-700">в 1 клик</span>
              </h1>

              <p className="text-base sm:text-lg text-graphite-600 leading-relaxed max-w-xl">
                Загрузите смету и рабочий проект. Отмечайте выполненные работы с
                телефона и получайте готовые АСР, АВР и аналитику перерасхода
                без звонков и таблиц.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-sm font-bold shadow-md shadow-navy-900/15 transition-all"
                >
                  <span>Зарегистрировать компанию</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <button
                  type="button"
                  onClick={handleOpenDemo}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-graphite-50 border border-graphite-200 text-navy-950 text-sm font-semibold shadow-sm transition-all"
                >
                  <Play className="w-4 h-4 text-sky-700 fill-sky-700" />
                  <span>Войти в демо-аккаунт</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-graphite-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Изолированный кабинет компании
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Любые разделы РП (АС, КЖ, КМ, ОВ, ВК, ЭОМ)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  От 5 000 ₸ / мес
                </span>
              </div>
            </div>

            {/* Right Clean Visual Mockup (Desktop + Smartphone) */}
            <div className="lg:col-span-6 relative">
              <div className="relative mx-auto max-w-xl">
                {/* Desktop Browser Frame */}
                <div className="rounded-2xl border border-graphite-200 bg-white shadow-2xl shadow-navy-950/10 overflow-hidden">
                  <div className="px-4 py-2.5 bg-graphite-50 border-b border-graphite-200 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                    </div>
                    <span className="text-[11px] font-mono text-graphite-500">
                      abrigada.kz / pto • SANA
                    </span>
                    <span className="px-2 py-0.5 rounded bg-navy-900 text-white text-[10px] font-bold">
                      Бизнес
                    </span>
                  </div>

                  <div className="p-4 sm:p-5 space-y-3.5 bg-slate-50/60">
                    {/* Discipline Tabs */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                      {["Все", "АС", "КЖ", "КМ", "ОВ", "ВК", "ЭОМ"].map(
                        (mark, idx) => (
                          <span
                            key={mark}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 ${
                              idx === 1
                                ? "bg-navy-900 text-white"
                                : "bg-white border border-graphite-200 text-graphite-600"
                            }`}
                          >
                            {mark}
                          </span>
                        )
                      )}
                    </div>

                    {/* Estimate Preview Rows */}
                    <div className="bg-white rounded-xl border border-graphite-200 p-3 space-y-2.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-navy-950">
                          АС → ФЛ-2000 • Монолитный фундамент
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                          Лист 3, 4 РП
                        </span>
                      </div>

                      <div className="space-y-1.5 text-[11px]">
                        <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-emerald-50/60 border border-emerald-200/70">
                          <span className="font-medium text-graphite-800 truncate">
                            ✓ Бетон B25 W6 — 51,25 м³
                          </span>
                          <span className="font-mono font-bold text-emerald-700 shrink-0">
                            АСР готов
                          </span>
                        </div>
                        <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-red-50 border border-red-200">
                          <span className="font-semibold text-red-900 truncate flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                            Арматура А240: 0,520 → 0,620 т
                          </span>
                          <span className="font-mono font-extrabold text-red-700 shrink-0">
                            +48 500 ₸
                          </span>
                        </div>
                        <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-graphite-50 border border-graphite-200">
                          <span className="font-medium text-graphite-700 truncate">
                            Гидроизоляция — 219,58 м²
                          </span>
                          <span className="font-mono text-graphite-500 shrink-0">
                            Сертификат ✓
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* KPI strip */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-xl bg-white border border-graphite-200 p-2.5">
                        <div className="text-[10px] text-graphite-500 font-medium">
                          Сводный АВР (Форма 2)
                        </div>
                        <div className="text-sm font-extrabold font-mono text-navy-950 mt-0.5">
                          19 712 400 ₸
                        </div>
                      </div>
                      <div className="rounded-xl bg-red-50 border border-red-200 p-2.5">
                        <div className="text-[10px] text-red-700 font-semibold">
                          Переплаты онлайн
                        </div>
                        <div className="text-sm font-extrabold font-mono text-red-700 mt-0.5">
                          +259 100 ₸
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Floating Smartphone PWA Mockup */}
                <div className="hidden sm:block absolute -bottom-7 -right-4 w-52 rounded-[26px] border-4 border-navy-950 bg-white shadow-2xl overflow-hidden">
                  <div className="bg-navy-950 text-white px-3 py-2 flex items-center justify-between">
                    <span className="text-[10px] font-bold">PWA • Прораб</span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                      На объекте
                    </span>
                  </div>
                  <div className="p-2.5 space-y-2 bg-slate-50">
                    <div className="bg-white rounded-lg border border-graphite-200 p-2 space-y-1">
                      <div className="text-[10px] font-bold text-navy-950">
                        Приёмка • ФЛ-2000
                      </div>
                      <div className="text-[9.5px] text-graphite-600">
                        Арматура А400 — факт 1,28 т
                      </div>
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-50 text-sky-800 text-[9px] font-semibold">
                        <Camera className="w-2.5 h-2.5" />
                        Фото накладной
                      </div>
                    </div>
                    <div className="w-full py-1.5 rounded-lg bg-navy-900 text-white text-center text-[10px] font-bold">
                      Скачать PDF АСР (1 тап)
                    </div>
                  </div>
                  <div className="px-2 py-1.5 bg-white border-t border-graphite-200 grid grid-cols-4 text-center text-[8.5px] font-semibold text-graphite-500">
                    <span className="text-navy-900">Объекты</span>
                    <span>АСР</span>
                    <span>Снабж.</span>
                    <span>Отчёты</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 3. HOW IT WORKS (3 SIMPLE STEPS) ==================== */}
        <section id="how-it-works" className="py-16 sm:py-22 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="max-w-2xl space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-700">
                Как это работает
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-950 tracking-tight">
                Три шага от сметы SANA до готовых актов и контроля бюджета
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  step: "01",
                  icon: FileSpreadsheet,
                  title: "Загрузите смету (Excel/SANA) и альбомы РП (PDF)",
                  desc: "Система сама раскладывает 9-колоночную смету РК по разделам (АС, КЖ, КМ, ОВ, ВК, ЭОМ) и привязывает графические листы чертежей, отфильтровывая спецификации.",
                },
                {
                  step: "02",
                  icon: Layers,
                  title: "Бухгалтерия и прораб фиксируют факт и сертификаты",
                  desc: "Накладные, паспорта качества и фактическая приёмка на объекте привязываются к подразделам сметы — система мгновенно сравнивает План vs Факт.",
                },
                {
                  step: "03",
                  icon: FileCheck2,
                  title: "Генерируйте АСР/АВР в 1 клик и видите переплаты онлайн",
                  desc: "Отметьте выполненные работы и получите единый PDF-пакет (бланк АСР + схема РП + сертификаты) или сводный АВР (Форма 2) с НДС 16%.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-2xl border border-graphite-200 bg-white p-6 hover:border-navy-300 hover:shadow-md transition-all space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-2xl font-black text-graphite-200 font-mono">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-navy-950 leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-sm text-graphite-600 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ==================== 4. WEB + MOBILE PWA BLOCK ==================== */}
        <section
          id="web-mobile"
          className="py-16 sm:py-22 bg-slate-50 border-y border-graphite-100"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="max-w-2xl space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-700">
                Веб + Мобильное приложение (PWA)
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-950 tracking-tight">
                Удобно в офисе и прямо на строительной площадке
              </h2>
              <p className="text-sm sm:text-base text-graphite-600">
                Одна база данных в реальном времени — без установки сложных ERP
                и без пересылки фото в мессенджерах.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Desktop Card */}
              <div className="rounded-2xl bg-white border border-graphite-200 p-6 sm:p-7 shadow-sm space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-navy-50 text-navy-900 text-xs font-bold">
                  <Laptop className="w-3.5 h-3.5" />
                  <span>Веб-версия (Desktop)</span>
                </div>
                <h3 className="text-lg font-bold text-navy-950">
                  Для инженеров ПТО и бухгалтерии
                </h3>
                <ul className="space-y-2.5 text-sm text-graphite-600">
                  {[
                    "Широкие 9-колоночные таблицы смет SANA с фильтрами по зданиям и маркам РП",
                    "Предпросмотр графических чертежей PDF прямо рядом с подразделами сметы",
                    "Массовое проведение накладных, загрузка сертификатов СТ РК и сводный АВР (Excel/PDF)",
                    "Полный дашборд переплат, недорасхода и ИИ-конструктор отчётов",
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Mobile PWA Card */}
              <div className="rounded-2xl bg-navy-950 text-white p-6 sm:p-7 shadow-lg space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-sky-200 text-xs font-bold">
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Мобильное приложение (iOS / Android PWA)</span>
                </div>
                <h3 className="text-lg font-bold text-white">
                  Для руководителя, прораба и снабженца на объекте
                </h3>
                <ul className="space-y-2.5 text-sm text-navy-100">
                  {[
                    "Нативная нижняя панель: Объекты • Смета/АСР • Снабжение • Аналитика • Профиль",
                    "Быстрые чекбоксы выполненных работ и кнопка «Скачать / Отправить PDF АСР» в 1 тап",
                    "Приёмка материалов прорабом с вводом факта и фото накладной прямо с камеры телефона",
                    "Мгновенные красные уведомления о переплатах и недостачах при доставке",
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-sky-400 mt-0.5 shrink-0" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 5. PRICING (2 CLEAR PLANS IN KZT) ==================== */}
        <section id="pricing" className="py-16 sm:py-24 bg-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-700">
                Прозрачные тарифы
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-950 tracking-tight">
                Простая подписка в тенге — без скрытых платежей
              </h2>
              <p className="text-sm sm:text-base text-graphite-600">
                Переключайтесь между тарифами в любой момент в настройках
                кабинета компании.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {/* Plan 1: Старт — 5 000 ₸ */}
              <div className="rounded-2xl border border-graphite-200 bg-white p-7 flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow">
                <div className="space-y-5">
                  <div>
                    <h3 className="text-xl font-extrabold text-navy-950">
                      Тариф «{SAAS_PLANS.START.name}»
                    </h3>
                    <p className="text-xs text-graphite-500 mt-1">
                      {SAAS_PLANS.START.subtitle}
                    </p>
                  </div>

                  <div className="flex items-baseline gap-1.5">
                    <span className="text-4xl font-black text-navy-950 font-mono">
                      5 000 ₸
                    </span>
                    <span className="text-sm font-medium text-graphite-500">
                      / месяц
                    </span>
                  </div>

                  <ul className="space-y-3 text-sm text-graphite-700 pt-2 border-t border-graphite-100">
                    {SAAS_PLANS.START.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/register?plan=start"
                  className="mt-8 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-navy-900 text-navy-950 hover:bg-navy-50 text-sm font-bold transition-colors"
                >
                  <span>Выбрать «Старт»</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              {/* Plan 2: Бизнес — 10 000 ₸ */}
              <div className="relative rounded-2xl border-2 border-navy-900 bg-white p-7 flex flex-col justify-between shadow-xl shadow-navy-900/10">
                <span className="absolute -top-3.5 right-6 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-navy-900 text-white text-[11px] font-bold shadow-sm">
                  <Sparkles className="w-3 h-3 text-sky-300" />
                  Популярный выбор
                </span>

                <div className="space-y-5">
                  <div>
                    <h3 className="text-xl font-extrabold text-navy-950">
                      Тариф «{SAAS_PLANS.BUSINESS.name}»
                    </h3>
                    <p className="text-xs text-graphite-500 mt-1">
                      {SAAS_PLANS.BUSINESS.subtitle}
                    </p>
                  </div>

                  <div className="flex items-baseline gap-1.5">
                    <span className="text-4xl font-black text-navy-950 font-mono">
                      10 000 ₸
                    </span>
                    <span className="text-sm font-medium text-graphite-500">
                      / месяц
                    </span>
                  </div>

                  <ul className="space-y-3 text-sm text-graphite-700 pt-2 border-t border-graphite-100">
                    {SAAS_PLANS.BUSINESS.features.map((feat, idx) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-sky-700 mt-0.5 shrink-0" />
                        <span className={idx >= 2 && idx <= 4 ? "font-semibold text-navy-950" : ""}>
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/register?plan=business"
                  className="mt-8 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-sm font-bold shadow-md transition-colors"
                >
                  <span>Выбрать «Бизнес»</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Bottom Demo CTA Strip */}
            <div className="rounded-2xl bg-slate-50 border border-graphite-200 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="space-y-1 text-center sm:text-left">
                <div className="text-sm font-bold text-navy-950 flex items-center justify-center sm:justify-start gap-2">
                  <Bot className="w-4 h-4 text-sky-700" />
                  <span>Хотите сначала посмотреть платформу в действии?</span>
                </div>
                <p className="text-xs text-graphite-600">
                  Откройте предзаполненный демо-объект с разделами АС, ОВ и ВК,
                  готовыми АСР, переплатами и цепочкой снабжения.
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenDemo}
                className="shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-navy-200 hover:border-navy-400 text-navy-950 text-xs font-bold shadow-sm transition-colors"
              >
                <Package className="w-4 h-4 text-sky-700" />
                <span>Войти в демо-аккаунт</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* ==================== 6. CLEAN FOOTER ==================== */}
      <footer className="border-t border-graphite-200 bg-slate-50 py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-navy-900 text-white flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
            <div className="text-xs">
              <div className="font-bold text-navy-950">
                aBRIGADA • PTO.kz — SaaS для строительства РК
              </div>
              <div className="text-graphite-500">
                support@abrigada.kz • +7 (7172) 70-24-26 • г. Астана, Казахстан
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-graphite-600">
            <Link href="/files" className="hover:text-navy-950">
              ЭДО и шаблоны РК
            </Link>
            <a href="#pricing" className="hover:text-navy-950">
              Политика конфиденциальности
            </a>
            <Link
              href="/register"
              className="px-4 py-2 rounded-lg bg-navy-900 text-white font-semibold hover:bg-navy-800 transition-colors"
            >
              Зарегистрировать компанию
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
