"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bot,
  Check,
  Copy,
  Download,
  Edit3,
  Eye,
  FileCode2,
  FileText,
  Loader2,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  AiDetailLevel,
  AiStudioCategory,
  AiStudioResponse,
  AiStudioStyle,
} from "@/types/document";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { NEW_MODULES_I18N } from "@/lib/i18n/newModulesTranslations";
import { exportA4ElementToPdf } from "@/lib/pdfExport";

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

function renderSimpleMarkdown(content: string): React.ReactNode {
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (
      line.trim().startsWith("|") &&
      i + 1 < lines.length &&
      lines[i + 1].includes("---")
    ) {
      const headerCells = line
        .split("|")
        .map((c) => c.trim())
        .filter(Boolean);
      const bodyRows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        bodyRows.push(
          lines[i]
            .split("|")
            .map((c) => c.trim())
            .filter(Boolean)
        );
        i += 1;
      }

      elements.push(
        <div key={`tbl-${i}`} className="my-3 overflow-x-auto">
          <table className="w-full border-collapse border border-black/40 text-[9pt]">
            <thead>
              <tr className="bg-slate-100">
                {headerCells.map((cell, idx) => (
                  <th
                    key={idx}
                    className="border border-black/40 px-2 py-1.5 text-left font-bold"
                  >
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bodyRows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className="border border-black/40 px-2 py-1.5 align-top"
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    if (line.startsWith("# ")) {
      elements.push(
        <h1
          key={i}
          className="text-[14pt] font-bold text-center uppercase tracking-wide mb-3 mt-1"
        >
          {line.slice(2)}
        </h1>
      );
    } else if (line.startsWith("## ")) {
      elements.push(
        <h2
          key={i}
          className="text-[11pt] font-bold mt-4 mb-1.5 border-b border-black/25 pb-0.5"
        >
          {line.slice(3)}
        </h2>
      );
    } else if (line.trim() === "---") {
      elements.push(<hr key={i} className="my-3 border-black/30" />);
    } else if (line.trim().startsWith("- ")) {
      elements.push(
        <li key={i} className="ml-5 list-disc text-[10pt] mb-1">
          {renderInlineBold(line.trim().slice(2))}
        </li>
      );
    } else if (/^\d+\.\s+/.test(line.trim())) {
      elements.push(
        <p key={i} className="text-[10pt] pl-2 mb-1">
          {renderInlineBold(line.trim())}
        </p>
      );
    } else if (line.trim()) {
      elements.push(
        <p key={i} className="text-[10pt] mb-2 text-justify">
          {renderInlineBold(line)}
        </p>
      );
    }

    i += 1;
  }

  return elements;
}

function renderInlineBold(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function AiDocumentStudio() {
  const { language } = useLanguage();
  const tr = NEW_MODULES_I18N[language].studio;
  const previewRef = useRef<HTMLDivElement>(null);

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
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<"preview" | "edit">("preview");

  const [docTitle, setDocTitle] = useState(tr.defaultDocTitle);
  const [docContent, setDocContent] = useState("");
  const [messages, setMessages] = useState<StudioMessage[]>([
    {
      id: "init",
      role: "assistant",
      text: tr.welcome,
    },
  ]);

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
      };
      if (parsed.docTitle) setDocTitle(parsed.docTitle);
      if (parsed.docContent) setDocContent(parsed.docContent);
      if (parsed.docCategory) setDocCategory(parsed.docCategory);
      if (parsed.targetPages) setTargetPages(parsed.targetPages);
    } catch {
      // Ignore invalid storage
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STUDIO_STORAGE_KEY,
        JSON.stringify({ docTitle, docContent, docCategory, targetPages })
      );
    } catch {
      // Ignore quota errors
    }
  }, [docTitle, docContent, docCategory, targetPages]);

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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: promptText,
          docCategory: activeCategory,
          targetPages: activePages,
          detailLevel,
          style,
          language,
          projectName,
          currentContent: docContent,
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

          {/* Interactive Prompt Chat Card */}
          <div className="bg-white rounded-xl border border-graphite-200 shadow-sm flex flex-col overflow-hidden h-[460px]">
            <div className="px-4 py-2.5 bg-navy-950 text-white flex items-center justify-between text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-sky-300" />
                {tr.chatHeader}
              </span>
              <span className="text-[10.5px] text-navy-200">
                {tr.chatSubheader}
              </span>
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

              <form
                onSubmit={(e) => {
                  e.preventDefault();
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
                      handleSendPrompt();
                    }
                  }}
                  placeholder={
                    docContent ? tr.placeholderRefine : tr.placeholderNew
                  }
                  className="flex-1 px-3 py-2 text-xs rounded-lg border border-graphite-300 bg-white focus:outline-none focus:ring-2 focus:ring-navy-800/20 resize-none"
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
                  ~{metrics.pages} {tr.pageUnitShort} A4
                </span>
                <span>
                  {metrics.words} {tr.wordsUnit}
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
            <div className="bg-white rounded-xl border border-graphite-200 p-4 shadow-sm">
              <textarea
                rows={28}
                value={docContent}
                onChange={(e) => setDocContent(e.target.value)}
                className="w-full font-mono text-xs leading-relaxed p-3 rounded-lg border border-graphite-200 focus:outline-none focus:ring-2 focus:ring-navy-800/20"
              />
            </div>
          ) : (
            <div className="bg-graphite-200/75 rounded-xl border border-graphite-300 p-4 sm:p-6 overflow-auto max-h-[calc(100vh-220px)]">
              <div
                ref={previewRef}
                id="a4-document-preview"
                className="a4-sheet bg-white text-black font-serif w-full max-w-[210mm] min-h-[297mm] mx-auto px-[16mm] py-[14mm] shadow-a4 border border-graphite-200 leading-[1.45]"
              >
                {renderSimpleMarkdown(docContent)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
