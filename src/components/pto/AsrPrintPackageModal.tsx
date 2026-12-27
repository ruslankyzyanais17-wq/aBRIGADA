"use client";

import React, { useRef, useState } from "react";
import { Download, FileCheck2, Loader2, Printer, X } from "lucide-react";
import {
  PtoAsrPackage,
  PtoBlueprintSheet,
  PtoProjectCard,
  PtoQualityCertificate,
  PtoSubcontractor,
  SanaLineItem,
} from "@/lib/pto/types";
import { exportA4ElementToPdf } from "@/lib/pdfExport";

export function BlueprintVectorPreview({
  sheet,
  albumCode,
  designerOrg,
  designerLicense,
  compact = false,
}: {
  sheet: PtoBlueprintSheet;
  albumCode?: string;
  designerOrg?: string;
  designerLicense?: string;
  compact?: boolean;
}) {
  const preset = sheet.previewPreset || "generic";
  const heightClass = compact ? "h-28" : "h-[165mm]";

  return (
    <div
      className={`w-full ${heightClass} border border-slate-800 bg-white relative flex flex-col justify-between overflow-hidden`}
    >
      <svg
        viewBox="0 0 600 380"
        className="w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id={`grid-${sheet.id}`}
            width="20"
            height="20"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 20 0 L 0 0 0 20"
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="0.6"
            />
          </pattern>
        </defs>
        <rect width="600" height="380" fill={`url(#grid-${sheet.id})`} />
        <rect
          x="10"
          y="10"
          width="580"
          height="360"
          fill="none"
          stroke="#0f172a"
          strokeWidth="1.6"
        />

        {preset === "foundation_plan" && (
          <g stroke="#0f172a" fill="none">
            {/* Axes */}
            <line x1="80" y1="45" x2="80" y2="305" strokeDasharray="6 3" stroke="#64748b" />
            <line x1="280" y1="45" x2="280" y2="305" strokeDasharray="6 3" stroke="#64748b" />
            <line x1="480" y1="45" x2="480" y2="305" strokeDasharray="6 3" stroke="#64748b" />
            <line x1="50" y1="90" x2="530" y2="90" strokeDasharray="6 3" stroke="#64748b" />
            <line x1="50" y1="260" x2="530" y2="260" strokeDasharray="6 3" stroke="#64748b" />
            {/* Axis Circles */}
            {[
              [80, 34, "1"],
              [280, 34, "3"],
              [480, 34, "6"],
              [36, 90, "А"],
              [36, 260, "Д"],
            ].map(([cx, cy, lbl], i) => (
              <g key={i}>
                <circle cx={Number(cx)} cy={Number(cy)} r="10" fill="#fff" stroke="#0f172a" />
                <text
                  x={Number(cx)}
                  y={Number(cy) + 3.5}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="bold"
                  fill="#0f172a"
                  stroke="none"
                >
                  {lbl}
                </text>
              </g>
            ))}
            {/* Outer strip foundation FL-2000 */}
            <rect x="64" y="74" width="432" height="202" strokeWidth="2.4" fill="#cbd5e1" fillOpacity="0.4" />
            <rect x="96" y="106" width="368" height="138" strokeWidth="1.8" fill="#ffffff" />
            {/* Inner FL-1200 */}
            <rect x="268" y="106" width="24" height="138" strokeWidth="1.6" fill="#e2e8f0" />
            <text x="180" y="94" fontSize="11" fontWeight="bold" fill="#0f172a" stroke="none">
              ФЛ-2000 (b=2000 мм, В25 W6 F150)
            </text>
            <text x="298" y="176" fontSize="10" fontWeight="bold" fill="#334155" stroke="none">
              ФЛ-1200
            </text>
            {/* Dimension line */}
            <line x1="80" y1="316" x2="480" y2="316" stroke="#0369a1" strokeWidth="1.2" />
            <text x="280" y="311" textAnchor="middle" fontSize="10" fill="#0369a1" stroke="none">
              18 000 мм (исполнительная привязка осей ±3 мм)
            </text>
          </g>
        )}

        {preset === "foundation_section" && (
          <g stroke="#0f172a" fill="none">
            {/* Crushed stone bedding */}
            <rect x="130" y="255" width="340" height="26" fill="#e2e8f0" strokeWidth="1.5" />
            <text x="300" y="272" textAnchor="middle" fontSize="10" fill="#0f172a" stroke="none">
              Щебёночная подготовка фр. 20–40 мм, h=100 мм (13,176 м³)
            </text>
            {/* Concrete footing FL-2000 */}
            <polygon
              points="150,255 450,255 450,190 365,190 365,105 235,105 235,190 150,190"
              fill="#f1f5f9"
              strokeWidth="2.2"
            />
            {/* Rebar A400 & A240 */}
            <line x1="168" y1="238" x2="432" y2="238" stroke="#dc2626" strokeWidth="2.6" />
            <line x1="168" y1="205" x2="432" y2="205" stroke="#dc2626" strokeWidth="1.8" />
            <line x1="255" y1="118" x2="255" y2="238" stroke="#dc2626" strokeWidth="2.2" />
            <line x1="345" y1="118" x2="345" y2="238" stroke="#dc2626" strokeWidth="2.2" />
            {/* Waterproofing coat */}
            <line x1="231" y1="105" x2="231" y2="190" stroke="#0284c7" strokeWidth="3.5" />
            <line x1="369" y1="105" x2="369" y2="190" stroke="#0284c7" strokeWidth="3.5" />
            <text x="300" y="72" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#0f172a" stroke="none">
              СЕЧЕНИЕ 1-1 (ФЛ-2000) — Бетон В25 (51,25 м³)
            </text>
            <text x="462" y="238" fontSize="9.5" fill="#dc2626" stroke="none">
              А400 Ø16 / А240 Ø10
            </text>
            <text x="40" y="152" fontSize="9.5" fill="#0284c7" stroke="none">
              Гидроизоляция 2 слоя
            </text>
          </g>
        )}

        {preset === "hvac_axonometric" && (
          <g stroke="#0f172a" fill="none">
            {/* Air Handling Unit P1 */}
            <rect x="65" y="205" width="120" height="65" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="2" />
            <text x="125" y="235" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#1e3a8a" stroke="none">
              Установка П1
            </text>
            <text x="125" y="252" textAnchor="middle" fontSize="9" fill="#1e3a8a" stroke="none">
              L = 4800 м³/ч
            </text>
            {/* Isometric supply duct */}
            <polyline
              points="185,230 270,175 495,175"
              stroke="#0284c7"
              strokeWidth="4"
            />
            <line x1="330" y1="175" x2="330" y2="115" stroke="#0284c7" strokeWidth="2.8" />
            <line x1="430" y1="175" x2="430" y2="115" stroke="#0284c7" strokeWidth="2.8" />
            <line x1="495" y1="175" x2="540" y2="145" stroke="#0284c7" strokeWidth="2.8" />
            {/* Heating return red line */}
            <polyline
              points="90,300 490,300 530,270"
              stroke="#dc2626"
              strokeWidth="2.4"
              strokeDasharray="6 3"
            />
            <text x="360" y="162" textAnchor="middle" fontSize="10.5" fontWeight="bold" fill="#0369a1" stroke="none">
              Воздуховод 500×300 (δ=0,7 мм) — 146,5 м²
            </text>
            <text x="310" y="320" textAnchor="middle" fontSize="10" fill="#b91c1c" stroke="none">
              Контур отопления ОТ-1 (34 радиатора, PPR Ø20–40)
            </text>
          </g>
        )}

        {(preset === "plumbing_plan" || preset === "generic") && (
          <g stroke="#0f172a" fill="none">
            <rect x="70" y="65" width="460" height="220" strokeWidth="1.8" fill="#f8fafc" />
            <line x1="110" y1="130" x2="490" y2="130" stroke="#0284c7" strokeWidth="3" />
            <line x1="110" y1="210" x2="490" y2="210" stroke="#64748b" strokeWidth="3.2" strokeDasharray="8 4" />
            <circle cx="220" cy="130" r="8" fill="#0284c7" stroke="none" />
            <circle cx="380" cy="130" r="8" fill="#0284c7" stroke="none" />
            <text x="300" y="114" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#0369a1" stroke="none">
              {sheet.title.slice(0, 56)}
            </text>
            <text x="300" y="236" textAnchor="middle" fontSize="10" fill="#475569" stroke="none">
              Графический лист РП • {albumCode || "Комплект РП"} • Лист {sheet.sheetNumber}
            </text>
          </g>
        )}

        {/* GOST Stamp bottom-right */}
        <g>
          <rect x="365" y="324" width="225" height="46" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
          <line x1="365" y1="346" x2="590" y2="346" stroke="#0f172a" strokeWidth="0.9" />
          <line x1="535" y1="324" x2="535" y2="370" stroke="#0f172a" strokeWidth="0.9" />
          <text x="372" y="339" fontSize="8.5" fontWeight="bold" fill="#0f172a">
            {albumCode || "10-24-РП"} • {designerOrg || 'ТОО "ПроектСтрой-SNN"'}
          </text>
          <text x="372" y="361" fontSize="8" fill="#334155">
            {designerLicense || "ГСЛ №16016604"} • Исполнительная схема
          </text>
          <text x="562" y="340" textAnchor="middle" fontSize="8" fill="#64748b">
            Лист
          </text>
          <text x="562" y="361" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#0f172a">
            {sheet.sheetNumber}
          </text>
        </g>
      </svg>
    </div>
  );
}

interface AsrPrintPackageModalProps {
  asr: PtoAsrPackage;
  project: PtoProjectCard;
  buildingName: string;
  items: SanaLineItem[];
  sheets: PtoBlueprintSheet[];
  certificates: PtoQualityCertificate[];
  subcontractor: PtoSubcontractor | null;
  albumCode?: string;
  onClose: () => void;
}

export function AsrPrintPackageModal({
  asr,
  project,
  buildingName,
  items,
  sheets,
  certificates,
  subcontractor,
  albumCode,
  onClose,
}: AsrPrintPackageModalProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);

  const workItems = items.filter((i) => i.kind === "WORK");
  const materialItems = items.filter((i) => i.kind === "MATERIAL");

  const handleDownloadPdf = async () => {
    setExporting(true);
    try {
      await exportA4ElementToPdf(
        printRef.current,
        `${asr.actNumber}_${asr.disciplineCode}_${asr.subsectionCode}.pdf`
      );
    } finally {
      setExporting(false);
    }
  };

  const totalPages = 1 + sheets.length + (certificates.length > 0 ? 1 : 0);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-graphite-100 rounded-2xl border border-graphite-300 shadow-2xl w-full max-w-5xl max-h-[94vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-4 py-3 bg-navy-950 text-white flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <FileCheck2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">
                Единый PDF-пакет АСР {asr.actNumber} ({asr.disciplineCode} →{" "}
                {asr.subsectionCode})
              </div>
              <div className="text-[11px] text-navy-200">
                {totalPages} стр. A4: Бланк АСР РК + {sheets.length} исп. схем +{" "}
                {certificates.length} серт. качества
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Печать</span>
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-bold shadow-sm disabled:opacity-50"
            >
              {exporting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>Скачать PDF-пакет</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/15 text-navy-200 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Multi-Page A4 Package */}
        <div className="flex-1 overflow-auto p-3 sm:p-6">
          <div
            ref={printRef}
            className="mx-auto space-y-6"
            style={{ width: "210mm" }}
          >
            {/* ==================== PAGE 1: OFFICIAL ASR BLANK (RK) ==================== */}
            <div
              data-a4-page="true"
              className="relative bg-white text-black shadow-lg border border-graphite-200 box-border"
              style={{
                width: "210mm",
                minHeight: "297mm",
                padding: "18mm 15mm 20mm 22mm",
                fontFamily: '"Times New Roman", Times, Georgia, serif',
              }}
            >
              <div className="text-right text-[9pt] text-slate-600 mb-2">
                СН РК 1.03-00-2022 • Исполнительная документация РК
              </div>

              <h1 className="text-[13.5pt] font-bold text-center uppercase tracking-wide">
                АКТ ОСВИДЕТЕЛЬСТВОВАНИЯ СКРЫТЫХ РАБОТ № {asr.actNumber}
              </h1>
              <div className="text-center text-[10.5pt] font-semibold mt-0.5 mb-3">
                Раздел {asr.disciplineCode} • Подраздел: {asr.subsectionCode} (
                {asr.subsectionTitle})
              </div>

              <div className="flex justify-between text-[10.5pt] border-b border-black/40 pb-1.5 mb-3">
                <span>{project.address}</span>
                <span>Дата: {asr.actDate}</span>
              </div>

              {/* Project & 4 Sides Details */}
              <div className="space-y-1 text-[10pt] leading-[1.35] mb-3">
                <div>
                  <strong>Объект строительства:</strong> {project.name} (
                  {buildingName})
                </div>
                <div>
                  <strong>Договор подряда:</strong> {project.contractNumber} от{" "}
                  {project.contractDate}
                </div>
                <div>
                  <strong>Заказчик:</strong> {project.customer.name}, БИН{" "}
                  {project.customer.bin}, {project.customer.director}
                </div>
                <div>
                  <strong>Генподрядчик:</strong> {project.contractor.name}, БИН{" "}
                  {project.contractor.bin}, {project.contractor.director}
                </div>
                <div>
                  <strong>Технический надзор:</strong>{" "}
                  {project.techSupervision.organization} —{" "}
                  {project.techSupervision.expert}
                </div>
                <div>
                  <strong>Авторский надзор (Проектировщик):</strong>{" "}
                  {project.authorSupervision.organization} (
                  {project.authorSupervision.gslLicense}) —{" "}
                  {project.authorSupervision.expert}
                </div>
                {subcontractor && (
                  <div>
                    <strong>Субподрядчик (исполнитель подраздела):</strong>{" "}
                    {subcontractor.name} (БИН/ИИН {subcontractor.bin}),{" "}
                    {subcontractor.director}
                  </div>
                )}
              </div>

              {/* 1. Completed Works */}
              <div className="mb-2.5">
                <div className="text-[10.5pt] font-bold mb-1">
                  1. К освидетельствованию предъявлены следующие выполненные работы:
                </div>
                <table className="w-full border-collapse border border-black/60 text-[9.5pt]">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-black/60 px-1.5 py-1 text-left">
                        Шифр SANA
                      </th>
                      <th className="border border-black/60 px-1.5 py-1 text-left">
                        Наименование работ
                      </th>
                      <th className="border border-black/60 px-1.5 py-1 text-right">
                        Объём
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {(workItems.length > 0 ? workItems : items).map((it) => (
                      <tr key={it.id}>
                        <td className="border border-black/60 px-1.5 py-1 font-mono text-[8.5pt]">
                          {it.normCode || it.localPosNo}
                        </td>
                        <td className="border border-black/60 px-1.5 py-1">
                          {it.name}
                        </td>
                        <td className="border border-black/60 px-1.5 py-1 text-right whitespace-nowrap font-semibold">
                          {it.planQty} {it.unit}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* 2. Materials & Equipment */}
              {materialItems.length > 0 && (
                <div className="mb-2.5">
                  <div className="text-[10.5pt] font-bold mb-1">
                    2. При выполнении работ применены материалы и оборудование:
                  </div>
                  <ul className="list-disc pl-5 text-[9.5pt] space-y-0.5">
                    {materialItems.map((m) => (
                      <li key={m.id}>
                        {m.name} ({m.normCode}) —{" "}
                        <strong>
                          {m.planQty} {m.unit}
                        </strong>
                        , происхождение: {m.originCountry}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* 3. Dates, Drawings & Certificates */}
              <div className="text-[10pt] space-y-1 mb-3">
                <div>
                  <strong>3. Работы выполнены в соответствии с РП:</strong>{" "}
                  {sheets.length > 0
                    ? sheets
                        .map((s) => `Лист ${s.sheetNumber} («${s.title}»)`)
                        .join("; ")
                    : `Комплект марки ${asr.disciplineCode}`}
                  .
                </div>
                <div>
                  <strong>4. Сроки выполнения работ:</strong> с{" "}
                  {asr.workStartDate} по {asr.workEndDate}.
                </div>
                <div>
                  <strong>5. Прилагаемые документы:</strong> исполнительная схема
                  ({sheets.length} л.), сертификаты качества и паспорта (
                  {certificates.length} шт.).
                </div>
                <div>
                  <strong>6. Решение комиссии:</strong> работы выполнены в
                  соответствии с проектной документацией и СН РК. Разрешается
                  производство последующих работ:{" "}
                  <em>{asr.nextWorkAllowed}</em>.
                </div>
              </div>

              {/* 4+1 Empty Signature Lines for Manual Signing */}
              <div className="mt-4 pt-2 border-t border-black/40">
                <div className="text-[10pt] font-bold uppercase mb-2">
                  Подписи представителей сторон (под ручную подпись и печать):
                </div>
                <div className="space-y-2.5 text-[9.5pt]">
                  {[
                    {
                      role: "Заказчик",
                      org: project.customer.name,
                      fio: project.customer.director,
                    },
                    {
                      role: "Генподрядчик",
                      org: project.contractor.name,
                      fio: project.contractor.director,
                    },
                    {
                      role: "Технический надзор",
                      org: project.techSupervision.organization,
                      fio: project.techSupervision.expert,
                    },
                    {
                      role: "Авторский надзор",
                      org: `${project.authorSupervision.organization} (${project.authorSupervision.gslLicense})`,
                      fio: project.authorSupervision.expert,
                    },
                    ...(subcontractor
                      ? [
                          {
                            role: "Субподрядчик (исполнитель)",
                            org: subcontractor.name,
                            fio: subcontractor.director,
                          },
                        ]
                      : []),
                  ].map((s, i) => (
                    <div
                      key={i}
                      className="grid grid-cols-[1.45fr_0.9fr_0.95fr] items-end gap-3"
                    >
                      <div>
                        <span className="font-bold">{s.role}:</span> {s.org}
                      </div>
                      <div className="text-center">
                        <div className="border-b border-black/80 h-5" />
                        <div className="text-[7.5pt] text-slate-500">
                          (подпись, М.П.)
                        </div>
                      </div>
                      <div className="text-right font-semibold border-b border-black/40 pb-0.5">
                        {s.fio}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="absolute bottom-[8mm] left-[22mm] right-[15mm] flex justify-between text-[8.5pt] text-slate-500 border-t border-black/15 pt-1">
                <span>aBRIGADA ПТО РК • Пакет {asr.actNumber}</span>
                <span>Стр. 1 из {totalPages}</span>
              </div>
            </div>

            {/* ==================== PAGES 2..N: EXECUTIVE SCHEMES (RP GRAPHIC SHEETS) ==================== */}
            {sheets.map((sheet, idx) => (
              <div
                key={sheet.id}
                data-a4-page="true"
                className="relative bg-white text-black shadow-lg border border-graphite-200 box-border"
                style={{
                  width: "210mm",
                  minHeight: "297mm",
                  padding: "18mm 15mm 20mm 22mm",
                  fontFamily: '"Times New Roman", Times, Georgia, serif',
                }}
              >
                <div className="flex items-center justify-between border-b border-black/40 pb-2 mb-4">
                  <div>
                    <div className="text-[9.5pt] uppercase text-slate-600 font-bold">
                      Приложение к АСР № {asr.actNumber} • Исполнительная схема
                    </div>
                    <h2 className="text-[12.5pt] font-bold">
                      Лист {sheet.sheetNumber} — {sheet.title}
                    </h2>
                  </div>
                  <span className="text-[9.5pt] font-bold px-2 py-0.5 border border-black">
                    Марка {asr.disciplineCode}
                  </span>
                </div>

                <BlueprintVectorPreview
                  sheet={sheet}
                  albumCode={albumCode}
                  designerOrg={project.authorSupervision.organization}
                  designerLicense={project.authorSupervision.gslLicense}
                />

                <div className="mt-5 text-[10pt] space-y-1.5 border border-black/40 p-3">
                  <div>
                    <strong>Подраздел:</strong> {asr.subsectionCode} —{" "}
                    {asr.subsectionTitle}
                  </div>
                  <div>
                    <strong>Заключение геодезического и операционного контроля:</strong>{" "}
                    фактическое планово-высотное положение конструкций и узлов
                    соответствует рабочим чертежам {albumCode || asr.disciplineCode} в
                    пределах допусков СП РК.
                  </div>
                  <div className="grid grid-cols-2 gap-6 pt-4 text-[9.5pt]">
                    <div>
                      Исполнитель ({project.contractor.name}): __________________
                    </div>
                    <div>
                      Технадзор ({project.techSupervision.organization}):
                      __________________
                    </div>
                  </div>
                </div>

                <div className="absolute bottom-[8mm] left-[22mm] right-[15mm] flex justify-between text-[8.5pt] text-slate-500 border-t border-black/15 pt-1">
                  <span>aBRIGADA ПТО РК • Исполнительная схема</span>
                  <span>
                    Стр. {idx + 2} из {totalPages}
                  </span>
                </div>
              </div>
            ))}

            {/* ==================== FINAL PAGE: QUALITY CERTIFICATES & PASSPORTS ==================== */}
            {certificates.length > 0 && (
              <div
                data-a4-page="true"
                className="relative bg-white text-black shadow-lg border border-graphite-200 box-border"
                style={{
                  width: "210mm",
                  minHeight: "297mm",
                  padding: "18mm 15mm 20mm 22mm",
                  fontFamily: '"Times New Roman", Times, Georgia, serif',
                }}
              >
                <div className="border-b border-black/40 pb-2 mb-4">
                  <div className="text-[9.5pt] uppercase text-slate-600 font-bold">
                    Приложение к АСР № {asr.actNumber} ({asr.disciplineCode} →{" "}
                    {asr.subsectionCode})
                  </div>
                  <h2 className="text-[13pt] font-bold">
                    РЕЕСТР ПРИЛАГАЕМЫХ СЕРТИФИКАТОВ КАЧЕСТВА И ПАСПОРТОВ
                  </h2>
                </div>

                <div className="space-y-4">
                  {certificates.map((cert, i) => (
                    <div
                      key={cert.id}
                      className="border border-black/50 p-3.5 rounded-sm bg-slate-50/40 space-y-1 text-[10.5pt]"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-black/20 pb-1">
                        <span className="font-bold">
                          {i + 1}. {cert.title}
                        </span>
                        <span className="font-mono text-[9.5pt] font-bold">
                          № {cert.certNumber}
                        </span>
                      </div>
                      <div>
                        <strong>Материал / Оборудование:</strong>{" "}
                        {cert.materialName}
                      </div>
                      <div>
                        <strong>Производитель / Поставщик:</strong>{" "}
                        {cert.manufacturer}
                      </div>
                      <div className="flex justify-between text-[9.5pt] text-slate-700 pt-1">
                        <span>Файл (из блока бухгалтерии): {cert.fileName}</span>
                        <span>Действителен до: {cert.validUntil}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="absolute bottom-[8mm] left-[22mm] right-[15mm] flex justify-between text-[8.5pt] text-slate-500 border-t border-black/15 pt-1">
                  <span>aBRIGADA ПТО РК • Сертификаты и паспорта</span>
                  <span>
                    Стр. {totalPages} из {totalPages}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
