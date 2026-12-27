"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  HardHat,
  Play,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  SAAS_PLANS,
  SubscriptionPlan,
  loadSaasCompany,
  loginDemoCompany,
  registerNewCompany,
} from "@/lib/pto/companyStore";

export function CompanyOnboarding() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialMode =
    searchParams.get("mode") === "login" ? "login" : "register";
  const initialPlan: SubscriptionPlan =
    searchParams.get("plan") === "start" ? "START" : "BUSINESS";

  const [mode, setMode] = useState<"register" | "login">(initialMode);
  const [plan, setPlan] = useState<SubscriptionPlan>(initialPlan);
  const [companyName, setCompanyName] = useState("");
  const [bin, setBin] = useState("");
  const [directorName, setDirectorName] = useState("");
  const [address, setAddress] = useState("");
  const [contact, setContact] = useState("");
  const [includeDemoProject, setIncludeDemoProject] = useState(false);

  const [loginContact, setLoginContact] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Instant demo redirect when ?demo=1
  useEffect(() => {
    if (searchParams.get("demo") === "1") {
      loginDemoCompany();
      router.replace("/pto");
    }
  }, [router, searchParams]);

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!companyName.trim()) {
      setErrorMsg("Укажите наименование компании (например, ТОО «СтройИнвест»).");
      return;
    }
    const digits = bin.replace(/\D/g, "");
    if (digits.length !== 12) {
      setErrorMsg("БИН компании в РК должен содержать ровно 12 цифр.");
      return;
    }
    if (!contact.trim()) {
      setErrorMsg("Укажите рабочий Email или номер телефона.");
      return;
    }

    registerNewCompany({
      companyName: companyName.trim(),
      bin: digits,
      directorName: directorName.trim() || "Руководитель компании",
      address: address.trim() || "Республика Казахстан, г. Астана",
      contact: contact.trim(),
      plan,
      includeDemoProject,
    });
    router.push("/pto");
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const existing = loadSaasCompany();
    if (existing) {
      router.push("/pto");
      return;
    }
    if (!loginContact.trim()) {
      setErrorMsg(
        "Введите Email/телефон или нажмите «Войти в демо-аккаунт» ниже."
      );
      return;
    }
    // Create workspace session for quick sign-in on client-side prototype
    registerNewCompany({
      companyName: 'ТОО "СтройКомпания РК"',
      bin: "240140012345",
      directorName: "Руководитель проекта",
      contact: loginContact.trim(),
      plan: "BUSINESS",
      includeDemoProject: false,
    });
    router.push("/pto");
  };

  const handleDemoLogin = () => {
    loginDemoCompany();
    router.push("/pto");
  };

  return (
    <div className="min-h-screen bg-slate-50 text-graphite-900 flex flex-col">
      {/* Minimal Header */}
      <header className="bg-white border-b border-graphite-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-navy-900 text-white flex items-center justify-center">
              <HardHat className="w-5 h-5" />
            </div>
            <span className="text-base font-extrabold text-navy-950">
              aBRIGADA <span className="text-sky-700 font-semibold">• PTO.kz</span>
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-graphite-600 hover:text-navy-950"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>На главную</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Form Card */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-graphite-200 shadow-sm p-6 sm:p-8 space-y-6">
          {/* Tabs: Register / Login */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-graphite-100 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setErrorMsg(null);
              }}
              className={`py-2.5 rounded-lg transition-all ${
                mode === "register"
                  ? "bg-white text-navy-950 shadow-sm"
                  : "text-graphite-600 hover:text-navy-950"
              }`}
            >
              Регистрация компании
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setErrorMsg(null);
              }}
              className={`py-2.5 rounded-lg transition-all ${
                mode === "login"
                  ? "bg-white text-navy-950 shadow-sm"
                  : "text-graphite-600 hover:text-navy-950"
              }`}
            >
              Вход в кабинет
            </button>
          </div>

          {errorMsg && (
            <div className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-800">
              {errorMsg}
            </div>
          )}

          {mode === "register" ? (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <h1 className="text-xl font-extrabold text-navy-950">
                  Создайте рабочее пространство вашей компании
                </h1>
                <p className="text-xs text-graphite-500 mt-1">
                  Данные строго изолированы по `companyId`. Вы сможете пригласить
                  ПТО, бухгалтера, снабженца и прорабов сразу после входа.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-graphite-700 mb-1">
                    Наименование компании *
                  </label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder='Например: ТОО "КазСтройМонтаж"'
                    className="w-full px-3.5 py-2.5 rounded-xl border border-graphite-300 focus:border-navy-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-graphite-700 mb-1">
                    БИН компании (12 цифр) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={12}
                    value={bin}
                    onChange={(e) => setBin(e.target.value.replace(/\D/g, ""))}
                    placeholder="240540012345"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-graphite-300 font-mono focus:border-navy-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-graphite-700 mb-1">
                    Email или телефон *
                  </label>
                  <input
                    type="text"
                    required
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="pto@company.kz или +7 701..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-graphite-300 focus:border-navy-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-graphite-700 mb-1">
                    ФИО руководителя
                  </label>
                  <input
                    type="text"
                    value={directorName}
                    onChange={(e) => setDirectorName(e.target.value)}
                    placeholder="Иванов А.С."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-graphite-300 focus:border-navy-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-graphite-700 mb-1">
                    Город / адрес
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="г. Астана, пр. Мангилик Ел..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-graphite-300 focus:border-navy-700 focus:outline-none"
                  />
                </div>
              </div>

              {/* Tariff Selector */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-graphite-700">
                  Выберите тариф подписки
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(["START", "BUSINESS"] as SubscriptionPlan[]).map((pId) => {
                    const spec = SAAS_PLANS[pId];
                    const active = plan === pId;
                    return (
                      <button
                        key={pId}
                        type="button"
                        onClick={() => setPlan(pId)}
                        className={`text-left p-3.5 rounded-xl border transition-all ${
                          active
                            ? "border-navy-900 bg-navy-50/70 ring-1 ring-navy-900"
                            : "border-graphite-200 hover:border-graphite-300"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-navy-950">
                            {spec.name}
                          </span>
                          <span className="text-xs font-mono font-bold text-sky-800">
                            {spec.priceKzt.toLocaleString("ru-RU")} ₸/мес
                          </span>
                        </div>
                        <p className="text-[11px] text-graphite-600 mt-1">
                          {pId === "START"
                            ? "До 2 объектов, до 5 сотрудников, АСР и АВР"
                            : "Безлимит + Переплаты + ИИ-отчёты + Снабжение"}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Start Empty vs Demo Project */}
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-graphite-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeDemoProject}
                  onChange={(e) => setIncludeDemoProject(e.target.checked)}
                  className="mt-0.5 rounded border-graphite-300 text-navy-900"
                />
                <div className="text-xs">
                  <div className="font-bold text-navy-950">
                    Загрузить демо-проект для теста (разделы АС, ОВ, ВК)
                  </div>
                  <div className="text-[11px] text-graphite-500">
                    Если не отмечать, вы попадёте в чистый кабинет с готовыми
                    реквизитами вашей компании.
                  </div>
                </div>
              </label>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-sm font-bold shadow-sm transition-colors"
              >
                <span>Создать кабинет компании</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h1 className="text-xl font-extrabold text-navy-950">
                  Вход в личный кабинет компании
                </h1>
                <p className="text-xs text-graphite-500 mt-1">
                  Введите рабочий email/телефон вашей учётной записи или
                  попробуйте платформу в демо-режиме.
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-graphite-700 mb-1">
                    Email или телефон
                  </label>
                  <input
                    type="text"
                    value={loginContact}
                    onChange={(e) => setLoginContact(e.target.value)}
                    placeholder="pto@company.kz или +7 701 000 00 00"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-graphite-300 focus:border-navy-700 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-sm font-bold shadow-sm transition-colors"
              >
                <span>Войти в кабинет</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="text-center text-[11px] text-graphite-500">
                Или используйте{" "}
                <Link
                  href="/auth"
                  className="text-navy-900 font-semibold underline"
                >
                  вход по логину/паролю SQLite
                </Link>
              </div>
            </form>
          )}
        </div>

        {/* Right: 1-Click Demo Account Card + SaaS Highlights */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl bg-navy-950 text-white p-6 shadow-lg space-y-4">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 text-sky-300 text-[11px] font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Мгновенный тест без заполнения</span>
            </div>
            <h2 className="text-lg font-extrabold leading-snug">
              Войти в демо-аккаунт (Тариф «Бизнес»)
            </h2>
            <p className="text-xs text-navy-200 leading-relaxed">
              Внутри уже настроен реальный объект в РК с разделами{" "}
              <strong className="text-white">АС, ОВ и ВК</strong>, привязанными
              чертежами РП, сертификатами, примерами переплат в тенге и
              5-этапным модулем «Снабжение».
            </p>
            <button
              type="button"
              onClick={handleDemoLogin}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white hover:bg-sky-50 text-navy-950 text-sm font-bold shadow-sm transition-colors"
            >
              <Play className="w-4 h-4 text-sky-700 fill-sky-700" />
              <span>Войти в демо-аккаунт</span>
            </button>
          </div>

          <div className="rounded-2xl bg-white border border-graphite-200 p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-navy-950">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Что вы получите сразу после регистрации</span>
            </div>
            <ul className="space-y-2 text-xs text-graphite-600">
              {[
                "Личный кабинет с карточкой компании (БИН, реквизиты, директор)",
                "Приглашение сотрудников с ролями: Руководитель, ПТО, Бухгалтер, Снабженец, Прораб, Подрядчик",
                "Веб-версия для офиса + мобильное приложение (PWA) для стройплощадки",
                "Совместимость с выгрузками смет SANA (Приложение 3-1 РК)",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2 border-t border-graphite-100 flex items-center gap-2 text-[11px] text-graphite-500">
              <Building2 className="w-3.5 h-3.5 text-navy-700 shrink-0" />
              <span>
                Смена тарифа («Старт» 5 000 ₸ ↔ «Бизнес» 10 000 ₸) доступна в 1
                клик
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 flex items-center gap-2.5 text-xs text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Все модули (ЭДО, AI-студия, трекер, аудит смет) также доступны из
              единого кабинета.
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}
