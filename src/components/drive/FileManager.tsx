"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  FilePenLine,
  FilePlus2,
  FileText,
  Filter,
  Folder as FolderIcon,
  FolderInput,
  FolderPlus,
  HardDrive,
  Pencil,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  ConstructionDocument,
  DocumentStatus,
  DocumentTemplateId,
  Folder,
} from "@/types/document";
import { DOCUMENT_TEMPLATES, TEMPLATE_LIST } from "@/data/templates";
import {
  getDescendantFolderIds,
  getFolderBreadcrumbs,
  getInheritedTemplateType,
} from "@/data/defaultFolders";
import {
  createFolder,
  deleteDocument,
  deleteFolderCascade,
  getDocuments,
  getFolders,
  moveDocumentToFolder,
  renameDocument,
  renameFolder,
  resetDemoData,
} from "@/lib/storage";
import {
  computeSignedCount,
  formatRuDate,
  getDocumentDisplayName,
  STATUS_META,
} from "@/lib/utils";
import { FolderTree } from "./FolderTree";
import { ContextMenu } from "./ContextMenu";
import {
  DeleteConfirmModal,
  FolderFormModal,
  MoveDocumentModal,
  RenameDocumentModal,
  TemplatePickerModal,
} from "./DriveModals";

type ActiveModal =
  | { type: "createFolder"; parentFolder: Folder | null }
  | { type: "renameFolder"; folder: Folder }
  | { type: "deleteFolder"; folder: Folder }
  | { type: "renameDoc"; doc: ConstructionDocument }
  | { type: "moveDoc"; doc: ConstructionDocument }
  | { type: "deleteDoc"; doc: ConstructionDocument }
  | { type: "pickTemplate" }
  | null;

export function FileManager() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const folderQueryParam = searchParams.get("folder");

  const [folders, setFolders] = useState<Folder[]>([]);
  const [documents, setDocuments] = useState<ConstructionDocument[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  // Search & filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<DocumentStatus | "all">(
    "all"
  );
  const [typeFilter, setTypeFilter] = useState<DocumentTemplateId | "all">(
    "all"
  );

  // Active modal state
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);

  // Initial load from LocalStorage
  useEffect(() => {
    const loadedFolders = getFolders();
    const loadedDocs = getDocuments();
    setFolders(loadedFolders);
    setDocuments(loadedDocs);
    setLoaded(true);
  }, []);

  // Sync URL ?folder= parameter with selectedFolderId & auto-expand ancestors
  useEffect(() => {
    if (!loaded) return;

    if (folderQueryParam && folders.some((f) => f.id === folderQueryParam)) {
      setSelectedFolderId(folderQueryParam);
      const crumbs = getFolderBreadcrumbs(folderQueryParam, folders);
      setExpandedIds((prev) => {
        const next = new Set(prev);
        crumbs.forEach((c) => next.add(c.id));
        return next;
      });
    } else if (!folderQueryParam) {
      setSelectedFolderId(null);
    }
  }, [folderQueryParam, folders, loaded]);

  const handleSelectFolder = (folderId: string | null) => {
    setSelectedFolderId(folderId);
    if (folderId) {
      const crumbs = getFolderBreadcrumbs(folderId, folders);
      setExpandedIds((prev) => {
        const next = new Set(prev);
        crumbs.forEach((c) => next.add(c.id));
        return next;
      });
      router.replace(`/?folder=${encodeURIComponent(folderId)}`, {
        scroll: false,
      });
    } else {
      router.replace("/", { scroll: false });
    }
  };

  const handleToggleExpand = (folderId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(folderId)) {
        next.delete(folderId);
      } else {
        next.add(folderId);
      }
      return next;
    });
  };

  const folderMap = useMemo(
    () => new Map(folders.map((f) => [f.id, f])),
    [folders]
  );

  const currentFolder = selectedFolderId
    ? folderMap.get(selectedFolderId) ?? null
    : null;

  const breadcrumbs = useMemo(
    () => getFolderBreadcrumbs(selectedFolderId, folders),
    [selectedFolderId, folders]
  );

  const recommendedTemplate = useMemo(
    () => getInheritedTemplateType(selectedFolderId, folders),
    [selectedFolderId, folders]
  );

  // Child folders in the current view
  const visibleSubfolders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const directChildren = folders.filter(
      (f) => f.parentId === selectedFolderId
    );
    if (!q) return directChildren;
    return directChildren.filter((f) => f.name.toLowerCase().includes(q));
  }, [folders, selectedFolderId, searchQuery]);

  // Documents in the current view (all docs at root, or direct docs inside folder)
  const visibleDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const scopedDocs =
      selectedFolderId === null
        ? documents
        : documents.filter((d) => d.folderId === selectedFolderId);

    return scopedDocs.filter((doc) => {
      if (statusFilter !== "all" && doc.status !== statusFilter) return false;
      if (typeFilter !== "all" && doc.templateId !== typeFilter) return false;
      if (!q) return true;
      const displayName = getDocumentDisplayName(doc).toLowerCase();
      return (
        displayName.includes(q) ||
        doc.workName.toLowerCase().includes(q) ||
        doc.number.toLowerCase().includes(q) ||
        doc.objectName.toLowerCase().includes(q)
      );
    });
  }, [documents, selectedFolderId, searchQuery, statusFilter, typeFilter]);

  const stats = useMemo(
    () => ({
      total: documents.length,
      draft: documents.filter((d) => d.status === "draft").length,
      review: documents.filter((d) => d.status === "review").length,
      signed: documents.filter((d) => d.status === "signed").length,
    }),
    [documents]
  );

  // CRUD Handlers
  const handleCreateFolderSubmit = (
    parentFolder: Folder | null,
    name: string,
    defaultTemplateType: DocumentTemplateId | null
  ) => {
    const { folders: nextFolders, created } = createFolder({
      name,
      parentId: parentFolder ? parentFolder.id : null,
      defaultTemplateType,
    });
    setFolders(nextFolders);
    if (parentFolder) {
      setExpandedIds((prev) => new Set(prev).add(parentFolder.id));
    }
    setActiveModal(null);
    // Open newly created folder immediately if created inside current view
    if ((parentFolder?.id ?? null) === selectedFolderId) {
      handleSelectFolder(created.id);
    }
  };

  const handleRenameFolderSubmit = (folder: Folder, newName: string) => {
    setFolders(renameFolder(folder.id, newName));
    setActiveModal(null);
  };

  const handleDeleteFolderConfirm = (folder: Folder) => {
    const descendants = getDescendantFolderIds(folder.id, folders);
    const removedSet = new Set([folder.id, ...descendants]);
    const fallbackParentId = folder.parentId;

    const { folders: nextFolders, documents: nextDocs } = deleteFolderCascade(
      folder.id
    );
    setFolders(nextFolders);
    setDocuments(nextDocs);
    setActiveModal(null);

    if (selectedFolderId && removedSet.has(selectedFolderId)) {
      handleSelectFolder(fallbackParentId);
    }
  };

  const handleRenameDocSubmit = (
    doc: ConstructionDocument,
    newName: string
  ) => {
    setDocuments(renameDocument(doc.id, newName));
    setActiveModal(null);
  };

  const handleMoveDocSubmit = (
    doc: ConstructionDocument,
    targetFolderId: string
  ) => {
    setDocuments(moveDocumentToFolder(doc.id, targetFolderId));
    setActiveModal(null);
  };

  const handleDeleteDocConfirm = (doc: ConstructionDocument) => {
    setDocuments(deleteDocument(doc.id));
    setActiveModal(null);
  };

  const handleSelectTemplateForNewDoc = (templateId: DocumentTemplateId) => {
    setActiveModal(null);
    const url = selectedFolderId
      ? `/constructor?template=${templateId}&folderId=${encodeURIComponent(
          selectedFolderId
        )}`
      : `/constructor?template=${templateId}`;
    router.push(url);
  };

  const handleResetDemo = () => {
    const { folders: demoFolders, documents: demoDocs } = resetDemoData();
    setFolders(demoFolders);
    setDocuments(demoDocs);
    handleSelectFolder(null);
  };

  const getFolderItemSummary = (folderId: string) => {
    const childFoldersCount = folders.filter(
      (f) => f.parentId === folderId
    ).length;
    const subtreeIds = new Set<string>([
      folderId,
      ...getDescendantFolderIds(folderId, folders),
    ]);
    const docsCount = documents.filter(
      (d) => d.folderId && subtreeIds.has(d.folderId)
    ).length;
    return { childFoldersCount, docsCount };
  };

  const getDeleteFolderCounts = (folderId: string) => {
    const descendants = getDescendantFolderIds(folderId, folders);
    const allIds = new Set<string>([folderId, ...descendants]);
    const nestedDocsCount = documents.filter(
      (d) => d.folderId && allIds.has(d.folderId)
    ).length;
    return {
      nestedSubfoldersCount: descendants.length,
      nestedDocsCount,
    };
  };

  return (
    <div className="space-y-5">
      {/* Page Header + Compact KPI Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-950">
            Файловый менеджер ПТО
          </h1>
          <p className="text-sm text-graphite-600 mt-0.5">
            Иерархическое хранилище исполнительной документации РК с
            автосортировкой и AI-конструктором актов
          </p>
        </div>

        {/* Compact Status KPIs */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-graphite-200 text-xs shadow-sm">
            <FileText className="w-3.5 h-3.5 text-navy-800" />
            <span className="text-graphite-500">Всего:</span>
            <span className="font-bold text-navy-950">{stats.total}</span>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-graphite-200 text-xs shadow-sm">
            <FilePenLine className="w-3.5 h-3.5 text-slate-500" />
            <span className="text-graphite-500">Черновики:</span>
            <span className="font-bold text-slate-700">{stats.draft}</span>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-graphite-200 text-xs shadow-sm">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span className="text-graphite-500">Согласование:</span>
            <span className="font-bold text-amber-700">{stats.review}</span>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-graphite-200 text-xs shadow-sm">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span className="text-graphite-500">Подписано:</span>
            <span className="font-bold text-emerald-700">{stats.signed}</span>
          </div>
        </div>
      </div>

      {/* Two-Panel Cloud Drive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT SIDEBAR: Recursive Folder Tree */}
        <div className="lg:col-span-4 xl:col-span-3">
          <FolderTree
            folders={folders}
            documents={documents}
            selectedFolderId={selectedFolderId}
            expandedIds={expandedIds}
            onSelectFolder={handleSelectFolder}
            onToggleExpand={handleToggleExpand}
            onCreateRootFolder={() =>
              setActiveModal({ type: "createFolder", parentFolder: null })
            }
            onCreateSubfolder={(parentFolder) =>
              setActiveModal({ type: "createFolder", parentFolder })
            }
            onRenameFolder={(folder) =>
              setActiveModal({ type: "renameFolder", folder })
            }
            onDeleteFolder={(folder) =>
              setActiveModal({ type: "deleteFolder", folder })
            }
          />
        </div>

        {/* MAIN WORKSPACE: Breadcrumbs + Folder Actions + Subfolders + Files */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-4">
          <div className="bg-white rounded-xl border border-graphite-200 shadow-sm">
            {/* Breadcrumbs & Action Bar */}
            <div className="p-4 border-b border-graphite-200 space-y-3 bg-graphite-50/50 rounded-t-xl">
              {/* Clickable Breadcrumbs */}
              <nav
                aria-label="Навигация по папкам"
                className="flex flex-wrap items-center gap-1 text-xs"
              >
                <button
                  type="button"
                  onClick={() => handleSelectFolder(null)}
                  className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md font-medium transition-colors ${
                    selectedFolderId === null
                      ? "bg-navy-100/70 text-navy-950 font-semibold"
                      : "text-graphite-600 hover:bg-graphite-100 hover:text-navy-900"
                  }`}
                >
                  <HardDrive className="w-3.5 h-3.5" />
                  <span>Все документы</span>
                </button>

                {breadcrumbs.map((crumb, idx) => {
                  const isLast = idx === breadcrumbs.length - 1;
                  return (
                    <React.Fragment key={crumb.id}>
                      <ChevronRight className="w-3.5 h-3.5 text-graphite-400 shrink-0" />
                      <button
                        type="button"
                        onClick={() => handleSelectFolder(crumb.id)}
                        className={`px-2 py-1 rounded-md transition-colors truncate max-w-[220px] ${
                          isLast
                            ? "bg-navy-100/70 text-navy-950 font-semibold"
                            : "text-graphite-600 hover:bg-graphite-100 hover:text-navy-900 font-medium"
                        }`}
                      >
                        {crumb.name}
                      </button>
                    </React.Fragment>
                  );
                })}
              </nav>

              {/* Current Folder Title + Action Buttons */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                  <h2 className="text-lg font-bold text-navy-950 truncate">
                    {currentFolder ? currentFolder.name : "Все документы"}
                  </h2>
                  {recommendedTemplate && currentFolder && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-navy-50 text-navy-800 border border-navy-200/70 text-[11px] font-semibold">
                      <Sparkles className="w-3 h-3" />
                      Шаблон по умолчанию:{" "}
                      {DOCUMENT_TEMPLATES[recommendedTemplate].shortTitle}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveModal({
                        type: "createFolder",
                        parentFolder: currentFolder,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-graphite-300 bg-white text-xs font-semibold text-graphite-800 hover:bg-graphite-50 transition-colors"
                  >
                    <FolderPlus className="w-4 h-4 text-navy-800" />
                    <span>
                      {currentFolder
                        ? "+ Создать подпапку"
                        : "+ Новая папка"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveModal({ type: "pickTemplate" })}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 transition-colors shadow-sm"
                  >
                    <FilePlus2 className="w-4 h-4" />
                    <span>+ Добавить документ</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Search & Filters Toolbar */}
            <div className="px-4 py-3 border-b border-graphite-200 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 bg-white">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-graphite-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Поиск папок и документов по названию, номеру или объекту..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-graphite-300 bg-white text-graphite-900 placeholder:text-graphite-400 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-graphite-400 hidden sm:block" />

                <select
                  value={typeFilter}
                  onChange={(e) =>
                    setTypeFilter(e.target.value as DocumentTemplateId | "all")
                  }
                  aria-label="Фильтр по типу документа"
                  className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-graphite-300 bg-white text-graphite-800 focus:outline-none focus:ring-2 focus:ring-navy-800/20"
                >
                  <option value="all">Все типы</option>
                  {TEMPLATE_LIST.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.shortTitle}
                    </option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as DocumentStatus | "all")
                  }
                  aria-label="Фильтр по статусу"
                  className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-graphite-300 bg-white text-graphite-800 focus:outline-none focus:ring-2 focus:ring-navy-800/20"
                >
                  <option value="all">Все статусы</option>
                  <option value="draft">Черновик</option>
                  <option value="review">На согласовании</option>
                  <option value="signed">Подписан</option>
                </select>

                <button
                  type="button"
                  onClick={handleResetDemo}
                  title="Восстановить базовые папки и демо-документы"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-graphite-200 text-graphite-600 hover:bg-graphite-100 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Сброс демо</span>
                </button>
              </div>
            </div>

            {/* Content Area: 1. Subfolders first, 2. Files below */}
            <div className="divide-y divide-graphite-200">
              {/* SUBFOLDERS SECTION */}
              {visibleSubfolders.length > 0 && (
                <div className="p-4 bg-graphite-50/30">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-graphite-500 mb-3">
                    {currentFolder ? "Подпапки" : "Папки"} (
                    {visibleSubfolders.length})
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                    {visibleSubfolders.map((folder) => {
                      const { childFoldersCount, docsCount } =
                        getFolderItemSummary(folder.id);
                      const boundTpl = folder.defaultTemplateType
                        ? DOCUMENT_TEMPLATES[folder.defaultTemplateType]
                        : null;

                      return (
                        <div
                          key={folder.id}
                          onClick={() => handleSelectFolder(folder.id)}
                          className="group bg-white rounded-xl border border-graphite-200 hover:border-navy-400 hover:shadow-sm p-3.5 flex items-start justify-between gap-2 cursor-pointer transition-all"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-navy-50 text-navy-800 group-hover:bg-navy-900 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                              <FolderIcon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div
                                className="text-xs font-bold text-navy-950 truncate"
                                title={folder.name}
                              >
                                {folder.name}
                              </div>
                              <div className="text-[11px] text-graphite-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                                <span>{docsCount} док.</span>
                                {childFoldersCount > 0 && (
                                  <span>• {childFoldersCount} подпап.</span>
                                )}
                              </div>
                              {boundTpl && (
                                <span className="inline-block mt-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-navy-50 text-navy-800 border border-navy-200/70">
                                  {boundTpl.shortTitle}
                                </span>
                              )}
                            </div>
                          </div>

                          <ContextMenu
                            ariaLabel={`Меню папки ${folder.name}`}
                            items={[
                              {
                                label: "Создать подпапку внутри",
                                icon: FolderPlus,
                                onClick: () =>
                                  setActiveModal({
                                    type: "createFolder",
                                    parentFolder: folder,
                                  }),
                              },
                              {
                                label: "Переименовать",
                                icon: Pencil,
                                onClick: () =>
                                  setActiveModal({
                                    type: "renameFolder",
                                    folder,
                                  }),
                              },
                              {
                                label: "Удалить папку",
                                icon: Trash2,
                                danger: true,
                                dividerBefore: true,
                                onClick: () =>
                                  setActiveModal({
                                    type: "deleteFolder",
                                    folder,
                                  }),
                              },
                            ]}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* FILES (DOCUMENTS) SECTION */}
              <div>
                <div className="px-4 py-2.5 bg-white flex items-center justify-between border-b border-graphite-100">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-graphite-500">
                    Документы ({visibleDocuments.length})
                  </span>
                  {selectedFolderId === null && (
                    <span className="text-[11px] text-graphite-400">
                      Показаны файлы из всех папок
                    </span>
                  )}
                </div>

                <div
                  className={`overflow-x-auto ${
                    visibleDocuments.length > 0 ? "pb-36" : ""
                  }`}
                >
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-graphite-50 border-b border-graphite-200 text-[11px] font-semibold uppercase tracking-wider text-graphite-500">
                        <th className="py-2.5 px-4">Документ / Работы</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Тип</th>
                        <th className="py-2.5 px-3">Объект</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Дата</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">
                          Статус
                        </th>
                        <th className="py-2.5 px-3 whitespace-nowrap text-right">
                          Действия
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-graphite-200 text-sm">
                      {!loaded ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="py-10 text-center text-xs text-graphite-500"
                          >
                            Загрузка хранилища...
                          </td>
                        </tr>
                      ) : visibleDocuments.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-12 px-4 text-center">
                            <div className="max-w-sm mx-auto space-y-2">
                              <div className="w-11 h-11 rounded-xl bg-graphite-100 text-graphite-400 flex items-center justify-center mx-auto">
                                <FileText className="w-5 h-5" />
                              </div>
                              <p className="text-sm font-semibold text-graphite-800">
                                {searchQuery ||
                                statusFilter !== "all" ||
                                typeFilter !== "all"
                                  ? "Документы по фильтру не найдены"
                                  : "В этой папке пока нет документов"}
                              </p>
                              <p className="text-xs text-graphite-500">
                                Нажмите «+ Добавить документ», чтобы создать акт
                                с помощью AI прямо в эту папку.
                              </p>
                              <div className="pt-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActiveModal({ type: "pickTemplate" })
                                  }
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 transition-colors"
                                >
                                  <FilePlus2 className="w-3.5 h-3.5" />
                                  <span>+ Добавить документ</span>
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        visibleDocuments.map((doc) => {
                          const template = DOCUMENT_TEMPLATES[doc.templateId];
                          const statusMeta = STATUS_META[doc.status];
                          const signedCount = computeSignedCount(doc);
                          const displayName = getDocumentDisplayName(doc);
                          const parentFolder = doc.folderId
                            ? folderMap.get(doc.folderId)
                            : null;

                          return (
                            <tr
                              key={doc.id}
                              onClick={() => router.push(`/documents/${doc.id}`)}
                              className="hover:bg-navy-50/45 transition-colors cursor-pointer group"
                            >
                              <td className="py-3 px-4 max-w-xs">
                                <div className="flex items-start gap-2.5">
                                  <div className="w-8 h-8 rounded-lg bg-navy-50 text-navy-800 flex items-center justify-center shrink-0 mt-0.5">
                                    <FileText className="w-4 h-4" />
                                  </div>
                                  <div className="min-w-0">
                                    <Link
                                      href={`/documents/${doc.id}`}
                                      onClick={(e) => e.stopPropagation()}
                                      className="text-xs font-bold text-navy-950 hover:text-navy-700 hover:underline line-clamp-2"
                                    >
                                      {displayName}
                                    </Link>
                                    <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-graphite-500">
                                      <span className="font-mono font-medium text-graphite-600">
                                        {doc.number}
                                      </span>
                                      <span>• Подписей: {signedCount}/4</span>
                                      {selectedFolderId === null &&
                                        parentFolder && (
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleSelectFolder(
                                                parentFolder.id
                                              );
                                            }}
                                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-graphite-100 hover:bg-navy-100 text-graphite-600 hover:text-navy-900 text-[10px] font-medium transition-colors"
                                          >
                                            <FolderIcon className="w-2.5 h-2.5" />
                                            <span className="truncate max-w-[140px]">
                                              {parentFolder.name}
                                            </span>
                                          </button>
                                        )}
                                    </div>
                                  </div>
                                </div>
                              </td>

                              <td className="py-3 px-3 whitespace-nowrap">
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-navy-50 text-navy-800 border border-navy-200/70">
                                  {template?.shortTitle ?? doc.templateId}
                                </span>
                              </td>

                              <td className="py-3 px-3 max-w-[210px]">
                                <div className="text-xs text-graphite-700 line-clamp-2">
                                  {doc.objectName}
                                </div>
                              </td>

                              <td className="py-3 px-3 whitespace-nowrap text-xs text-graphite-600">
                                {formatRuDate(doc.date)}
                              </td>

                              <td className="py-3 px-3 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${statusMeta.badgeClass}`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`}
                                  />
                                  {statusMeta.label}
                                </span>
                              </td>

                              <td className="py-3 px-3 whitespace-nowrap text-right">
                                <ContextMenu
                                  ariaLabel={`Действия для документа ${doc.number}`}
                                  items={[
                                    {
                                      label: "Открыть / Редактировать",
                                      icon: ExternalLink,
                                      onClick: () =>
                                        router.push(`/documents/${doc.id}`),
                                    },
                                    {
                                      label: "Переименовать",
                                      icon: Pencil,
                                      onClick: () =>
                                        setActiveModal({
                                          type: "renameDoc",
                                          doc,
                                        }),
                                    },
                                    {
                                      label: "Переместить в другую папку",
                                      icon: FolderInput,
                                      onClick: () =>
                                        setActiveModal({
                                          type: "moveDoc",
                                          doc,
                                        }),
                                    },
                                    {
                                      label: "Удалить документ",
                                      icon: Trash2,
                                      danger: true,
                                      dividerBefore: true,
                                      onClick: () =>
                                        setActiveModal({
                                          type: "deleteDoc",
                                          doc,
                                        }),
                                    },
                                  ]}
                                />
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ====================================================================
       * Modals (Create/Rename Folder, Rename/Move File, Delete, Template Picker)
       * ================================================================== */}

      {activeModal?.type === "createFolder" && (
        <FolderFormModal
          mode="create"
          parentFolderName={activeModal.parentFolder?.name ?? null}
          initialTemplateType={
            activeModal.parentFolder?.defaultTemplateType ?? null
          }
          onClose={() => setActiveModal(null)}
          onSubmit={(name, tpl) =>
            handleCreateFolderSubmit(activeModal.parentFolder, name, tpl)
          }
        />
      )}

      {activeModal?.type === "renameFolder" && (
        <FolderFormModal
          mode="rename"
          initialName={activeModal.folder.name}
          onClose={() => setActiveModal(null)}
          onSubmit={(newName) =>
            handleRenameFolderSubmit(activeModal.folder, newName)
          }
        />
      )}

      {activeModal?.type === "deleteFolder" && (
        <DeleteConfirmModal
          entityType="folder"
          name={activeModal.folder.name}
          {...getDeleteFolderCounts(activeModal.folder.id)}
          onClose={() => setActiveModal(null)}
          onConfirm={() => handleDeleteFolderConfirm(activeModal.folder)}
        />
      )}

      {activeModal?.type === "renameDoc" && (
        <RenameDocumentModal
          initialName={getDocumentDisplayName(activeModal.doc)}
          docNumber={activeModal.doc.number}
          onClose={() => setActiveModal(null)}
          onSubmit={(newName) =>
            handleRenameDocSubmit(activeModal.doc, newName)
          }
        />
      )}

      {activeModal?.type === "moveDoc" && (
        <MoveDocumentModal
          documentName={getDocumentDisplayName(activeModal.doc)}
          currentFolderId={activeModal.doc.folderId}
          folders={folders}
          onClose={() => setActiveModal(null)}
          onMove={(targetFolderId) =>
            handleMoveDocSubmit(activeModal.doc, targetFolderId)
          }
        />
      )}

      {activeModal?.type === "deleteDoc" && (
        <DeleteConfirmModal
          entityType="document"
          name={getDocumentDisplayName(activeModal.doc)}
          onClose={() => setActiveModal(null)}
          onConfirm={() => handleDeleteDocConfirm(activeModal.doc)}
        />
      )}

      {activeModal?.type === "pickTemplate" && (
        <TemplatePickerModal
          currentFolderName={currentFolder?.name ?? null}
          recommendedTemplate={recommendedTemplate}
          onClose={() => setActiveModal(null)}
          onSelectTemplate={handleSelectTemplateForNewDoc}
        />
      )}
    </div>
  );
}
