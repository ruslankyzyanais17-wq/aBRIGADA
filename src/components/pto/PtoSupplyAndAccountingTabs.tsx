"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Bot,
  Camera,
  CheckCircle2,
  Crown,
  FileCheck,
  Lock,
  Package,
  Plus,
  Receipt,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import { SubscriptionPlan } from "@/lib/pto/companyStore";
import {
  PTO_ROLE_LABELS,
  PtoAccountingInvoice,
  PtoQualityCertificate,
  PtoSupplyRequest,
  PtoUserRole,
  PtoWorkspaceState,
} from "@/lib/pto/types";
import {
  PtoFinancialAnalytics,
  buildPtoAiExecutiveAnswer,
} from "@/lib/pto/sanaEngine";
import { getOpenAiHeaders } from "@/lib/openaiClient";

function fmtKzt(n: number): string {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(
    Math.round(n)
  );
}

/* ============================================================================
 * TAB 4: ACCOUNTING (FACT, INVOICES, CERTIFICATES) + OVERPAYMENTS + AI CHAT
 * ========================================================================== */

interface AccountingTabProps {
  state: PtoWorkspaceState;
  analytics: PtoFinancialAnalytics;
  plan?: SubscriptionPlan;
  onUpgradeToBusiness?: () => void;
  onAddInvoice: (inv: PtoAccountingInvoice) => void;
  onDeleteInvoice: (id: string) => void;
  onAddCertificate: (cert: PtoQualityCertificate) => void;
  onDeleteCertificate: (id: string) => void;
}

export function AccountingOverpaymentsTab({
  state,
  analytics,
  plan = "BUSINESS",
  onUpgradeToBusiness,
  onAddInvoice,
  onDeleteInvoice,
  onAddCertificate,
  onDeleteCertificate,
}: AccountingTabProps) {
  const firstDisc = state.disciplines[0];
  const firstSub = firstDisc?.sections[0]?.subsections[0];

  // Invoice form state
  const [invDiscId, setInvDiscId] = useState(firstDisc?.id || "");
  const [invSubId, setInvSubId] = useState(firstSub?.id || "");
  const [invItemId, setInvItemId] = useState<string>("unbudgeted");
  const [invSubcontractorId, setInvSubcontractorId] = useState(
    state.project.subcontractors[0]?.id || ""
  );
  const [invNumber, setInvNumber] = useState("");
  const [invSupplier, setInvSupplier] = useState("");
  const [invItemName, setInvItemName] = useState("");
  const [invUnit, setInvUnit] = useState("т");
  const [invQty, setInvQty] = useState("1");
  const [invPrice, setInvPrice] = useState("100000");
  const [invScan, setInvScan] = useState("Nakladnaya_Scan.pdf");

  // Certificate form state
  const [certDiscId, setCertDiscId] = useState(firstDisc?.id || "");
  const [certSubId, setCertSubId] = useState(firstSub?.id || "");
  const [certTitle, setCertTitle] = useState("");
  const [certNumber, setCertNumber] = useState("");
  const [certMaterial, setCertMaterial] = useState("");
  const [certManufacturer, setCertManufacturer] = useState("");
  const [certFile, setCertFile] = useState("Certificate_STRK.pdf");

  // Discipline filter for 5-second director Overpayments view
  const [devFilterCode, setDevFilterCode] = useState<string>("ALL");

  // AI Executive Report Chat
  const [aiQuery, setAiQuery] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessages, setAiMessages] = useState<
    Array<{ id: string; role: "user" | "assistant"; text: string }>
  >([
    {
      id: "init-ai",
      role: "assistant",
      text: "Задайте любой вопрос по бюджету, переплатам, внесметным закупкам, недорасходу или снабжению — я соберу таблицу с точными суммами в тенге ₸.",
    },
  ]);

  const activeInvDisc = state.disciplines.find((d) => d.id === invDiscId);
  const activeInvSubs =
    activeInvDisc?.sections.flatMap((s) => s.subsections) ?? [];
  const activeInvSub = activeInvSubs.find((s) => s.id === invSubId);

  const activeCertDisc = state.disciplines.find((d) => d.id === certDiscId);
  const activeCertSubs =
    activeCertDisc?.sections.flatMap((s) => s.subsections) ?? [];

  const handleSubmitInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invDiscId || !invSubId) return;
    const qty = Number(invQty) || 0;
    const price = Number(invPrice) || 0;
    if (qty <= 0 || price <= 0) return;

    const linkedItem =
      invItemId !== "unbudgeted"
        ? activeInvSub?.items.find((i) => i.id === invItemId)
        : undefined;

    onAddInvoice({
      id: `inv-${Date.now()}`,
      disciplineId: invDiscId,
      subsectionId: invSubId,
      estimateItemId: linkedItem ? linkedItem.id : null,
      subcontractorId: invSubcontractorId || null,
      invoiceNumber: invNumber.trim() || `НК-${Math.floor(1000 + Math.random() * 9000)}`,
      invoiceDate: new Date().toLocaleDateString("ru-RU"),
      supplierName: invSupplier.trim() || "Поставщик РК",
      itemName:
        linkedItem?.name || invItemName.trim() || "Закупка материала (вне сметы)",
      unit: linkedItem?.unit || invUnit || "шт",
      factQty: qty,
      factUnitPriceKzt: price,
      factTotalKzt: Math.round(qty * price),
      isUnbudgeted: !linkedItem,
      scanFileName: invScan.trim() || "Invoice.pdf",
    });
    setInvNumber("");
    setInvItemName("");
  };

  const handleSubmitCertificate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!certDiscId || !certSubId || !certTitle.trim()) return;
    onAddCertificate({
      id: `cert-${Date.now()}`,
      disciplineId: certDiscId,
      subsectionId: certSubId,
      title: certTitle.trim(),
      certNumber: certNumber.trim() || "KZ.7500.2026",
      materialName: certMaterial.trim() || certTitle.trim(),
      manufacturer: certManufacturer.trim() || "Производитель РК",
      validUntil: "31.12.2027",
      fileName: certFile.trim() || "Cert.pdf",
    });
    setCertTitle("");
    setCertNumber("");
    setCertMaterial("");
  };

  const handleAskAi = async (promptOverride?: string) => {
    const q = (promptOverride ?? aiQuery).trim();
    if (!q || aiLoading) return;
    setAiMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text: q },
    ]);
    if (!promptOverride) setAiQuery("");
    setAiLoading(true);

    const localAnswer = buildPtoAiExecutiveAnswer(q, state, analytics);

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
                content: `Ответь руководителю строительства строго по этим живым данным объекта (валюта ₸):\n\n${localAnswer}\n\nВопрос руководителя: ${q}`,
              },
            ],
          }),
        });
        const data = (await res.json()) as { reply?: string };
        if (res.ok && data.reply) {
          setAiMessages((prev) => [
            ...prev,
            { id: `a-${Date.now()}`, role: "assistant", text: data.reply! },
          ]);
          return;
        }
      }
      setAiMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", text: localAnswer },
      ]);
    } catch {
      setAiMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", text: localAnswer },
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  const filteredDeviations =
    devFilterCode === "ALL"
      ? analytics.deviations
      : analytics.deviations.filter((d) => d.disciplineCode === devFilterCode);

  const foremanSitePhotos = state.supplyRequests.filter((r) =>
    Boolean(r.invoicePhotoDataUrl)
  );

  return (
    <div className="space-y-5">
      {/* Director 5-Second KPI Strip (3 Crisp Cards, tabular-nums) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">
            Бюджет по смете
          </div>
          <div className="text-xl sm:text-2xl font-bold tabular-nums text-slate-900 mt-1">
            {fmtKzt(analytics.planTotal)} ₸
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Факт</div>
          <div className="text-xl sm:text-2xl font-bold tabular-nums text-slate-900 mt-1">
            {fmtKzt(analytics.factTotal)} ₸
          </div>
        </div>
        <div className="bg-red-50/70 rounded-2xl border border-red-200 p-4">
          <div className="text-xs font-semibold text-red-700 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Перерасход в ₸</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold tabular-nums text-red-700 mt-1">
            +{fmtKzt(analytics.totalLossRiskKzt)} ₸
          </div>
          <div className="text-[11px] text-red-700/80 mt-0.5 tabular-nums">
            По смете: +{fmtKzt(analytics.overpayTotal)} • Вне сметы: +
            {fmtKzt(analytics.unbudgetedTotal)}
            {analytics.underConsumptionCount > 0
              ? ` • Недорасход: ${analytics.underConsumptionCount} поз.`
              : ""}
          </div>
        </div>
      </div>

      {/* Problem Positions Only (with Discipline Filter Chips) */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-xs sm:text-sm font-bold text-slate-900">
              Проблемные позиции ({filteredDeviations.length})
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setDevFilterCode("ALL")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                devFilterCode === "ALL"
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              Все разделы
            </button>
            {analytics.byDiscipline.map((d) => {
              const bad = d.overpayKzt + d.unbudgetedKzt;
              const active = devFilterCode === d.code;
              return (
                <button
                  key={d.disciplineId}
                  type="button"
                  onClick={() => setDevFilterCode(d.code)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors tabular-nums ${
                    active
                      ? "bg-blue-600 text-white border-blue-600"
                      : bad > 0
                      ? "bg-red-50 text-red-800 border-red-200 hover:bg-red-100"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <span>{d.code}</span>
                  {bad > 0 && !active && (
                    <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {filteredDeviations.length === 0 ? (
          <div className="p-6 text-center text-xs text-emerald-700 font-medium">
            В выбранном разделе переплат и отклонений не обнаружено.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredDeviations.map((dev, idx) => (
              <div
                key={idx}
                className={`px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
                  dev.type === "underconsumption"
                    ? "bg-amber-50/40"
                    : "bg-red-50/30"
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold">
                      {dev.disciplineCode}
                    </span>
                    <span className="font-semibold text-slate-700">
                      {dev.subsectionCode}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        dev.type === "overpay"
                          ? "bg-red-100 text-red-800"
                          : dev.type === "unbudgeted"
                          ? "bg-red-600 text-white"
                          : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {dev.type === "overpay"
                        ? "Перерасход"
                        : dev.type === "unbudgeted"
                        ? "Вне сметы"
                        : "Недорасход"}
                    </span>
                  </div>
                  <div className="font-semibold text-slate-900">
                    {dev.itemName}
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0 tabular-nums">
                  <span
                    className={`font-bold text-sm ${
                      dev.type === "underconsumption"
                        ? "text-amber-800"
                        : "text-red-700"
                    }`}
                  >
                    {dev.diffKzt >= 0 ? "+" : "−"}
                    {fmtKzt(Math.abs(dev.diffKzt))} ₸
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {dev.type === "unbudgeted"
                      ? `0 → ${dev.factQty} ${dev.unit}`
                      : `План ${dev.planQty} → Факт ${dev.factQty} ${dev.unit}`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Synced Site Waybill Photos from Foreman (Visible to Accountant on Web!) */}
      {foremanSitePhotos.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
            <Camera className="w-4 h-4 text-blue-600" />
            <span>
              Фото накладных с объекта от прораба ({foremanSitePhotos.length})
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {foremanSitePhotos.map((req) => (
              <div
                key={req.id}
                className="rounded-xl border border-slate-200 p-2.5 flex items-center gap-3 bg-slate-50/50"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={req.invoicePhotoDataUrl!}
                  alt={req.invoicePhotoName || "Накладная"}
                  className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                />
                <div className="min-w-0 text-xs">
                  <div className="font-bold text-slate-900 truncate">
                    {req.disciplineCode} → {req.subsectionLabel}
                  </div>
                  <div className="text-[11px] text-slate-600 truncate">
                    {req.materialName} ({req.siteAcceptedQty ?? req.requestedQty}{" "}
                    {req.unit})
                  </div>
                  <div className="text-[10px] text-emerald-700 font-medium truncate">
                    {req.invoicePhotoName || "Фото накладной"}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Executive AI Chat for Reports (Business Plan) */}
      {plan === "START" ? (
        <div className="bg-gradient-to-r from-navy-950 to-navy-900 text-white rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-200 text-[10.5px] font-bold">
              <Crown className="w-3.5 h-3.5" />
              <span>Доступно на тарифе «Бизнес» (10 000 ₸ / мес)</span>
            </div>
            <h3 className="text-sm font-bold">
              ИИ-помощник руководителя и конструктор отчётов по переплатам
            </h3>
            <p className="text-xs text-navy-200 max-w-xl">
              Задавайте вопросы свободным текстом («Сравни переплаты по АС и
              ОВ», «Покажи недорасход у прораба») и получайте мгновенные
              сводные таблицы в тенге ₸.
            </p>
          </div>
          {onUpgradeToBusiness && (
            <button
              type="button"
              onClick={onUpgradeToBusiness}
              className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-sky-50 text-navy-950 text-xs font-bold shadow-sm transition-colors"
            >
              <Crown className="w-3.5 h-3.5 text-amber-600" />
              <span>Перейти на «Бизнес»</span>
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-graphite-200 shadow-sm overflow-hidden">
          <div className="px-4 py-2.5 bg-navy-950 text-white flex items-center justify-between text-xs font-bold">
            <span className="inline-flex items-center gap-1.5">
              <Bot className="w-4 h-4 text-sky-300" />
              ИИ-чат для отчётов руководителя (План vs Факт)
            </span>
            <Sparkles className="w-3.5 h-3.5 text-sky-300" />
          </div>
          <div className="p-3.5 space-y-3 max-h-[300px] overflow-y-auto">
            {aiMessages.map((m) => (
              <div
                key={m.id}
                className={`flex ${
                  m.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    m.role === "user"
                      ? "bg-navy-900 text-white"
                      : "bg-graphite-50 border border-graphite-200 text-graphite-900 font-sans"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>
          <div className="p-3 border-t border-graphite-200 bg-graphite-50 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                "Сравни переплаты по разделам АС и ОВ за этот месяц",
                "Покажи недорасход материалов для проверки прораба",
                "Покажи недостачи в модуле Снабжение",
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleAskAi(q)}
                  className="px-2.5 py-1 rounded-md bg-white border border-graphite-200 hover:border-navy-400 text-[11px] font-medium text-graphite-700 hover:text-navy-950"
                >
                  {q}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAskAi();
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={aiQuery}
                onChange={(e) => setAiQuery(e.target.value)}
                placeholder="Например: Сравни переплаты по разделам АС и ОВ..."
                className="flex-1 px-3 py-2 text-xs rounded-lg border border-graphite-300 bg-white"
              />
              <button
                type="submit"
                disabled={aiLoading || !aiQuery.trim()}
                className="px-3.5 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Accounting Forms: 1) Add Invoice / Fact  2) Attach Quality Certificate */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Accounting Invoice Form */}
        <form
          onSubmit={handleSubmitInvoice}
          className="bg-white rounded-xl border border-graphite-200 p-4 shadow-sm space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-navy-950 border-b border-graphite-100 pb-2">
            <Receipt className="w-4 h-4 text-emerald-700" />
            <span>Бухгалтерия: провести накладную / факт закупки</span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <select
              value={invDiscId}
              onChange={(e) => {
                setInvDiscId(e.target.value);
                const d = state.disciplines.find((x) => x.id === e.target.value);
                setInvSubId(d?.sections[0]?.subsections[0]?.id || "");
                setInvItemId("unbudgeted");
              }}
              className="px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white"
            >
              {state.disciplines.map((d) => (
                <option key={d.id} value={d.id}>
                  Раздел {d.code}
                </option>
              ))}
            </select>
            <select
              value={invSubId}
              onChange={(e) => {
                setInvSubId(e.target.value);
                setInvItemId("unbudgeted");
              }}
              className="px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white"
            >
              {activeInvSubs.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code}
                </option>
              ))}
            </select>
          </div>

          <select
            value={invItemId}
            onChange={(e) => setInvItemId(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-graphite-300 bg-white"
          >
            <option value="unbudgeted">
              ➕ Внесметная покупка (не предусмотрено сметой)
            </option>
            {(activeInvSub?.items ?? []).map((it) => (
              <option key={it.id} value={it.id}>
                [{it.normCode}] {it.name.slice(0, 60)} (план {it.planQty}{" "}
                {it.unit})
              </option>
            ))}
          </select>

          {invItemId === "unbudgeted" && (
            <div className="grid grid-cols-3 gap-2 text-xs">
              <input
                type="text"
                value={invItemName}
                onChange={(e) => setInvItemName(e.target.value)}
                placeholder="Наименование закупки"
                className="col-span-2 px-2.5 py-1.5 rounded-lg border border-graphite-300"
              />
              <input
                type="text"
                value={invUnit}
                onChange={(e) => setInvUnit(e.target.value)}
                placeholder="Ед. изм."
                className="px-2.5 py-1.5 rounded-lg border border-graphite-300"
              />
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 text-xs">
            <input
              type="number"
              step="any"
              value={invQty}
              onChange={(e) => setInvQty(e.target.value)}
              placeholder="Факт кол-во"
              className="px-2.5 py-1.5 rounded-lg border border-graphite-300 font-mono"
            />
            <input
              type="number"
              step="100"
              value={invPrice}
              onChange={(e) => setInvPrice(e.target.value)}
              placeholder="Цена ед. (₸)"
              className="px-2.5 py-1.5 rounded-lg border border-graphite-300 font-mono"
            />
            <input
              type="text"
              value={invNumber}
              onChange={(e) => setInvNumber(e.target.value)}
              placeholder="№ накладной"
              className="px-2.5 py-1.5 rounded-lg border border-graphite-300"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <input
              type="text"
              value={invSupplier}
              onChange={(e) => setInvSupplier(e.target.value)}
              placeholder="Поставщик (ТОО / ИП)"
              className="px-2.5 py-1.5 rounded-lg border border-graphite-300"
            />
            <select
              value={invSubcontractorId}
              onChange={(e) => setInvSubcontractorId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white"
            >
              <option value="">Субподрядчик...</option>
              {state.project.subcontractors.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.name}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            value={invScan}
            onChange={(e) => setInvScan(e.target.value)}
            placeholder="Файл скана накладной (PDF)"
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-graphite-300 font-mono"
          />

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Провести накладную и обновить факт</span>
          </button>

          {/* Invoices List */}
          <div className="pt-2 space-y-1.5 max-h-[160px] overflow-y-auto">
            {state.invoices.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-graphite-50 border border-graphite-200 text-[11px]"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-navy-950 truncate">
                    {inv.invoiceNumber} • {inv.itemName}
                  </div>
                  <div className="text-[10px] text-graphite-500">
                    {inv.supplierName} • {inv.factQty} {inv.unit} •{" "}
                    <strong className="text-navy-900">
                      {fmtKzt(inv.factTotalKzt)} ₸
                    </strong>
                    {inv.isUnbudgeted && (
                      <span className="ml-1 text-red-700 font-bold">
                        (ВНЕ СМЕТЫ)
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteInvoice(inv.id)}
                  className="p-1 text-graphite-400 hover:text-red-600 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </form>

        {/* Quality Certificates Form */}
        <form
          onSubmit={handleSubmitCertificate}
          className="bg-white rounded-xl border border-graphite-200 p-4 shadow-sm space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-navy-950 border-b border-graphite-100 pb-2">
            <FileCheck className="w-4 h-4 text-sky-700" />
            <span>Сертификаты качества и паспорта (автоприкрепление в АСР)</span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <select
              value={certDiscId}
              onChange={(e) => {
                setCertDiscId(e.target.value);
                const d = state.disciplines.find((x) => x.id === e.target.value);
                setCertSubId(d?.sections[0]?.subsections[0]?.id || "");
              }}
              className="px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white"
            >
              {state.disciplines.map((d) => (
                <option key={d.id} value={d.id}>
                  Раздел {d.code}
                </option>
              ))}
            </select>
            <select
              value={certSubId}
              onChange={(e) => setCertSubId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white"
            >
              {activeCertSubs.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            value={certTitle}
            onChange={(e) => setCertTitle(e.target.value)}
            placeholder="Название сертификата / паспорта"
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-graphite-300"
          />

          <div className="grid grid-cols-2 gap-2 text-xs">
            <input
              type="text"
              value={certNumber}
              onChange={(e) => setCertNumber(e.target.value)}
              placeholder="Номер сертификата СТ РК"
              className="px-2.5 py-1.5 rounded-lg border border-graphite-300"
            />
            <input
              type="text"
              value={certManufacturer}
              onChange={(e) => setCertManufacturer(e.target.value)}
              placeholder="Завод / поставщик"
              className="px-2.5 py-1.5 rounded-lg border border-graphite-300"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <input
              type="text"
              value={certMaterial}
              onChange={(e) => setCertMaterial(e.target.value)}
              placeholder="Материал / оборудование"
              className="px-2.5 py-1.5 rounded-lg border border-graphite-300"
            />
            <input
              type="text"
              value={certFile}
              onChange={(e) => setCertFile(e.target.value)}
              placeholder="Файл PDF"
              className="px-2.5 py-1.5 rounded-lg border border-graphite-300 font-mono"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Прикрепить сертификат к подразделу</span>
          </button>

          <div className="pt-2 space-y-1.5 max-h-[180px] overflow-y-auto">
            {state.certificates.map((cert) => (
              <div
                key={cert.id}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-sky-50/50 border border-sky-200 text-[11px]"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-navy-950 truncate">
                    {cert.title}
                  </div>
                  <div className="text-[10px] text-graphite-600">
                    № {cert.certNumber} • {cert.manufacturer} • {cert.fileName}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteCertificate(cert.id)}
                  className="p-1 text-graphite-400 hover:text-red-600 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </form>
      </div>
    </div>
  );
}

/* ============================================================================
 * TAB 5: BLOCK 2 — ROLE-BASED SUPPLY CHAIN & MATERIAL ACCEPTANCE (5 STEPS)
 * ========================================================================== */

interface SupplyTabProps {
  state: PtoWorkspaceState;
  activeRole: PtoUserRole;
  onChangeRole: (role: PtoUserRole) => void;
  onAddSupplyRequest: (req: PtoSupplyRequest) => void;
  onUpdateSupplyRequest: (
    id: string,
    patch: Partial<PtoSupplyRequest>
  ) => void;
}

export function SupplyChainRoleTab({
  state,
  activeRole,
  onChangeRole,
  onAddSupplyRequest,
  onUpdateSupplyRequest,
}: SupplyTabProps) {
  const [discId, setDiscId] = useState(state.disciplines[0]?.id || "");
  const [subsectionLabel, setSubsectionLabel] = useState("ФЛ-2000");
  const [materialName, setMaterialName] = useState("");
  const [unit, setUnit] = useState("т");
  const [qty, setQty] = useState("1");

  const canCreate =
    activeRole === "CONTRACTOR" ||
    activeRole === "PTO" ||
    activeRole === "DIRECTOR";

  const canEditStep = (step: 1 | 2 | 3 | 4 | 5): boolean => {
    if (step === 1) return activeRole === "CONTRACTOR";
    if (step === 2) return activeRole === "SUPPLIER";
    if (step === 3) return activeRole === "ACCOUNTANT";
    if (step === 4) return activeRole === "FOREMAN";
    if (step === 5) return activeRole === "CONTRACTOR";
    return false;
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreate || !materialName.trim()) return;
    const disc = state.disciplines.find((d) => d.id === discId);
    onAddSupplyRequest({
      id: `sup-${Date.now()}`,
      disciplineId: disc?.id || discId,
      disciplineCode: disc?.code || "АС",
      subsectionLabel: subsectionLabel.trim() || "Общий",
      materialName: materialName.trim(),
      unit: unit.trim() || "шт",
      requestedChecked: true,
      requestedQty: Number(qty) || 1,
      requestedBy: PTO_ROLE_LABELS[activeRole].label,
      requestedDate: new Date().toLocaleDateString("ru-RU"),
      shippedChecked: false,
      shippedQty: null,
      shippedBy: "",
      paidChecked: false,
      paidQty: null,
      paidAmountKzt: null,
      paidBy: "",
      siteAcceptedChecked: false,
      siteAcceptedQty: null,
      siteAcceptedBy: "",
      workAcceptedChecked: false,
      workAcceptedQty: null,
      workAcceptedBy: "",
    });
    setMaterialName("");
  };

  return (
    <div className="space-y-4">
      {/* Strict RBAC Role Selector Bar */}
      <div className="bg-white rounded-xl border border-graphite-200 p-4 shadow-sm space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-navy-950">
            <Package className="w-4 h-4 text-navy-800" />
            <span>
              Снабжение и приёмка материалов — пошаговый контроль по ролям
            </span>
          </div>
          <span className="text-[11px] text-graphite-500">
            Каждая роль редактирует только свой столбец (остальные 🔒)
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(PTO_ROLE_LABELS) as PtoUserRole[]).map((r) => {
            const active = activeRole === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => onChangeRole(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                  active
                    ? `${PTO_ROLE_LABELS[r].color} border-transparent shadow-sm`
                    : "bg-white text-graphite-700 border-graphite-300 hover:bg-graphite-50"
                }`}
              >
                {PTO_ROLE_LABELS[r].label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Create New Supply Request (Contractor / PTO / Director) */}
      <form
        onSubmit={handleCreate}
        className="bg-white rounded-xl border border-graphite-200 p-3.5 shadow-sm flex flex-wrap items-end gap-2 text-xs"
      >
        <select
          value={discId}
          onChange={(e) => setDiscId(e.target.value)}
          disabled={!canCreate}
          className="px-2.5 py-2 rounded-lg border border-graphite-300 bg-white disabled:opacity-50"
        >
          {state.disciplines.map((d) => (
            <option key={d.id} value={d.id}>
              Раздел {d.code}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={subsectionLabel}
          onChange={(e) => setSubsectionLabel(e.target.value)}
          disabled={!canCreate}
          placeholder="Подраздел (ФЛ-2000)"
          className="w-36 px-2.5 py-2 rounded-lg border border-graphite-300 disabled:opacity-50"
        />
        <input
          type="text"
          value={materialName}
          onChange={(e) => setMaterialName(e.target.value)}
          disabled={!canCreate}
          placeholder="Наименование материала / оборудования..."
          className="flex-1 min-w-[200px] px-2.5 py-2 rounded-lg border border-graphite-300 disabled:opacity-50"
        />
        <input
          type="number"
          step="any"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          disabled={!canCreate}
          className="w-20 px-2 py-2 rounded-lg border border-graphite-300 font-mono disabled:opacity-50"
        />
        <input
          type="text"
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
          disabled={!canCreate}
          className="w-16 px-2 py-2 rounded-lg border border-graphite-300 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!canCreate || !materialName.trim()}
          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-navy-900 text-white font-semibold hover:bg-navy-800 disabled:opacity-45"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Создать заявку</span>
        </button>
      </form>

      {/* 5-Step Role-Gated Supply Chain Cards */}
      <div className="space-y-3">
        {state.supplyRequests.map((req) => {
          const shortageSite =
            req.shippedQty !== null &&
            req.siteAcceptedQty !== null &&
            req.siteAcceptedQty < req.shippedQty
              ? Number((req.shippedQty - req.siteAcceptedQty).toFixed(3))
              : 0;
          const shortageWork =
            req.siteAcceptedQty !== null &&
            req.workAcceptedQty !== null &&
            req.workAcceptedQty < req.siteAcceptedQty
              ? Number((req.siteAcceptedQty - req.workAcceptedQty).toFixed(3))
              : 0;
          const hasShortage = shortageSite > 0 || shortageWork > 0;

          return (
            <div
              key={req.id}
              className={`bg-white rounded-xl border shadow-sm overflow-hidden ${
                hasShortage ? "border-red-300 ring-1 ring-red-200" : "border-graphite-200"
              }`}
            >
              <div className="px-4 py-2.5 bg-graphite-50 border-b border-graphite-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2 py-0.5 rounded bg-navy-900 text-white text-[10.5px] font-bold">
                    {req.disciplineCode}
                  </span>
                  <span className="text-xs font-bold text-navy-950 truncate">
                    {req.subsectionLabel} — {req.materialName}
                  </span>
                </div>

                {hasShortage ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-600 text-white text-[11px] font-bold">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Недостача −{shortageSite || shortageWork} {req.unit}!
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Без расхождений
                  </span>
                )}
              </div>

              <div className="p-3 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-2.5 text-xs">
                {/* Step 1: Подрядчик (Заявка) */}
                <StepCell
                  stepNum={1}
                  title="Заявка"
                  roleName="Подрядчик"
                  editable={canEditStep(1)}
                  checked={req.requestedChecked}
                  qty={req.requestedQty}
                  unit={req.unit}
                  actor={req.requestedBy}
                  onToggle={(checked) =>
                    onUpdateSupplyRequest(req.id, { requestedChecked: checked })
                  }
                  onQtyChange={(val) =>
                    onUpdateSupplyRequest(req.id, { requestedQty: val })
                  }
                />

                {/* Step 2: Снабженец (Закуп / Отправка) */}
                <StepCell
                  stepNum={2}
                  title="Закуп / Отправка"
                  roleName="Снабженец"
                  editable={canEditStep(2)}
                  checked={req.shippedChecked}
                  qty={req.shippedQty ?? req.requestedQty}
                  unit={req.unit}
                  actor={req.shippedBy}
                  onToggle={(checked) =>
                    onUpdateSupplyRequest(req.id, {
                      shippedChecked: checked,
                      shippedQty: req.shippedQty ?? req.requestedQty,
                      shippedBy: checked ? "Снабженец" : "",
                    })
                  }
                  onQtyChange={(val) =>
                    onUpdateSupplyRequest(req.id, {
                      shippedQty: val,
                      shippedChecked: true,
                      shippedBy: "Снабженец",
                    })
                  }
                />

                {/* Step 3: Бухгалтерия (Оплата) */}
                <StepCell
                  stepNum={3}
                  title="Оплата"
                  roleName="Бухгалтерия"
                  editable={canEditStep(3)}
                  checked={req.paidChecked}
                  qty={req.paidQty ?? req.shippedQty ?? req.requestedQty}
                  unit={req.unit}
                  actor={
                    req.paidAmountKzt
                      ? `${fmtKzt(req.paidAmountKzt)} ₸`
                      : req.paidBy
                  }
                  onToggle={(checked) =>
                    onUpdateSupplyRequest(req.id, {
                      paidChecked: checked,
                      paidQty: req.paidQty ?? req.shippedQty ?? req.requestedQty,
                      paidBy: checked ? "Бухгалтер" : "",
                    })
                  }
                  onQtyChange={(val) =>
                    onUpdateSupplyRequest(req.id, {
                      paidQty: val,
                      paidChecked: true,
                      paidBy: "Бухгалтер",
                    })
                  }
                />

                {/* Step 4: Прораб (Приемка на объекте + фото накладной с камеры) */}
                <StepCell
                  stepNum={4}
                  title="Приёмка на объекте"
                  roleName="Прораб"
                  editable={canEditStep(4)}
                  checked={req.siteAcceptedChecked}
                  qty={req.siteAcceptedQty ?? req.shippedQty ?? req.requestedQty}
                  unit={req.unit}
                  actor={req.siteAcceptedBy}
                  alert={shortageSite > 0}
                  photoDataUrl={req.invoicePhotoDataUrl}
                  photoName={req.invoicePhotoName}
                  onPhotoCapture={(dataUrl, fileName) =>
                    onUpdateSupplyRequest(req.id, {
                      invoicePhotoDataUrl: dataUrl,
                      invoicePhotoName: fileName,
                      siteAcceptedChecked: true,
                      siteAcceptedQty:
                        req.siteAcceptedQty ?? req.shippedQty ?? req.requestedQty,
                      siteAcceptedBy: "Прораб (фото)",
                    })
                  }
                  onToggle={(checked) =>
                    onUpdateSupplyRequest(req.id, {
                      siteAcceptedChecked: checked,
                      siteAcceptedQty:
                        req.siteAcceptedQty ?? req.shippedQty ?? req.requestedQty,
                      siteAcceptedBy: checked ? "Прораб" : "",
                    })
                  }
                  onQtyChange={(val) =>
                    onUpdateSupplyRequest(req.id, {
                      siteAcceptedQty: val,
                      siteAcceptedChecked: true,
                      siteAcceptedBy: "Прораб",
                    })
                  }
                />

                {/* Step 5: Подрядчик (Приемка в работу) */}
                <StepCell
                  stepNum={5}
                  title="Приёмка в работу"
                  roleName="Подрядчик"
                  editable={canEditStep(5)}
                  checked={req.workAcceptedChecked}
                  qty={
                    req.workAcceptedQty ??
                    req.siteAcceptedQty ??
                    req.requestedQty
                  }
                  unit={req.unit}
                  actor={req.workAcceptedBy}
                  alert={shortageWork > 0}
                  onToggle={(checked) =>
                    onUpdateSupplyRequest(req.id, {
                      workAcceptedChecked: checked,
                      workAcceptedQty:
                        req.workAcceptedQty ??
                        req.siteAcceptedQty ??
                        req.requestedQty,
                      workAcceptedBy: checked ? "Подрядчик" : "",
                    })
                  }
                  onQtyChange={(val) =>
                    onUpdateSupplyRequest(req.id, {
                      workAcceptedQty: val,
                      workAcceptedChecked: true,
                      workAcceptedBy: "Подрядчик",
                    })
                  }
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StepCell({
  stepNum,
  title,
  roleName,
  editable,
  checked,
  qty,
  unit,
  actor,
  alert = false,
  photoDataUrl,
  photoName,
  onPhotoCapture,
  onToggle,
  onQtyChange,
}: {
  stepNum: number;
  title: string;
  roleName: string;
  editable: boolean;
  checked: boolean;
  qty: number;
  unit: string;
  actor: string;
  alert?: boolean;
  photoDataUrl?: string | null;
  photoName?: string;
  onPhotoCapture?: (dataUrl: string, fileName: string) => void;
  onToggle: (next: boolean) => void;
  onQtyChange: (nextQty: number) => void;
}) {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onPhotoCapture) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onPhotoCapture(reader.result, file.name);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  return (
    <div
      className={`rounded-lg border p-2.5 space-y-2 transition-colors ${
        alert
          ? "bg-red-50 border-red-300"
          : editable
          ? "bg-sky-50/50 border-sky-300 ring-1 ring-sky-200"
          : checked
          ? "bg-emerald-50/40 border-emerald-200"
          : "bg-graphite-50/60 border-graphite-200"
      }`}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="text-[10px] font-bold uppercase text-graphite-600">
          {stepNum}. {title}
        </span>
        {!editable && <Lock className="w-3 h-3 text-graphite-400 shrink-0" />}
      </div>
      <div className="text-[10.5px] font-semibold text-navy-800">{roleName}</div>
      <div className="flex items-center gap-1.5">
        <input
          type="checkbox"
          checked={checked}
          disabled={!editable}
          onChange={(e) => onToggle(e.target.checked)}
          className="rounded border-graphite-300 text-navy-900 disabled:opacity-60"
        />
        <input
          type="number"
          step="any"
          value={qty}
          disabled={!editable}
          onChange={(e) => onQtyChange(Number(e.target.value) || 0)}
          className={`w-20 px-1.5 py-1 rounded border text-[11px] font-mono ${
            alert
              ? "border-red-400 bg-white text-red-800 font-bold"
              : "border-graphite-300 bg-white disabled:bg-graphite-100"
          }`}
        />
        <span className="text-[10.5px] text-graphite-500">{unit}</span>
      </div>
      {onPhotoCapture && (
        <div className="pt-1 space-y-1">
          {editable && (
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[10.5px] font-semibold cursor-pointer transition-colors">
              <Camera className="w-3.5 h-3.5" />
              <span>Сфотографировать накладную</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          )}
          {photoDataUrl && (
            <div className="flex items-center gap-1.5 p-1 rounded bg-white border border-graphite-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photoDataUrl}
                alt={photoName || "Фото накладной"}
                className="w-8 h-8 rounded object-cover shrink-0 border border-graphite-200"
              />
              <span className="text-[9.5px] text-emerald-700 font-semibold truncate">
                {photoName || "Накладная.jpg"}
              </span>
            </div>
          )}
        </div>
      )}
      {actor && (
        <div className="text-[10px] text-graphite-500 truncate">{actor}</div>
      )}
    </div>
  );
}
