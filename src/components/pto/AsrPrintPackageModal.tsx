"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Download,
  FileCheck2,
  FileText,
  Image as ImageIcon,
  Loader2,
  Printer,
  Share2,
  X,
} from "lucide-react";
import {
  PtoAsrPackage,
  PtoBlueprintSheet,
  PtoProjectCard,
  PtoQualityCertificate,
  PtoSubcontractor,
  SanaLineItem,
} from "@/lib/pto/types";
import { exportA4ElementToPdf } from "@/lib/pdfExport";
import {
  getCachedSheetImageSync,
  loadSheetImage,
  subscribeSheetImages,
} from "@/lib/pto/pdfMediaStore";

/**
 * Displays the REAL page extracted from the user's uploaded PDF / drawing image.
 * Never fabricates or hand-draws fake schematics/sections.
 */
export function BlueprintVectorPreview({
  sheet,
  albumCode,
  compact = false,
}: {
  sheet: PtoBlueprintSheet;
  albumCode?: string;
  designerOrg?: string;
  designerLicense?: string;
  compact?: boolean;
}) {
  const [imageUrl, setImageUrl] = useState<string | null>(() =>
    getCachedSheetImageSync(sheet.id)
  );
  const [loading, setLoading] = useState<boolean>(
    Boolean(sheet.hasUploadedImage && !getCachedSheetImageSync(sheet.id))
  );

  useEffect(() => {
    let active = true;
    const syncNow = () => {
      const cached = getCachedSheetImageSync(sheet.id);
      if (active) {
        setImageUrl(cached);
        if (cached) setLoading(false);
      }
    };

    syncNow();
    const unsub = subscribeSheetImages(syncNow);

    if (sheet.hasUploadedImage && !getCachedSheetImageSync(sheet.id)) {
      setLoading(true);
      void loadSheetImage(sheet.id).then((loaded) => {
        if (!active) return;
        setImageUrl(loaded);
        setLoading(false);
      });
    }

    return () => {
      active = false;
      unsub();
    };
  }, [sheet.hasUploadedImage, sheet.id]);

  const heightClass = compact ? "h-36" : "min-h-[170mm] max-h-[195mm]";

  if (loading) {
    return (
      <div
        className={`w-full ${heightClass} border border-graphite-200 bg-slate-50 rounded-lg flex flex-col items-center justify-center gap-2 text-xs text-graphite-500`}
      >
        <Loader2 className="w-5 h-5 animate-spin text-navy-700" />
        <span>Загружаю оригинальный лист {sheet.sheetNumber} из PDF...</span>
      </div>
    );
  }

  if (imageUrl) {
    return (
      <div
        className={`w-full ${heightClass} border border-slate-300 bg-white relative flex items-center justify-center overflow-hidden rounded`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={`Лист ${sheet.sheetNumber} — ${sheet.title}`}
          className="w-full h-full object-contain bg-white"
        />
        {compact && (
          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-emerald-700/90 text-white text-[9.5px] font-bold shadow-sm">
            Оригинал PDF • Стр. {sheet.sheetNumber}
          </span>
        )}
      </div>
    );
  }

  // Honest, clean notice when no physical PDF has been uploaded yet (no fake drawings!)
  return (
    <div
      className={`w-full ${
        compact ? "h-36 p-3" : "min-h-[140mm] p-8"
      } border border-dashed border-slate-300 bg-slate-50/80 rounded-lg flex flex-col items-center justify-center text-center gap-2`}
    >
      <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-500 shadow-sm">
        {compact ? (
          <ImageIcon className="w-5 h-5" />
        ) : (
          <FileText className="w-5 h-5" />
        )}
      </div>
      <div
        className={`font-bold text-slate-800 ${
          compact ? "text-[11px]" : "text-sm"
        }`}
      >
        Лист {sheet.sheetNumber}: {sheet.title}
      </div>
      <div
        className={`text-slate-500 max-w-md leading-relaxed ${
          compact ? "text-[10px]" : "text-xs"
        }`}
      >
        {compact
          ? "Демо-ссылка. Загрузите PDF-альбом РП — сюда подставится реальная страница из вашего документа."
          : `Это ссылка из демо-примера (${albumCode || "РП"}). Система не рисует выдуманные схемы: загрузите ваш реальный PDF-альбом РП или скан чертежа (PNG/JPG) в разделе сметы — и на эту страницу А4 автоматически вставится оригинальный лист прямо из документа.`}
      </div>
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

  const handleShareWhatsApp = async () => {
    const shareTitle = `АСР ${asr.actNumber} (${asr.disciplineCode} — ${asr.subsectionCode})`;
    const shareText = `${shareTitle}\nОбъект: ${project.name}\nПозиций: ${items.length}, схем РП: ${sheets.length}, сертификатов: ${certificates.length}.`;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: window.location.href,
        });
        return;
      } catch {
        // user cancelled or unsupported — fall through to WhatsApp
      }
    }
    const waUrl = `https://wa.me/?text=${encodeURIComponent(
      `${shareText}\n${typeof window !== "undefined" ? window.location.href : ""}`
    )}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  const totalPages = 1 + sheets.length + (certificates.length > 0 ? 1 : 0);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-slate-100 rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[94vh] flex flex-col overflow-hidden">
        {/* Clean Light Modal Header */}
        <div className="px-4 py-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <FileCheck2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 truncate">
                PDF-пакет АСР {asr.actNumber} ({asr.disciplineCode} →{" "}
                {asr.subsectionCode})
              </div>
              <div className="text-[11px] text-slate-500 tabular-nums">
                {totalPages} стр. A4 • Бланк АСР РК + {sheets.length} схем РП +{" "}
                {certificates.length} серт.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleShareWhatsApp()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-semibold transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>WhatsApp / Поделиться</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Печать</span>
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
            >
              {exporting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>Скачать PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900"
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
                    {(workItems.length > 0 ? workItems : items).length > 0 ? (
                      (workItems.length > 0 ? workItems : items).map((it) => (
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
                      ))
                    ) : (
                      <tr>
                        <td className="border border-black/60 px-1.5 py-1 font-mono text-[8.5pt]">
                          {asr.disciplineCode}
                        </td>
                        <td className="border border-black/60 px-1.5 py-1">
                          Выполнение работ по подразделу {asr.subsectionCode} (
                          {asr.subsectionTitle}) в соответствии с приложенными
                          листами РП
                        </td>
                        <td className="border border-black/60 px-1.5 py-1 text-right whitespace-nowrap font-semibold">
                          1 компл.
                        </td>
                      </tr>
                    )}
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
