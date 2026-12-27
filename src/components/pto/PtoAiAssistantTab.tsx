"use client";

import React, { useRef, useState } from "react";
import {
  Bot,
  CheckCircle2,
  Crown,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Upload,
} from "lucide-react";
import { PtoWorkspaceState } from "@/lib/pto/types";
import {
  PtoFinancialAnalytics,
  buildPtoAiExecutiveAnswer,
} from "@/lib/pto/sanaEngine";
import { SubscriptionPlan } from "@/lib/pto/companyStore";
import { getOpenAiHeaders } from "@/lib/openaiClient";

const READY_SCENARIOS = [
  {
    id: "overpay",
    title: "Найти переплаты по объекту",
    desc: "Сверит смету с фактом бухгалтерии и соберёт таблицу отклонений в ₸",
    prompt: "Сравни переплаты по всем разделам объекта и покажи топ отклонений в тенге",
  },
  {
    id: "project",
    title: "Сверить факт с проектом",
    desc: "Выявит недорасход материалов и позиции, требующие проверки прораба",
    prompt: "Покажи недорасход материалов для проверки прораба",
  },
  {
    id: "director",
    title: "Собрать отчёт руководителю",
    desc: "Подготовит сводку по бюджету, закрытым АСР и рискам по разделам",
    prompt: "Собери краткий отчёт руководителю по всем разделам (АС, ОВ, ВК)",
  },
  {
    id: "shortage",
    title: "Проверить недостачи",
    desc: "Найдёт расхождения между отправкой снабженца и приёмкой прораба",
    prompt: "Покажи недостачи в модуле Снабжение",
  },
];

const QUICK_CHIPS = [
  "Переплаты за неделю",
  "Недостачи на объекте",
  "Сравни разделы АС и ОВ",
  "Недорасход у прораба",
];

interface PtoAiAssistantTabProps {
  state: PtoWorkspaceState;
  analytics: PtoFinancialAnalytics;
  plan: SubscriptionPlan;
  onUpgradeToBusiness: () => void;
}

export function PtoAiAssistantTab({
  state,
  analytics,
  plan,
  onUpgradeToBusiness,
}: PtoAiAssistantTabProps) {
  const [selectedScenario, setSelectedScenario] = useState("overpay");
  const [attachedFileName, setAttachedFileName] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const [messages, setMessages] = useState<
    Array<{ id: string; role: "user" | "assistant"; text: string }>
  >([
    {
      id: "welcome",
      role: "assistant",
      text: "Выберите готовый сценарий слева или задайте вопрос текстом / голосом — я проверю смету, накладные и приёмку по вашему объекту и выдам сводку в тенге ₸.",
    },
  ]);

  if (plan === "START") {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 mx-auto flex items-center justify-center">
          <Bot className="w-6 h-6" />
        </div>
        <div className="space-y-1 max-w-lg mx-auto">
          <h2 className="text-base font-bold text-slate-900">
            ИИ-помощник доступен на тарифе «Бизнес»
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Автоматический поиск переплат, проверка недостач и конструктор
            отчётов для руководителя входят в тариф «Бизнес» (10 000 ₸ / мес).
          </p>
        </div>
        <button
          type="button"
          onClick={onUpgradeToBusiness}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
        >
          <Crown className="w-4 h-4" />
          <span>Перейти на «Бизнес» (10 000 ₸ / мес)</span>
        </button>
      </div>
    );
  }

  const runPrompt = async (textOverride?: string) => {
    const raw = (textOverride ?? query).trim();
    if (!raw || loading) return;

    const fullUserMsg = attachedFileName
      ? `${raw} (прикреплён файл: ${attachedFileName})`
      : raw;

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text: fullUserMsg },
    ]);
    if (!textOverride) setQuery("");
    setLoading(true);

    const localAnswer = buildPtoAiExecutiveAnswer(raw, state, analytics);

    try {
      const headers = getOpenAiHeaders();
      if (headers["x-openai-api-key"]) {
        const res = await fetch("/api/chatgpt", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...headers },
          body: JSON.stringify({
            language: "ru",
            mode: "pto_engineer",
            messages: [
              {
                role: "user",
                content: `Сделай ясный деловой отчёт для руководителя строительства РК строго по живым данным объекта (валюта ₸):\n\n${localAnswer}\n\nЗапрос: ${fullUserMsg}`,
              },
            ],
          }),
        });
        const data = (await res.json()) as { reply?: string };
        if (res.ok && data.reply) {
          setMessages((prev) => [
            ...prev,
            { id: `a-${Date.now()}`, role: "assistant", text: data.reply! },
          ]);
          return;
        }
      }
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", text: localAnswer },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", text: localAnswer },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const toggleVoice = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    if (typeof window === "undefined") return;
    const SpeechRec =
      (
        window as unknown as {
          SpeechRecognition?: new () => {
            lang: string;
            interimResults: boolean;
            onresult: (ev: {
              results: ArrayLike<ArrayLike<{ transcript: string }>>;
            }) => void;
            onend: () => void;
            onerror: () => void;
            start: () => void;
            stop: () => void;
          };
          webkitSpeechRecognition?: new () => {
            lang: string;
            interimResults: boolean;
            onresult: (ev: {
              results: ArrayLike<ArrayLike<{ transcript: string }>>;
            }) => void;
            onend: () => void;
            onerror: () => void;
            start: () => void;
            stop: () => void;
          };
        }
      ).SpeechRecognition ||
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => {
            lang: string;
            interimResults: boolean;
            onresult: (ev: {
              results: ArrayLike<ArrayLike<{ transcript: string }>>;
            }) => void;
            onend: () => void;
            onerror: () => void;
            start: () => void;
            stop: () => void;
          };
        }
      ).webkitSpeechRecognition;

    if (!SpeechRec) return;

    const rec = new SpeechRec();
    rec.lang = "ru-RU";
    rec.interimResults = true;
    rec.onresult = (ev) => {
      let transcript = "";
      for (let i = 0; i < ev.results.length; i += 1) {
        transcript += ev.results[i][0]?.transcript ?? "";
      }
      setQuery(transcript.trim());
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  return (
    <div className="space-y-5">
      {/* Armeta 2-Step Task + Dropzone Header */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Step 1: Ready Task Cards */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              1. Готовые задачи ИИ-помощника
            </h2>
            <span className="text-[11px] text-slate-500">
              Нажмите на карточку для запуска
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {READY_SCENARIOS.map((sc) => {
              const active = selectedScenario === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    setSelectedScenario(sc.id);
                    void runPrompt(sc.prompt);
                  }}
                  className={`text-left rounded-xl border p-3.5 transition-all space-y-1 ${
                    active
                      ? "bg-blue-50/40 border-blue-600 ring-1 ring-blue-600/20"
                      : "bg-white border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      {sc.title}
                    </span>
                    {active && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {sc.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Drag & Drop File Zone */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-900">
            2. Дополнительно: файлы для сверки
          </h2>
          <label className="flex-1 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-blue-50/40 hover:border-blue-400 transition-colors p-5 flex flex-col items-center justify-center text-center gap-2 cursor-pointer">
            <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-blue-600">
              <Upload className="w-4 h-4" />
            </div>
            <div className="text-xs font-semibold text-slate-900">
              {attachedFileName
                ? `Прикреплён: ${attachedFileName}`
                : "Перетащите смету или накладную (Excel / PDF)"}
            </div>
            <div className="text-[11px] text-slate-500">
              ИИ учтёт прикреплённый файл в ответе
            </div>
            <input
              type="file"
              accept=".xlsx,.xls,.csv,.pdf,.png,.jpg,.jpeg"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setAttachedFileName(f.name);
              }}
            />
          </label>
        </div>
      </div>

      {/* Interactive Chat + Mobile Quick Chips + Voice Input */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
            <Sparkles className="w-4 h-4 text-blue-600" />
            <span>Отчёт и диалог по объекту «{state.project.name}»</span>
          </div>
        </div>

        <div className="p-4 space-y-3 max-h-[380px] overflow-y-auto">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${
                m.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[92%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap tabular-nums ${
                  m.role === "user"
                    ? "bg-blue-600 text-white"
                    : "bg-slate-50 border border-slate-200 text-slate-800"
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
        </div>

        <div className="p-3.5 border-t border-slate-200 bg-slate-50/70 space-y-2.5">
          {/* Quick Mobile Chips */}
          <div className="flex flex-wrap gap-1.5">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => void runPrompt(chip)}
                className="px-3 py-1.5 rounded-full bg-white border border-slate-200 hover:border-blue-400 text-[11px] font-medium text-slate-700 hover:text-blue-700 transition-colors"
              >
                {chip}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runPrompt();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Спросите про переплаты, объёмы или недостачи..."
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:border-blue-600"
            />
            <button
              type="button"
              onClick={toggleVoice}
              title="Голосовой ввод"
              className={`p-2.5 rounded-xl border transition-colors ${
                listening
                  ? "bg-red-50 border-red-300 text-red-600"
                  : "bg-white border-slate-300 text-slate-600 hover:text-slate-900"
              }`}
            >
              {listening ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-45"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
