"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Download,
  FileText,
  Folder as FolderIcon,
  Loader2,
  Printer,
  Save,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  ConstructionDocument,
  DocumentStatus,
  DocumentTemplateId,
  Folder,
  GenerateDocResponse,
  Participant,
  ParticipantRole,
} from "@/types/document";
import {
  DOCUMENT_TEMPLATES,
  KZ_CONSTRUCTION_OBJECTS,
  QUICK_WORK_PRESETS,
  TEMPLATE_LIST,
} from "@/data/templates";
import {
  findDefaultFolderIdForTemplate,
  getFolderBreadcrumbs,
} from "@/data/defaultFolders";
import { getDocumentById, getFolders, saveDocument } from "@/lib/storage";
import { createEmptyDocument, STATUS_META } from "@/lib/utils";
import { exportA4ElementToPdf } from "@/lib/pdfExport";
import { ParticipantCard } from "./ParticipantCard";
import { A4DocumentPreview } from "./A4DocumentPreview";

interface DocumentConstructorProps {
  documentId?: string;
  initialTemplateId?: DocumentTemplateId;
  initialFolderId?: string | null;
}

const PARTICIPANT_ROLES: ParticipantRole[] = [
  "customer",
  "contractor",
  "techSupervision",
  "authorSupervision",
];

export function DocumentConstructor({
  documentId,
  initialTemplateId = "aosr",
  initialFolderId = null,
}: DocumentConstructorProps) {
  const router = useRouter();
  const previewRef = useRef<HTMLDivElement>(null);

  const [doc, setDoc] = useState<ConstructionDocument>(() =>
    createEmptyDocument(initialTemplateId, initialFolderId)
  );
  const [folders, setFolders] = useState<Folder[]>([]);
  const [initialized, setInitialized] = useState(false);

  // AI Generation State
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiMeta, setAiMeta] = useState<{
    mode: "llm" | "mock";
    model: string;
    docType: DocumentTemplateId;
    matchedScenario?: string;
    normativeCodes: string[];
  } | null>(null);
  const [templateChangedNotice, setTemplateChangedNotice] = useState(false);

  // Export & Zoom State
  const [exportingPdf, setExportingPdf] = useState(false);
  const [previewZoom, setPreviewZoom] = useState<number>(0.78);

  useEffect(() => {
    const loadedFolders = getFolders();
    setFolders(loadedFolders);

    if (documentId) {
      const existing = getDocumentById(documentId);
      if (existing) {
        setDoc(existing);
      } else {
        setDoc(createEmptyDocument(initialTemplateId, initialFolderId));
      }
    } else {
      setDoc(createEmptyDocument(initialTemplateId, initialFolderId));
    }
    setInitialized(true);
  }, [documentId, initialTemplateId, initialFolderId]);

  const template = DOCUMENT_TEMPLATES[doc.templateId];

  // Resolve target folder path for display and return navigation
  const resolvedFolderId =
    doc.folderId ?? findDefaultFolderIdForTemplate(doc.templateId, folders);
  const folderBreadcrumbs = getFolderBreadcrumbs(resolvedFolderId, folders);
  const folderPathLabel =
    folderBreadcrumbs.length > 0
      ? folderBreadcrumbs.map((f) => f.name).join(" / ")
      : "Все документы";
  const backHref = doc.folderId
    ? `/?folder=${encodeURIComponent(doc.folderId)}`
    : "/";

  const updateField = <K extends keyof ConstructionDocument>(
    key: K,
    value: ConstructionDocument[K]
  ) => {
    setDoc((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleTemplateChange = (nextTemplateId: DocumentTemplateId) => {
    const prefixes: Record<DocumentTemplateId, string> = {
      aosr: "АОСР",
      avr: "АВР",
      structures: "АППОК",
      geodesy: "ГРО",
    };

    const hasExistingContent = Boolean(
      doc.workDescription.trim() ||
        doc.materials.trim() ||
        doc.normativeCompliance.trim() ||
        doc.nextWorkPermission.trim()
    );

    if (hasExistingContent && nextTemplateId !== doc.templateId) {
      setTemplateChangedNotice(true);
    }

    setDoc((prev) => ({
      ...prev,
      templateId: nextTemplateId,
      number: prev.number.replace(
        /^(АОСР|АВР|АППОК|ГРО)-/,
        `${prefixes[nextTemplateId]}-`
      ),
    }));
  };

  const handleSelectPresetObject = (objectName: string) => {
    const found = KZ_CONSTRUCTION_OBJECTS.find((o) => o.name === objectName);
    if (found) {
      setDoc((prev) => ({
        ...prev,
        objectName: found.name,
        objectAddress: found.address,
        city: found.city,
      }));
    } else {
      updateField("objectName", objectName);
    }
  };

  const handleParticipantChange = (
    role: ParticipantRole,
    updated: Participant
  ) => {
    setDoc((prev) => {
      const nextParticipants = {
        ...prev.participants,
        [role]: updated,
      };

      const allSigned = Object.values(nextParticipants).every(
        (p) => p.edsSigned || Boolean(p.signatureDataUrl)
      );
      const anySigned = Object.values(nextParticipants).some(
        (p) => p.edsSigned || Boolean(p.signatureDataUrl)
      );

      let nextStatus = prev.status;
      if (allSigned) {
        nextStatus = "signed";
      } else if (anySigned && prev.status === "draft") {
        nextStatus = "review";
      }

      return {
        ...prev,
        status: nextStatus,
        participants: nextParticipants,
      };
    });
  };

  const handleGenerateAi = async () => {
    if (!doc.workName.trim()) {
      setAiError(
        "Введите «Наименование выполненных работ» (или выберите быстрый пример ниже), чтобы AI заполнил документ."
      );
      return;
    }

    setAiLoading(true);
    setAiError(null);

    try {
      const response = await fetch("/api/generate-doc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          docType: doc.templateId,
          workName: doc.workName,
          objectName: doc.objectName,
        }),
      });

      const data = (await response.json()) as GenerateDocResponse & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || "Ошибка генерации AI");
      }

      setDoc((prev) => ({
        ...prev,
        workDescription: data.workDescription ?? "",
        materials: data.materials ?? "",
        normativeCompliance: data.normativeCompliance ?? "",
        nextWorkPermission: data.nextWorkPermission ?? "",
        attachments: data.suggestedAttachments ?? "",
      }));

      setAiMeta({
        mode: data.mode,
        model: data.model,
        docType: doc.templateId,
        matchedScenario: data.matchedScenario,
        normativeCodes: data.normativeCodes ?? [],
      });
      setTemplateChangedNotice(false);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : "Не удалось выполнить AI-генерацию. Попробуйте еще раз."
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleSave = () => {
    const { savedDoc } = saveDocument(doc);
    setDoc(savedDoc);

    if (savedDoc.folderId) {
      router.push(`/?folder=${encodeURIComponent(savedDoc.folderId)}`);
    } else {
      router.push("/");
    }
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    const { savedDoc } = saveDocument(doc);
    setDoc(savedDoc);
    await exportA4ElementToPdf(
      previewRef.current,
      `${savedDoc.number || template.shortTitle}_${savedDoc.date || "document"}.pdf`
    );
    setExportingPdf(false);
  };

  const handlePrint = () => {
    const { savedDoc } = saveDocument(doc);
    setDoc(savedDoc);
    window.print();
  };

  if (!initialized) {
    return (
      <div className="py-16 text-center text-sm text-graphite-500">
        Инициализация конструктора документа...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Action Bar (hidden on print) */}
      <div className="bg-white rounded-xl border border-graphite-200 p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4 print:hidden">
        <div className="flex items-start sm:items-center gap-3">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-graphite-200 text-xs font-semibold text-graphite-700 hover:bg-graphite-100 hover:text-navy-900 transition-colors shrink-0"
            title="Вернуться в папку"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Назад</span>
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold text-navy-950">
                {template.title}
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${STATUS_META[doc.status].badgeClass}`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${STATUS_META[doc.status].dotClass}`}
                />
                {STATUS_META[doc.status].label}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-graphite-500 mt-1">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-navy-50 text-navy-900 border border-navy-200/70 font-medium">
                <FolderIcon className="w-3 h-3 text-navy-700" />
                <span>
                  {doc.folderId ? "Папка: " : "Автосохранение → "}
                  {folderPathLabel}
                </span>
              </span>
              <span className="hidden md:inline">•</span>
              <span>{template.standardRef}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={doc.status}
            onChange={(e) =>
              updateField("status", e.target.value as DocumentStatus)
            }
            aria-label="Статус документа"
            className="px-3 py-2 text-xs font-semibold rounded-lg border border-graphite-300 bg-white text-graphite-800 focus:outline-none focus:ring-2 focus:ring-navy-800/20"
          >
            <option value="draft">Статус: Черновик</option>
            <option value="review">Статус: На согласовании</option>
            <option value="signed">Статус: Подписан</option>
          </select>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-navy-800/30 bg-navy-50 text-xs font-semibold text-navy-900 hover:bg-navy-100 transition-colors"
          >
            <Save className="w-4 h-4 text-navy-800" />
            <span>Сохранить</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-graphite-300 bg-white text-xs font-semibold text-graphite-700 hover:bg-graphite-50 transition-colors"
            title="Открыть печать A4"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">Печать</span>
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exportingPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 transition-colors shadow-sm disabled:opacity-60"
          >
            {exportingPdf ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Генерация PDF...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Скачать PDF</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Split-Screen Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT PANEL: Form Input, AI Assistant & Signatures (hidden on print) */}
        <div className="xl:col-span-6 space-y-5 print:hidden">
          {/* Section 1: Basic Document Metadata */}
          <section className="bg-white rounded-xl border border-graphite-200 p-5 space-y-4 shadow-sm">
            <div className="flex items-center gap-2 pb-2 border-b border-graphite-100">
              <Building2 className="w-4 h-4 text-navy-800" />
              <h2 className="text-sm font-bold text-navy-950">
                1. Основные реквизиты и объект строительства
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-graphite-700 mb-1">
                  Шаблон документа (РК)
                </label>
                <select
                  value={doc.templateId}
                  onChange={(e) =>
                    handleTemplateChange(e.target.value as DocumentTemplateId)
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 bg-white focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                >
                  {TEMPLATE_LIST.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.shortTitle} — {tpl.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-graphite-700 mb-1">
                  Номер акта
                </label>
                <input
                  type="text"
                  value={doc.number}
                  onChange={(e) => updateField("number", e.target.value)}
                  placeholder="АОСР-2026-001"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-graphite-700 mb-1">
                  Выбор объекта строительства (типовые объекты РК)
                </label>
                <select
                  value={
                    KZ_CONSTRUCTION_OBJECTS.some(
                      (o) => o.name === doc.objectName
                    )
                      ? doc.objectName
                      : ""
                  }
                  onChange={(e) => {
                    if (e.target.value) {
                      handleSelectPresetObject(e.target.value);
                    }
                  }}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 bg-white mb-2 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                >
                  <option value="">
                    — Выберите объект из справочника или введите вручную ниже —
                  </option>
                  {KZ_CONSTRUCTION_OBJECTS.map((obj) => (
                    <option key={obj.name} value={obj.name}>
                      {obj.name}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={doc.objectName}
                  onChange={(e) => updateField("objectName", e.target.value)}
                  placeholder="Наименование объекта строительства"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-graphite-700 mb-1">
                  Адрес объекта
                </label>
                <input
                  type="text"
                  value={doc.objectAddress}
                  onChange={(e) => updateField("objectAddress", e.target.value)}
                  placeholder="г. Астана, район Есиль..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-graphite-700 mb-1">
                  Город
                </label>
                <input
                  type="text"
                  value={doc.city}
                  onChange={(e) => updateField("city", e.target.value)}
                  placeholder="г. Астана"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-graphite-700 mb-1">
                  Дата составления акта
                </label>
                <input
                  type="date"
                  value={doc.date}
                  onChange={(e) => updateField("date", e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-graphite-700 mb-1">
                  Дата начала работ
                </label>
                <input
                  type="date"
                  value={doc.workStartDate}
                  onChange={(e) => updateField("workStartDate", e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-graphite-700 mb-1">
                  Дата окончания работ
                </label>
                <input
                  type="date"
                  value={doc.workEndDate}
                  onChange={(e) => updateField("workEndDate", e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                />
              </div>
            </div>
          </section>

          {/* Section 2: Work Name + AI Generator + Editable AI Fields */}
          <section className="bg-white rounded-xl border border-graphite-200 p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between pb-2 border-b border-graphite-100">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-navy-800" />
                <h2 className="text-sm font-bold text-navy-950">
                  2. Содержательная часть и AI-ассистент ПТО (РК)
                </h2>
              </div>
              <span className="text-[11px] font-medium text-graphite-500">
                СН РК • СП РК • СТ РК • ГОСТ
              </span>
            </div>

            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-graphite-800">
                Наименование выполненных работ
              </label>
              <input
                type="text"
                value={doc.workName}
                onChange={(e) => updateField("workName", e.target.value)}
                placeholder="Например: Устройство монолитного железобетонного фундамента"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
              />

              {/* Quick test presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-graphite-500 mr-1">
                  Примеры для теста:
                </span>
                {QUICK_WORK_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => updateField("workName", preset.workName)}
                    className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-graphite-100 text-graphite-700 hover:bg-navy-50 hover:text-navy-900 border border-graphite-200 transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {templateChangedNotice && (
                <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                  <span>
                    Вид акта изменен на{" "}
                    <strong>«{template.title}»</strong>. Нажмите кнопку ниже,
                    чтобы перегенерировать текстовку под новый вид документа и
                    наименование работ.
                  </span>
                </div>
              )}

              {/* Primary AI Generate Button */}
              <button
                type="button"
                onClick={handleGenerateAi}
                disabled={aiLoading}
                className="w-full mt-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-navy-950 via-navy-900 to-navy-800 text-white text-sm font-semibold hover:from-navy-900 hover:to-navy-700 transition-all shadow-sm disabled:opacity-65"
              >
                {aiLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>
                      AI формирует «{template.shortTitle}» по нормам РК...
                    </span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-sky-300" />
                    <span>
                      {doc.workDescription.trim()
                        ? `Сгенерировать заново под «${template.shortTitle}» (по нормам РК)`
                        : `Заполнить «${template.shortTitle}» с помощью AI (по нормам РК)`}
                    </span>
                  </>
                )}
              </button>

              {aiError && (
                <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{aiError}</span>
                </div>
              )}

              {aiMeta && (
                <div className="rounded-lg bg-navy-50 border border-navy-200/80 p-3 text-xs space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-navy-950">
                      AI успешно заполнил разделы документа
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white border border-navy-200 text-[11px] font-medium text-navy-800">
                      {aiMeta.model}
                    </span>
                  </div>
                  {aiMeta.matchedScenario && (
                    <p className="text-graphite-700">
                      Сценарий: <strong>{aiMeta.matchedScenario}</strong>
                    </p>
                  )}
                  {aiMeta.normativeCodes.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {aiMeta.normativeCodes.map((code) => (
                        <span
                          key={code}
                          className="px-2 py-0.5 rounded bg-white text-[10.5px] font-semibold text-navy-800 border border-navy-200/70"
                        >
                          {code}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 4 Editable AI Fields */}
            <div className="space-y-3.5 pt-2">
              <div>
                <label className="block text-xs font-semibold text-graphite-800 mb-1">
                  {template.sectionTitles.workDescription}
                </label>
                <textarea
                  rows={4}
                  value={doc.workDescription}
                  onChange={(e) =>
                    updateField("workDescription", e.target.value)
                  }
                  placeholder="Подробный состав, оси, отметки и технология выполненных работ..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800 leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-graphite-800 mb-1">
                  {template.sectionTitles.materials}
                </label>
                <textarea
                  rows={4}
                  value={doc.materials}
                  onChange={(e) => updateField("materials", e.target.value)}
                  placeholder="Марки бетона, арматуры, материалов, номера паспортов качества и сертификатов СТ РК / ГОСТ..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800 leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-graphite-800 mb-1">
                  {template.sectionTitles.normativeCompliance}
                </label>
                <textarea
                  rows={3}
                  value={doc.normativeCompliance}
                  onChange={(e) =>
                    updateField("normativeCompliance", e.target.value)
                  }
                  placeholder="Ссылки на рабочие чертежи и актуальные СН РК, СП РК, СТ РК, ГОСТ..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800 leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-graphite-800 mb-1">
                  {template.sectionTitles.nextWorkPermission}
                </label>
                <textarea
                  rows={3}
                  value={doc.nextWorkPermission}
                  onChange={(e) =>
                    updateField("nextWorkPermission", e.target.value)
                  }
                  placeholder="Формулировка разрешения комиссии на следующий этап СМР..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800 leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-graphite-700 mb-1">
                    Приложения (исполнительные схемы, протоколы лаборатории)
                  </label>
                  <textarea
                    rows={2}
                    value={doc.attachments}
                    onChange={(e) => updateField("attachments", e.target.value)}
                    placeholder="1. Исполнительная геодезическая схема..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-graphite-700 mb-1">
                    Экземпляров
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={doc.copiesCount}
                    onChange={(e) =>
                      updateField("copiesCount", Number(e.target.value) || 4)
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Section 3: Participants & Signatures */}
          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-navy-800" />
                <h2 className="text-sm font-bold text-navy-950">
                  3. Участники строительства и подписи (Canvas + ЭЦП NCALayer)
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5">
              {PARTICIPANT_ROLES.map((role) => (
                <ParticipantCard
                  key={role}
                  participant={doc.participants[role]}
                  onChange={(updated) => handleParticipantChange(role, updated)}
                />
              ))}
            </div>
          </section>
        </div>

        {/* RIGHT PANEL: Live Preview A4 */}
        <div className="xl:col-span-6 xl:sticky xl:top-20 print:col-span-12 print:static">
          {/* Preview Controls Bar (hidden on print) */}
          <div className="flex items-center justify-between bg-navy-950 text-white px-4 py-2.5 rounded-t-xl print:hidden">
            <div className="flex items-center gap-2 text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Live Preview • Лист A4 (210 × 297 мм)</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setPreviewZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))
                }
                className="p-1 rounded hover:bg-white/10 transition-colors"
                title="Уменьшить масштаб"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-mono w-11 text-center">
                {Math.round(previewZoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() =>
                  setPreviewZoom((z) => Math.min(1.05, Number((z + 0.1).toFixed(2))))
                }
                className="p-1 rounded hover:bg-white/10 transition-colors"
                title="Увеличить масштаб"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Scrollable A4 Viewport */}
          <div className="bg-graphite-200/80 border-x border-b border-graphite-300 rounded-b-xl p-4 sm:p-6 overflow-auto max-h-[calc(100vh-145px)] print:bg-white print:border-0 print:p-0 print:max-h-none print:overflow-visible">
            <div
              className="mx-auto origin-top transition-transform print:!transform-none"
              style={{
                width: "210mm",
                transform: `scale(${previewZoom})`,
                marginBottom: `${(previewZoom - 1) * 297}mm`,
              }}
            >
              <A4DocumentPreview document={doc} previewRef={previewRef} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
