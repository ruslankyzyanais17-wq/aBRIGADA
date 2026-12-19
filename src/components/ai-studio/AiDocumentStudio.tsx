"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bot,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Edit3,
  Eye,
  FileCode2,
  FileDown,
  FileText,
  FileUp,
  Loader2,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import {
  AiDetailLevel,
  AiStudioCategory,
  AiStudioResponse,
  AiStudioStyle,
  AppLanguage,
  SignatoryRecord,
} from "@/types/document";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { useAuth } from "@/lib/auth/AuthContext";
import { NEW_MODULES_I18N } from "@/lib/i18n/newModulesTranslations";
import { exportA4ElementToPdf } from "@/lib/pdfExport";
import { getOpenAiHeaders } from "@/lib/openaiClient";
import { buildActiveEstimateContext } from "@/lib/estimateStore";
import { EstimateSourcePanel } from "@/components/ai/EstimateSourcePanel";
import {
  A4TypographySettings,
  DEFAULT_A4_TYPOGRAPHY,
  getA4FontMeta,
} from "@/lib/a4Typography";
import {
  exportMarkdownToWordDocx,
  importWordDocxToMarkdown,
} from "@/lib/wordExport";
import {
  PaginatedA4Document,
  StudioSignatoryRow,
} from "./PaginatedA4Document";
import { EditableA4Document } from "./EditableA4Document";
import {
  VoiceMicButton,
  VoiceSpeakerToggle,
  VoiceStatusBar,
  speakAiText,
  useVoiceAssistant,
} from "@/components/ai/VoiceAssistantControls";

interface StudioMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  meta?: string;
}

const STUDIO_STORAGE_KEY = "abrigada_ai_studio_v1";

const CATEGORY_KEYS: AiStudioCategory[] = [
  "tz",
  "ppr",
  "explanatory",
  "inspection",
  "defect",
  "letter",
  "analytics",
  "custom",
];

const PAGE_PRESETS = [1, 2, 3, 4, 5, 8];

const SIGNATORY_UI: Record<
  AppLanguage,
  {
    sectionTitle: string;
    sectionSubtitle: string;
    addRowBtn: string;
    resetDefaultsBtn: string;
    fromDirectoryPlaceholder: string;
    approvalPlaceholder: string;
    positionPlaceholder: string;
    orgPlaceholder: string;
    fullNamePlaceholder: string;
    datePlaceholder: string;
    removeTitle: string;
    approvalPresets: string[];
    newRowDefaultLabel: string;
    newRowDefaultPosition: string;
  }
> = {
  ru: {
    sectionTitle: "Подписи и руководители проекта",
    sectionSubtitle: "Автоматически добавляются в конец A4-документа и PDF",
    addRowBtn: "Добавить строку подписи",
    resetDefaultsBtn: "Сбросить",
    fromDirectoryPlaceholder: "Заполнить из справочника...",
    approvalPlaceholder: "Гриф (УТВЕРЖДАЮ / СОГЛАСОВАНО)",
    positionPlaceholder: "Должность (напр. Директор / ГИП / Начальник ПТО)",
    orgPlaceholder: "Организация (ТОО / АО)",
    fullNamePlaceholder: "ФИО руководителя или специалиста",
    datePlaceholder: "Дата (напр. 18.12.2026)",
    removeTitle: "Удалить строку подписи",
    approvalPresets: ["УТВЕРЖДАЮ", "СОГЛАСОВАНО", "РАЗРАБОТАЛ", "ПРОВЕРИЛ"],
    newRowDefaultLabel: "СОГЛАСОВАНО",
    newRowDefaultPosition: "Ответственный представитель проекта",
  },
  kz: {
    sectionTitle: "Қолдар және жоба жетекшілері",
    sectionSubtitle: "A4 құжаты мен PDF соңына автоматты түрде қосылады",
    addRowBtn: "Қол қою жолын қосу",
    resetDefaultsBtn: "Бастапқы",
    fromDirectoryPlaceholder: "Анықтамалықтан толтыру...",
    approvalPlaceholder: "Гриф (БЕКІТЕМІН / КЕЛІСІЛДІ)",
    positionPlaceholder: "Лауазымы (мыс. Директор / ЖБИ / ӨТБ бастығы)",
    orgPlaceholder: "Ұйым (ЖШС / АҚ)",
    fullNamePlaceholder: "Жетекшінің немесе маманның А.Ж.Ә.",
    datePlaceholder: "Күні (мыс. 18.12.2026)",
    removeTitle: "Қол жолын жою",
    approvalPresets: ["БЕКІТЕМІН", "КЕЛІСІЛДІ", "ӘЗІРЛЕГЕН", "ТЕКСЕРГЕН"],
    newRowDefaultLabel: "КЕЛІСІЛДІ",
    newRowDefaultPosition: "Жобаның жауапты өкілі",
  },
  en: {
    sectionTitle: "Signatures & Project Leaders",
    sectionSubtitle: "Automatically formatted at the end of A4 sheets & PDF",
    addRowBtn: "Add Signature Row",
    resetDefaultsBtn: "Reset",
    fromDirectoryPlaceholder: "Pick from directory...",
    approvalPlaceholder: "Label (APPROVED BY / AGREED BY)",
    positionPlaceholder: "Position (e.g. Project Director / Chief Engineer)",
    orgPlaceholder: "Organization (LLP / JSC)",
    fullNamePlaceholder: "Full Name of leader or engineer",
    datePlaceholder: "Date (e.g. 18.12.2026)",
    removeTitle: "Remove signature row",
    approvalPresets: ["APPROVED BY", "AGREED BY", "PREPARED BY", "REVIEWED BY"],
    newRowDefaultLabel: "AGREED BY",
    newRowDefaultPosition: "Project Stakeholder / Representative",
  },
};

function createDefaultSignatories(lang: AppLanguage): StudioSignatoryRow[] {
  if (lang === "kz") {
    return [
      {
        id: "sig-customer",
        approvalLabel: "БЕКІТЕМІН",
        position: "Директор / Жоба жетекшісі (Тапсырыс беруші)",
        organization: "«Nomad Development Group» ЖШС",
        fullName: "",
        date: "",
      },
      {
        id: "sig-author",
        approvalLabel: "КЕЛІСІЛДІ",
        position: "Жобаның бас инженері (Авторлық қадағалау)",
        organization: "«АстанаПроектСтрой» ЖШС",
        fullName: "",
        date: "",
      },
      {
        id: "sig-tech",
        approvalLabel: "КЕЛІСІЛДІ",
        position: "Техникалық қадағалау жетекшісі",
        organization: "«ҚазТехҚадағалау-Сервис» ЖШС",
        fullName: "",
        date: "",
      },
      {
        id: "sig-contractor",
        approvalLabel: "ӘЗІРЛЕГЕН",
        position: "ӨТБ бастығы / Бас мердігердің бас инженері",
        organization: "«Бригада-Құрылыс ҚР» ЖШС",
        fullName: "",
        date: "",
      },
    ];
  }

  if (lang === "en") {
    return [
      {
        id: "sig-customer",
        approvalLabel: "APPROVED BY",
        position: "Project Director (Client)",
        organization: "Nomad Development Group LLP",
        fullName: "",
        date: "",
      },
      {
        id: "sig-author",
        approvalLabel: "AGREED BY",
        position: "Chief Project Engineer (Author Supervision)",
        organization: "AstanaProjectStroy LLP",
        fullName: "",
        date: "",
      },
      {
        id: "sig-tech",
        approvalLabel: "AGREED BY",
        position: "Technical Supervision Lead",
        organization: "KazTechSupervision LLP",
        fullName: "",
        date: "",
      },
      {
        id: "sig-contractor",
        approvalLabel: "PREPARED BY",
        position: "PTO Lead / General Contractor Chief Engineer",
        organization: "Brigada-Stroy KZ LLP",
        fullName: "",
        date: "",
      },
    ];
  }

  return [
    {
      id: "sig-customer",
      approvalLabel: "УТВЕРЖДАЮ",
      position: "Директор / Руководитель проекта (Заказчик)",
      organization: "ТОО «Nomad Development Group»",
      fullName: "",
      date: "",
    },
    {
      id: "sig-author",
      approvalLabel: "СОГЛАСОВАНО",
      position: "Главный инженер проекта (Авторский надзор)",
      organization: "ТОО «АстанаПроектСтрой»",
      fullName: "",
      date: "",
    },
    {
      id: "sig-tech",
      approvalLabel: "СОГЛАСОВАНО",
      position: "Руководитель технического надзора",
      organization: "ТОО «КазТехНадзор-Сервис»",
      fullName: "",
      date: "",
    },
    {
      id: "sig-contractor",
      approvalLabel: "РАЗРАБОТАЛ",
      position: "Начальник ПТО / Главный инженер генподрядчика",
      organization: "ТОО «Бригада-Строй РК»",
      fullName: "",
      date: "",
    },
  ];
}

export function AiDocumentStudio() {
  const { language } = useLanguage();
  const { user } = useAuth();
  const tr = NEW_MODULES_I18N[language].studio;
  const sigTr = SIGNATORY_UI[language];
  const previewRef = useRef<HTMLDivElement>(null);
  const topWordInputRef = useRef<HTMLInputElement>(null);

  const [docCategory, setDocCategory] = useState<AiStudioCategory>("ppr");
  const [targetPages, setTargetPages] = useState<number>(3);
  const [detailLevel, setDetailLevel] = useState<AiDetailLevel>("standard");
  const [style, setStyle] = useState<AiStudioStyle>("official_kz");
  const [projectName, setProjectName] = useState<string>(
    "ЖК «Nomad Residence», Блок А (г. Астана)"
  );

  const [promptInput, setPromptInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingWord, setExportingWord] = useState(false);
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<"preview" | "edit">("preview");
  const [typography, setTypography] = useState<A4TypographySettings>(
    DEFAULT_A4_TYPOGRAPHY
  );

  const [voiceTtsEnabled, setVoiceTtsEnabled] = useState(false);

  const [signatoriesOpen, setSignatoriesOpen] = useState(true);
  const [signatories, setSignatories] = useState<StudioSignatoryRow[]>(() =>
    createDefaultSignatories("ru")
  );
  const [savedSignatories, setSavedSignatories] = useState<SignatoryRecord[]>(
    []
  );

  const [docTitle, setDocTitle] = useState(tr.defaultDocTitle);
  const [docContent, setDocContent] = useState("");
  const [renderedPageCount, setRenderedPageCount] = useState<number>(0);
  const [previewZoom, setPreviewZoom] = useState<number>(0.78);
  const [messages, setMessages] = useState<StudioMessage[]>([
    {
      id: "init",
      role: "assistant",
      text: tr.welcome,
    },
  ]);

  // Load saved signatories directory if authenticated
  useEffect(() => {
    if (!user) {
      setSavedSignatories([]);
      return;
    }
    let active = true;
    fetch("/api/signatories")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { signatories?: SignatoryRecord[] } | null) => {
        if (active && Array.isArray(data?.signatories)) {
          setSavedSignatories(data.signatories);
        }
      })
      .catch(() => {
        // Ignore optional directory fetch error
      });
    return () => {
      active = false;
    };
  }, [user]);

  // Sync welcome message & default title with active language
  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) => (m.id === "init" ? { ...m, text: tr.welcome } : m))
    );
    if (!docContent.trim()) {
      setDocTitle(tr.defaultDocTitle);
    }
  }, [tr.welcome, tr.defaultDocTitle, docContent]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STUDIO_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        docTitle?: string;
        docContent?: string;
        docCategory?: AiStudioCategory;
        targetPages?: number;
        signatories?: StudioSignatoryRow[];
        typography?: A4TypographySettings;
      };
      if (parsed.docTitle) setDocTitle(parsed.docTitle);
      if (parsed.docContent) setDocContent(parsed.docContent);
      if (parsed.docCategory) setDocCategory(parsed.docCategory);
      if (parsed.targetPages) setTargetPages(parsed.targetPages);
      if (Array.isArray(parsed.signatories) && parsed.signatories.length > 0) {
        setSignatories(parsed.signatories);
      }
      if (parsed.typography) {
        setTypography({ ...DEFAULT_A4_TYPOGRAPHY, ...parsed.typography });
      }
    } catch {
      // Ignore invalid storage
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STUDIO_STORAGE_KEY,
        JSON.stringify({
          docTitle,
          docContent,
          docCategory,
          targetPages,
          signatories,
          typography,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [docTitle, docContent, docCategory, targetPages, signatories, typography]);

  const updateSignatory = (
    id: string,
    patch: Partial<StudioSignatoryRow>
  ) => {
    setSignatories((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...patch } : row))
    );
  };

  const addSignatoryRow = () => {
    setSignatories((prev) => [
      ...prev,
      {
        id: `sig-${Date.now()}`,
        approvalLabel: sigTr.newRowDefaultLabel,
        position: sigTr.newRowDefaultPosition,
        organization: "",
        fullName: "",
        date: "",
      },
    ]);
  };

  const removeSignatoryRow = (id: string) => {
    setSignatories((prev) => prev.filter((row) => row.id !== id));
  };

  const metrics = useMemo(() => {
    const trimmed = docContent.trim();
    if (!trimmed) {
      return { words: 0, chars: 0, pages: 0, sections: 0 };
    }
    const words = trimmed.split(/\s+/).filter(Boolean).length;
    const chars = trimmed.length;
    const pages = Math.max(0.5, Math.round((words / 280) * 10) / 10);
    const sections = (trimmed.match(/^##\s+/gm) || []).length;
    return { words, chars, pages, sections };
  }, [docContent]);

  const handleSendPrompt = async (override?: {
    prompt: string;
    category?: AiStudioCategory;
    pages?: number;
  }) => {
    const promptText = (override?.prompt ?? promptInput).trim();
    if (!promptText || loading) return;

    const activeCategory = override?.category ?? docCategory;
    const activePages = override?.pages ?? targetPages;

    if (override?.category) setDocCategory(override.category);
    if (override?.pages) setTargetPages(override.pages);

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text: promptText },
    ]);
    if (!override) setPromptInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai-studio", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getOpenAiHeaders() },
        body: JSON.stringify({
          prompt: promptText,
          docCategory: activeCategory,
          targetPages: activePages,
          detailLevel,
          style,
          language,
          projectName,
          currentContent: docContent,
          estimateContext: buildActiveEstimateContext(),
        }),
      });

      const data = (await res.json()) as AiStudioResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || tr.errorFallback);
      }

      setDocTitle(data.title);
      setDocContent(data.content);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: data.reply,
          meta: `${data.model} • ~${data.estimatedPages} ${tr.pageUnitShort} A4 • ${data.wordCount} ${tr.wordsUnit}`,
        },
      ]);
      if (voiceTtsEnabled) {
        speakAiText(data.reply, language);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          text: err instanceof Error ? err.message : tr.errorFallback,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const voice = useVoiceAssistant({
    language,
    currentText: promptInput,
    onTextChange: setPromptInput,
    onAutoSend: (finalText) => {
      setPromptInput("");
      void handleSendPrompt({ prompt: finalText });
    },
  });

  const handleCopy = async () => {
    if (!docContent.trim()) return;
    await navigator.clipboard.writeText(docContent);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadMarkdown = () => {
    if (!docContent.trim()) return;
    const blob = new Blob([docContent], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${docCategory}_${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadWord = async () => {
    if (!docContent.trim() || exportingWord) return;
    setExportingWord(true);
    try {
      await exportMarkdownToWordDocx({
        content: docContent,
        fileName: `${docCategory}_${new Date().toISOString().slice(0, 10)}.docx`,
        signatories,
        language,
        typography,
      });
    } finally {
      setExportingWord(false);
    }
  };

  const handleImportWordFile = async (file: File) => {
    try {
      const imported = await importWordDocxToMarkdown(file);
      setDocTitle(imported.title);
      setDocContent(imported.content);
      setViewMode("edit");
      setMessages((prev) => [
        ...prev,
        {
          id: `imp-${Date.now()}`,
          role: "assistant",
          text:
            language === "kz"
              ? `Word құжаты «${file.name}» сәтті ашылды. Енді оны A4 редакторында өңдеп, AI арқылы толықтырып, Word немесе PDF форматында сақтай аласыз.`
              : language === "en"
              ? `Word document "${file.name}" imported into the A4 Editor. You can now edit it directly, refine it with AI, or export back to Word / PDF.`
              : `Документ Word «${file.name}» успешно загружен в редактор A4. Вы можете редактировать его прямо на листе, доработать через ИИ и выгрузить обратно в Word (.docx) или PDF.`,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `imp-err-${Date.now()}`,
          role: "assistant",
          text:
            language === "kz"
              ? "Word (.docx) файлын оқу сәтсіз аяқталды. Файл пішімін тексеріңіз."
              : language === "en"
              ? "Could not read the Word (.docx) file. Please verify it is a valid .docx document."
              : "Не удалось прочитать файл Word (.docx). Убедитесь, что выбран корректный файл .docx.",
        },
      ]);
    }
  };

  const handleDownloadPdf = async () => {
    if (!docContent.trim()) return;
    if (viewMode !== "preview") {
      setViewMode("preview");
      await new Promise((r) => setTimeout(r, 150));
    }
    setExportingPdf(true);
    await exportA4ElementToPdf(
      previewRef.current,
      `${docCategory}_${new Date().toISOString().slice(0, 10)}.pdf`
    );
    setExportingPdf(false);
  };

  const handleReset = () => {
    setDocContent("");
    setDocTitle(tr.defaultDocTitle);
    setMessages([
      {
        id: `reset-${Date.now()}`,
        role: "assistant",
        text: tr.resetWelcome,
      },
    ]);
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-950 flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-navy-900 text-sky-300 flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </span>
            {tr.pageTitle}
          </h1>
          <p className="text-sm text-graphite-600 mt-1">{tr.pageSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={topWordInputRef}
            type="file"
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                void handleImportWordFile(file);
                e.target.value = "";
              }
            }}
          />
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-graphite-300 bg-white text-xs font-semibold text-graphite-700 hover:bg-graphite-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{tr.newDocBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => topWordInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-graphite-300 bg-white text-xs font-semibold text-graphite-700 hover:bg-graphite-50"
          >
            <FileUp className="w-3.5 h-3.5 text-[#2B579A]" />
            <span>
              {language === "kz"
                ? "Word ашу"
                : language === "en"
                ? "Open .docx"
                : "Открыть .docx"}
            </span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            disabled={!docContent.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-graphite-300 bg-white text-xs font-semibold text-graphite-700 hover:bg-graphite-50 disabled:opacity-50"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">{tr.copiedBtn}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>{tr.copyBtn}</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            disabled={!docContent.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-graphite-300 bg-white text-xs font-semibold text-graphite-700 hover:bg-graphite-50 disabled:opacity-50"
          >
            <FileCode2 className="w-3.5 h-3.5 text-navy-800" />
            <span>{tr.downloadMdBtn}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadWord}
            disabled={!docContent.trim() || exportingWord}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2B579A] text-white text-xs font-semibold hover:bg-[#1E447E] shadow-sm disabled:opacity-50 transition-colors"
          >
            {exportingWord ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FileDown className="w-3.5 h-3.5" />
            )}
            <span>Word (.docx)</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={!docContent.trim() || exportingPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 shadow-sm disabled:opacity-50"
          >
            {exportingPdf ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>{tr.downloadPdfBtn}</span>
          </button>
        </div>
      </div>

      {/* Split-Screen Studio */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-5 space-y-4">
          {/* Parameters Card */}
          <div className="bg-white rounded-xl border border-graphite-200 p-4 shadow-sm space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-graphite-100">
              <span className="text-xs font-bold uppercase tracking-wider text-navy-950">
                {tr.paramsTitle}
              </span>
              <span className="text-[11px] font-semibold text-navy-700 bg-navy-50 px-2 py-0.5 rounded">
                {tr.targetPrefix}
                {targetPages} {tr.pageUnitShort} A4
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                  {tr.docTypeLabel}
                </label>
                <select
                  value={docCategory}
                  onChange={(e) =>
                    setDocCategory(e.target.value as AiStudioCategory)
                  }
                  className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-graphite-300 bg-white focus:outline-none focus:ring-2 focus:ring-navy-800/20"
                >
                  {CATEGORY_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {tr.categories[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                  {tr.projectContextLabel}
                </label>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder={tr.projectContextPlaceholder}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-graphite-300"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-graphite-600 mb-1.5">
                  {tr.pagesLabel}
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {PAGE_PRESETS.map((pg) => (
                    <button
                      key={pg}
                      type="button"
                      onClick={() => setTargetPages(pg)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                        targetPages === pg
                          ? "bg-navy-900 text-white border-navy-900 shadow-sm"
                          : "bg-white text-graphite-700 border-graphite-300 hover:bg-graphite-50"
                      }`}
                    >
                      {pg} {tr.pageUnitShort}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={targetPages}
                    onChange={(e) =>
                      setTargetPages(
                        Math.max(1, Math.min(12, Number(e.target.value) || 1))
                      )
                    }
                    title={tr.customPagesTitle}
                    className="w-16 px-2 py-1.5 text-xs font-mono font-bold text-center rounded-lg border border-graphite-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                  {tr.detailLabel}
                </label>
                <select
                  value={detailLevel}
                  onChange={(e) =>
                    setDetailLevel(e.target.value as AiDetailLevel)
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-graphite-300 bg-white"
                >
                  <option value="concise">{tr.details.concise}</option>
                  <option value="standard">{tr.details.standard}</option>
                  <option value="detailed">{tr.details.detailed}</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                  {tr.styleLabel}
                </label>
                <select
                  value={style}
                  onChange={(e) => setStyle(e.target.value as AiStudioStyle)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-graphite-300 bg-white"
                >
                  <option value="official_kz">{tr.styles.official_kz}</option>
                  <option value="technical_snrk">
                    {tr.styles.technical_snrk}
                  </option>
                  <option value="executive">{tr.styles.executive}</option>
                </select>
              </div>
            </div>
          </div>

          {/* Source Estimates & BOQ Card for AI */}
          <EstimateSourcePanel language={language} defaultOpen={true} />

          {/* Signatories & Project Leaders Card */}
          <div className="bg-white rounded-xl border border-graphite-200 shadow-sm overflow-hidden">
            <button
              type="button"
              onClick={() => setSignatoriesOpen((prev) => !prev)}
              className="w-full px-4 py-3 flex items-center justify-between gap-2 bg-graphite-50/70 hover:bg-graphite-50 transition-colors text-left"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Users className="w-4 h-4 text-navy-800 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-navy-950 flex items-center gap-1.5">
                    <span>{sigTr.sectionTitle}</span>
                    <span className="px-1.5 py-0.5 rounded bg-navy-100 text-navy-900 text-[10px] font-bold">
                      {signatories.length}
                    </span>
                  </div>
                  <p className="text-[10.5px] text-graphite-500 truncate">
                    {sigTr.sectionSubtitle}
                  </p>
                </div>
              </div>
              {signatoriesOpen ? (
                <ChevronUp className="w-4 h-4 text-graphite-500 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-graphite-500 shrink-0" />
              )}
            </button>

            {signatoriesOpen && (
              <div className="p-3.5 border-t border-graphite-200 space-y-2.5">
                <div className="space-y-2 max-h-[290px] overflow-y-auto pr-1">
                  {signatories.map((row, index) => (
                    <div
                      key={row.id}
                      className="rounded-lg border border-graphite-200 bg-graphite-50/50 p-2.5 space-y-2"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono font-bold text-graphite-400 w-4 shrink-0">
                          {index + 1}.
                        </span>
                        <input
                          type="text"
                          value={row.approvalLabel}
                          onChange={(e) =>
                            updateSignatory(row.id, {
                              approvalLabel: e.target.value,
                            })
                          }
                          list={`approval-presets-${row.id}`}
                          placeholder={sigTr.approvalPlaceholder}
                          className="w-32 px-2 py-1 text-[11px] font-bold uppercase rounded border border-graphite-300 bg-white focus:outline-none focus:ring-1 focus:ring-navy-800/30"
                        />
                        <datalist id={`approval-presets-${row.id}`}>
                          {sigTr.approvalPresets.map((preset) => (
                            <option key={preset} value={preset} />
                          ))}
                        </datalist>

                        <input
                          type="text"
                          value={row.position}
                          onChange={(e) =>
                            updateSignatory(row.id, {
                              position: e.target.value,
                            })
                          }
                          placeholder={sigTr.positionPlaceholder}
                          className="flex-1 min-w-0 px-2 py-1 text-[11px] rounded border border-graphite-300 bg-white focus:outline-none focus:ring-1 focus:ring-navy-800/30"
                        />

                        <button
                          type="button"
                          onClick={() => removeSignatoryRow(row.id)}
                          title={sigTr.removeTitle}
                          aria-label={sigTr.removeTitle}
                          className="p-1 rounded text-graphite-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 pl-5">
                        <input
                          type="text"
                          value={row.fullName}
                          onChange={(e) =>
                            updateSignatory(row.id, {
                              fullName: e.target.value,
                            })
                          }
                          placeholder={sigTr.fullNamePlaceholder}
                          className="sm:col-span-5 px-2 py-1 text-[11px] rounded border border-graphite-300 bg-white focus:outline-none focus:ring-1 focus:ring-navy-800/30"
                        />
                        <input
                          type="text"
                          value={row.organization}
                          onChange={(e) =>
                            updateSignatory(row.id, {
                              organization: e.target.value,
                            })
                          }
                          placeholder={sigTr.orgPlaceholder}
                          className="sm:col-span-4 px-2 py-1 text-[11px] rounded border border-graphite-300 bg-white focus:outline-none focus:ring-1 focus:ring-navy-800/30"
                        />
                        <input
                          type="text"
                          value={row.date}
                          onChange={(e) =>
                            updateSignatory(row.id, { date: e.target.value })
                          }
                          placeholder={sigTr.datePlaceholder}
                          className="sm:col-span-3 px-2 py-1 text-[11px] rounded border border-graphite-300 bg-white focus:outline-none focus:ring-1 focus:ring-navy-800/30"
                        />
                      </div>

                      {savedSignatories.length > 0 && (
                        <div className="pl-5">
                          <select
                            defaultValue=""
                            onChange={(e) => {
                              const picked = savedSignatories.find(
                                (s) => s.id === e.target.value
                              );
                              if (!picked) return;
                              updateSignatory(row.id, {
                                fullName: picked.fullName,
                                position: picked.position || row.position,
                                organization:
                                  picked.organization || row.organization,
                              });
                              e.target.value = "";
                            }}
                            className="w-full px-2 py-1 text-[10.5px] rounded border border-navy-200 bg-navy-50/40 text-navy-900"
                          >
                            <option value="">
                              {sigTr.fromDirectoryPlaceholder}
                            </option>
                            {savedSignatories.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.fullName} — {s.position} ({s.organization})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={addSignatoryRow}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 text-white text-[11px] font-semibold hover:bg-navy-800 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{sigTr.addRowBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setSignatories(createDefaultSignatories(language))
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white text-[11px] font-medium text-graphite-600 hover:bg-graphite-50 transition-colors"
                  >
                    {sigTr.resetDefaultsBtn}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Interactive Prompt Chat Card */}
          <div className="bg-white rounded-xl border border-graphite-200 shadow-sm flex flex-col overflow-hidden h-[460px]">
            <div className="px-4 py-2.5 bg-navy-950 text-white flex items-center justify-between text-xs font-semibold gap-2">
              <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                <Sparkles className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <span className="truncate">{tr.chatHeader}</span>
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[10.5px] text-navy-200 hidden sm:inline">
                  {tr.chatSubheader}
                </span>
                <VoiceSpeakerToggle
                  enabled={voiceTtsEnabled}
                  language={language}
                  onToggle={() => setVoiceTtsEnabled((v) => !v)}
                  variant="dark"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${
                    m.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      m.role === "user"
                        ? "bg-navy-900 text-white"
                        : "bg-graphite-100 text-graphite-900 border border-graphite-200"
                    }`}
                  >
                    <p className="whitespace-pre-line">{m.text}</p>
                    {m.meta && (
                      <div className="mt-1.5 pt-1 border-t border-graphite-200/80 text-[10px] text-graphite-500">
                        {m.meta}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex items-center gap-2 text-xs text-graphite-500">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-navy-800" />
                  <span>{tr.generating}</span>
                </div>
              )}
            </div>

            <div className="p-3 border-t border-graphite-200 bg-graphite-50 space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {tr.examples.map((ex) => (
                  <button
                    key={ex.label}
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      handleSendPrompt({
                        prompt: ex.prompt,
                        category: ex.category,
                        pages: ex.pages,
                      })
                    }
                    className="px-2 py-1 rounded-md bg-white border border-graphite-200 hover:border-navy-400 hover:bg-navy-50 text-[10.5px] font-medium text-graphite-700 hover:text-navy-950 transition-colors"
                  >
                    {ex.label}
                  </button>
                ))}
              </div>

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
                  handleSendPrompt();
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
                      handleSendPrompt();
                    }
                  }}
                  placeholder={
                    docContent ? tr.placeholderRefine : tr.placeholderNew
                  }
                  className="flex-1 px-3 py-2 text-xs rounded-lg border border-graphite-300 bg-white focus:outline-none focus:ring-2 focus:ring-navy-800/20 resize-none"
                />
                <VoiceMicButton
                  language={language}
                  phase={voice.phase}
                  disabled={loading}
                  onToggle={voice.toggle}
                />
                <button
                  type="submit"
                  disabled={loading || !promptInput.trim()}
                  className="px-3.5 py-2.5 rounded-lg bg-navy-900 text-white hover:bg-navy-800 disabled:opacity-50 transition-colors shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div className="xl:col-span-7 space-y-3">
          <div className="bg-white rounded-xl border border-graphite-200 px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-navy-950">
                <FileText className="w-4 h-4 text-navy-800" />
                <span className="truncate max-w-[220px]">{docTitle}</span>
              </span>
              <div className="flex items-center gap-2 text-[11px] text-graphite-600">
                <span className="px-2 py-0.5 rounded bg-navy-50 text-navy-900 font-bold border border-navy-200/70">
                  {renderedPageCount > 0 ? renderedPageCount : metrics.pages}{" "}
                  {tr.pageUnitShort} A4
                </span>
                <span>
                  {typography.fontSizePt}pt •{" "}
                  {getA4FontMeta(typography.fontFamily).wordFontName}
                </span>
                <span>
                  • {metrics.words} {tr.wordsUnit}
                </span>
                <span>
                  • {metrics.sections} {tr.sectionsUnit}
                </span>
              </div>
            </div>

            <div className="inline-flex items-center p-0.5 rounded-lg bg-graphite-100 border border-graphite-200">
              <button
                type="button"
                onClick={() => setViewMode("preview")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                  viewMode === "preview"
                    ? "bg-white text-navy-950 shadow-sm"
                    : "text-graphite-600 hover:text-navy-900"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{tr.previewTab}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("edit")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                  viewMode === "edit"
                    ? "bg-white text-navy-950 shadow-sm"
                    : "text-graphite-600 hover:text-navy-900"
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{tr.editorTab}</span>
              </button>
            </div>
          </div>

          {!docContent.trim() ? (
            <div className="bg-white rounded-xl border border-dashed border-graphite-300 p-14 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-navy-50 text-navy-800 flex items-center justify-center mx-auto">
                <Sparkles className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-navy-950">
                {tr.emptyTitle}
              </h2>
              <p className="text-xs text-graphite-500 max-w-md mx-auto leading-relaxed">
                {tr.emptySubtitle}
              </p>
            </div>
          ) : viewMode === "edit" ? (
            <EditableA4Document
              content={docContent}
              signatories={signatories}
              language={language}
              typography={typography}
              onTypographyChange={setTypography}
              previewZoom={previewZoom}
              onZoomChange={setPreviewZoom}
              onContentChange={setDocContent}
              onSignatoryChange={updateSignatory}
              onExportWord={handleDownloadWord}
              onImportWord={handleImportWordFile}
              exportingWord={exportingWord}
              onPageCountChange={setRenderedPageCount}
            />
          ) : (
            <div className="bg-graphite-200/75 rounded-xl border border-graphite-300 overflow-hidden">
              <div className="px-4 py-2 bg-navy-950 text-white flex items-center justify-between text-[11px]">
                <span>
                  {language === "en"
                    ? `A4 Format (210 × 297 mm • ${getA4FontMeta(typography.fontFamily).wordFontName} ${typography.fontSizePt}pt • Margins: 20/15/20/25 mm)`
                    : language === "kz"
                    ? `A4 форматы (210 × 297 мм • ${getA4FontMeta(typography.fontFamily).wordFontName} ${typography.fontSizePt}pt • МЕМСТ жиектері: 20/15/20/25 мм)`
                    : `Формат A4 (210 × 297 мм • ${getA4FontMeta(typography.fontFamily).wordFontName} ${typography.fontSizePt}pt • Поля ГОСТ: 20/15/20/25 мм)`}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewZoom((z) =>
                        Math.max(0.55, Number((z - 0.1).toFixed(2)))
                      )
                    }
                    className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 font-mono"
                  >
                    −
                  </button>
                  <span className="font-mono w-10 text-center">
                    {Math.round(previewZoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewZoom((z) =>
                        Math.min(1.0, Number((z + 0.1).toFixed(2)))
                      )
                    }
                    className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 font-mono"
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="p-4 sm:p-6 overflow-auto max-h-[calc(100vh-240px)]">
                <div
                  data-pdf-scale-wrapper="true"
                  className="mx-auto origin-top transition-transform"
                  style={{
                    width: "210mm",
                    transform: `scale(${previewZoom})`,
                  }}
                >
                  <PaginatedA4Document
                    content={docContent}
                    signatories={signatories}
                    language={language}
                    typography={typography}
                    containerRef={previewRef}
                    onPageCountChange={setRenderedPageCount}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
