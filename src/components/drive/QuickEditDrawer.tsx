"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  FileText,
  Folder as FolderIcon,
  Save,
  X,
} from "lucide-react";
import {
  ConstructionDocument,
  DocumentStatus,
  DocumentTemplateId,
  Folder,
} from "@/types/document";
import { getFlattenedFolderOptions } from "@/data/defaultFolders";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  getLocalizedFolderName,
  getLocalizedTemplate,
  getLocalizedTemplates,
} from "@/lib/i18n/translations";
import { getLocalizedDocDisplay } from "@/lib/i18n/demoLocalization";

interface QuickEditDrawerProps {
  document: ConstructionDocument;
  folders: Folder[];
  onClose: () => void;
  onSave: (updated: ConstructionDocument) => void;
}

export function QuickEditDrawer({
  document: initialDoc,
  folders,
  onClose,
  onSave,
}: QuickEditDrawerProps) {
  const { language, t } = useLanguage();
  const [draft, setDraft] = useState<ConstructionDocument>(() =>
    getLocalizedDocDisplay(initialDoc, language)
  );

  useEffect(() => {
    setDraft(getLocalizedDocDisplay(initialDoc, language));
  }, [initialDoc, language]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const folderOptions = getFlattenedFolderOptions(folders).map((opt) => ({
    ...opt,
    displayLabel: `${opt.depth === 0 ? "" : "— ".repeat(opt.depth)}${getLocalizedFolderName(opt.folder, language)}`,
  }));
  const templateMeta = getLocalizedTemplate(draft.templateId, language);
  const templates = getLocalizedTemplates(language);

  const updateField = <K extends keyof ConstructionDocument>(
    key: K,
    value: ConstructionDocument[K]
  ) => {
    setDraft((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-navy-950/40 backdrop-blur-[1px] flex justify-end"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.quickEdit.title}
        className="w-full max-w-xl bg-white h-full shadow-2xl border-l border-graphite-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-graphite-200 bg-graphite-50/80 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-navy-900 text-white flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-navy-950 truncate">
                {t.quickEdit.title}
              </h3>
              <p className="text-xs text-graphite-500 mt-0.5 truncate">
                {draft.number} • {templateMeta.shortTitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.quickEdit.closeAria}
            className="p-1.5 rounded-lg text-graphite-400 hover:text-graphite-700 hover:bg-graphite-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          id="quick-edit-doc-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 space-y-4"
        >
          {/* Folder Assignment Highlight Box */}
          <div className="rounded-xl bg-navy-50/70 border border-navy-200/80 p-3.5 space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-bold text-navy-950">
              <FolderIcon className="w-3.5 h-3.5 text-navy-800" />
              <span>{t.quickEdit.folderLabel}</span>
            </label>
            <select
              value={draft.folderId ?? ""}
              onChange={(e) =>
                updateField("folderId", e.target.value || null)
              }
              className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-navy-200 bg-white text-graphite-900 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
            >
              {folderOptions.map((opt) => (
                <option key={opt.folder.id} value={opt.folder.id}>
                  {opt.displayLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-graphite-700 mb-1">
                {t.quickEdit.fileNameLabel}
              </label>
              <input
                type="text"
                value={draft.fileName ?? ""}
                onChange={(e) => updateField("fileName", e.target.value)}
                placeholder={
                  draft.workName || `${t.quickEdit.defaultPrefix} ${draft.number}`
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-graphite-700 mb-1">
                {t.quickEdit.actNumberLabel}
              </label>
              <input
                type="text"
                value={draft.number}
                onChange={(e) => updateField("number", e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-graphite-700 mb-1">
                {t.quickEdit.docDateLabel}
              </label>
              <input
                type="date"
                value={draft.date}
                onChange={(e) => updateField("date", e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-graphite-700 mb-1">
                {t.quickEdit.actTypeLabel}
              </label>
              <select
                value={draft.templateId}
                onChange={(e) =>
                  updateField(
                    "templateId",
                    e.target.value as DocumentTemplateId
                  )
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
              <label className="block text-xs font-semibold text-graphite-700 mb-1">
                {t.quickEdit.statusLabel}
              </label>
              <select
                value={draft.status}
                onChange={(e) =>
                  updateField("status", e.target.value as DocumentStatus)
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 bg-white focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
              >
                <option value="draft">{t.status.draft}</option>
                <option value="review">{t.status.review}</option>
                <option value="signed">{t.status.signed}</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-graphite-700 mb-1">
                {t.quickEdit.objectLabel}
              </label>
              <input
                type="text"
                value={draft.objectName}
                onChange={(e) => updateField("objectName", e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-graphite-700 mb-1">
                {t.quickEdit.workNameLabel}
              </label>
              <input
                type="text"
                value={draft.workName}
                onChange={(e) => updateField("workName", e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
              />
            </div>
          </div>

          {/* Content Sections */}
          <div className="pt-2 border-t border-graphite-200 space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-graphite-500">
              {t.quickEdit.contentHeading}
            </div>

            <div>
              <label className="block text-xs font-semibold text-graphite-700 mb-1">
                {templateMeta.sectionTitles.workDescription}
              </label>
              <textarea
                rows={3}
                value={draft.workDescription}
                onChange={(e) =>
                  updateField("workDescription", e.target.value)
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800 leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-graphite-700 mb-1">
                {templateMeta.sectionTitles.materials}
              </label>
              <textarea
                rows={3}
                value={draft.materials}
                onChange={(e) => updateField("materials", e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800 leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-graphite-700 mb-1">
                {templateMeta.sectionTitles.normativeCompliance}
              </label>
              <textarea
                rows={2}
                value={draft.normativeCompliance}
                onChange={(e) =>
                  updateField("normativeCompliance", e.target.value)
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800 leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-graphite-700 mb-1">
                {templateMeta.sectionTitles.nextWorkPermission}
              </label>
              <textarea
                rows={2}
                value={draft.nextWorkPermission}
                onChange={(e) =>
                  updateField("nextWorkPermission", e.target.value)
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800 leading-relaxed"
              />
            </div>
          </div>
        </form>

        {/* Drawer Footer */}
        <div className="px-5 py-3.5 border-t border-graphite-200 bg-graphite-50 flex flex-wrap items-center justify-between gap-2">
          <Link
            href={`/documents/${draft.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-800 hover:text-navy-950 hover:underline"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{t.quickEdit.fullA4Link}</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg border border-graphite-300 bg-white text-xs font-semibold text-graphite-700 hover:bg-graphite-50"
            >
              {t.modals.cancel}
            </button>
            <button
              type="submit"
              form="quick-edit-doc-form"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 shadow-sm"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{t.quickEdit.saveChanges}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
