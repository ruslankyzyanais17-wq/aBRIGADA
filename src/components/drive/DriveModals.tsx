"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Compass,
  FileCheck2,
  FileSpreadsheet,
  Folder as FolderIcon,
  FolderInput,
  FolderPlus,
  Layers,
  Pencil,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { DocumentTemplateId, Folder } from "@/types/document";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  getLocalizedFolderName,
  getLocalizedTemplates,
} from "@/lib/i18n/translations";

/* ============================================================================
 * Shared Modal Wrapper
 * ========================================================================== */

function ModalBackdrop({
  title,
  subtitle,
  icon,
  onClose,
  children,
  maxWidthClass = "max-w-md",
}: {
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}) {
  const { t } = useLanguage();

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-navy-950/45 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidthClass} rounded-2xl bg-white border border-graphite-200 shadow-2xl overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-graphite-200 flex items-start justify-between gap-3 bg-graphite-50/70">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-navy-50 text-navy-900 border border-navy-200/70 flex items-center justify-center shrink-0">
              {icon}
            </div>
            <div>
              <h3 className="text-sm font-bold text-navy-950">{title}</h3>
              {subtitle && (
                <p className="text-xs text-graphite-500 mt-0.5">{subtitle}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-graphite-400 hover:text-graphite-700 hover:bg-graphite-100 transition-colors"
            aria-label={t.modals.closeWindowAria}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 1. Create / Rename Folder Modal
 * ========================================================================== */

interface FolderFormModalProps {
  mode: "create" | "rename";
  parentFolderName?: string | null;
  initialName?: string;
  initialTemplateType?: DocumentTemplateId | null;
  onClose: () => void;
  onSubmit: (
    name: string,
    defaultTemplateType: DocumentTemplateId | null
  ) => void;
}

export function FolderFormModal({
  mode,
  parentFolderName,
  initialName = "",
  initialTemplateType = null,
  onClose,
  onSubmit,
}: FolderFormModalProps) {
  const { language, t } = useLanguage();
  const templates = getLocalizedTemplates(language);
  const [name, setName] = useState(initialName);
  const [templateType, setTemplateType] = useState<string>(
    initialTemplateType ?? ""
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSubmit(
      name.trim(),
      templateType ? (templateType as DocumentTemplateId) : null
    );
  };

  return (
    <ModalBackdrop
      title={
        mode === "rename"
          ? t.modals.renameFolderTitle
          : parentFolderName
          ? t.modals.createSubfolderTitle
          : t.modals.createFolderTitle
      }
      subtitle={
        mode === "create"
          ? parentFolderName
            ? t.modals.insideFolderSubtitle(parentFolderName)
            : t.modals.rootFolderSubtitle
          : t.modals.renameFolderSubtitle
      }
      icon={
        mode === "rename" ? (
          <Pencil className="w-4 h-4" />
        ) : (
          <FolderPlus className="w-4 h-4" />
        )
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-graphite-700 mb-1.5">
            {t.modals.folderNameLabel}
          </label>
          <input
            type="text"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.modals.folderNamePlaceholder}
            className="w-full px-3.5 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
          />
        </div>

        {mode === "create" && (
          <div>
            <label className="block text-xs font-semibold text-graphite-700 mb-1.5">
              {t.modals.recommendedTemplateLabel}
            </label>
            <select
              value={templateType}
              onChange={(e) => setTemplateType(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 bg-white focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
            >
              <option value="">{t.modals.noTemplateBinding}</option>
              {templates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.shortTitle} — {tpl.title}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-graphite-500 mt-1">
              {t.modals.recommendedTemplateHint}
            </p>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg border border-graphite-300 text-xs font-semibold text-graphite-700 hover:bg-graphite-50"
          >
            {t.modals.cancel}
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 disabled:opacity-50"
          >
            {mode === "rename" ? t.modals.save : t.modals.createFolderSubmit}
          </button>
        </div>
      </form>
    </ModalBackdrop>
  );
}

/* ============================================================================
 * 2. Rename Document Modal
 * ========================================================================== */

interface RenameDocumentModalProps {
  initialName: string;
  docNumber: string;
  onClose: () => void;
  onSubmit: (newName: string) => void;
}

export function RenameDocumentModal({
  initialName,
  docNumber,
  onClose,
  onSubmit,
}: RenameDocumentModalProps) {
  const { t } = useLanguage();
  const [name, setName] = useState(initialName);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSubmit(name.trim());
  };

  return (
    <ModalBackdrop
      title={t.modals.renameDocTitle}
      subtitle={t.modals.regNumberSubtitle(docNumber)}
      icon={<Pencil className="w-4 h-4" />}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-graphite-700 mb-1.5">
            {t.modals.fileNameLabel}
          </label>
          <input
            type="text"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.modals.fileNamePlaceholder}
            className="w-full px-3.5 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg border border-graphite-300 text-xs font-semibold text-graphite-700 hover:bg-graphite-50"
          >
            {t.modals.cancel}
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 disabled:opacity-50"
          >
            {t.modals.saveNameSubmit}
          </button>
        </div>
      </form>
    </ModalBackdrop>
  );
}

/* ============================================================================
 * 3. Move Document to Another Folder Modal (Interactive Tree)
 * ========================================================================== */

interface MoveDocumentModalProps {
  documentName: string;
  currentFolderId: string | null;
  folders: Folder[];
  onClose: () => void;
  onMove: (targetFolderId: string) => void;
}

export function MoveDocumentModal({
  documentName,
  currentFolderId,
  folders,
  onClose,
  onMove,
}: MoveDocumentModalProps) {
  const { language, t } = useLanguage();
  const [selectedTarget, setSelectedTarget] = useState<string | null>(
    currentFolderId
  );

  const renderTreeOptions = (
    parentId: string | null,
    depth: number
  ): React.ReactNode => {
    const items = folders.filter((f) => f.parentId === parentId);
    return items.map((folder) => {
      const isSelected = selectedTarget === folder.id;
      const isCurrent = currentFolderId === folder.id;
      const displayName = getLocalizedFolderName(folder, language);
      return (
        <React.Fragment key={folder.id}>
          <button
            type="button"
            onClick={() => setSelectedTarget(folder.id)}
            style={{ paddingLeft: `${12 + depth * 18}px` }}
            className={`w-full flex items-center justify-between gap-2 pr-3 py-2 rounded-lg text-left text-xs font-medium transition-colors ${
              isSelected
                ? "bg-navy-900 text-white"
                : "text-graphite-800 hover:bg-graphite-100"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <FolderIcon
                className={`w-4 h-4 shrink-0 ${
                  isSelected ? "text-sky-300" : "text-navy-700"
                }`}
              />
              <span className="truncate">{displayName}</span>
            </div>
            {isCurrent && (
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded ${
                  isSelected
                    ? "bg-white/20 text-white"
                    : "bg-graphite-100 text-graphite-500"
                }`}
              >
                {t.modals.currentBadge}
              </span>
            )}
          </button>
          {renderTreeOptions(folder.id, depth + 1)}
        </React.Fragment>
      );
    });
  };

  return (
    <ModalBackdrop
      title={t.modals.moveDocTitle}
      subtitle={t.modals.fileSubtitle(documentName)}
      icon={<FolderInput className="w-4 h-4" />}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="border border-graphite-200 rounded-xl p-2 max-h-64 overflow-y-auto space-y-0.5 bg-graphite-50/40">
          {renderTreeOptions(null, 0)}
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg border border-graphite-300 text-xs font-semibold text-graphite-700 hover:bg-graphite-50"
          >
            {t.modals.cancel}
          </button>
          <button
            type="button"
            disabled={!selectedTarget || selectedTarget === currentFolderId}
            onClick={() => {
              if (selectedTarget) onMove(selectedTarget);
            }}
            className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 disabled:opacity-50"
          >
            {t.modals.moveHereSubmit}
          </button>
        </div>
      </div>
    </ModalBackdrop>
  );
}

/* ============================================================================
 * 4. Delete Confirmation Modal (Folder / Document)
 * ========================================================================== */

interface DeleteConfirmModalProps {
  entityType: "folder" | "document";
  name: string;
  nestedSubfoldersCount?: number;
  nestedDocsCount?: number;
  onClose: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmModal({
  entityType,
  name,
  nestedSubfoldersCount = 0,
  nestedDocsCount = 0,
  onClose,
  onConfirm,
}: DeleteConfirmModalProps) {
  const { t } = useLanguage();
  const hasNested =
    entityType === "folder" &&
    (nestedSubfoldersCount > 0 || nestedDocsCount > 0);

  return (
    <ModalBackdrop
      title={
        entityType === "folder"
          ? t.modals.deleteFolderTitle
          : t.modals.deleteDocTitle
      }
      subtitle={`«${name}»`}
      icon={<Trash2 className="w-4 h-4 text-red-600" />}
      onClose={onClose}
    >
      <div className="space-y-4">
        {hasNested ? (
          <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 flex items-start gap-2.5 text-xs text-red-800">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            <div className="space-y-1">
              <p className="font-bold">{t.modals.warningNotEmpty}</p>
              <p>
                {t.modals.warningNestedBody(
                  nestedSubfoldersCount,
                  nestedDocsCount
                )}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-xs text-graphite-600 leading-relaxed">
            {entityType === "folder"
              ? t.modals.confirmDeleteFolder
              : t.modals.confirmDeleteDoc}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg border border-graphite-300 text-xs font-semibold text-graphite-700 hover:bg-graphite-50"
          >
            {t.modals.cancel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
          >
            {t.modals.deleteForever}
          </button>
        </div>
      </div>
    </ModalBackdrop>
  );
}

/* ============================================================================
 * 5. Compact Template Picker Modal (for "+ Добавить документ" inside folder)
 * ========================================================================== */

const TEMPLATE_ICONS: Record<
  DocumentTemplateId,
  React.ComponentType<{ className?: string }>
> = {
  aosr: FileCheck2,
  avr: FileSpreadsheet,
  structures: Layers,
  geodesy: Compass,
};

interface TemplatePickerModalProps {
  currentFolderName: string | null;
  recommendedTemplate: DocumentTemplateId | null;
  onClose: () => void;
  onSelectTemplate: (templateId: DocumentTemplateId) => void;
}

export function TemplatePickerModal({
  currentFolderName,
  recommendedTemplate,
  onClose,
  onSelectTemplate,
}: TemplatePickerModalProps) {
  const { language, t } = useLanguage();
  const templates = getLocalizedTemplates(language);

  const orderedTemplates = [...templates].sort((a, b) => {
    if (a.id === recommendedTemplate) return -1;
    if (b.id === recommendedTemplate) return 1;
    return 0;
  });

  return (
    <ModalBackdrop
      title={t.modals.pickTemplateTitle}
      subtitle={
        currentFolderName
          ? t.modals.pickTemplateInFolderSubtitle(currentFolderName)
          : t.modals.pickTemplateAutoSubtitle
      }
      icon={<Sparkles className="w-4 h-4" />}
      onClose={onClose}
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-2.5">
        {orderedTemplates.map((tpl) => {
          const Icon = TEMPLATE_ICONS[tpl.id];
          const isRecommended = tpl.id === recommendedTemplate;

          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onSelectTemplate(tpl.id)}
              className={`w-full text-left rounded-xl border p-3.5 flex items-center justify-between gap-3 transition-all group ${
                isRecommended
                  ? "border-navy-800 bg-navy-50/70 ring-1 ring-navy-800/15 hover:bg-navy-50"
                  : "border-graphite-200 bg-white hover:border-navy-300 hover:bg-graphite-50"
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                    isRecommended
                      ? "bg-navy-900 text-white"
                      : "bg-navy-50 text-navy-800"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-white border border-navy-200/80 text-navy-900">
                      {tpl.shortTitle}
                    </span>
                    {isRecommended && (
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <Sparkles className="w-3 h-3" />
                        {t.modals.recommendedForFolder}
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-bold text-navy-950 mt-1">
                    {tpl.title}
                  </div>
                  <div className="text-[11px] text-graphite-500 mt-0.5">
                    {tpl.standardRef}
                  </div>
                </div>
              </div>

              <div className="inline-flex items-center gap-1 text-xs font-semibold text-navy-800 group-hover:translate-x-0.5 transition-transform shrink-0">
                <span className="hidden sm:inline">{t.modals.createAction}</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </button>
          );
        })}
      </div>
    </ModalBackdrop>
  );
}
