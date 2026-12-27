"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Download,
  FileCheck2,
  FileSpreadsheet,
  Loader2,
} from "lucide-react";
import {
  PtoAvrFormulaSettings,
  PtoWorkspaceState,
  SanaLineItem,
} from "@/lib/pto/types";
import {
  calculateAvrRk,
  exportConsolidatedAvrToExcel,
} from "@/lib/pto/sanaEngine";
import { exportA4ElementToPdf } from "@/lib/pdfExport";

function fmtKzt(n: number): string {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(
    Math.round(n)
  );
}

function fmtQty(n: number): string {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 3 }).format(n);
}

interface PtoDocsAvrTabProps {
  state: PtoWorkspaceState;
  selectedAvrSubIds: string[];
  onChangeSelectedAvrSubIds: React.Dispatch<React.SetStateAction<string[]>>;
  onUpdateAvrSettings: (patch: Partial<PtoAvrFormulaSettings>) => void;
  onOpenAsrModal: (asrId: string) => void;
}

export function PtoDocsAvrTab({
  state,
  selectedAvrSubIds,
  onChangeSelectedAvrSubIds,
  onUpdateAvrSettings,
  onOpenAsrModal,
}: PtoDocsAvrTabProps) {
  const [avrNumber, setAvrNumber] = useState("№ 01-2026");
  const [avrPeriod, setAvrPeriod] = useState("Апрель 2026");
  const [exportingAvrPdf, setExportingAvrPdf] = useState(false);
  const avrPrintRef = useRef<HTMLDivElement>(null);

  const allSubsectionsFlat = useMemo(() => {
    const out: Array<{
      disciplineId: string;
      disciplineCode: string;
      subsectionId: string;
      subsectionCode: string;
      subsectionTitle: string;
      items: SanaLineItem[];
    }> = [];
    for (const d of state.disciplines) {
      for (const sec of d.sections) {
        for (const sub of sec.subsections) {
          out.push({
            disciplineId: d.id,
            disciplineCode: d.code,
            subsectionId: sub.id,
            subsectionCode: sub.code,
            subsectionTitle: sub.title,
            items: sub.items,
          });
        }
      }
    }
    return out;
  }, [state.disciplines]);

  const selectedAvrItems = useMemo(() => {
    const subSet = new Set(selectedAvrSubIds);
    return allSubsectionsFlat
      .filter((s) => subSet.has(s.subsectionId))
      .flatMap((s) =>
        s.items.map((it) => ({
          ...it,
          disciplineCode: s.disciplineCode,
          subsectionCode: s.subsectionCode,
        }))
      );
  }, [allSubsectionsFlat, selectedAvrSubIds]);

  const selectedAvrMarks = useMemo(
    () => Array.from(new Set(selectedAvrItems.map((i) => i.disciplineCode))),
    [selectedAvrItems]
  );

  const avrCalc = useMemo(
    () => calculateAvrRk(selectedAvrItems, state.project.avrSettings),
    [selectedAvrItems, state.project.avrSettings]
  );

  return (
    <div className="space-y-5">
      {/* 1. Generated ASR PDF Packages */}
      <div className="bg-white rounded-2xl border border-graphite-200 p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-navy-950">
            Акты скрытых работ (АСР) — готовые PDF-пакеты
          </h2>
          <span className="text-xs font-semibold text-graphite-500">
            Всего: {state.asrPackages.length}
          </span>
        </div>

        {state.asrPackages.length === 0 ? (
          <p className="text-xs text-graphite-500 py-3">
            Отметьте выполненные позиции во вкладке «Смета и АСР» и нажмите
            «Сформировать АСР (PDF)» на нижней панели.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {state.asrPackages.map((asr) => (
              <div
                key={asr.id}
                className="rounded-xl border border-emerald-200 bg-emerald-50/35 p-3.5 flex flex-col justify-between gap-2.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-navy-950">
                      {asr.actNumber}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-navy-900 text-white text-[10px] font-bold">
                      {asr.disciplineCode}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-graphite-800 mt-1">
                    {asr.subsectionCode} — {asr.subsectionTitle}
                  </div>
                  <div className="text-[11px] text-graphite-500 mt-1">
                    {asr.actDate} • Позиций: {asr.itemIds.length} • Схем:{" "}
                    {asr.linkedSheetIds.length} • Сертификатов:{" "}
                    {asr.certificateIds.length}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAsrModal(asr.id)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold transition-colors"
                >
                  <FileCheck2 className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Открыть PDF-пакет</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Consolidated Multi-Discipline AVR (Form 2 / Appendix 3-1 RK) */}
      <div className="bg-white rounded-2xl border border-graphite-200 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-graphite-100 pb-3">
          <div>
            <h2 className="text-sm font-bold text-navy-950">
              Сводный АВР (Форма 2 / Приложение 3-1 РК)
            </h2>
            <p className="text-xs text-graphite-500">
              Выберите подразделы из одного или нескольких разделов за период
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={selectedAvrItems.length === 0}
              onClick={() =>
                exportConsolidatedAvrToExcel({
                  project: state.project,
                  avrNumber,
                  periodLabel: avrPeriod,
                  selectedMarks: selectedAvrMarks,
                  items: selectedAvrItems,
                  settings: state.project.avrSettings,
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-45"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Скачать Excel</span>
            </button>
            <button
              type="button"
              disabled={selectedAvrItems.length === 0 || exportingAvrPdf}
              onClick={async () => {
                setExportingAvrPdf(true);
                try {
                  await exportA4ElementToPdf(
                    avrPrintRef.current,
                    `AVR_Forma2_${selectedAvrMarks.join("_")}.pdf`
                  );
                } finally {
                  setExportingAvrPdf(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold disabled:opacity-45"
            >
              {exportingAvrPdf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>Скачать PDF</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Controls */}
          <div className="lg:col-span-5 space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                  Номер АВР
                </label>
                <input
                  type="text"
                  value={avrNumber}
                  onChange={(e) => setAvrNumber(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl border border-graphite-300"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                  Период
                </label>
                <input
                  type="text"
                  value={avrPeriod}
                  onChange={(e) => setAvrPeriod(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl border border-graphite-300"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-navy-950">
                Подразделы в сводном АВР:
              </div>
              <div className="space-y-1 max-h-[210px] overflow-y-auto pr-1">
                {allSubsectionsFlat.map((sub) => {
                  const checked = selectedAvrSubIds.includes(sub.subsectionId);
                  return (
                    <label
                      key={sub.subsectionId}
                      className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border cursor-pointer ${
                        checked
                          ? "bg-navy-50 border-navy-300"
                          : "bg-white border-graphite-200"
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            onChangeSelectedAvrSubIds((prev) =>
                              e.target.checked
                                ? [...prev, sub.subsectionId]
                                : prev.filter((id) => id !== sub.subsectionId)
                            )
                          }
                          className="rounded border-graphite-300 text-navy-900"
                        />
                        <span className="px-1.5 py-0.5 rounded bg-navy-900 text-white text-[10px] font-bold">
                          {sub.disciplineCode}
                        </span>
                        <span className="font-semibold text-navy-950 truncate">
                          {sub.subsectionCode}
                        </span>
                      </span>
                      <span className="text-[10.5px] text-graphite-500 shrink-0">
                        {sub.items.length} поз.
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* RK Final Block Coefficients */}
            <div className="rounded-xl bg-slate-50 border border-graphite-200 p-3 space-y-2">
              <div className="text-[11px] font-bold text-navy-950">
                Коэффициенты итогового блока РК:
              </div>
              <div className="grid grid-cols-3 gap-2 text-[11px]">
                {[
                  {
                    label: "ОПЗ (%)",
                    key: "overheadPercent" as const,
                    step: "0.1",
                  },
                  {
                    label: "Прибыль (%)",
                    key: "profitPercent" as const,
                    step: "0.1",
                  },
                  {
                    label: "Непредв. (%)",
                    key: "contingencyPercent" as const,
                    step: "0.1",
                  },
                  { label: "Кпер", key: "kPer" as const, step: "0.01" },
                  {
                    label: "Пониж. К",
                    key: "kDiscount" as const,
                    step: "0.01",
                  },
                  { label: "НДС (%)", key: "vatPercent" as const, step: "1" },
                ].map((f) => (
                  <div key={f.key}>
                    <label className="block text-[10px] text-graphite-600">
                      {f.label}
                    </label>
                    <input
                      type="number"
                      step={f.step}
                      value={state.project.avrSettings[f.key]}
                      onChange={(e) =>
                        onUpdateAvrSettings({
                          [f.key]: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full px-2 py-1 rounded-lg border border-graphite-300 bg-white font-mono"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Printable A4 AVR Preview */}
          <div className="lg:col-span-7 overflow-auto rounded-xl border border-graphite-200 bg-slate-100 p-3">
            <div
              ref={avrPrintRef}
              data-a4-page="true"
              className="bg-white text-black p-5 shadow-sm mx-auto box-border"
              style={{
                minWidth: "560px",
                fontFamily: '"Times New Roman", Times, Georgia, serif',
              }}
            >
              <div className="text-right text-[9pt] text-slate-600">
                Приложение 3-1 (Форма 2В) • РК
              </div>
              <h3 className="text-[12.5pt] font-bold text-center uppercase mt-1">
                СВОДНЫЙ АКТ ВЫПОЛНЕННЫХ РАБОТ (АВР) {avrNumber}
              </h3>
              <div className="text-center text-[9.5pt] mb-2">
                За период: {avrPeriod} • Разделы:{" "}
                <strong>{selectedAvrMarks.join(", ") || "—"}</strong>
              </div>
              <div className="text-[9pt] space-y-0.5 mb-3 border-b border-black/30 pb-2">
                <div>
                  <strong>Объект:</strong> {state.project.name} (
                  {state.project.address})
                </div>
                <div>
                  <strong>Договор:</strong> {state.project.contractNumber} от{" "}
                  {state.project.contractDate} • <strong>Заказчик:</strong>{" "}
                  {state.project.customer.name} •{" "}
                  <strong>Генподрядчик:</strong> {state.project.contractor.name}
                </div>
              </div>

              <table className="w-full border-collapse border border-black/60 text-[8.5pt]">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-black/60 px-1 py-1">№</th>
                    <th className="border border-black/60 px-1 py-1">Раздел</th>
                    <th className="border border-black/60 px-1 py-1 text-left">
                      Наименование работ и затрат
                    </th>
                    <th className="border border-black/60 px-1 py-1">Ед.</th>
                    <th className="border border-black/60 px-1 py-1 text-right">
                      Кол-во
                    </th>
                    <th className="border border-black/60 px-1 py-1 text-right">
                      Цена (₸)
                    </th>
                    <th className="border border-black/60 px-1 py-1 text-right">
                      Сумма (₸)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {selectedAvrItems.map((it, i) => (
                    <tr key={`${it.id}-${i}`}>
                      <td className="border border-black/60 px-1 py-0.5 text-center">
                        {i + 1}
                      </td>
                      <td className="border border-black/60 px-1 py-0.5 text-center font-bold">
                        {it.disciplineCode}
                      </td>
                      <td className="border border-black/60 px-1 py-0.5">
                        {it.name}
                      </td>
                      <td className="border border-black/60 px-1 py-0.5 text-center">
                        {it.unit}
                      </td>
                      <td className="border border-black/60 px-1 py-0.5 text-right font-mono">
                        {fmtQty(it.planQty)}
                      </td>
                      <td className="border border-black/60 px-1 py-0.5 text-right font-mono">
                        {fmtKzt(it.unitPriceKzt)}
                      </td>
                      <td className="border border-black/60 px-1 py-0.5 text-right font-mono font-semibold">
                        {fmtKzt(it.planQty * it.unitPriceKzt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="mt-3 ml-auto max-w-sm text-[9pt] space-y-1">
                <div className="flex justify-between">
                  <span>Всего по позициям:</span>
                  <strong className="font-mono">
                    {fmtKzt(avrCalc.baseTotal)} ₸
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>
                    Общеплощадочные затраты (
                    {state.project.avrSettings.overheadPercent}%):
                  </span>
                  <span className="font-mono">
                    {fmtKzt(avrCalc.overheadKzt)} ₸
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>
                    Сметная прибыль ({state.project.avrSettings.profitPercent}
                    %):
                  </span>
                  <span className="font-mono">
                    {fmtKzt(avrCalc.profitKzt)} ₸
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>
                    Непредвиденные работы (
                    {state.project.avrSettings.contingencyPercent}%):
                  </span>
                  <span className="font-mono">
                    {fmtKzt(avrCalc.contingencyKzt)} ₸
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>
                    С учётом Кпер ({state.project.avrSettings.kPer}) и К (
                    {state.project.avrSettings.kDiscount}):
                  </span>
                  <span className="font-mono">
                    {fmtKzt(avrCalc.afterKDiscount)} ₸
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>НДС ({state.project.avrSettings.vatPercent}%):</span>
                  <span className="font-mono">{fmtKzt(avrCalc.vatKzt)} ₸</span>
                </div>
                <div className="flex justify-between border-t border-black pt-1 text-[10pt] font-bold">
                  <span>ИТОГО К ОПЛАТЕ (с НДС):</span>
                  <span className="font-mono">
                    {fmtKzt(avrCalc.grandTotal)} ₸
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-black/40 grid grid-cols-2 gap-3 text-[8.5pt]">
                <div>
                  <strong>Заказчик:</strong> {state.project.customer.name}
                  <br />
                  {state.project.customer.director} ______________
                </div>
                <div>
                  <strong>Генподрядчик:</strong> {state.project.contractor.name}
                  <br />
                  {state.project.contractor.director} ______________
                </div>
                <div>
                  <strong>Технадзор:</strong>{" "}
                  {state.project.techSupervision.organization}
                  <br />
                  {state.project.techSupervision.expert} ______________
                </div>
                <div>
                  <strong>Авторский надзор:</strong>{" "}
                  {state.project.authorSupervision.organization} (
                  {state.project.authorSupervision.gslLicense})
                  <br />
                  {state.project.authorSupervision.expert} ______________
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
