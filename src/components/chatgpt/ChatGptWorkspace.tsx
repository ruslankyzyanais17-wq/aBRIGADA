"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  MessageSquarePlus,
  Send,
  Settings2,
  Sparkles,
  Trash2,
  Volume2,
} from "lucide-react";
import { AppLanguage } from "@/types/document";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  CHATGPT_MODELS,
  ChatGptModel,
  clearOpenAiApiKey,
  getOpenAiHeaders,
  loadOpenAiConfig,
  saveOpenAiConfig,
} from "@/lib/openaiClient";
import { buildActiveEstimateContext } from "@/lib/estimateStore";
import { EstimateSourcePanel } from "@/components/ai/EstimateSourcePanel";
import {
  VoiceMicButton,
  VoiceSpeakerToggle,
  VoiceStatusBar,
  speakAiText,
  useVoiceAssistant,
} from "@/components/ai/VoiceAssistantControls";

type ChatGptMode = "pto_engineer" | "norms_expert" | "general";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  model?: string;
  totalTokens?: number | null;
  createdAt: string;
}

interface ChatSession {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

const SESSIONS_STORAGE_KEY = "abrigada_chatgpt_sessions_v1";

const COPY: Record<
  AppLanguage,
  {
    pageTitle: string;
    pageSubtitle: string;
    connectedServer: string;
    connectedClient: string;
    demoMode: string;
    settingsTitle: string;
    apiKeyLabel: string;
    apiKeyPlaceholder: string;
    baseUrlLabel: string;
    modelLabel: string;
    modeLabel: string;
    verifySaveBtn: string;
    verifying: string;
    disconnectBtn: string;
    savedOk: string;
    keyLocalHint: string;
    modes: Record<ChatGptMode, string>;
    chatsTitle: string;
    newChatBtn: string;
    emptyChatTitle: string;
    emptyChatSubtitle: string;
    inputPlaceholder: string;
    thinking: string;
    copyBtn: string;
    copiedBtn: string;
    readAloudTitle: string;
    clearChatBtn: string;
    quickPrompts: string[];
  }
> = {
  ru: {
    pageTitle: "Интеграция с ChatGPT (OpenAI)",
    pageSubtitle:
      "Прямой чат с GPT-4o / GPT-4.1 для инженеров ПТО, расчётов и норм РК — плюс единое подключение ChatGPT ко всем модулям aBRIGADA",
    connectedServer: "ChatGPT подключён (Сервер Vercel)",
    connectedClient: "ChatGPT подключён (Ваш API-ключ)",
    demoMode: "Демо-режим — подключите ключ OpenAI",
    settingsTitle: "Подключение OpenAI / ChatGPT",
    apiKeyLabel: "OpenAI API Key (sk-...)",
    apiKeyPlaceholder: "sk-proj-...",
    baseUrlLabel: "Base URL (опционально)",
    modelLabel: "Модель ChatGPT",
    modeLabel: "Режим ассистента",
    verifySaveBtn: "Проверить и сохранить",
    verifying: "Проверка...",
    disconnectBtn: "Сбросить ключ",
    savedOk: "Подключение к ChatGPT успешно подтверждено!",
    keyLocalHint:
      "Ключ хранится только в вашем браузере и автоматически подключает ChatGPT + OpenAI Whisper во всей платформе.",
    modes: {
      pto_engineer: "Инженер ПТО РК",
      norms_expert: "Эксперт СН РК / ГОСТ",
      general: "Универсальный ChatGPT",
    },
    chatsTitle: "Диалоги",
    newChatBtn: "Новый чат",
    emptyChatTitle: "Задайте любой вопрос ChatGPT",
    emptyChatSubtitle:
      "Расчёт объёмов и материалов, проверка норм СН РК / СП РК / ГОСТ, составление официальных писем, анализ дефектов или свободный диалог.",
    inputPlaceholder:
      "Напишите или надиктуйте вопрос для ChatGPT (Enter — отправить)...",
    thinking: "ChatGPT формирует ответ...",
    copyBtn: "Копировать",
    copiedBtn: "Скопировано",
    readAloudTitle: "Озвучить ответ",
    clearChatBtn: "Очистить чат",
    quickPrompts: [
      "Рассчитай объём бетона B25 с запасом 3% на фундаментную плиту 18×12×0.45 м и перечисли акты для сдачи технадзору РК.",
      "Какие требования СН РК и СП РК действуют к зимнему бетонированию монолитных колонн?",
      "Составь официальное письмо заказчику о переносе сроков из-за задержки поставки арматуры А500С.",
      "Сделай чек-лист приёмки скрытых работ перед заливкой монолитного перекрытия.",
    ],
  },
  kz: {
    pageTitle: "ChatGPT (OpenAI) интеграциясы",
    pageSubtitle:
      "ӨТБ инженерлеріне, есептеулерге және ҚР нормаларына арналған тікелей GPT-4o / GPT-4.1 чаты — және бүкіл aBRIGADA платформасына бірыңғай қосылу",
    connectedServer: "ChatGPT қосылған (Vercel сервері)",
    connectedClient: "ChatGPT қосылған (Сіздің API кілтіңіз)",
    demoMode: "Демо-режим — OpenAI кілтін қосыңыз",
    settingsTitle: "OpenAI / ChatGPT баптаулары",
    apiKeyLabel: "OpenAI API кілті (sk-...)",
    apiKeyPlaceholder: "sk-proj-...",
    baseUrlLabel: "Base URL (міндетті емес)",
    modelLabel: "ChatGPT үлгісі",
    modeLabel: "Ассистент режимі",
    verifySaveBtn: "Тексеру және сақтау",
    verifying: "Тексерілуде...",
    disconnectBtn: "Кілтті өшіру",
    savedOk: "ChatGPT қосылымы сәтті расталды!",
    keyLocalHint:
      "Кілт тек сіздің браузеріңізде сақталады және бүкіл платформада ChatGPT + OpenAI Whisper қосады.",
    modes: {
      pto_engineer: "ҚР ӨТБ инженері",
      norms_expert: "ҚН ҚР / МЕМСТ сарапшысы",
      general: "Әмбебап ChatGPT",
    },
    chatsTitle: "Диалогтар",
    newChatBtn: "Жаңа чат",
    emptyChatTitle: "ChatGPT-ге кез келген сұрақ қойыңыз",
    emptyChatSubtitle:
      "Материалдар көлемін есептеу, ҚН ҚР / ҚЕ ҚР / МЕМСТ талаптарын тексеру, ресми хаттар дайындау немесе еркін диалог.",
    inputPlaceholder:
      "ChatGPT-ге сұрақ жазыңыз немесе дауыспен айтыңыз (Enter — жіберу)...",
    thinking: "ChatGPT жауап дайындауда...",
    copyBtn: "Көшіру",
    copiedBtn: "Көшірілді",
    readAloudTitle: "Дауыстап оқу",
    clearChatBtn: "Чатты тазалау",
    quickPrompts: [
      "18×12×0.45 м іргетас плитасына B25 бетон көлемін 3% қормен есептеп, ҚР техқадағалауына тапсыратын актілерді ата.",
      "Монолитті бағаналарды қыста бетондауға қандай ҚН ҚР және ҚЕ ҚР талаптары қолданылады?",
      "А500С арматурасын жеткізу кешіккеніне байланысты тапсырыс берушіге ресми хат жаз.",
      "Монолитті жабынды құяр алдындағы жасырын жұмыстарды қабылдау чек-парағын жаса.",
    ],
  },
  en: {
    pageTitle: "ChatGPT (OpenAI) Integration",
    pageSubtitle:
      "Direct GPT-4o / GPT-4.1 chat for construction engineers & KZ codes — plus unified OpenAI connection across all aBRIGADA modules",
    connectedServer: "ChatGPT Connected (Vercel Server)",
    connectedClient: "ChatGPT Connected (Your API Key)",
    demoMode: "Demo Mode — Connect OpenAI Key",
    settingsTitle: "OpenAI / ChatGPT Connection",
    apiKeyLabel: "OpenAI API Key (sk-...)",
    apiKeyPlaceholder: "sk-proj-...",
    baseUrlLabel: "Base URL (optional)",
    modelLabel: "ChatGPT Model",
    modeLabel: "Assistant Mode",
    verifySaveBtn: "Verify & Save",
    verifying: "Verifying...",
    disconnectBtn: "Remove Key",
    savedOk: "ChatGPT connection verified successfully!",
    keyLocalHint:
      "Your key stays in your browser localStorage and powers ChatGPT + OpenAI Whisper across the entire platform.",
    modes: {
      pto_engineer: "KZ PTO Engineer",
      norms_expert: "SN RK / GOST Expert",
      general: "General ChatGPT",
    },
    chatsTitle: "Conversations",
    newChatBtn: "New Chat",
    emptyChatTitle: "Ask ChatGPT Anything",
    emptyChatSubtitle:
      "Material & concrete calculations, SN RK / SP RK / GOST checks, official letters, defect analysis, or general Q&A.",
    inputPlaceholder:
      "Type or dictate your question for ChatGPT (Enter to send)...",
    thinking: "ChatGPT is thinking...",
    copyBtn: "Copy",
    copiedBtn: "Copied",
    readAloudTitle: "Read aloud",
    clearChatBtn: "Clear chat",
    quickPrompts: [
      "Calculate B25 concrete volume with 3% waste for an 18×12×0.45 m foundation slab and list required KZ acceptance acts.",
      "What are the SN RK / SP RK requirements for winter concreting of monolithic columns?",
      "Draft an official letter to the client requesting a schedule extension due to A500C rebar delivery delay.",
      "Create a hidden-works pre-pour inspection checklist for a monolithic concrete slab.",
    ],
  },
};

function renderFormattedLine(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-navy-950">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="px-1 py-0.5 rounded bg-navy-100/80 text-navy-900 font-mono text-[11px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function FormattedMessage({ content }: { content: string }) {
  const lines = content.split("\n");
  return (
    <div className="space-y-1.5 text-xs leading-relaxed">
      {lines.map((raw, idx) => {
        const line = raw.trim();
        if (!line) return <div key={idx} className="h-1" />;
        if (line.startsWith("### ")) {
          return (
            <h4 key={idx} className="font-bold text-[12.5px] text-navy-950 pt-1">
              {renderFormattedLine(line.slice(4))}
            </h4>
          );
        }
        if (line.startsWith("## ")) {
          return (
            <h3 key={idx} className="font-bold text-[13px] text-navy-950 pt-1">
              {renderFormattedLine(line.slice(3))}
            </h3>
          );
        }
        if (line.startsWith("> ")) {
          return (
            <div
              key={idx}
              className="pl-2.5 border-l-2 border-navy-400 text-graphite-700 italic"
            >
              {renderFormattedLine(line.slice(2))}
            </div>
          );
        }
        if (line.startsWith("- ") || line.startsWith("* ")) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-navy-700 font-bold shrink-0">•</span>
              <span>{renderFormattedLine(line.slice(2))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderFormattedLine(line)}</p>;
      })}
    </div>
  );
}

function createEmptySession(title: string): ChatSession {
  return {
    id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    updatedAt: new Date().toISOString(),
    messages: [],
  };
}

export function ChatGptWorkspace() {
  const { language } = useLanguage();
  const tr = COPY[language];

  const [serverConfigured, setServerConfigured] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [baseUrlInput, setBaseUrlInput] = useState("https://api.openai.com/v1");
  const [model, setModel] = useState<ChatGptModel>("gpt-4o-mini");
  const [mode, setMode] = useState<ChatGptMode>("pto_engineer");
  const [settingsOpen, setSettingsOpen] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [verifyFeedback, setVerifyFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [hasClientKey, setHasClientKey] = useState(false);

  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>("");
  const [promptInput, setPromptInput] = useState("");
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [voiceTtsEnabled, setVoiceTtsEnabled] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Hydrate saved OpenAI config & chat sessions
  useEffect(() => {
    const cfg = loadOpenAiConfig();
    setApiKeyInput(cfg.apiKey);
    setHasClientKey(Boolean(cfg.apiKey));
    setModel(cfg.model);
    setBaseUrlInput(cfg.baseUrl);
    if (cfg.apiKey) setSettingsOpen(false);

    fetch("/api/chatgpt/status", { headers: getOpenAiHeaders() })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { serverConfigured?: boolean } | null) => {
        if (data?.serverConfigured) {
          setServerConfigured(true);
          setSettingsOpen(false);
        }
      })
      .catch(() => {});

    try {
      const raw = window.localStorage.getItem(SESSIONS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ChatSession[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSessions(parsed);
          setActiveSessionId(parsed[0].id);
          return;
        }
      }
    } catch {
      // Ignore invalid storage
    }

    const initial = createEmptySession("Новый диалог");
    setSessions([initial]);
    setActiveSessionId(initial.id);
  }, []);

  useEffect(() => {
    if (sessions.length === 0) return;
    try {
      window.localStorage.setItem(
        SESSIONS_STORAGE_KEY,
        JSON.stringify(sessions.slice(0, 20))
      );
    } catch {
      // Ignore quota
    }
  }, [sessions]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? sessions[0] ?? null,
    [sessions, activeSessionId]
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeSession?.messages.length, sending]);

  const handleModelChange = (nextModel: ChatGptModel) => {
    setModel(nextModel);
    const current = loadOpenAiConfig();
    saveOpenAiConfig({ ...current, model: nextModel });
  };

  const handleVerifyAndSave = async () => {
    setVerifying(true);
    setVerifyFeedback(null);

    const nextCfg = {
      apiKey: apiKeyInput.trim(),
      model,
      baseUrl: baseUrlInput.trim() || "https://api.openai.com/v1",
    };
    saveOpenAiConfig(nextCfg);
    setHasClientKey(Boolean(nextCfg.apiKey));

    try {
      const res = await fetch("/api/chatgpt/status", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getOpenAiHeaders() },
        body: JSON.stringify({ model }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setVerifyFeedback({
          ok: false,
          text: data.error || "Ошибка проверки ключа OpenAI.",
        });
      } else {
        setVerifyFeedback({ ok: true, text: tr.savedOk });
      }
    } catch {
      setVerifyFeedback({
        ok: false,
        text: "Не удалось проверить подключение к OpenAI.",
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleDisconnectKey = () => {
    clearOpenAiApiKey();
    setApiKeyInput("");
    setHasClientKey(false);
    setVerifyFeedback(null);
  };

  const handleNewChat = () => {
    const fresh = createEmptySession(tr.newChatBtn);
    setSessions((prev) => [fresh, ...prev]);
    setActiveSessionId(fresh.id);
  };

  const handleDeleteChat = (id: string) => {
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (next.length === 0) {
        const fresh = createEmptySession(tr.newChatBtn);
        setActiveSessionId(fresh.id);
        return [fresh];
      }
      if (activeSessionId === id) {
        setActiveSessionId(next[0].id);
      }
      return next;
    });
  };

  const handleClearActiveChat = () => {
    if (!activeSession) return;
    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id
          ? { ...s, title: tr.newChatBtn, messages: [] }
          : s
      )
    );
  };

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? promptInput).trim();
    if (!text || sending || !activeSession) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };

    const sessionId = activeSession.id;
    const historyForApi = [...activeSession.messages, userMsg].map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              title:
                s.messages.length === 0
                  ? text.slice(0, 42) + (text.length > 42 ? "…" : "")
                  : s.title,
              updatedAt: new Date().toISOString(),
              messages: [...s.messages, userMsg],
            }
          : s
      )
    );

    if (!overrideText) setPromptInput("");
    setSending(true);

    try {
      const res = await fetch("/api/chatgpt", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getOpenAiHeaders() },
        body: JSON.stringify({
          messages: historyForApi,
          language,
          mode,
          model,
          estimateContext: buildActiveEstimateContext(),
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        model?: string;
        totalTokens?: number | null;
        error?: string;
      };

      const replyText =
        res.ok && data.reply
          ? data.reply
          : data.error || "Ошибка ответа ChatGPT.";

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: replyText,
        model: data.model,
        totalTokens: data.totalTokens ?? null,
        createdAt: new Date().toISOString(),
      };

      setSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                updatedAt: new Date().toISOString(),
                messages: [...s.messages, assistantMsg],
              }
            : s
        )
      );

      if (voiceTtsEnabled && res.ok && data.reply) {
        speakAiText(data.reply, language);
      }
    } catch {
      const errMsg: ChatMessage = {
        id: `e-${Date.now()}`,
        role: "assistant",
        content: "Сетевая ошибка при обращении к ChatGPT API.",
        createdAt: new Date().toISOString(),
      };
      setSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId
            ? { ...s, messages: [...s.messages, errMsg] }
            : s
        )
      );
    } finally {
      setSending(false);
    }
  };

  const voice = useVoiceAssistant({
    language,
    currentText: promptInput,
    onTextChange: setPromptInput,
    onAutoSend: (finalText) => {
      setPromptInput("");
      void handleSend(finalText);
    },
  });

  const handleCopyMessage = async (msg: ChatMessage) => {
    await navigator.clipboard.writeText(msg.content);
    setCopiedId(msg.id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const isConnected = hasClientKey || serverConfigured;

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-950 flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shadow-sm">
              <Sparkles className="w-4 h-4" />
            </span>
            {tr.pageTitle}
          </h1>
          <p className="text-sm text-graphite-600 mt-1">{tr.pageSubtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
              isConnected
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-amber-50 text-amber-800 border-amber-200"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isConnected ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            {hasClientKey
              ? tr.connectedClient
              : serverConfigured
              ? tr.connectedServer
              : tr.demoMode}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: OpenAI Settings + Chat History */}
        <div className="xl:col-span-4 space-y-4">
          {/* OpenAI Connection Card */}
          <div className="bg-white rounded-xl border border-graphite-200 shadow-sm overflow-hidden">
            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              className="w-full px-4 py-3 bg-graphite-50/70 hover:bg-graphite-50 flex items-center justify-between gap-2 text-left transition-colors"
            >
              <span className="inline-flex items-center gap-2 text-xs font-bold text-navy-950">
                <Settings2 className="w-4 h-4 text-emerald-600" />
                {tr.settingsTitle}
              </span>
              <span className="text-[11px] font-mono text-graphite-500">
                {model}
              </span>
            </button>

            <div className="p-4 border-t border-graphite-200 space-y-3">
              {/* Model & Mode Selectors (always visible) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                    {tr.modelLabel}
                  </label>
                  <select
                    value={model}
                    onChange={(e) =>
                      handleModelChange(e.target.value as ChatGptModel)
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-medium rounded-lg border border-graphite-300 bg-white"
                  >
                    {CHATGPT_MODELS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label} —{" "}
                        {language === "kz"
                          ? m.descKz
                          : language === "en"
                          ? m.descEn
                          : m.descRu}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                    {tr.modeLabel}
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      ["pto_engineer", "norms_expert", "general"] as ChatGptMode[]
                    ).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMode(m)}
                        className={`px-2 py-1.5 rounded-lg text-[10.5px] font-semibold border transition-colors ${
                          mode === m
                            ? "bg-navy-900 text-white border-navy-900"
                            : "bg-white text-graphite-700 border-graphite-300 hover:bg-graphite-50"
                        }`}
                      >
                        {tr.modes[m]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* API Key Section */}
              {settingsOpen && (
                <div className="pt-2 border-t border-graphite-100 space-y-2.5">
                  <div>
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-graphite-700 mb-1">
                      <KeyRound className="w-3.5 h-3.5 text-navy-700" />
                      {tr.apiKeyLabel}
                    </label>
                    <div className="relative">
                      <input
                        type={showKey ? "text" : "password"}
                        value={apiKeyInput}
                        onChange={(e) => setApiKeyInput(e.target.value)}
                        placeholder={tr.apiKeyPlaceholder}
                        autoComplete="off"
                        className="w-full pl-3 pr-9 py-1.5 text-xs font-mono rounded-lg border border-graphite-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowKey((s) => !s)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-graphite-400 hover:text-graphite-700"
                      >
                        {showKey ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                      {tr.baseUrlLabel}
                    </label>
                    <input
                      type="url"
                      value={baseUrlInput}
                      onChange={(e) => setBaseUrlInput(e.target.value)}
                      placeholder="https://api.openai.com/v1"
                      className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-graphite-300 bg-white"
                    />
                  </div>

                  <p className="text-[10.5px] text-graphite-500 leading-snug">
                    {tr.keyLocalHint}
                  </p>

                  {verifyFeedback && (
                    <div
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] border flex items-start gap-1.5 ${
                        verifyFeedback.ok
                          ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                          : "bg-red-50 border-red-200 text-red-700"
                      }`}
                    >
                      {verifyFeedback.ok && (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      )}
                      <span>{verifyFeedback.text}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={verifying}
                      onClick={handleVerifyAndSave}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                    >
                      {verifying ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>{tr.verifying}</span>
                        </>
                      ) : (
                        <span>{tr.verifySaveBtn}</span>
                      )}
                    </button>
                    {hasClientKey && (
                      <button
                        type="button"
                        onClick={handleDisconnectKey}
                        className="px-2.5 py-1.5 rounded-lg border border-graphite-300 text-xs font-medium text-graphite-600 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors"
                      >
                        {tr.disconnectBtn}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Uploaded Estimates & Source Docs for ChatGPT */}
          <EstimateSourcePanel language={language} defaultOpen={true} />

          {/* Conversation History Card */}
          <div className="bg-white rounded-xl border border-graphite-200 shadow-sm overflow-hidden">
            <div className="px-4 py-2.5 border-b border-graphite-200 flex items-center justify-between">
              <span className="text-xs font-bold text-navy-950">
                {tr.chatsTitle}
              </span>
              <button
                type="button"
                onClick={handleNewChat}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-navy-900 text-white text-[11px] font-semibold hover:bg-navy-800 transition-colors"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>{tr.newChatBtn}</span>
              </button>
            </div>
            <div className="p-2 space-y-1 max-h-[260px] overflow-y-auto">
              {sessions.map((s) => {
                const active = s.id === activeSession?.id;
                return (
                  <div
                    key={s.id}
                    className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                      active
                        ? "bg-navy-50 text-navy-950 font-semibold border border-navy-200"
                        : "text-graphite-700 hover:bg-graphite-50"
                    }`}
                    onClick={() => setActiveSessionId(s.id)}
                  >
                    <span className="truncate flex-1">{s.title}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteChat(s.id);
                      }}
                      className="p-1 rounded text-graphite-400 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Live ChatGPT Conversation */}
        <div className="xl:col-span-8 bg-white rounded-xl border border-graphite-200 shadow-sm flex flex-col overflow-hidden h-[calc(100vh-200px)] min-h-[580px]">
          <div className="px-4 py-3 bg-navy-950 text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Bot className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-xs font-bold truncate">
                ChatGPT • {model} ({tr.modes[mode]})
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <VoiceSpeakerToggle
                enabled={voiceTtsEnabled}
                language={language}
                onToggle={() => setVoiceTtsEnabled((v) => !v)}
                variant="dark"
              />
              {activeSession && activeSession.messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearActiveChat}
                  className="px-2 py-1 rounded text-[11px] font-medium text-navy-200 hover:text-white hover:bg-white/10 transition-colors"
                >
                  {tr.clearChatBtn}
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {!activeSession || activeSession.messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto py-8 space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-base font-bold text-navy-950">
                    {tr.emptyChatTitle}
                  </h2>
                  <p className="text-xs text-graphite-500 leading-relaxed">
                    {tr.emptyChatSubtitle}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full pt-2">
                  {tr.quickPrompts.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => handleSend(q)}
                      className="text-left p-3 rounded-xl border border-graphite-200 bg-graphite-50/70 hover:bg-navy-50 hover:border-navy-300 text-[11.5px] text-graphite-700 hover:text-navy-950 transition-colors leading-snug"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {activeSession.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-3 ${
                        msg.role === "user"
                          ? "bg-navy-900 text-white text-xs leading-relaxed"
                          : "bg-graphite-50 text-graphite-900 border border-graphite-200"
                      }`}
                    >
                      {msg.role === "user" ? (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      ) : (
                        <FormattedMessage content={msg.content} />
                      )}

                      {msg.role === "assistant" && (
                        <div className="mt-2.5 pt-2 border-t border-graphite-200/80 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-graphite-500">
                          <span>
                            {msg.model || "ChatGPT"}
                            {msg.totalTokens
                              ? ` • ${msg.totalTokens} tokens`
                              : ""}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => speakAiText(msg.content, language)}
                              title={tr.readAloudTitle}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-graphite-200/70 text-graphite-600"
                            >
                              <Volume2 className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyMessage(msg)}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-graphite-200/70 text-graphite-600"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span className="text-emerald-700">
                                    {tr.copiedBtn}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>{tr.copyBtn}</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {sending && (
                  <div className="flex items-center gap-2 text-xs text-graphite-500 px-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                    <span>{tr.thinking}</span>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          {/* Input Area + Voice Assistant */}
          <div className="p-3.5 border-t border-graphite-200 bg-graphite-50 space-y-2">
            <VoiceStatusBar
              language={language}
              phase={voice.phase}
              elapsedSec={voice.elapsedSec}
              modelProgress={voice.modelProgress}
              engineLabel={voice.engineLabel}
              audioLevel={voice.audioLevel}
              liveFinalText={voice.liveFinalText}
              liveInterimText={voice.liveInterimText}
              whisperProfile={voice.whisperProfile}
              usingCloudStt={voice.usingCloudStt}
              onChangeWhisperProfile={voice.setWhisperProfile}
              error={voice.error}
              canSend={Boolean(promptInput.trim())}
              onStop={() => voice.stop(false)}
              onStopAndSend={() => voice.stop(true)}
              onClearError={voice.clearError}
            />

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (voice.isActive) voice.stop(false);
                handleSend();
              }}
              className="flex items-end gap-2"
            >
              <textarea
                rows={2}
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (voice.isActive) voice.stop(false);
                    handleSend();
                  }
                }}
                placeholder={tr.inputPlaceholder}
                className="flex-1 px-3 py-2 text-xs rounded-lg border border-graphite-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20 resize-none"
              />
              <VoiceMicButton
                language={language}
                phase={voice.phase}
                disabled={sending}
                onToggle={voice.toggle}
              />
              <button
                type="submit"
                disabled={sending || !promptInput.trim()}
                className="px-4 py-2.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
