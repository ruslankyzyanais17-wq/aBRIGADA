"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  FileDown,
  FileSpreadsheet,
  Loader2,
  Plus,
  Scale,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
  Upload,
} from "lucide-react";
import {
  AppLanguage,
  ConstructionStageId,
  EstimateMaterialCategory,
  UploadedEstimateDoc,
} from "@/types/document";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { parseEstimateFile } from "@/lib/estimateParser";
import {
  addEstimateDoc,
  loadEstimateDocs,
  subscribeEstimateDocs,
} from "@/lib/estimateStore";
import {
  CATEGORY_LABELS,
  EstimateAuditRow,
  OverpayReason,
  STAGE_LABELS,
  STAGE_ORDER,
  buildAuditMarkdownReport,
  buildAuditRowsFromEstimates,
  computeAuditReport,
  createSampleOverpaymentDemo,
  exportAuditToExcel,
  loadSavedAuditState,
  saveAuditState,
} from "@/lib/estimateAudit";
import { exportMarkdownToWordDocx } from "@/lib/wordExport";

const STUDIO_STORAGE_KEY = "abrigada_ai_studio_v1";

type AuditFilter = "all" | "overpay" | "price" | "volume" | "market" | "ok";

const COPY: Record<
  AppLanguage,
  {
    pageTitle: string;
    pageSubtitle: string;
    uploadPlanBtn: string;
    uploadFactBtn: string;
    demoBtn: string;
    exportExcelBtn: string;
    exportWordBtn: string;
    openInStudioBtn: string;
    projectLabel: string;
    selectSavedPlan: string;
    kpiPlan: string;
    kpiFact: string;
    kpiOverpay: string;
    kpiNet: string;
    overpayPositions: (n: number) => string;
    savingsNote: (val: string) => string;
    marketFlagged: (n: number) => string;
    whereTitle: string;
    topOffendersTitle: string;
    noOverpays: string;
    tableTitle: string;
    addRowBtn: string;
    filters: Record<AuditFilter, string>;
    colItem: string;
    colPlanQty: string;
    colPlanPrice: string;
    colPlanSum: string;
    colFactQty: string;
    colFactPrice: string;
    colFactSum: string;
    colOverpay: string;
    colReason: string;
    pricePart: string;
    volPart: string;
    marketHint: (val: string) => string;
    reasons: Record<OverpayReason, string>;
    emptyTitle: string;
    emptySubtitle: string;
  }
> = {
  ru: {
    pageTitle: "Аудит смет и отчёт по переплатам",
    pageSubtitle:
      "Сравнение «По смете (План)» vs «Факт / АВР подрядчика» + проверка по рыночным ценам РК: сразу видно, где и сколько переплачивают",
    uploadPlanBtn: "1. Загрузить смету (План)",
    uploadFactBtn: "2. Загрузить факт / АВР",
    demoBtn: "Демо-кейс с переплатами",
    exportExcelBtn: "Отчёт Excel (.xlsx)",
    exportWordBtn: "Отчёт Word (.docx)",
    openInStudioBtn: "В AI-Студию (A4 / PDF)",
    projectLabel: "Объект строительства",
    selectSavedPlan: "Или выбрать из загруженных смет...",
    kpiPlan: "По смете (План)",
    kpiFact: "Факт / Предъявлено",
    kpiOverpay: "Выявленная переплата",
    kpiNet: "Итоговое отклонение",
    overpayPositions: (n) => `Переплата по ${n} поз.`,
    savingsNote: (v) => `Экономия: −${v} ₸`,
    marketFlagged: (n) => `Выше рынка РК: ${n} поз.`,
    whereTitle: "Где переплачивают (по категориям)",
    topOffendersTitle: "ТОП позиций с наибольшей переплатой",
    noOverpays: "Переплат относительно сметы не выявлено — все позиции в бюджете.",
    tableTitle: "Детализация: По смете vs Факт (можно править цифры прямо в таблице)",
    addRowBtn: "+ Добавить позицию",
    filters: {
      all: "Все позиции",
      overpay: "Только переплаты",
      price: "Завышение цены",
      volume: "Перерасход объёма",
      market: "Выше рынка РК",
      ok: "В норме / Экономия",
    },
    colItem: "Шифр / Наименование",
    colPlanQty: "Смета (объём)",
    colPlanPrice: "Смета (цена ₸)",
    colPlanSum: "По смете (₸)",
    colFactQty: "Факт (объём)",
    colFactPrice: "Факт (цена ₸)",
    colFactSum: "Факт (₸)",
    colOverpay: "Переплата / Разница",
    colReason: "Причина",
    pricePart: "цена",
    volPart: "объём",
    marketHint: (v) => `Рынок РК ~${v} ₸`,
    reasons: {
      price: "Завышение цены",
      volume: "Перерасход объёма",
      both: "Цена + Объём",
      market_high: "Выше рынка РК",
      savings: "Экономия",
      ok: "По смете",
    },
    emptyTitle: "Загрузите смету или откройте демо-кейс с переплатами",
    emptySubtitle:
      "Загрузите смету (Excel .xlsx/.xls, Word .docx, CSV) и при необходимости фактический АВР/счёт подрядчика — система мгновенно покажет, на каких позициях переплачивают, на какую сумму и сформирует готовый отчёт.",
  },
  kz: {
    pageTitle: "Смета аудиті және артық төлемдер есебі",
    pageSubtitle:
      "«Смета бойынша (Жоспар)» vs «Факт / Мердігер АВР» салыстыруы + ҚР нарықтық бағаларымен тексеру: қай жерде және қанша артық төленетіні бірден көрінеді",
    uploadPlanBtn: "1. Смета жүктеу (Жоспар)",
    uploadFactBtn: "2. Факт / АВР жүктеу",
    demoBtn: "Артық төлем демо-кейсі",
    exportExcelBtn: "Excel есебі (.xlsx)",
    exportWordBtn: "Word есебі (.docx)",
    openInStudioBtn: "AI-Студияға (A4 / PDF)",
    projectLabel: "Құрылыс объектісі",
    selectSavedPlan: "Немесе жүктелген сметадан таңдау...",
    kpiPlan: "Смета бойынша (Жоспар)",
    kpiFact: "Факт / Ұсынылған",
    kpiOverpay: "Анықталған артық төлем",
    kpiNet: "Жалпы ауытқу",
    overpayPositions: (n) => `${n} поз. артық төлем`,
    savingsNote: (v) => `Үнемдеу: −${v} ₸`,
    marketFlagged: (n) => `ҚР нарығынан жоғары: ${n} поз.`,
    whereTitle: "Қай бөлімдерде артық төленеді",
    topOffendersTitle: "Ең көп артық төлемі бар позициялар",
    noOverpays: "Сметадан артық төлемдер анықталған жоқ.",
    tableTitle: "Салыстырмалы кесте: Смета vs Факт (сандарды тікелей өңдеуге болады)",
    addRowBtn: "+ Позиция қосу",
    filters: {
      all: "Барлығы",
      overpay: "Тек артық төлемдер",
      price: "Баға өсірілген",
      volume: "Көлем артық",
      market: "ҚР нарығынан жоғары",
      ok: "Қалыпты / Үнемдеу",
    },
    colItem: "Шифр / Атауы",
    colPlanQty: "Смета (көлем)",
    colPlanPrice: "Смета (баға ₸)",
    colPlanSum: "Смета сомасы",
    colFactQty: "Факт (көлем)",
    colFactPrice: "Факт (баға ₸)",
    colFactSum: "Факт сомасы",
    colOverpay: "Артық төлем / Айырма",
    colReason: "Себебі",
    pricePart: "баға",
    volPart: "көлем",
    marketHint: (v) => `ҚР нарығы ~${v} ₸`,
    reasons: {
      price: "Баға өсірілген",
      volume: "Көлем артық",
      both: "Баға + Көлем",
      market_high: "Нарықтан жоғары",
      savings: "Үнемдеу",
      ok: "Смета бойынша",
    },
    emptyTitle: "Смета жүктеңіз немесе демо-кейсті ашыңыз",
    emptySubtitle:
      "Сметаны (Excel, Word, CSV) және факт/АВР файлын жүктеңіз — жүйе қай позицияларда қанша артық төлем барын бірден есептеп, дайын есеп жасайды.",
  },
  en: {
    pageTitle: "Estimate Cost Audit & Overpayment Report",
    pageSubtitle:
      "Compare Approved Estimate (Plan) vs Contractor Actuals / Invoices + KZ market price benchmarks to instantly spot where money is being overpaid",
    uploadPlanBtn: "1. Upload Estimate (Plan)",
    uploadFactBtn: "2. Upload Actuals / AVR",
    demoBtn: "Load Overpayment Demo",
    exportExcelBtn: "Excel Report (.xlsx)",
    exportWordBtn: "Word Report (.docx)",
    openInStudioBtn: "Open in AI Studio (A4/PDF)",
    projectLabel: "Construction Project",
    selectSavedPlan: "Or pick an already uploaded estimate...",
    kpiPlan: "Approved Estimate (Plan)",
    kpiFact: "Actual / Invoiced",
    kpiOverpay: "Detected Overpayment",
    kpiNet: "Net Variance",
    overpayPositions: (n) => `${n} overpaid items`,
    savingsNote: (v) => `Savings: −${v} ₸`,
    marketFlagged: (n) => `Above KZ market: ${n} items`,
    whereTitle: "Where Overpayments Occur (By Category)",
    topOffendersTitle: "Top Overpaying Line Items",
    noOverpays: "No overpayments detected against the approved estimate.",
    tableTitle: "Line-by-Line Audit: Plan vs Actual (edit any number inline)",
    addRowBtn: "+ Add Row",
    filters: {
      all: "All Items",
      overpay: "Overpayments Only",
      price: "Price Overcharge",
      volume: "Volume Overrun",
      market: "Above KZ Market",
      ok: "On Budget / Savings",
    },
    colItem: "Code / Description",
    colPlanQty: "Plan Qty",
    colPlanPrice: "Plan Price (₸)",
    colPlanSum: "Plan Total (₸)",
    colFactQty: "Fact Qty",
    colFactPrice: "Fact Price (₸)",
    colFactSum: "Fact Total (₸)",
    colOverpay: "Overpayment / Diff",
    colReason: "Cause",
    pricePart: "price",
    volPart: "volume",
    marketHint: (v) => `KZ Market ~${v} ₸`,
    reasons: {
      price: "Price Overcharge",
      volume: "Volume Overrun",
      both: "Price + Volume",
      market_high: "Above KZ Market",
      savings: "Savings",
      ok: "On Budget",
    },
    emptyTitle: "Upload an Estimate or Load the Overpayment Demo",
    emptySubtitle:
      "Upload your approved estimate (.xlsx, .xls, .docx, .csv) and optional contractor actuals to pinpoint price overcharges, volume overruns, and export an executive report.",
  },
};

function fmtKzt(n: number): string {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(
    Math.round(n)
  );
}

export function EstimateAuditWorkspace() {
  const { language } = useLanguage();
  const router = useRouter();
  const tr = COPY[language];
  const catLabels = CATEGORY_LABELS[language];
  const stageLabels = STAGE_LABELS[language];

  const planInputRef = useRef<HTMLInputElement>(null);
  const factInputRef = useRef<HTMLInputElement>(null);

  const [savedEstimates, setSavedEstimates] = useState<UploadedEstimateDoc[]>(
    []
  );
  const [projectName, setProjectName] = useState(
    "ЖК «Nomad Residence», Блок А (г. Астана)"
  );
  const [planFileName, setPlanFileName] = useState("");
  const [factFileName, setFactFileName] = useState("");
  const [planDocRef, setPlanDocRef] = useState<UploadedEstimateDoc | null>(null);
  const [rows, setRows] = useState<EstimateAuditRow[]>([]);
  const [stageFilter, setStageFilter] = useState<ConstructionStageId | "all">(
    "all"
  );
  const [filter, setFilter] = useState<AuditFilter>("all");
  const [parsing, setParsing] = useState(false);
  const [exportingWord, setExportingWord] = useState(false);

  // Hydrate saved audit state, URL ?stage= filter & shared estimates
  useEffect(() => {
    setSavedEstimates(loadEstimateDocs());
    const unsub = subscribeEstimateDocs(setSavedEstimates);

    try {
      const params = new URLSearchParams(window.location.search);
      const qStage = params.get("stage") as ConstructionStageId | null;
      if (qStage && STAGE_ORDER.includes(qStage)) {
        setStageFilter(qStage);
      }
    } catch {
      // Ignore URL parse error
    }

    const saved = loadSavedAuditState();
    if (saved && saved.rows.length > 0) {
      setProjectName(saved.projectName);
      setPlanFileName(saved.planFileName);
      setFactFileName(saved.factFileName);
      setRows(saved.rows);
      return unsub;
    }

    const existing = loadEstimateDocs();
    if (existing.length > 0) {
      const first = existing[0];
      setPlanDocRef(first);
      setPlanFileName(first.fileName);
      setRows(buildAuditRowsFromEstimates(first));
    }

    return unsub;
  }, []);

  useEffect(() => {
    saveAuditState({ projectName, planFileName, factFileName, rows });
  }, [projectName, planFileName, factFileName, rows]);

  const fullReport = useMemo(() => computeAuditReport(rows), [rows]);

  const activeStageRows = useMemo(
    () =>
      stageFilter === "all"
        ? rows
        : rows.filter((r) => r.stage === stageFilter),
    [rows, stageFilter]
  );

  const report = useMemo(
    () =>
      stageFilter === "all" ? fullReport : computeAuditReport(activeStageRows),
    [activeStageRows, fullReport, stageFilter]
  );

  const filteredRows = useMemo(() => {
    return report.rows.filter((r) => {
      if (filter === "overpay") return r.diffTotal > 100;
      if (filter === "price") return r.reason === "price" || r.reason === "both";
      if (filter === "volume")
        return r.reason === "volume" || r.reason === "both";
      if (filter === "market") return r.marketOverpay > 0;
      if (filter === "ok") return r.diffTotal <= 100;
      return true;
    });
  }, [filter, report.rows]);

  const handleUploadPlan = async (file: File) => {
    setParsing(true);
    try {
      const parsed = await parseEstimateFile(file);
      addEstimateDoc(parsed);
      setPlanDocRef(parsed);
      setPlanFileName(parsed.fileName);
      setFactFileName("");
      setRows(buildAuditRowsFromEstimates(parsed));
    } finally {
      setParsing(false);
    }
  };

  const handleUploadFact = async (file: File) => {
    setParsing(true);
    try {
      const factParsed = await parseEstimateFile(file);
      setFactFileName(factParsed.fileName);
      if (planDocRef) {
        setRows(buildAuditRowsFromEstimates(planDocRef, factParsed));
      } else if (rows.length > 0) {
        // Synthesize pseudo plan doc from current rows so we match cleanly
        const syntheticPlan: UploadedEstimateDoc = {
          id: "current-plan",
          fileName: planFileName || "Текущая смета",
          fileType: "xlsx",
          uploadedAt: new Date().toISOString(),
          enabledForAi: true,
          rawText: "",
          summary: {
            totalItems: rows.length,
            concreteM3: 0,
            concreteGrades: [],
            rebarTons: 0,
            rebarGrades: [],
            formworkM2: 0,
            earthworkM3: 0,
            waterproofingM2: 0,
            masonryM3: 0,
            cableMeters: 0,
            totalCostKzt: 0,
          },
          items: rows.map((r) => ({
            code: r.code,
            name: r.name,
            unit: r.unit,
            quantity: r.planQty,
            unitPrice: r.planPrice,
            totalPrice: Math.round(r.planQty * r.planPrice),
            category: r.category,
          })),
        };
        setRows(buildAuditRowsFromEstimates(syntheticPlan, factParsed));
      } else {
        setRows(buildAuditRowsFromEstimates(factParsed, factParsed));
      }
    } finally {
      setParsing(false);
    }
  };

  const handleLoadDemo = () => {
    const demo = createSampleOverpaymentDemo();
    setProjectName(demo.projectName);
    setPlanFileName(demo.planFileName);
    setFactFileName(demo.factFileName);
    setRows(demo.rows);
    setFilter("all");
  };

  const updateRow = (id: string, patch: Partial<EstimateAuditRow>) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...patch } : r))
    );
  };

  const addEmptyRow = () => {
    setRows((prev) => [
      ...prev,
      {
        id: `aud-new-${Date.now()}`,
        code: "",
        name: "Новая позиция работ / материала",
        unit: "м3",
        category: "concrete",
        stage: stageFilter === "all" ? "frame" : stageFilter,
        planQty: 10,
        planPrice: 54000,
        factQty: 10,
        factPrice: 54000,
        marketRefPrice: 54000,
      },
    ]);
  };

  const deleteRow = (id: string) => {
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const handleExportWord = async () => {
    if (rows.length === 0 || exportingWord) return;
    setExportingWord(true);
    try {
      const md = buildAuditMarkdownReport(
        report,
        {
          projectName,
          planFileName,
          factFileName,
          stageLabel:
            stageFilter === "all" ? undefined : stageLabels[stageFilter].full,
        },
        language
      );
      await exportMarkdownToWordDocx({
        content: md,
        fileName: `Audit_Pereplat_${new Date().toISOString().slice(0, 10)}.docx`,
        language,
      });
    } finally {
      setExportingWord(false);
    }
  };

  const handleOpenInAiStudio = () => {
    if (rows.length === 0) return;
    const md = buildAuditMarkdownReport(
      report,
      {
        projectName,
        planFileName,
        factFileName,
        stageLabel:
          stageFilter === "all" ? undefined : stageLabels[stageFilter].full,
      },
      language
    );
    try {
      const existingRaw = window.localStorage.getItem(STUDIO_STORAGE_KEY);
      const existing = existingRaw ? JSON.parse(existingRaw) : {};
      window.localStorage.setItem(
        STUDIO_STORAGE_KEY,
        JSON.stringify({
          ...existing,
          docTitle:
            language === "en"
              ? `Overpayment Audit — ${projectName}`
              : `Отчёт по переплатам — ${projectName}`,
          docCategory: "analytics",
          docContent: md,
        })
      );
    } catch {
      // Ignore quota
    }
    router.push("/ai-studio");
  };

  const maxCatOverpay = Math.max(
    1,
    ...report.byCategory.map((c) => c.overpayment)
  );

  return (
    <div className="space-y-5">
      {/* Hidden File Pickers */}
      <input
        ref={planInputRef}
        type="file"
        accept=".xlsx,.xls,.csv,.docx,.txt,.pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            void handleUploadPlan(f);
            e.target.value = "";
          }
        }}
      />
      <input
        ref={factInputRef}
        type="file"
        accept=".xlsx,.xls,.csv,.docx,.txt,.pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            void handleUploadFact(f);
            e.target.value = "";
          }
        }}
      />

      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-950 flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-red-600 text-white flex items-center justify-center shadow-sm">
              <Scale className="w-4 h-4" />
            </span>
            {tr.pageTitle}
          </h1>
          <p className="text-sm text-graphite-600 mt-1">{tr.pageSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={() => exportAuditToExcel(report, projectName, language)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-900 text-xs font-semibold hover:bg-emerald-100 disabled:opacity-45"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            <span>{tr.exportExcelBtn}</span>
          </button>

          <button
            type="button"
            disabled={rows.length === 0 || exportingWord}
            onClick={handleExportWord}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#2B579A] text-white text-xs font-semibold hover:bg-[#1E447E] shadow-sm disabled:opacity-45"
          >
            {exportingWord ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FileDown className="w-3.5 h-3.5" />
            )}
            <span>{tr.exportWordBtn}</span>
          </button>

          <button
            type="button"
            disabled={rows.length === 0}
            onClick={handleOpenInAiStudio}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 shadow-sm disabled:opacity-45"
          >
            <ArrowUpRight className="w-3.5 h-3.5 text-sky-300" />
            <span>{tr.openInStudioBtn}</span>
          </button>
        </div>
      </div>

      {/* Upload & Source Controls Bar */}
      <div className="bg-white rounded-xl border border-graphite-200 p-4 shadow-sm flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={parsing}
            onClick={() => planInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold shadow-sm disabled:opacity-50"
          >
            {parsing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5 text-sky-300" />
            )}
            <span>{tr.uploadPlanBtn}</span>
          </button>

          <button
            type="button"
            disabled={parsing}
            onClick={() => factInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-300 bg-red-50 hover:bg-red-100 text-red-900 text-xs font-semibold disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5 text-red-600" />
            <span>{tr.uploadFactBtn}</span>
          </button>

          <button
            type="button"
            onClick={handleLoadDemo}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>{tr.demoBtn}</span>
          </button>

          {savedEstimates.length > 0 && (
            <select
              defaultValue=""
              onChange={(e) => {
                const doc = savedEstimates.find((d) => d.id === e.target.value);
                if (!doc) return;
                setPlanDocRef(doc);
                setPlanFileName(doc.fileName);
                setFactFileName("");
                setRows(buildAuditRowsFromEstimates(doc));
                e.target.value = "";
              }}
              className="px-2.5 py-2 rounded-lg border border-graphite-300 bg-white text-xs text-graphite-700"
            >
              <option value="">{tr.selectSavedPlan}</option>
              {savedEstimates.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.fileName} ({d.items.length} поз.)
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="min-w-[240px]">
          <label className="block text-[10.5px] font-semibold text-graphite-500 mb-1">
            {tr.projectLabel}
          </label>
          <input
            type="text"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            className="w-full px-3 py-1.5 rounded-lg border border-graphite-300 text-xs"
          />
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-graphite-300 p-14 text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
            <Scale className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-navy-950">{tr.emptyTitle}</h2>
          <p className="text-xs text-graphite-500 max-w-lg mx-auto leading-relaxed">
            {tr.emptySubtitle}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={handleLoadDemo}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800"
            >
              <Sparkles className="w-3.5 h-3.5 text-sky-300" />
              <span>{tr.demoBtn}</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Active File Tags */}
          {(planFileName || factFileName) && (
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              {planFileName && (
                <span className="px-2.5 py-1 rounded-full bg-navy-50 border border-navy-200 text-navy-900 font-semibold">
                  План: {planFileName}
                </span>
              )}
              {factFileName && (
                <span className="px-2.5 py-1 rounded-full bg-red-50 border border-red-200 text-red-800 font-semibold">
                  Факт: {factFileName}
                </span>
              )}
            </div>
          )}

          {/* 6-STAGE REAL-TIME BUDGET CONTROL STRIP */}
          <div className="bg-white rounded-xl border border-graphite-200 p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-navy-950">
                  {language === "kz"
                    ? "Құрылыс кезеңдері бойынша нақты уақыттағы бақылау (жұмыс барысында)"
                    : language === "en"
                    ? "Real-Time Stage-by-Stage Budget Control (Catch Overpayments Mid-Stage)"
                    : "Поэтапный контроль бюджета во время работ (выявление переплат до конца этапа)"}
                </h2>
                <p className="text-[11px] text-graphite-500 mt-0.5">
                  {language === "kz"
                    ? "Кез келген кезеңді басыңыз — нақты сол кезеңдегі артық төлемдерді тексеріңіз"
                    : language === "en"
                    ? "Click any construction stage to inspect its live budget and stop overpayments before signing AVR"
                    : "Нажмите на любой этап строительства, чтобы сразу проверить его бюджет и остановить переплату до подписания АВР"}
                </p>
              </div>
              {stageFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => setStageFilter("all")}
                  className="px-2.5 py-1 rounded-lg bg-navy-50 text-navy-900 border border-navy-200 text-xs font-semibold hover:bg-navy-100"
                >
                  {language === "kz"
                    ? "Барлық кезеңдер"
                    : language === "en"
                    ? "Show All Stages"
                    : "Показать все этапы"}
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5">
              {fullReport.byStage.map((st, idx) => {
                const selected = stageFilter === st.stage;
                const hasOverpay = st.overpayment > 100;
                const hasItems = st.itemsCount > 0;
                const usedClamped = Math.min(100, st.budgetUsedPercent);

                return (
                  <button
                    key={st.stage}
                    type="button"
                    onClick={() =>
                      setStageFilter((prev) =>
                        prev === st.stage ? "all" : st.stage
                      )
                    }
                    className={`text-left rounded-xl border p-2.5 transition-all ${
                      selected
                        ? "border-navy-900 bg-navy-50 ring-2 ring-navy-900/15"
                        : hasOverpay
                        ? "border-red-300 bg-red-50/50 hover:border-red-400"
                        : hasItems
                        ? "border-emerald-200 bg-emerald-50/30 hover:border-emerald-300"
                        : "border-graphite-200 bg-graphite-50/50 opacity-70 hover:opacity-100"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px]">
                      <span className="font-bold uppercase text-graphite-500">
                        {language === "en" ? `Stage ${idx + 1}` : `Этап ${idx + 1}`}
                      </span>
                      {hasOverpay ? (
                        <span className="px-1.5 py-0.5 rounded bg-red-600 text-white font-bold text-[9.5px]">
                          +{st.diffPercent}%
                        </span>
                      ) : hasItems ? (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[9.5px]">
                          OK
                        </span>
                      ) : (
                        <span className="text-graphite-400">—</span>
                      )}
                    </div>

                    <div className="text-xs font-bold text-navy-950 truncate mt-0.5">
                      {stageLabels[st.stage].short}
                    </div>

                    {hasItems ? (
                      <>
                        <div
                          className={`mt-1.5 text-[11px] font-mono font-extrabold ${
                            hasOverpay ? "text-red-700" : "text-emerald-700"
                          }`}
                        >
                          {hasOverpay
                            ? `+${fmtKzt(st.overpayment)} ₸`
                            : `${fmtKzt(st.factTotal)} ₸`}
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-graphite-200 mt-1 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              hasOverpay ? "bg-red-600" : "bg-emerald-500"
                            }`}
                            style={{ width: `${usedClamped}%` }}
                          />
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[9.5px] text-graphite-500 font-mono">
                          <span>План: {fmtKzt(st.planTotal)}</span>
                          <span>{st.budgetUsedPercent}%</span>
                        </div>
                      </>
                    ) : (
                      <div className="mt-2 text-[10.5px] text-graphite-400">
                        {language === "en" ? "No items yet" : "Нет позиций"}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4 Executive KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-graphite-200 p-4 shadow-sm">
              <div className="text-[11px] font-semibold text-graphite-500 uppercase tracking-wide">
                {tr.kpiPlan}
              </div>
              <div className="text-xl font-bold text-navy-950 mt-1.5 font-mono">
                {fmtKzt(report.planTotal)} ₸
              </div>
              <div className="text-[11px] text-graphite-500 mt-1">
                {report.rows.length} поз.
              </div>
            </div>

            <div className="bg-white rounded-xl border border-graphite-200 p-4 shadow-sm">
              <div className="text-[11px] font-semibold text-graphite-500 uppercase tracking-wide">
                {tr.kpiFact}
              </div>
              <div className="text-xl font-bold text-navy-950 mt-1.5 font-mono">
                {fmtKzt(report.factTotal)} ₸
              </div>
              <div className="text-[11px] text-graphite-500 mt-1">
                {tr.marketFlagged(report.marketFlaggedCount)}
              </div>
            </div>

            <div className="bg-red-50/80 rounded-xl border border-red-200 p-4 shadow-sm">
              <div className="text-[11px] font-bold text-red-800 uppercase tracking-wide flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                {tr.kpiOverpay}
              </div>
              <div className="text-xl font-extrabold text-red-700 mt-1.5 font-mono">
                +{fmtKzt(report.overpaymentTotal)} ₸
              </div>
              <div className="text-[11px] font-semibold text-red-700/90 mt-1">
                {tr.overpayPositions(report.overpayItemsCount)}
              </div>
            </div>

            <div
              className={`rounded-xl border p-4 shadow-sm ${
                report.netDiff > 0
                  ? "bg-amber-50/70 border-amber-200"
                  : "bg-emerald-50/70 border-emerald-200"
              }`}
            >
              <div className="text-[11px] font-bold uppercase tracking-wide flex items-center gap-1.5 text-graphite-700">
                {report.netDiff > 0 ? (
                  <TrendingUp className="w-3.5 h-3.5 text-red-600" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5 text-emerald-600" />
                )}
                {tr.kpiNet}
              </div>
              <div
                className={`text-xl font-extrabold mt-1.5 font-mono ${
                  report.netDiff > 0 ? "text-red-700" : "text-emerald-700"
                }`}
              >
                {report.netDiff >= 0 ? "+" : "−"}
                {fmtKzt(Math.abs(report.netDiff))} ₸ ({report.netDiffPercent > 0 ? "+" : ""}
                {report.netDiffPercent}%)
              </div>
              <div className="text-[11px] text-emerald-700 font-medium mt-1">
                {tr.savingsNote(fmtKzt(report.savingsTotal))}
              </div>
            </div>
          </div>

          {/* Visual Overpayment Breakdown: Where Money Is Leaking */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* By Category Bars */}
            <div className="xl:col-span-6 bg-white rounded-xl border border-graphite-200 p-4 shadow-sm space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-navy-950">
                {tr.whereTitle}
              </h2>
              <div className="space-y-2.5">
                {report.byCategory.map((cat) => {
                  const pctBar =
                    cat.overpayment > 0
                      ? Math.max(
                          6,
                          Math.round((cat.overpayment / maxCatOverpay) * 100)
                        )
                      : 0;
                  return (
                    <div key={cat.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="font-semibold text-navy-950">
                          {catLabels[cat.category]}
                        </span>
                        <span
                          className={`font-mono font-bold ${
                            cat.overpayment > 0
                              ? "text-red-700"
                              : "text-emerald-700"
                          }`}
                        >
                          {cat.overpayment > 0
                            ? `+${fmtKzt(cat.overpayment)} ₸ (${
                                cat.diffPercent > 0 ? "+" : ""
                              }${cat.diffPercent}%)`
                            : "0 ₸"}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-graphite-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            cat.overpayment > 0
                              ? "bg-red-500"
                              : "bg-emerald-500 w-full opacity-35"
                          }`}
                          style={
                            cat.overpayment > 0
                              ? { width: `${pctBar}%` }
                              : undefined
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10.5px] text-graphite-500 font-mono">
                        <span>План: {fmtKzt(cat.planTotal)} ₸</span>
                        <span>Факт: {fmtKzt(cat.factTotal)} ₸</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top Offending Line Items */}
            <div className="xl:col-span-6 bg-white rounded-xl border border-graphite-200 p-4 shadow-sm space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-navy-950">
                {tr.topOffendersTitle}
              </h2>
              {report.topOverpayments.length === 0 ? (
                <div className="py-8 text-center text-xs text-emerald-700 flex flex-col items-center gap-2">
                  <CheckCircle2 className="w-7 h-7 text-emerald-600" />
                  <span>{tr.noOverpays}</span>
                </div>
              ) : (
                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                  {report.topOverpayments.slice(0, 6).map((r, idx) => (
                    <div
                      key={r.id}
                      className="rounded-lg border border-red-200/80 bg-red-50/40 p-2.5 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-navy-950 leading-snug">
                          {idx + 1}. {r.name}
                        </div>
                        <div className="text-[10.5px] text-graphite-600 mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                          <span>
                            {tr.reasons[r.reason]}
                          </span>
                          {r.priceOverpay > 0 && (
                            <span className="text-red-700">
                              {tr.pricePart}: +{fmtKzt(r.priceOverpay)} ₸
                            </span>
                          )}
                          {r.volumeOverpay > 0 && (
                            <span className="text-red-700">
                              {tr.volPart}: +{fmtKzt(r.volumeOverpay)} ₸
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-extrabold font-mono text-red-700">
                          +{fmtKzt(r.diffTotal)} ₸
                        </div>
                        <div className="text-[10px] font-bold text-red-600">
                          +{r.diffPercent}%
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Line-by-Line Interactive Comparison Table */}
          <div className="bg-white rounded-xl border border-graphite-200 shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-graphite-200 flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-1">
                <h2 className="text-xs font-bold text-navy-950">
                  {tr.tableTitle}
                </h2>
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      "all",
                      "overpay",
                      "price",
                      "volume",
                      "market",
                      "ok",
                    ] as AuditFilter[]
                  ).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFilter(f)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                        filter === f
                          ? "bg-navy-900 text-white border-navy-900"
                          : "bg-white text-graphite-700 border-graphite-200 hover:bg-graphite-50"
                      }`}
                    >
                      {tr.filters[f]}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={addEmptyRow}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{tr.addRowBtn}</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-graphite-50 text-graphite-600 border-b border-graphite-200 text-[11px]">
                    <th className="px-3 py-2.5 text-left font-bold min-w-[230px]">
                      {tr.colItem}
                    </th>
                    <th className="px-2 py-2.5 text-right font-bold">
                      {tr.colPlanQty}
                    </th>
                    <th className="px-2 py-2.5 text-right font-bold">
                      {tr.colPlanPrice}
                    </th>
                    <th className="px-2 py-2.5 text-right font-bold">
                      {tr.colPlanSum}
                    </th>
                    <th className="px-2 py-2.5 text-right font-bold bg-red-50/40">
                      {tr.colFactQty}
                    </th>
                    <th className="px-2 py-2.5 text-right font-bold bg-red-50/40">
                      {tr.colFactPrice}
                    </th>
                    <th className="px-2 py-2.5 text-right font-bold bg-red-50/40">
                      {tr.colFactSum}
                    </th>
                    <th className="px-3 py-2.5 text-right font-bold">
                      {tr.colOverpay}
                    </th>
                    <th className="px-3 py-2.5 text-left font-bold">
                      {tr.colReason}
                    </th>
                    <th className="px-2 py-2.5 w-8" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-graphite-100">
                  {filteredRows.map((row) => {
                    const isOverpay = row.diffTotal > 100;
                    const isSavings = row.diffTotal < -100;
                    return (
                      <tr
                        key={row.id}
                        className={
                          isOverpay
                            ? "bg-red-50/25 hover:bg-red-50/50"
                            : "hover:bg-graphite-50/70"
                        }
                      >
                        <td className="px-3 py-2 align-top">
                          <input
                            type="text"
                            value={row.name}
                            onChange={(e) =>
                              updateRow(row.id, { name: e.target.value })
                            }
                            className="w-full font-semibold text-navy-950 bg-transparent border-b border-transparent hover:border-graphite-300 focus:border-navy-700 focus:outline-none text-xs"
                          />
                          <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[10px] text-graphite-500">
                            {row.code && (
                              <span className="font-mono text-navy-700">
                                {row.code}
                              </span>
                            )}
                            <select
                              value={row.stage}
                              onChange={(e) =>
                                updateRow(row.id, {
                                  stage: e.target.value as ConstructionStageId,
                                })
                              }
                              className="bg-navy-50 text-navy-900 rounded px-1 py-0.5 text-[10px] font-semibold focus:outline-none"
                            >
                              {STAGE_ORDER.map((stId) => (
                                <option key={stId} value={stId}>
                                  {stageLabels[stId].short}
                                </option>
                              ))}
                            </select>
                            <select
                              value={row.category}
                              onChange={(e) =>
                                updateRow(row.id, {
                                  category: e.target
                                    .value as EstimateMaterialCategory,
                                })
                              }
                              className="bg-transparent text-[10px] text-graphite-600 focus:outline-none"
                            >
                              {(
                                Object.keys(
                                  catLabels
                                ) as EstimateMaterialCategory[]
                              ).map((c) => (
                                <option key={c} value={c}>
                                  {catLabels[c]}
                                </option>
                              ))}
                            </select>
                            {row.marketRefPrice && (
                              <span className="text-sky-700">
                                {tr.marketHint(fmtKzt(row.marketRefPrice))}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-2 py-2 text-right align-top whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <input
                              type="number"
                              step="any"
                              value={row.planQty}
                              onChange={(e) =>
                                updateRow(row.id, {
                                  planQty: Number(e.target.value) || 0,
                                })
                              }
                              className="w-16 text-right font-mono px-1.5 py-1 rounded border border-graphite-200 bg-white text-[11px]"
                            />
                            <span className="text-[10.5px] text-graphite-500">
                              {row.unit}
                            </span>
                          </div>
                        </td>

                        <td className="px-2 py-2 text-right align-top">
                          <input
                            type="number"
                            step="100"
                            value={row.planPrice}
                            onChange={(e) =>
                              updateRow(row.id, {
                                planPrice: Number(e.target.value) || 0,
                              })
                            }
                            className="w-24 text-right font-mono px-1.5 py-1 rounded border border-graphite-200 bg-white text-[11px]"
                          />
                        </td>

                        <td className="px-2 py-2 text-right align-top font-mono font-semibold text-graphite-800 whitespace-nowrap">
                          {fmtKzt(row.planTotal)}
                        </td>

                        <td className="px-2 py-2 text-right align-top bg-red-50/20">
                          <input
                            type="number"
                            step="any"
                            value={row.factQty}
                            onChange={(e) =>
                              updateRow(row.id, {
                                factQty: Number(e.target.value) || 0,
                              })
                            }
                            className={`w-16 text-right font-mono px-1.5 py-1 rounded border text-[11px] ${
                              row.factQty > row.planQty
                                ? "border-red-300 bg-red-50 text-red-900 font-bold"
                                : "border-graphite-200 bg-white"
                            }`}
                          />
                        </td>

                        <td className="px-2 py-2 text-right align-top bg-red-50/20">
                          <input
                            type="number"
                            step="100"
                            value={row.factPrice}
                            onChange={(e) =>
                              updateRow(row.id, {
                                factPrice: Number(e.target.value) || 0,
                              })
                            }
                            className={`w-24 text-right font-mono px-1.5 py-1 rounded border text-[11px] ${
                              row.factPrice > row.planPrice
                                ? "border-red-300 bg-red-50 text-red-900 font-bold"
                                : "border-graphite-200 bg-white"
                            }`}
                          />
                        </td>

                        <td className="px-2 py-2 text-right align-top font-mono font-semibold text-navy-950 bg-red-50/20 whitespace-nowrap">
                          {fmtKzt(row.factTotal)}
                        </td>

                        <td className="px-3 py-2 text-right align-top whitespace-nowrap">
                          <div
                            className={`font-mono font-extrabold ${
                              isOverpay
                                ? "text-red-700"
                                : isSavings
                                ? "text-emerald-700"
                                : "text-graphite-500"
                            }`}
                          >
                            {isOverpay
                              ? `+${fmtKzt(row.diffTotal)} ₸`
                              : isSavings
                              ? `−${fmtKzt(Math.abs(row.diffTotal))} ₸`
                              : "0 ₸"}
                          </div>
                          {row.diffTotal !== 0 && (
                            <div
                              className={`text-[10px] font-bold ${
                                isOverpay ? "text-red-600" : "text-emerald-600"
                              }`}
                            >
                              {row.diffPercent > 0 ? "+" : ""}
                              {row.diffPercent}%
                            </div>
                          )}
                        </td>

                        <td className="px-3 py-2 align-top">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[10.5px] font-bold whitespace-nowrap ${
                              isOverpay
                                ? "bg-red-100 text-red-800 border border-red-200"
                                : row.reason === "market_high"
                                ? "bg-amber-100 text-amber-800 border border-amber-200"
                                : isSavings
                                ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                                : "bg-graphite-100 text-graphite-700"
                            }`}
                          >
                            {tr.reasons[row.reason]}
                          </span>
                        </td>

                        <td className="px-2 py-2 align-top text-center">
                          <button
                            type="button"
                            onClick={() => deleteRow(row.id)}
                            className="p-1 rounded text-graphite-400 hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
