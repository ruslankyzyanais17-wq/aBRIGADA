"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckSquare,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  Loader2,
  Scale,
  Sparkles,
  Square,
  Table2,
  Trash2,
  Upload,
} from "lucide-react";
import { AppLanguage, UploadedEstimateDoc } from "@/types/document";
import {
  addEstimateDoc,
  buildActiveEstimateContext,
  loadEstimateDocs,
  removeEstimateDoc,
  subscribeEstimateDocs,
  toggleEstimateDocForAi,
} from "@/lib/estimateStore";
import {
  createSampleKazakhstanEstimate,
  parseEstimateFile,
} from "@/lib/estimateParser";

const COPY: Record<
  AppLanguage,
  {
    title: string;
    subtitle: string;
    uploadBtn: string;
    sampleBtn: string;
    parsing: string;
    formatsHint: string;
    activeBadge: (n: number) => string;
    itemsCount: (n: number) => string;
    concreteLabel: string;
    rebarLabel: string;
    formworkLabel: string;
    waterproofingLabel: string;
    costLabel: string;
    showPositions: string;
    hidePositions: string;
    parseError: string;
    useInAiTitle: string;
  }
> = {
  ru: {
    title: "Смета и исходные документы для ИИ",
    subtitle: "ИИ автоматически берёт отсюда объёмы бетона, арматуры, расценки и суммы",
    uploadBtn: "Загрузить смету",
    sampleBtn: "Демо-смета РК",
    parsing: "Читаю смету...",
    formatsHint: "Excel (.xlsx / .xls), Word (.docx), CSV, TXT, PDF",
    activeBadge: (n) => `В ИИ: ${n}`,
    itemsCount: (n) => `${n} поз.`,
    concreteLabel: "Бетон",
    rebarLabel: "Арматура",
    formworkLabel: "Опалубка",
    waterproofingLabel: "Гидроизоляция",
    costLabel: "Сумма",
    showPositions: "Показать позиции сметы",
    hidePositions: "Скрыть позиции",
    parseError: "Не удалось разобрать файл. Проверьте формат (.xlsx, .xls, .docx, .csv).",
    useInAiTitle: "Передавать данные этого файла в ИИ",
  },
  kz: {
    title: "AI-ге арналған смета және бастапқы құжаттар",
    subtitle: "AI осы жерден бетон, арматура көлемдері мен бағаларын автоматты алады",
    uploadBtn: "Смета жүктеу",
    sampleBtn: "Демо-смета ҚР",
    parsing: "Смета оқылуда...",
    formatsHint: "Excel (.xlsx / .xls), Word (.docx), CSV, TXT, PDF",
    activeBadge: (n) => `AI-де: ${n}`,
    itemsCount: (n) => `${n} поз.`,
    concreteLabel: "Бетон",
    rebarLabel: "Арматура",
    formworkLabel: "Қалып",
    waterproofingLabel: "Гидрооқшаулау",
    costLabel: "Сомасы",
    showPositions: "Смета позицияларын көрсету",
    hidePositions: "Позицияларды жасыру",
    parseError: "Файлды оқу мүмкін болмады. Пішімді тексеріңіз (.xlsx, .xls, .docx, .csv).",
    useInAiTitle: "Осы файл деректерін AI-ге беру",
  },
  en: {
    title: "Project Estimates & Source Docs for AI",
    subtitle: "AI automatically pulls concrete volumes, rebar tonnage, and BOQ items",
    uploadBtn: "Upload Estimate",
    sampleBtn: "Sample KZ BOQ",
    parsing: "Parsing estimate...",
    formatsHint: "Excel (.xlsx / .xls), Word (.docx), CSV, TXT, PDF",
    activeBadge: (n) => `Active: ${n}`,
    itemsCount: (n) => `${n} items`,
    concreteLabel: "Concrete",
    rebarLabel: "Rebar",
    formworkLabel: "Formwork",
    waterproofingLabel: "Waterproofing",
    costLabel: "Total",
    showPositions: "View extracted BOQ rows",
    hidePositions: "Hide BOQ rows",
    parseError: "Failed to parse file. Please upload a valid .xlsx, .xls, .docx, or .csv file.",
    useInAiTitle: "Include this file in AI context",
  },
};

function fmt(n: number): string {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 }).format(n);
}

interface EstimateSourcePanelProps {
  language: AppLanguage;
  compact?: boolean;
  defaultOpen?: boolean;
}

export function EstimateSourcePanel({
  language,
  compact = false,
  defaultOpen = true,
}: EstimateSourcePanelProps) {
  const tr = COPY[language];
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [docs, setDocs] = useState<UploadedEstimateDoc[]>([]);
  const [open, setOpen] = useState(defaultOpen);
  const [showTableId, setShowTableId] = useState<string | null>(null);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDocs(loadEstimateDocs());
    return subscribeEstimateDocs(setDocs);
  }, []);

  const activeContext = buildActiveEstimateContext(docs);
  const activeCount = docs.filter((d) => d.enabledForAi).length;

  const handleFileUpload = async (file: File) => {
    setParsing(true);
    setError(null);
    try {
      const parsed = await parseEstimateFile(file);
      setDocs(addEstimateDoc(parsed));
      setOpen(true);
    } catch {
      setError(tr.parseError);
    } finally {
      setParsing(false);
    }
  };

  const handleLoadSample = () => {
    setError(null);
    const sample = createSampleKazakhstanEstimate();
    setDocs(addEstimateDoc(sample));
    setOpen(true);
  };

  return (
    <div
      className={`bg-white rounded-xl border border-graphite-200 shadow-sm overflow-hidden ${
        compact ? "text-[11px]" : ""
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv,.docx,.txt,.md,.pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            void handleFileUpload(f);
            e.target.value = "";
          }
        }}
      />

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 bg-emerald-50/70 hover:bg-emerald-50 transition-colors text-left"
      >
        <div className="flex items-center gap-2 min-w-0">
          <FileSpreadsheet className="w-4 h-4 text-emerald-700 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-bold text-navy-950 flex items-center gap-1.5 flex-wrap">
              <span className="truncate">{tr.title}</span>
              {activeCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold">
                  {tr.activeBadge(activeCount)}
                </span>
              )}
            </div>
            {!compact && (
              <p className="text-[10.5px] text-graphite-600 truncate">
                {tr.subtitle}
              </p>
            )}
          </div>
        </div>
        {open ? (
          <ChevronUp className="w-4 h-4 text-graphite-500 shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-graphite-500 shrink-0" />
        )}
      </button>

      {open && (
        <div className="p-3 border-t border-graphite-200 space-y-2.5">
          {/* Upload & Sample Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={parsing}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition-colors disabled:opacity-50"
            >
              {parsing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{parsing ? tr.parsing : tr.uploadBtn}</span>
            </button>

            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-900 text-[11px] font-semibold transition-colors"
            >
              <Sparkles className="w-3 h-3 text-emerald-700" />
              <span>{tr.sampleBtn}</span>
            </button>

            <Link
              href="/audit"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50/80 hover:bg-red-100 text-red-800 text-[11px] font-semibold transition-colors"
            >
              <Scale className="w-3 h-3 text-red-600" />
              <span>
                {language === "kz"
                  ? "Артық төлем аудиті"
                  : language === "en"
                  ? "Overpayment Audit"
                  : "Аудит переплат"}
              </span>
            </Link>

            {!compact && (
              <span className="text-[10px] text-graphite-500 ml-auto">
                {tr.formatsHint}
              </span>
            )}
          </div>

          {error && (
            <div className="px-2.5 py-1.5 rounded-lg bg-red-50 border border-red-200 text-[11px] text-red-700">
              {error}
            </div>
          )}

          {/* Live Aggregated Engineering Totals */}
          {activeContext && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {activeContext.summary.concreteM3 > 0 && (
                <span className="px-2 py-1 rounded-md bg-navy-50 border border-navy-200 text-[10.5px] font-semibold text-navy-950">
                  {tr.concreteLabel}:{" "}
                  <strong>{fmt(activeContext.summary.concreteM3)} м³</strong>
                  {activeContext.summary.concreteGrades.length > 0 &&
                    ` (${activeContext.summary.concreteGrades.slice(0, 3).join(", ")})`}
                </span>
              )}
              {activeContext.summary.rebarTons > 0 && (
                <span className="px-2 py-1 rounded-md bg-sky-50 border border-sky-200 text-[10.5px] font-semibold text-navy-950">
                  {tr.rebarLabel}:{" "}
                  <strong>{fmt(activeContext.summary.rebarTons)} т</strong>
                  {activeContext.summary.rebarGrades.length > 0 &&
                    ` (${activeContext.summary.rebarGrades.slice(0, 2).join(", ")})`}
                </span>
              )}
              {activeContext.summary.formworkM2 > 0 && (
                <span className="px-2 py-1 rounded-md bg-graphite-100 border border-graphite-200 text-[10.5px] font-semibold text-graphite-800">
                  {tr.formworkLabel}:{" "}
                  <strong>{fmt(activeContext.summary.formworkM2)} м²</strong>
                </span>
              )}
              {activeContext.summary.waterproofingM2 > 0 && (
                <span className="px-2 py-1 rounded-md bg-graphite-100 border border-graphite-200 text-[10.5px] font-semibold text-graphite-800">
                  {tr.waterproofingLabel}:{" "}
                  <strong>
                    {fmt(activeContext.summary.waterproofingM2)} м²
                  </strong>
                </span>
              )}
              {activeContext.summary.totalCostKzt > 0 && (
                <span className="px-2 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-[10.5px] font-semibold text-emerald-900">
                  {tr.costLabel}:{" "}
                  <strong>{fmt(activeContext.summary.totalCostKzt)} ₸</strong>
                </span>
              )}
            </div>
          )}

          {/* Uploaded Files List */}
          {docs.length > 0 && (
            <div className="space-y-1.5 max-h-[210px] overflow-y-auto pr-0.5">
              {docs.map((doc) => {
                const expanded = showTableId === doc.id;
                return (
                  <div
                    key={doc.id}
                    className={`rounded-lg border p-2 transition-colors ${
                      doc.enabledForAi
                        ? "border-emerald-200 bg-emerald-50/35"
                        : "border-graphite-200 bg-graphite-50/60 opacity-75"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setDocs(toggleEstimateDocForAi(doc.id))}
                        title={tr.useInAiTitle}
                        className="flex items-center gap-1.5 min-w-0 text-left flex-1"
                      >
                        {doc.enabledForAi ? (
                          <CheckSquare className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-graphite-400 shrink-0" />
                        )}
                        <span className="text-[11px] font-semibold text-navy-950 truncate">
                          {doc.fileName}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-graphite-200 text-graphite-600 shrink-0">
                          {tr.itemsCount(doc.items.length)}
                        </span>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        {doc.items.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setShowTableId(expanded ? null : doc.id)
                            }
                            title={expanded ? tr.hidePositions : tr.showPositions}
                            className="p-1 rounded text-graphite-500 hover:text-navy-900 hover:bg-white"
                          >
                            <Table2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDocs(removeEstimateDoc(doc.id))}
                          className="p-1 rounded text-graphite-400 hover:text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {expanded && doc.items.length > 0 && (
                      <div className="mt-2 max-h-[150px] overflow-auto rounded border border-graphite-200 bg-white">
                        <table className="w-full text-[10px] border-collapse">
                          <thead>
                            <tr className="bg-graphite-100 text-graphite-700 text-left">
                              <th className="px-1.5 py-1 border-b">Позиция</th>
                              <th className="px-1.5 py-1 border-b text-right">
                                Объём
                              </th>
                              <th className="px-1.5 py-1 border-b text-right">
                                Сумма
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {doc.items.slice(0, 20).map((it, i) => (
                              <tr key={i} className="border-b border-graphite-100">
                                <td className="px-1.5 py-1 text-graphite-800">
                                  {it.code && (
                                    <span className="font-mono text-[9.5px] text-navy-700 mr-1">
                                      [{it.code}]
                                    </span>
                                  )}
                                  {it.name}
                                </td>
                                <td className="px-1.5 py-1 text-right font-semibold whitespace-nowrap">
                                  {fmt(it.quantity)} {it.unit}
                                </td>
                                <td className="px-1.5 py-1 text-right text-graphite-600 whitespace-nowrap">
                                  {it.totalPrice ? `${fmt(it.totalPrice)} ₸` : "—"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
