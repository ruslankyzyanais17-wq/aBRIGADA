"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Bot,
  Building2,
  Database,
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
  ConstructionProjectRecord,
  DocumentStatus,
  DocumentTemplateId,
  EditableAiDocField,
  Folder,
  GenerateDocResponse,
  MaterialCertificateRecord,
  Participant,
  ParticipantRole,
  SignatoryRecord,
} from "@/types/document";
import {
  findDefaultFolderIdForTemplate,
  getFolderBreadcrumbs,
} from "@/data/defaultFolders";
import { getDocumentById, getFolders, saveDocument } from "@/lib/storage";
import { createEmptyDocument, STATUS_META } from "@/lib/utils";
import { exportA4ElementToPdf } from "@/lib/pdfExport";
import { getOpenAiHeaders } from "@/lib/openaiClient";
import { buildActiveEstimateContext } from "@/lib/estimateStore";
import { EstimateSourcePanel } from "@/components/ai/EstimateSourcePanel";
import { useAuth } from "@/lib/auth/AuthContext";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  getLocalizedFolderName,
  getLocalizedObjects,
  getLocalizedPresets,
  getLocalizedTemplate,
  getLocalizedTemplates,
} from "@/lib/i18n/translations";
import { PROFILE_TRANSLATIONS } from "@/lib/i18n/profileTranslations";
import { NEW_MODULES_I18N } from "@/lib/i18n/newModulesTranslations";
import { getLocalizedDocDisplay } from "@/lib/i18n/demoLocalization";
import { ParticipantCard } from "./ParticipantCard";
import { A4DocumentPreview } from "./A4DocumentPreview";
import { DocumentAiSidebar } from "./DocumentAiSidebar";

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

function applyDefaultSignatories(
  baseDoc: ConstructionDocument,
  signatories: SignatoryRecord[]
): ConstructionDocument {
  if (signatories.length === 0) return baseDoc;
  const nextParticipants = { ...baseDoc.participants };

  const pickForRole = (role: ParticipantRole): SignatoryRecord | undefined => {
    if (role === "authorSupervision") {
      return (
        signatories.find((s) => s.role === "authorSupervision" && s.isDefault) ||
        signatories.find((s) => s.role === "gip" && s.isDefault) ||
        signatories.find((s) => s.role === "authorSupervision") ||
        signatories.find((s) => s.role === "gip")
      );
    }
    return (
      signatories.find((s) => s.role === role && s.isDefault) ||
      signatories.find((s) => s.role === role)
    );
  };

  for (const role of PARTICIPANT_ROLES) {
    const found = pickForRole(role);
    if (found) {
      const pos = found.attestationNumber
        ? `${found.position} (${found.attestationNumber})`
        : found.position;
      nextParticipants[role] = {
        ...nextParticipants[role],
        fullName: found.fullName,
        position: pos || nextParticipants[role].position,
        organization: found.organization || nextParticipants[role].organization,
      };
    }
  }

  return { ...baseDoc, participants: nextParticipants };
}

export function DocumentConstructor({
  documentId,
  initialTemplateId = "aosr",
  initialFolderId = null,
}: DocumentConstructorProps) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { language, t } = useLanguage();
  const cdb = PROFILE_TRANSLATIONS[language].constructorDb;
  const previewRef = useRef<HTMLDivElement>(null);

  const [doc, setDoc] = useState<ConstructionDocument>(() =>
    createEmptyDocument(initialTemplateId, initialFolderId)
  );
  const [folders, setFolders] = useState<Folder[]>([]);
  const [signatories, setSignatories] = useState<SignatoryRecord[]>([]);
  const [dbProjects, setDbProjects] = useState<ConstructionProjectRecord[]>([]);
  const [dbCerts, setDbCerts] = useState<MaterialCertificateRecord[]>([]);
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

  // Export, Zoom & Right-Side AI Co-pilot State
  const [exportingPdf, setExportingPdf] = useState(false);
  const [savingDoc, setSavingDoc] = useState(false);
  const [previewZoom, setPreviewZoom] = useState<number>(0.58);
  const [aiSidebarOpen, setAiSidebarOpen] = useState<boolean>(true);

  useEffect(() => {
    if (authLoading) return;

    let cancelled = false;

    const load = async () => {
      if (user) {
        try {
          const [foldersRes, sigsRes, projsRes, certsRes, docRes] =
            await Promise.all([
              fetch("/api/folders", { cache: "no-store" }),
              fetch("/api/signatories", { cache: "no-store" }),
              fetch("/api/projects", { cache: "no-store" }),
              fetch("/api/certificates", { cache: "no-store" }),
              documentId
                ? fetch(`/api/documents/${encodeURIComponent(documentId)}`, {
                    cache: "no-store",
                  })
                : Promise.resolve(null),
            ]);

          if (cancelled) return;

          const loadedFolders = foldersRes.ok
            ? ((await foldersRes.json()) as { folders: Folder[] }).folders ?? []
            : [];
          const loadedSigs = sigsRes.ok
            ? ((await sigsRes.json()) as { signatories: SignatoryRecord[] })
                .signatories ?? []
            : [];
          const loadedProjs = projsRes.ok
            ? ((await projsRes.json()) as {
                projects: ConstructionProjectRecord[];
              }).projects ?? []
            : [];
          const loadedCerts = certsRes.ok
            ? ((await certsRes.json()) as {
                certificates: MaterialCertificateRecord[];
              }).certificates ?? []
            : [];

          setFolders(loadedFolders);
          setSignatories(loadedSigs);
          setDbProjects(loadedProjs);
          setDbCerts(loadedCerts);

          if (documentId && docRes && docRes.ok) {
            const payload = (await docRes.json()) as {
              document: ConstructionDocument;
            };
            if (payload.document) {
              setDoc(payload.document);
              setInitialized(true);
              return;
            }
          }

          let empty = createEmptyDocument(initialTemplateId, initialFolderId);
          empty = applyDefaultSignatories(empty, loadedSigs);
          if (loadedProjs.length > 0) {
            const activeProj =
              loadedProjs.find((p) => p.status === "active") ?? loadedProjs[0];
            empty = {
              ...empty,
              projectId: activeProj.id,
              objectName: activeProj.name,
              objectAddress: activeProj.address,
              city: activeProj.city,
            };
          }
          setDoc(empty);
          setInitialized(true);
          return;
        } catch {
          // Fall through to local fallback
        }
      }

      if (cancelled) return;
      const loadedFolders = getFolders();
      setFolders(loadedFolders);
      setSignatories([]);
      setDbProjects([]);
      setDbCerts([]);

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
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [authLoading, user, documentId, initialTemplateId, initialFolderId]);

  const localizedDoc = getLocalizedDocDisplay(doc, language);
  const template = getLocalizedTemplate(doc.templateId, language);
  const templates = getLocalizedTemplates(language);
  const constructionObjects = getLocalizedObjects(language);
  const quickPresets = getLocalizedPresets(language);

  const resolvedFolderId =
    doc.folderId ?? findDefaultFolderIdForTemplate(doc.templateId, folders);
  const folderBreadcrumbs = getFolderBreadcrumbs(resolvedFolderId, folders);
  const folderPathLabel =
    folderBreadcrumbs.length > 0
      ? folderBreadcrumbs
          .map((f) => getLocalizedFolderName(f, language))
          .join(" / ")
      : t.fileManager.allDocuments;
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

  const handleSelectProjectOrPreset = (value: string) => {
    if (value.startsWith("db:")) {
      const id = value.slice(3);
      const found = dbProjects.find((p) => p.id === id);
      if (found) {
        setDoc((prev) => ({
          ...prev,
          projectId: found.id,
          objectName: found.name,
          objectAddress: found.address,
          city: found.city,
        }));
      }
      return;
    }

    const found = constructionObjects.find((o) => o.name === value);
    if (found) {
      setDoc((prev) => ({
        ...prev,
        projectId: null,
        objectName: found.name,
        objectAddress: found.address,
        city: found.city,
      }));
    }
  };

  const handleInsertCertificate = (cert: MaterialCertificateRecord) => {
    const line = [
      cert.materialName,
      cert.standardCode ? `(${cert.standardCode})` : "",
      cert.certificateNumber ? `— ${cert.certificateNumber}` : "",
      cert.supplier ? `[${cert.supplier}]` : "",
    ]
      .filter(Boolean)
      .join(" ");

    setDoc((prev) => ({
      ...prev,
      materials: prev.materials.trim()
        ? `${prev.materials.trim()}\n• ${line}`
        : `• ${line}`,
    }));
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

  const handleQuickSaveSignatory = async (participant: Participant) => {
    if (!user) return;
    const res = await fetch("/api/signatories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role: participant.role,
        fullName: participant.fullName,
        position: participant.position,
        organization: participant.organization,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { signatories: SignatoryRecord[] };
      setSignatories(data.signatories ?? []);
    }
  };

  const persistCurrentDocument = async (): Promise<ConstructionDocument> => {
    if (user) {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getOpenAiHeaders() },
        body: JSON.stringify(doc),
      });
      if (res.ok) {
        const data = (await res.json()) as { document: ConstructionDocument };
        if (data.document) {
          setDoc(data.document);
          return data.document;
        }
      }
    }
    const { savedDoc } = saveDocument(doc);
    setDoc(savedDoc);
    return savedDoc;
  };

  const handleGenerateAi = async () => {
    const effectiveWorkName = localizedDoc.workName.trim();
    if (!effectiveWorkName) {
      setAiError(t.constructor.aiErrorMissingWork);
      return;
    }

    setAiLoading(true);
    setAiError(null);

    try {
      const response = await fetch("/api/generate-doc", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getOpenAiHeaders() },
        body: JSON.stringify({
          docType: doc.templateId,
          workName: effectiveWorkName,
          objectName: localizedDoc.objectName,
          language,
          estimateContext: buildActiveEstimateContext(),
        }),
      });

      const data = (await response.json()) as GenerateDocResponse & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || t.constructor.aiErrorGeneric);
      }

      setDoc((prev) => ({
        ...prev,
        workName: effectiveWorkName,
        objectName: localizedDoc.objectName,
        objectAddress: localizedDoc.objectAddress,
        city: localizedDoc.city,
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
        err instanceof Error ? err.message : t.constructor.aiErrorFallback
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleSave = async () => {
    setSavingDoc(true);
    try {
      const savedDoc = await persistCurrentDocument();
      if (savedDoc.folderId) {
        router.push(`/?folder=${encodeURIComponent(savedDoc.folderId)}`);
      } else {
        router.push("/");
      }
    } finally {
      setSavingDoc(false);
    }
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    const savedDoc = await persistCurrentDocument();
    await exportA4ElementToPdf(
      previewRef.current,
      `${savedDoc.number || template.shortTitle}_${savedDoc.date || "document"}.pdf`
    );
    setExportingPdf(false);
  };

  const handlePrint = async () => {
    await persistCurrentDocument();
    window.print();
  };

  if (!initialized) {
    return (
      <div className="py-16 text-center text-sm text-graphite-500">
        {t.constructor.initializing}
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
            title={t.constructor.backToFolderTitle}
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">{t.constructor.backBtn}</span>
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
                {t.status[doc.status]}
              </span>
              {user && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <Database className="w-3 h-3" />
                  SQLite DB
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-graphite-500 mt-1">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-navy-50 text-navy-900 border border-navy-200/70 font-medium">
                <FolderIcon className="w-3 h-3 text-navy-700" />
                <span>
                  {doc.folderId
                    ? t.constructor.folderPrefix
                    : t.constructor.autoSavePrefix}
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
            aria-label={t.constructor.statusAria}
            className="px-3 py-2 text-xs font-semibold rounded-lg border border-graphite-300 bg-white text-graphite-800 focus:outline-none focus:ring-2 focus:ring-navy-800/20"
          >
            <option value="draft">
              {t.constructor.statusPrefix}
              {t.status.draft}
            </option>
            <option value="review">
              {t.constructor.statusPrefix}
              {t.status.review}
            </option>
            <option value="signed">
              {t.constructor.statusPrefix}
              {t.status.signed}
            </option>
          </select>

          <button
            type="button"
            onClick={handleSave}
            disabled={savingDoc}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-navy-800/30 bg-navy-50 text-xs font-semibold text-navy-900 hover:bg-navy-100 transition-colors disabled:opacity-60"
          >
            {savingDoc ? (
              <Loader2 className="w-4 h-4 animate-spin text-navy-800" />
            ) : (
              <Save className="w-4 h-4 text-navy-800" />
            )}
            <span>{t.constructor.saveBtn}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-graphite-300 bg-white text-xs font-semibold text-graphite-700 hover:bg-graphite-50 transition-colors"
            title={t.constructor.printTitle}
          >
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">{t.constructor.printBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !aiSidebarOpen;
              setAiSidebarOpen(next);
              setPreviewZoom(next ? 0.58 : 0.72);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors ${
              aiSidebarOpen
                ? "border-navy-800 bg-navy-900 text-white shadow-sm"
                : "border-navy-200 bg-navy-50 text-navy-900 hover:bg-navy-100"
            }`}
            title={NEW_MODULES_I18N[language].aiSidebar.toggleTitle}
          >
            <Bot className="w-4 h-4 text-sky-300" />
            <span>{NEW_MODULES_I18N[language].aiSidebar.toggleBtn}</span>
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
                <span>{t.constructor.generatingPdf}</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>{t.constructor.downloadPdfBtn}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Split-Screen Workspace (+ Right-Side Interactive AI Co-pilot) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT PANEL */}
        <div
          className={`${
            aiSidebarOpen ? "xl:col-span-5" : "xl:col-span-6"
          } space-y-5 print:hidden`}
        >
          {/* Section 1: Basic Document Metadata */}
          <section className="bg-white rounded-xl border border-graphite-200 p-5 space-y-4 shadow-sm">
            <div className="flex items-center gap-2 pb-2 border-b border-graphite-100">
              <Building2 className="w-4 h-4 text-navy-800" />
              <h2 className="text-sm font-bold text-navy-950">
                {t.constructor.section1Title}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-graphite-700 mb-1">
                  {t.constructor.templateLabel}
                </label>
                <select
                  value={doc.templateId}
                  onChange={(e) =>
                    handleTemplateChange(e.target.value as DocumentTemplateId)
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 bg-white focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                >
                  {templates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.shortTitle} — {tpl.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-graphite-700 mb-1">
                  {t.constructor.actNumberLabel}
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
                  {t.constructor.presetObjectLabel}
                </label>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) {
                      handleSelectProjectOrPreset(e.target.value);
                      e.target.value = "";
                    }
                  }}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 bg-white mb-2 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                >
                  <option value="">
                    {t.constructor.presetObjectPlaceholder}
                  </option>
                  {dbProjects.length > 0 && (
                    <optgroup label={cdb.myProjectsGroup}>
                      {dbProjects.map((proj) => (
                        <option key={proj.id} value={`db:${proj.id}`}>
                          ★ {proj.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label={cdb.presetProjectsGroup}>
                    {constructionObjects.map((obj) => (
                      <option key={obj.name} value={obj.name}>
                        {obj.name}
                      </option>
                    ))}
                  </optgroup>
                </select>

                <input
                  type="text"
                  value={localizedDoc.objectName}
                  onChange={(e) => updateField("objectName", e.target.value)}
                  placeholder={t.constructor.objectNamePlaceholder}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-graphite-700 mb-1">
                  {t.constructor.objectAddressLabel}
                </label>
                <input
                  type="text"
                  value={localizedDoc.objectAddress}
                  onChange={(e) => updateField("objectAddress", e.target.value)}
                  placeholder={t.constructor.objectAddressPlaceholder}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-graphite-700 mb-1">
                  {t.constructor.cityLabel}
                </label>
                <input
                  type="text"
                  value={localizedDoc.city}
                  onChange={(e) => updateField("city", e.target.value)}
                  placeholder={t.constructor.cityPlaceholder}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-graphite-700 mb-1">
                  {t.constructor.actDateLabel}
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
                  {t.constructor.workStartDateLabel}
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
                  {t.constructor.workEndDateLabel}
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
                  {t.constructor.section2Title}
                </h2>
              </div>
              <span className="text-[11px] font-medium text-graphite-500">
                {t.constructor.normsShort}
              </span>
            </div>

            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-graphite-800">
                {t.constructor.workNameLabel}
              </label>
              <input
                type="text"
                value={localizedDoc.workName}
                onChange={(e) => updateField("workName", e.target.value)}
                placeholder={t.constructor.workNamePlaceholder}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
              />

              {/* Quick test presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-graphite-500 mr-1">
                  {t.constructor.presetsLabel}
                </span>
                {quickPresets.map((preset) => (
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
                    {t.constructor.templateChangedPrefix}{" "}
                    <strong>«{template.title}»</strong>.{" "}
                    {t.constructor.templateChangedSuffix}
                  </span>
                </div>
              )}

              {/* Uploaded Estimate / BOQ Context for AI */}
              <EstimateSourcePanel
                language={language}
                compact
                defaultOpen={false}
              />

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
                      {t.constructor.aiLoadingLabel(template.shortTitle)}
                    </span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-sky-300" />
                    <span>
                      {localizedDoc.workDescription.trim()
                        ? t.constructor.aiRegenerateLabel(template.shortTitle)
                        : t.constructor.aiGenerateLabel(template.shortTitle)}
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
                      {t.constructor.aiSuccessTitle}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white border border-navy-200 text-[11px] font-medium text-navy-800">
                      {aiMeta.model}
                    </span>
                  </div>
                  {aiMeta.matchedScenario && (
                    <p className="text-graphite-700">
                      {t.constructor.aiScenarioPrefix}{" "}
                      <strong>{aiMeta.matchedScenario}</strong>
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
                  value={localizedDoc.workDescription}
                  onChange={(e) =>
                    updateField("workDescription", e.target.value)
                  }
                  placeholder={t.constructor.workDescPlaceholder}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800 leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-graphite-800 mb-1">
                  {template.sectionTitles.materials}
                </label>
                {dbCerts.length > 0 && (
                  <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-navy-800">
                      <Award className="w-3 h-3" />
                      {cdb.insertCertLabel}
                    </span>
                    {dbCerts.map((cert) => (
                      <button
                        key={cert.id}
                        type="button"
                        onClick={() => handleInsertCertificate(cert)}
                        className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-navy-50 text-navy-900 border border-navy-200 hover:bg-navy-100 transition-colors"
                      >
                        + {cert.materialName.slice(0, 32)}
                      </button>
                    ))}
                  </div>
                )}
                <textarea
                  rows={4}
                  value={localizedDoc.materials}
                  onChange={(e) => updateField("materials", e.target.value)}
                  placeholder={t.constructor.materialsPlaceholder}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800 leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-graphite-800 mb-1">
                  {template.sectionTitles.normativeCompliance}
                </label>
                <textarea
                  rows={3}
                  value={localizedDoc.normativeCompliance}
                  onChange={(e) =>
                    updateField("normativeCompliance", e.target.value)
                  }
                  placeholder={t.constructor.normativePlaceholder}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800 leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-graphite-800 mb-1">
                  {template.sectionTitles.nextWorkPermission}
                </label>
                <textarea
                  rows={3}
                  value={localizedDoc.nextWorkPermission}
                  onChange={(e) =>
                    updateField("nextWorkPermission", e.target.value)
                  }
                  placeholder={t.constructor.nextWorkPlaceholder}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800 leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-graphite-700 mb-1">
                    {t.constructor.attachmentsLabel}
                  </label>
                  <textarea
                    rows={2}
                    value={localizedDoc.attachments}
                    onChange={(e) => updateField("attachments", e.target.value)}
                    placeholder={t.constructor.attachmentsPlaceholder}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-graphite-700 mb-1">
                    {t.constructor.copiesLabel}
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
                  {t.constructor.section3Title}
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5">
              {PARTICIPANT_ROLES.map((role) => (
                <ParticipantCard
                  key={role}
                  participant={doc.participants[role]}
                  documentRef={doc.number || doc.id}
                  signatories={signatories}
                  onQuickSaveSignatory={
                    user ? handleQuickSaveSignatory : undefined
                  }
                  onChange={(updated) => handleParticipantChange(role, updated)}
                />
              ))}
            </div>
          </section>
        </div>

        {/* CENTER/RIGHT PANEL: Live Preview A4 */}
        <div
          className={`${
            aiSidebarOpen ? "xl:col-span-4" : "xl:col-span-6"
          } xl:sticky xl:top-20 print:col-span-12 print:static`}
        >
          {/* Preview Controls Bar (hidden on print) */}
          <div className="flex items-center justify-between bg-navy-950 text-white px-4 py-2.5 rounded-t-xl print:hidden">
            <div className="flex items-center gap-2 text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{t.constructor.livePreviewLabel}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setPreviewZoom((z) =>
                    Math.max(0.55, Number((z - 0.1).toFixed(2)))
                  )
                }
                className="p-1 rounded hover:bg-white/10 transition-colors"
                title={t.constructor.zoomOutTitle}
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-mono w-11 text-center">
                {Math.round(previewZoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() =>
                  setPreviewZoom((z) =>
                    Math.min(1.05, Number((z + 0.1).toFixed(2)))
                  )
                }
                className="p-1 rounded hover:bg-white/10 transition-colors"
                title={t.constructor.zoomInTitle}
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
              <A4DocumentPreview
                document={localizedDoc}
                previewRef={previewRef}
              />
            </div>
          </div>
        </div>

        {/* FAR RIGHT PANEL: Interactive AI Co-Pilot Sidebar */}
        {aiSidebarOpen && (
          <div className="xl:col-span-3 xl:sticky xl:top-20 print:hidden">
            <DocumentAiSidebar
              doc={localizedDoc}
              language={language}
              onClose={() => {
                setAiSidebarOpen(false);
                setPreviewZoom(0.72);
              }}
              onApplyFields={(fields: Partial<Record<EditableAiDocField, string>>) => {
                setDoc((prev) => ({
                  ...prev,
                  ...fields,
                }));
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
