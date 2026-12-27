"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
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
        "Введите Email/телефон или нажмите «Войти в демо-аккаунт»."
      );
      return;
    }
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
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
              <HardHat className="w-4 h-4" />
            </div>
            <span className="text-base font-bold text-slate-900">aBRIGADA</span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>На главную</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setErrorMsg(null);
              }}
              className={`py-2.5 rounded-lg transition-all ${
                mode === "register"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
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
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Вход в кабинет
            </button>
          </div>

          {errorMsg && (
            <div className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          {mode === "register" ? (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  Создайте рабочее пространство компании
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Отдельный защищённый кабинет для вашей организации.
                  Сотрудников можно пригласить сразу после входа.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Наименование компании *
                  </label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder='Например: ТОО "КазСтройМонтаж"'
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    БИН (12 цифр) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={12}
                    value={bin}
                    onChange={(e) => setBin(e.target.value.replace(/\D/g, ""))}
                    placeholder="240540012345"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Email или телефон *
                  </label>
                  <input
                    type="text"
                    required
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="pto@company.kz или +7 701..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    ФИО руководителя
                  </label>
                  <input
                    type="text"
                    value={directorName}
                    onChange={(e) => setDirectorName(e.target.value)}
                    placeholder="Иванов А.С."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Город / адрес
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="г. Астана, пр. Мангилик Ел..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Тариф подписки (первые 3 дня бесплатно)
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
                            ? "border-blue-600 bg-blue-50/40 ring-1 ring-blue-600/20"
                            : "border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900">
                            «{spec.name}»
                          </span>
                          <span className="text-xs font-bold text-blue-600 tabular-nums">
                            {spec.priceKzt.toLocaleString("ru-RU")} ₸/мес
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-1">
                          {pId === "START"
                            ? "До 2 объектов, до 5 сотрудников, АСР и АВР"
                            : "Безлимит + Переплаты + ИИ + Снабжение"}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeDemoProject}
                  onChange={(e) => setIncludeDemoProject(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-blue-600"
                />
                <div className="text-xs">
                  <div className="font-semibold text-slate-900">
                    Загрузить тестовый объект (разделы АС, ОВ, ВК)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Без галочки откроется пустой кабинет с реквизитами вашей
                    компании.
                  </div>
                </div>
              </label>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
              >
                <span>Создать кабинет компании</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  Вход в личный кабинет
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Введите рабочий email или телефон компании либо откройте
                  готовый демо-аккаунт справа.
                </p>
              </div>

              <div className="text-xs">
                <label className="block font-semibold text-slate-700 mb-1">
                  Email или телефон
                </label>
                <input
                  type="text"
                  value={loginContact}
                  onChange={(e) => setLoginContact(e.target.value)}
                  placeholder="pto@company.kz или +7 701 000 00 00"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
              >
                <span>Войти в кабинет</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>

        {/* Right: Clean Demo Card */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl bg-white border border-blue-200 p-6 space-y-4 shadow-xs">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Быстрый тест без регистрации</span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 leading-snug">
              Войти в демо-аккаунт
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Готовый строительный объект в Казахстане с разделами{" "}
              <strong className="text-slate-900">АС, ОВ и ВК</strong>,
              примерами переплат в тенге, готовыми АСР и приёмкой материалов.
            </p>
            <button
              type="button"
              onClick={handleDemoLogin}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Войти в демо-аккаунт</span>
            </button>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Что доступно после регистрации</span>
            </div>
            <ul className="space-y-2 text-xs text-slate-600">
              {[
                "Приглашение сотрудников: Руководитель, ПТО, Бухгалтер, Снабженец, Прораб, Подрядчик",
                "Загрузка смет SANA (Excel/PDF) и рабочих проектов РП любых марок",
                "Веб-версия для офиса и мобильное приложение для стройплощадки",
                "Смена тарифа («Старт» 5 000 ₸ ↔ «Бизнес» 10 000 ₸) в любой момент",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
