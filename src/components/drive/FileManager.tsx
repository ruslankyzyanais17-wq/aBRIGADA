"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Clock,
  Database,
  ExternalLink,
  FilePenLine,
  FilePlus2,
  FileText,
  Filter,
  Folder as FolderIcon,
  FolderInput,
  FolderPlus,
  GripVertical,
  HardDrive,
  Pencil,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Undo2,
  Wand2,
  X,
} from "lucide-react";
import {
  ConstructionDocument,
  DocumentStatus,
  DocumentTemplateId,
  Folder,
} from "@/types/document";
import {
  getDescendantFolderIds,
  getFlattenedFolderOptions,
  getFolderBreadcrumbs,
  getInheritedTemplateType,
} from "@/data/defaultFolders";
import {
  autoSortDocumentsByTemplate,
  createFolder,
  deleteDocument,
  deleteFolderCascade,
  getDocuments,
  getFolders,
  moveMultipleDocumentsToFolder,
  renameDocument,
  renameFolder,
  resetDemoData,
  restoreDocumentFolders,
  saveDocument,
} from "@/lib/storage";
import {
  computeSignedCount,
  getDocumentDisplayName,
  STATUS_META,
} from "@/lib/utils";
import { useAuth } from "@/lib/auth/AuthContext";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { PROFILE_TRANSLATIONS } from "@/lib/i18n/profileTranslations";
import {
  formatLocalizedDate,
  getLocalizedFolderName,
  getLocalizedTemplate,
  getLocalizedTemplates,
} from "@/lib/i18n/translations";
import { getLocalizedDocDisplay } from "@/lib/i18n/demoLocalization";
import { FolderTree } from "./FolderTree";
import { ContextMenu } from "./ContextMenu";
import {
  DeleteConfirmModal,
  FolderFormModal,
  MoveDocumentModal,
  RenameDocumentModal,
  TemplatePickerModal,
} from "./DriveModals";
import { QuickEditDrawer } from "./QuickEditDrawer";

type ActiveModal =
  | { type: "createFolder"; parentFolder: Folder | null }
  | { type: "renameFolder"; folder: Folder }
  | { type: "deleteFolder"; folder: Folder }
  | { type: "renameDoc"; doc: ConstructionDocument }
  | { type: "moveDoc"; doc: ConstructionDocument }
  | { type: "deleteDoc"; doc: ConstructionDocument }
  | { type: "pickTemplate" }
  | null;

interface MoveToast {
  message: string;
  previousState?: Array<{ id: string; folderId: string | null }>;
}

const DRAG_MIME = "application/x-abrigada-doc-ids";

export function FileManager() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const folderQueryParam = searchParams.get("folder");
  const { user, loading: authLoading } = useAuth();
  const { language, t } = useLanguage();
  const cdb = PROFILE_TRANSLATIONS[language].constructorDb;
  const workspaceRef = useRef<HTMLDivElement>(null);
  const lastSyncedParamRef = useRef<string | null | undefined>(undefined);

  const [folders, setFolders] = useState<Folder[]>([]);
  const [documents, setDocuments] = useState<ConstructionDocument[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  // Multi-selection for bulk distribution
  const [selectedDocIds, setSelectedDocIds] = useState<Set<string>>(new Set());
  const [bulkTargetFolderId, setBulkTargetFolderId] = useState<string>("");

  // Drag & Drop state
  const [draggingDocIds, setDraggingDocIds] = useState<string[]>([]);
  const [dragOverFolderId, setDragOverFolderId] = useState<string | null>(null);

  // Quick Edit Drawer state
  const [quickEditDoc, setQuickEditDoc] =
    useState<ConstructionDocument | null>(null);

  // Toast feedback with Undo
  const [toast, setToast] = useState<MoveToast | null>(null);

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

  const localizedTemplates = useMemo(
    () => getLocalizedTemplates(language),
    [language]
  );

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;

    const loadData = async () => {
      if (user) {
        try {
          const [fRes, dRes] = await Promise.all([
            fetch("/api/folders", { cache: "no-store" }),
            fetch("/api/documents", { cache: "no-store" }),
          ]);
          if (!cancelled && fRes.ok && dRes.ok) {
            const fData = (await fRes.json()) as { folders: Folder[] };
            const dData = (await dRes.json()) as {
              documents: ConstructionDocument[];
            };
            const loadedFolders = fData.folders ?? [];
            const loadedDocs = dData.documents ?? [];
            setFolders(loadedFolders);
            setDocuments(loadedDocs);
            if (loadedFolders.length > 0) {
              setBulkTargetFolderId(loadedFolders[0].id);
            }
            setLoaded(true);
            return;
          }
        } catch {
          // Fallback to local
        }
      }

      if (cancelled) return;
      const loadedFolders = getFolders();
      const loadedDocs = getDocuments();
      setFolders(loadedFolders);
      setDocuments(loadedDocs);
      if (loadedFolders.length > 0) {
        setBulkTargetFolderId(loadedFolders[0].id);
      }
      setLoaded(true);
    };

    void loadData();
    return () => {
      cancelled = true;
    };
  }, [authLoading, user]);

  // Sync from URL only on initial load or when URL param actually changes
  useEffect(() => {
    if (!loaded) return;
    if (lastSyncedParamRef.current === folderQueryParam) return;
    lastSyncedParamRef.current = folderQueryParam;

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

  // Auto-hide toast after 6 seconds
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showMoveToast = (
    message: string,
    previousState?: Array<{ id: string; folderId: string | null }>
  ) => {
    setToast({ message, previousState });
  };

  const handleSelectFolder = (folderId: string | null) => {
    setSelectedFolderId(folderId);
    setSelectedDocIds(new Set());
    lastSyncedParamRef.current = folderId;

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

    // On narrow viewports where sidebar stacks above workspace, scroll the opened folder into view
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      window.requestAnimationFrame(() => {
        workspaceRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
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

  const flattenedFolderOptions = useMemo(
    () =>
      getFlattenedFolderOptions(folders).map((opt) => ({
        ...opt,
        displayLabel: `${opt.depth === 0 ? "" : "— ".repeat(opt.depth)}${getLocalizedFolderName(opt.folder, language)}`,
      })),
    [folders, language]
  );

  const currentFolder = selectedFolderId
    ? folderMap.get(selectedFolderId) ?? null
    : null;

  const currentFolderDisplayName = currentFolder
    ? getLocalizedFolderName(currentFolder, language)
    : t.fileManager.allDocuments;

  const breadcrumbs = useMemo(
    () => getFolderBreadcrumbs(selectedFolderId, folders),
    [selectedFolderId, folders]
  );

  const recommendedTemplate = useMemo(
    () => getInheritedTemplateType(selectedFolderId, folders),
    [selectedFolderId, folders]
  );

  const visibleSubfolders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const directChildren = folders.filter(
      (f) => f.parentId === selectedFolderId
    );
    if (!q) return directChildren;
    return directChildren.filter((f) => {
      const locName = getLocalizedFolderName(f, language).toLowerCase();
      return locName.includes(q) || f.name.toLowerCase().includes(q);
    });
  }, [folders, selectedFolderId, searchQuery, language]);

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
      const localized = getLocalizedDocDisplay(doc, language);
      const displayName = getDocumentDisplayName(localized).toLowerCase();
      return (
        displayName.includes(q) ||
        localized.workName.toLowerCase().includes(q) ||
        doc.workName.toLowerCase().includes(q) ||
        doc.number.toLowerCase().includes(q) ||
        localized.objectName.toLowerCase().includes(q) ||
        doc.objectName.toLowerCase().includes(q)
      );
    });
  }, [documents, selectedFolderId, searchQuery, statusFilter, typeFilter, language]);

  const stats = useMemo(
    () => ({
      total: documents.length,
      draft: documents.filter((d) => d.status === "draft").length,
      review: documents.filter((d) => d.status === "review").length,
      signed: documents.filter((d) => d.status === "signed").length,
    }),
    [documents]
  );

  /* ==========================================================================
   * File Distribution (Single, Bulk, Drag & Drop, Auto-Sort, Undo)
   * ======================================================================== */

  const executeMoveDocuments = async (
    docIds: string[],
    targetFolderId: string
  ) => {
    if (docIds.length === 0) return;
    const targetFolder = folderMap.get(targetFolderId);
    if (!targetFolder) return;

    const previousState = documents
      .filter((d) => docIds.includes(d.id))
      .map((d) => ({ id: d.id, folderId: d.folderId }));

    const actuallyChanged = previousState.some(
      (item) => item.folderId !== targetFolderId
    );
    if (!actuallyChanged) return;

    if (user) {
      const res = await fetch("/api/documents/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "move",
          ids: docIds,
          targetFolderId,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          documents: ConstructionDocument[];
        };
        setDocuments(data.documents ?? []);
      }
    } else {
      const nextDocs = moveMultipleDocumentsToFolder(docIds, targetFolderId);
      setDocuments(nextDocs);
    }
    setSelectedDocIds(new Set());

    const folderLabel = getLocalizedFolderName(targetFolder, language);
    const label =
      docIds.length === 1
        ? t.fileManager.toastMovedOne(folderLabel)
        : t.fileManager.toastMovedMany(docIds.length, folderLabel);
    showMoveToast(label, previousState);
  };

  const handleUndoMove = async () => {
    if (!toast?.previousState) return;
    if (user) {
      const res = await fetch("/api/documents/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "restore",
          previousState: toast.previousState,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          documents: ConstructionDocument[];
        };
        setDocuments(data.documents ?? []);
      }
    } else {
      setDocuments(restoreDocumentFolders(toast.previousState));
    }
    setToast(null);
  };

  const handleAutoSort = async (ids?: string[]) => {
    const scope = ids
      ? documents.filter((d) => ids.includes(d.id))
      : documents;
    const previousState = scope.map((d) => ({
      id: d.id,
      folderId: d.folderId,
    }));

    if (user) {
      const res = await fetch("/api/documents/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "autoSort", ids }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          documents: ConstructionDocument[];
        };
        setDocuments(data.documents ?? []);
      }
    } else {
      const nextDocs = autoSortDocumentsByTemplate(ids);
      setDocuments(nextDocs);
    }
    setSelectedDocIds(new Set());

    showMoveToast(
      ids
        ? t.fileManager.toastAutoSortedSelected(ids.length)
        : t.fileManager.toastAutoSortedAll,
      previousState
    );
  };

  // Drag & Drop Handlers
  const handleDocDragStart = (
    doc: ConstructionDocument,
    event: React.DragEvent
  ) => {
    const idsToDrag = selectedDocIds.has(doc.id)
      ? Array.from(selectedDocIds)
      : [doc.id];

    setDraggingDocIds(idsToDrag);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(DRAG_MIME, JSON.stringify(idsToDrag));
    event.dataTransfer.setData("text/plain", idsToDrag.join(","));
  };

  const handleDocDragEnd = () => {
    setDraggingDocIds([]);
    setDragOverFolderId(null);
  };

  const handleDropDocsToFolder = (
    targetFolderId: string,
    event: React.DragEvent
  ) => {
    event.preventDefault();
    event.stopPropagation();
    setDragOverFolderId(null);

    let ids: string[] = draggingDocIds;
    if (ids.length === 0) {
      const raw = event.dataTransfer.getData(DRAG_MIME);
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as string[];
          if (Array.isArray(parsed)) ids = parsed;
        } catch {
          // Ignore malformed payload
        }
      }
    }

    if (ids.length > 0) {
      executeMoveDocuments(ids, targetFolderId);
    }
    setDraggingDocIds([]);
  };

  // Selection toggles
  const allVisibleSelected =
    visibleDocuments.length > 0 &&
    visibleDocuments.every((d) => selectedDocIds.has(d.id));

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedDocIds(new Set());
    } else {
      setSelectedDocIds(new Set(visibleDocuments.map((d) => d.id)));
    }
  };

  const toggleSelectDoc = (docId: string) => {
    setSelectedDocIds((prev) => {
      const next = new Set(prev);
      if (next.has(docId)) {
        next.delete(docId);
      } else {
        next.add(docId);
      }
      return next;
    });
  };

  /* ==========================================================================
   * CRUD Handlers (Folders & Files)
   * ======================================================================== */

  const handleCreateFolderSubmit = async (
    parentFolder: Folder | null,
    name: string,
    defaultTemplateType: DocumentTemplateId | null
  ) => {
    if (user) {
      const res = await fetch("/api/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          parentId: parentFolder ? parentFolder.id : null,
          defaultTemplateType,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          folder: Folder | null;
          folders: Folder[];
        };
        setFolders(data.folders ?? []);
        if (parentFolder) {
          setExpandedIds((prev) => new Set(prev).add(parentFolder.id));
        }
        setActiveModal(null);
        if (data.folder && (parentFolder?.id ?? null) === selectedFolderId) {
          handleSelectFolder(data.folder.id);
        }
      }
      return;
    }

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
    if ((parentFolder?.id ?? null) === selectedFolderId) {
      handleSelectFolder(created.id);
    }
  };

  const handleRenameFolderSubmit = async (folder: Folder, newName: string) => {
    if (user) {
      const res = await fetch(`/api/folders/${encodeURIComponent(folder.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName }),
      });
      if (res.ok) {
        const data = (await res.json()) as { folders: Folder[] };
        setFolders(data.folders ?? []);
      }
      setActiveModal(null);
      return;
    }

    setFolders(renameFolder(folder.id, newName));
    setActiveModal(null);
  };

  const handleDeleteFolderConfirm = async (folder: Folder) => {
    const descendants = getDescendantFolderIds(folder.id, folders);
    const removedSet = new Set([folder.id, ...descendants]);
    const fallbackParentId = folder.parentId;

    if (user) {
      const res = await fetch(`/api/folders/${encodeURIComponent(folder.id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        const data = (await res.json()) as {
          folders: Folder[];
          documents: ConstructionDocument[];
        };
        setFolders(data.folders ?? []);
        setDocuments(data.documents ?? []);
      }
      setActiveModal(null);
      if (selectedFolderId && removedSet.has(selectedFolderId)) {
        handleSelectFolder(fallbackParentId);
      }
      return;
    }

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

  const handleRenameDocSubmit = async (
    doc: ConstructionDocument,
    newName: string
  ) => {
    if (user) {
      const res = await fetch(`/api/documents/${encodeURIComponent(doc.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: newName }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          documents: ConstructionDocument[];
        };
        setDocuments(data.documents ?? []);
      }
      setActiveModal(null);
      return;
    }

    setDocuments(renameDocument(doc.id, newName));
    setActiveModal(null);
  };

  const handleMoveDocSubmit = (
    doc: ConstructionDocument,
    targetFolderId: string
  ) => {
    void executeMoveDocuments([doc.id], targetFolderId);
    setActiveModal(null);
  };

  const handleDeleteDocConfirm = async (doc: ConstructionDocument) => {
    if (user) {
      const res = await fetch(`/api/documents/${encodeURIComponent(doc.id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        const data = (await res.json()) as {
          documents: ConstructionDocument[];
        };
        setDocuments(data.documents ?? []);
      }
    } else {
      setDocuments(deleteDocument(doc.id));
    }
    setSelectedDocIds((prev) => {
      const next = new Set(prev);
      next.delete(doc.id);
      return next;
    });
    setActiveModal(null);
  };

  const handleQuickEditSave = async (updated: ConstructionDocument) => {
    let savedDoc = updated;
    if (user) {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          document: ConstructionDocument;
          documents: ConstructionDocument[];
        };
        setDocuments(data.documents ?? []);
        if (data.document) savedDoc = data.document;
      }
    } else {
      const result = saveDocument(updated);
      setDocuments(result.documents);
      savedDoc = result.savedDoc;
    }
    setQuickEditDoc(null);

    const targetFolder = savedDoc.folderId
      ? folderMap.get(savedDoc.folderId)
      : null;
    const folderName = targetFolder
      ? getLocalizedFolderName(targetFolder, language)
      : null;
    const docDisplay = getDocumentDisplayName(
      getLocalizedDocDisplay(savedDoc, language)
    );
    showMoveToast(
      folderName
        ? t.fileManager.toastDocSavedInFolder(docDisplay, folderName)
        : t.fileManager.toastDocUpdated(docDisplay)
    );
  };

  const handleSelectTemplateForNewDoc = (templateId: DocumentTemplateId) => {
    setActiveModal(null);
    const url = selectedFolderId
      ? `/editor?template=${templateId}&folderId=${encodeURIComponent(
          selectedFolderId
        )}`
      : `/editor?template=${templateId}`;
    router.push(url);
  };

  const handleResetDemo = () => {
    const { folders: demoFolders, documents: demoDocs } = resetDemoData();
    setFolders(demoFolders);
    setDocuments(demoDocs);
    setSelectedDocIds(new Set());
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

  const recommendedTemplateMeta = recommendedTemplate
    ? getLocalizedTemplate(recommendedTemplate, language)
    : null;

  return (
    <div className="space-y-5">
      {/* Page Header + Compact KPI Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-950">
            {t.fileManager.pageTitle}
          </h1>
          <p className="text-sm text-graphite-600 mt-0.5">
            {t.fileManager.pageSubtitle}
          </p>
        </div>

        {/* Compact Status KPIs */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-graphite-200 text-xs shadow-sm">
            <FileText className="w-3.5 h-3.5 text-navy-800" />
            <span className="text-graphite-500">{t.fileManager.kpiTotal}</span>
            <span className="font-bold text-navy-950">{stats.total}</span>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-graphite-200 text-xs shadow-sm">
            <FilePenLine className="w-3.5 h-3.5 text-slate-500" />
            <span className="text-graphite-500">{t.fileManager.kpiDrafts}</span>
            <span className="font-bold text-slate-700">{stats.draft}</span>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-graphite-200 text-xs shadow-sm">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span className="text-graphite-500">{t.fileManager.kpiReview}</span>
            <span className="font-bold text-amber-700">{stats.review}</span>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-graphite-200 text-xs shadow-sm">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span className="text-graphite-500">{t.fileManager.kpiSigned}</span>
            <span className="font-bold text-emerald-700">{stats.signed}</span>
          </div>
        </div>
      </div>

      {/* DB / Guest Sync Strip */}
      {!authLoading && (
        <div
          className={`rounded-xl border px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs ${
            user
              ? "bg-emerald-50/70 border-emerald-200 text-emerald-900"
              : "bg-navy-50/60 border-navy-200/70 text-navy-900"
          }`}
        >
          <div className="flex items-center gap-2">
            <Database
              className={`w-3.5 h-3.5 shrink-0 ${
                user ? "text-emerald-600" : "text-navy-700"
              }`}
            />
            {user ? (
              <span className="font-medium">
                {cdb.dbSyncBanner} ({user.fullName})
              </span>
            ) : (
              <span>{cdb.guestSyncBanner}</span>
            )}
          </div>
          {user ? (
            <Link
              href="/profile"
              className="font-bold text-emerald-800 hover:underline"
            >
              {PROFILE_TRANSLATIONS[language].navProfile} →
            </Link>
          ) : (
            <Link
              href="/auth"
              className="font-bold text-navy-900 hover:underline"
            >
              {cdb.signInLink} →
            </Link>
          )}
        </div>
      )}

      {/* Two-Panel Cloud Drive Layout (side-by-side from md: 768px+) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* LEFT SIDEBAR: Recursive Folder Tree (Drop Targets) */}
        <div className="md:col-span-4 xl:col-span-3">
          <FolderTree
            folders={folders}
            documents={documents}
            selectedFolderId={selectedFolderId}
            expandedIds={expandedIds}
            dragOverFolderId={dragOverFolderId}
            isDraggingFiles={draggingDocIds.length > 0}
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
            onDragOverFolder={(folderId) => setDragOverFolderId(folderId)}
            onDragLeaveFolder={(folderId) =>
              setDragOverFolderId((curr) => (curr === folderId ? null : curr))
            }
            onDropDocsToFolder={handleDropDocsToFolder}
          />
        </div>

        {/* MAIN WORKSPACE */}
        <div
          ref={workspaceRef}
          className="md:col-span-8 xl:col-span-9 space-y-4 scroll-mt-20"
        >
          <div className="bg-white rounded-xl border border-graphite-200 shadow-sm">
            {/* Breadcrumbs & Action Bar */}
            <div className="p-4 border-b border-graphite-200 space-y-3 bg-graphite-50/50 rounded-t-xl">
              {/* Clickable + Droppable Breadcrumbs */}
              <nav
                aria-label={t.fileManager.breadcrumbsAria}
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
                  <span>{t.fileManager.allDocuments}</span>
                </button>

                {breadcrumbs.map((crumb, idx) => {
                  const isLast = idx === breadcrumbs.length - 1;
                  const isDragTarget = dragOverFolderId === crumb.id;
                  const crumbLabel = getLocalizedFolderName(crumb, language);
                  return (
                    <React.Fragment key={crumb.id}>
                      <ChevronRight className="w-3.5 h-3.5 text-graphite-400 shrink-0" />
                      <button
                        type="button"
                        onClick={() => handleSelectFolder(crumb.id)}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = "move";
                          setDragOverFolderId(crumb.id);
                        }}
                        onDragLeave={() =>
                          setDragOverFolderId((curr) =>
                            curr === crumb.id ? null : curr
                          )
                        }
                        onDrop={(e) => handleDropDocsToFolder(crumb.id, e)}
                        className={`px-2 py-1 rounded-md transition-all truncate max-w-[240px] ${
                          isDragTarget
                            ? "bg-sky-100 text-navy-950 ring-2 ring-navy-700 font-semibold"
                            : isLast
                            ? "bg-navy-100/70 text-navy-950 font-semibold"
                            : "text-graphite-600 hover:bg-graphite-100 hover:text-navy-900 font-medium"
                        }`}
                      >
                        {crumbLabel}
                      </button>
                    </React.Fragment>
                  );
                })}
              </nav>

              {/* Current Folder Title + Action Buttons */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  {currentFolder && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectFolder(currentFolder.parentId ?? null)
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-graphite-200 bg-white text-xs font-semibold text-graphite-700 hover:bg-graphite-100 hover:text-navy-900 transition-colors shrink-0"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>{t.fileManager.backToAll}</span>
                    </button>
                  )}
                  <h2 className="text-lg font-bold text-navy-950 truncate">
                    {currentFolderDisplayName}
                  </h2>
                  {recommendedTemplateMeta && currentFolder && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-navy-50 text-navy-800 border border-navy-200/70 text-[11px] font-semibold">
                      <Sparkles className="w-3 h-3" />
                      {t.fileManager.templateBadgePrefix}{" "}
                      {recommendedTemplateMeta.shortTitle}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {selectedFolderId === null && (
                    <button
                      type="button"
                      onClick={() => handleAutoSort()}
                      title={t.fileManager.autoSortTitle}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-navy-200 bg-navy-50/70 text-xs font-semibold text-navy-900 hover:bg-navy-100 transition-colors"
                    >
                      <Wand2 className="w-3.5 h-3.5 text-navy-800" />
                      <span>{t.fileManager.autoSort}</span>
                    </button>
                  )}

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
                        ? t.fileManager.createSubfolderBtn
                        : `+ ${t.fileManager.newFolder}`}
                    </span>
                  </button>

                  {currentFolder && recommendedTemplateMeta ? (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectTemplateForNewDoc(recommendedTemplateMeta.id)
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 transition-colors shadow-sm"
                    >
                      <FilePlus2 className="w-4 h-4" />
                      <span>
                        {t.fileManager.createInFolderPrefix}{" "}
                        {recommendedTemplateMeta.shortTitle}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveModal({ type: "pickTemplate" })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 transition-colors shadow-sm"
                    >
                      <FilePlus2 className="w-4 h-4" />
                      <span>{t.fileManager.addDocument}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Bulk Distribution Bar (appears when 1+ documents are checked) */}
            {selectedDocIds.size > 0 && (
              <div className="px-4 py-3 bg-navy-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-navy-800">
                <div className="flex items-center gap-2.5 text-xs">
                  <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-white/15 font-bold">
                    {selectedDocIds.size}
                  </span>
                  <span className="font-semibold">
                    {t.fileManager.selectedForDistribution}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={bulkTargetFolderId}
                    onChange={(e) => setBulkTargetFolderId(e.target.value)}
                    aria-label={t.fileManager.targetFolderAria}
                    className="px-2.5 py-1.5 rounded-lg bg-white text-graphite-900 text-xs font-medium border border-navy-700 focus:outline-none max-w-[230px]"
                  >
                    {flattenedFolderOptions.map((opt) => (
                      <option key={opt.folder.id} value={opt.folder.id}>
                        {opt.displayLabel}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    disabled={!bulkTargetFolderId}
                    onClick={() =>
                      executeMoveDocuments(
                        Array.from(selectedDocIds),
                        bulkTargetFolderId
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-400 text-navy-950 text-xs font-bold hover:bg-sky-300 transition-colors disabled:opacity-50"
                  >
                    <FolderInput className="w-3.5 h-3.5" />
                    <span>{t.fileManager.moveBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleAutoSort(Array.from(selectedDocIds))
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>{t.fileManager.byActType}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedDocIds(new Set())}
                    className="p-1.5 rounded-lg text-navy-200 hover:text-white hover:bg-white/10"
                    title={t.fileManager.clearSelection}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Search & Filters Toolbar */}
            <div className="px-4 py-3 border-b border-graphite-200 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 bg-white">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-graphite-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.fileManager.searchPlaceholder}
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
                  aria-label={t.fileManager.filterByTypeAria}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-graphite-300 bg-white text-graphite-800 focus:outline-none focus:ring-2 focus:ring-navy-800/20"
                >
                  <option value="all">{t.fileManager.allTypes}</option>
                  {localizedTemplates.map((tpl) => (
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
                  aria-label={t.fileManager.filterByStatusAria}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-graphite-300 bg-white text-graphite-800 focus:outline-none focus:ring-2 focus:ring-navy-800/20"
                >
                  <option value="all">{t.fileManager.allStatuses}</option>
                  <option value="draft">{t.status.draft}</option>
                  <option value="review">{t.status.review}</option>
                  <option value="signed">{t.status.signed}</option>
                </select>

                <button
                  type="button"
                  onClick={handleResetDemo}
                  title={t.fileManager.resetDemoTitle}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-graphite-200 text-graphite-600 hover:bg-graphite-100 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {t.fileManager.resetDemo}
                  </span>
                </button>
              </div>
            </div>

            {/* Content Area: 1. Subfolders (Drop Targets), 2. Documents Table */}
            <div className="divide-y divide-graphite-200">
              {/* SUBFOLDERS SECTION */}
              {visibleSubfolders.length > 0 && (
                <div className="p-4 bg-graphite-50/30">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-graphite-500">
                      {currentFolder
                        ? t.fileManager.subfoldersHeading
                        : t.fileManager.foldersHeading}{" "}
                      ({visibleSubfolders.length})
                    </span>
                    <span className="text-[11px] text-graphite-400 hidden sm:inline">
                      {t.fileManager.dragCardHint}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-2 gap-3">
                    {visibleSubfolders.map((folder) => {
                      const { childFoldersCount, docsCount } =
                        getFolderItemSummary(folder.id);
                      const boundTpl = folder.defaultTemplateType
                        ? getLocalizedTemplate(
                            folder.defaultTemplateType,
                            language
                          )
                        : null;
                      const isDragTarget = dragOverFolderId === folder.id;
                      const displayFolderName = getLocalizedFolderName(
                        folder,
                        language
                      );

                      return (
                        <div
                          key={folder.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => handleSelectFolder(folder.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleSelectFolder(folder.id);
                            }
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = "move";
                            setDragOverFolderId(folder.id);
                          }}
                          onDragLeave={() =>
                            setDragOverFolderId((curr) =>
                              curr === folder.id ? null : curr
                            )
                          }
                          onDrop={(e) => handleDropDocsToFolder(folder.id, e)}
                          className={`group rounded-xl border p-3.5 flex items-start justify-between gap-2 cursor-pointer transition-all ${
                            isDragTarget
                              ? "bg-sky-50 border-navy-800 ring-2 ring-navy-700/40 shadow-md scale-[1.01]"
                              : "bg-white border-graphite-200 hover:border-navy-400 hover:shadow-sm"
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                isDragTarget
                                  ? "bg-navy-900 text-sky-300"
                                  : "bg-navy-50 text-navy-800 group-hover:bg-navy-900 group-hover:text-white"
                              }`}
                            >
                              <FolderIcon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div
                                className="text-xs font-bold text-navy-950 truncate group-hover:text-navy-800"
                                title={displayFolderName}
                              >
                                {displayFolderName}
                              </div>
                              <div className="text-[11px] text-graphite-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                                {isDragTarget ? (
                                  <span className="font-semibold text-navy-900">
                                    {t.fileManager.dropToMoveHere}
                                  </span>
                                ) : (
                                  <>
                                    <span>
                                      {docsCount} {t.fileManager.docsShortCount}
                                    </span>
                                    {childFoldersCount > 0 && (
                                      <span>
                                        • {childFoldersCount}{" "}
                                        {t.fileManager.subfoldersShortCount}
                                      </span>
                                    )}
                                  </>
                                )}
                              </div>
                              <div className="mt-1.5 flex items-center gap-2">
                                {boundTpl && !isDragTarget && (
                                  <span className="inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded bg-navy-50 text-navy-800 border border-navy-200/70">
                                    {boundTpl.shortTitle}
                                  </span>
                                )}
                                <span className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-navy-700 opacity-75 group-hover:opacity-100">
                                  {t.fileManager.openFolderHint}
                                  <ChevronRight className="w-3 h-3" />
                                </span>
                              </div>
                            </div>
                          </div>

                          <ContextMenu
                            ariaLabel={`${t.fileManager.folderActionsAria} ${displayFolderName}`}
                            items={[
                              {
                                label: t.fileManager.menuCreateSubfolder,
                                icon: FolderPlus,
                                onClick: () =>
                                  setActiveModal({
                                    type: "createFolder",
                                    parentFolder: folder,
                                  }),
                              },
                              {
                                label: t.fileManager.menuRename,
                                icon: Pencil,
                                onClick: () =>
                                  setActiveModal({
                                    type: "renameFolder",
                                    folder,
                                  }),
                              },
                              {
                                label: t.fileManager.menuDeleteFolder,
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
                <div className="px-4 py-2.5 bg-white flex flex-wrap items-center justify-between gap-2 border-b border-graphite-100">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-graphite-500">
                    {t.fileManager.documentsHeading} ({visibleDocuments.length})
                  </span>
                  <span className="text-[11px] text-graphite-400">
                    {t.fileManager.tableHint}
                  </span>
                </div>

                <div
                  className={`overflow-x-auto ${
                    visibleDocuments.length > 0 ? "pb-20" : ""
                  }`}
                >
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-graphite-50 border-b border-graphite-200 text-[11px] font-semibold uppercase tracking-wider text-graphite-500">
                        <th className="py-2.5 pl-3 pr-2 w-12">
                          <input
                            type="checkbox"
                            checked={allVisibleSelected}
                            onChange={toggleSelectAllVisible}
                            aria-label={t.fileManager.selectAllAria}
                            className="rounded border-graphite-300 text-navy-900 focus:ring-navy-800 cursor-pointer"
                          />
                        </th>
                        <th className="py-2.5 px-2.5">
                          {t.fileManager.colDocumentWork}
                        </th>
                        {selectedFolderId === null && (
                          <th className="py-2.5 px-2 whitespace-nowrap">
                            {t.fileManager.colFolder}
                          </th>
                        )}
                        <th className="py-2.5 px-2 whitespace-nowrap">
                          {t.fileManager.colType}
                        </th>
                        <th className="py-2.5 px-2 whitespace-nowrap">
                          {t.fileManager.colDate}
                        </th>
                        <th className="py-2.5 px-2 whitespace-nowrap">
                          {t.fileManager.colStatus}
                        </th>
                        <th className="py-2.5 px-2.5 whitespace-nowrap text-right">
                          {t.fileManager.colActions}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-graphite-200 text-sm">
                      {!loaded ? (
                        <tr>
                          <td
                            colSpan={7}
                            className="py-10 text-center text-xs text-graphite-500"
                          >
                            {t.fileManager.loadingStorage}
                          </td>
                        </tr>
                      ) : visibleDocuments.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-12 px-4 text-center">
                            <div className="max-w-sm mx-auto space-y-2">
                              <div className="w-11 h-11 rounded-xl bg-graphite-100 text-graphite-400 flex items-center justify-center mx-auto">
                                <FileText className="w-5 h-5" />
                              </div>
                              <p className="text-sm font-semibold text-graphite-800">
                                {searchQuery ||
                                statusFilter !== "all" ||
                                typeFilter !== "all"
                                  ? t.fileManager.noDocsFilteredTitle
                                  : t.fileManager.emptyFolderTitle}
                              </p>
                              <p className="text-xs text-graphite-500">
                                {t.fileManager.emptyFolderSubtitle}
                              </p>
                              <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                                {recommendedTemplateMeta && currentFolder && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleSelectTemplateForNewDoc(
                                        recommendedTemplateMeta.id
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 transition-colors"
                                  >
                                    <FilePlus2 className="w-3.5 h-3.5" />
                                    <span>
                                      {t.fileManager.createInFolderPrefix}{" "}
                                      {recommendedTemplateMeta.shortTitle}
                                    </span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActiveModal({ type: "pickTemplate" })
                                  }
                                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                                    recommendedTemplateMeta && currentFolder
                                      ? "border border-graphite-300 bg-white text-graphite-800 hover:bg-graphite-50"
                                      : "bg-navy-900 text-white hover:bg-navy-800"
                                  }`}
                                >
                                  <FilePlus2 className="w-3.5 h-3.5" />
                                  <span>{t.fileManager.addDocument}</span>
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        visibleDocuments.map((doc) => {
                          const localizedDoc = getLocalizedDocDisplay(
                            doc,
                            language
                          );
                          const template = getLocalizedTemplate(
                            doc.templateId,
                            language
                          );
                          const statusMeta = STATUS_META[doc.status];
                          const signedCount = computeSignedCount(doc);
                          const displayName =
                            getDocumentDisplayName(localizedDoc);
                          const isSelected = selectedDocIds.has(doc.id);
                          const isBeingDragged = draggingDocIds.includes(
                            doc.id
                          );

                          return (
                            <tr
                              key={doc.id}
                              draggable
                              onClick={() => setQuickEditDoc(doc)}
                              onDragStart={(e) => handleDocDragStart(doc, e)}
                              onDragEnd={handleDocDragEnd}
                              className={`transition-colors group cursor-pointer ${
                                isBeingDragged
                                  ? "opacity-45 bg-sky-50"
                                  : isSelected
                                  ? "bg-navy-50/70"
                                  : "hover:bg-navy-50/40"
                              }`}
                            >
                              {/* Checkbox + Drag Handle */}
                              <td
                                className="py-3 pl-3 pr-2 whitespace-nowrap"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => toggleSelectDoc(doc.id)}
                                    aria-label={displayName}
                                    className="rounded border-graphite-300 text-navy-900 focus:ring-navy-800 cursor-pointer"
                                  />
                                  <span
                                    title={t.fileManager.dragFileTitle}
                                    className="text-graphite-300 group-hover:text-graphite-500 cursor-grab active:cursor-grabbing"
                                  >
                                    <GripVertical className="w-4 h-4" />
                                  </span>
                                </div>
                              </td>

                              {/* File Name, Act Number & Object */}
                              <td className="py-3 px-2.5 max-w-[240px]">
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
                                    <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-graphite-500">
                                      <span className="font-mono font-medium text-graphite-600">
                                        {doc.number}
                                      </span>
                                      <span>
                                        • {signedCount}/4{" "}
                                        {t.fileManager.signedShort}
                                      </span>
                                    </div>
                                    <div className="text-[11px] text-graphite-400 truncate mt-0.5">
                                      {localizedDoc.objectName}
                                    </div>
                                  </div>
                                </div>
                              </td>

                              {/* Inline Folder Assignment Dropdown (shown in All Documents view) */}
                              {selectedFolderId === null && (
                                <td
                                  className="py-3 px-2 whitespace-nowrap"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <div className="inline-flex items-center gap-1 bg-graphite-50 border border-graphite-200 hover:border-navy-400 rounded-lg px-2 py-1 transition-colors">
                                    <FolderIcon className="w-3.5 h-3.5 text-navy-700 shrink-0" />
                                    <select
                                      value={doc.folderId ?? ""}
                                      onChange={(e) => {
                                        if (e.target.value) {
                                          executeMoveDocuments(
                                            [doc.id],
                                            e.target.value
                                          );
                                        }
                                      }}
                                      aria-label={`${t.fileManager.colFolder} ${doc.number}`}
                                      className="bg-transparent text-xs font-medium text-graphite-800 focus:outline-none max-w-[130px] truncate cursor-pointer"
                                    >
                                      {flattenedFolderOptions.map((opt) => (
                                        <option
                                          key={opt.folder.id}
                                          value={opt.folder.id}
                                        >
                                          {opt.displayLabel}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                </td>
                              )}

                              <td className="py-3 px-2 whitespace-nowrap">
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-navy-50 text-navy-800 border border-navy-200/70">
                                  {template.shortTitle}
                                </span>
                              </td>

                              <td className="py-3 px-2 whitespace-nowrap text-xs text-graphite-600">
                                {formatLocalizedDate(doc.date, language)}
                              </td>

                              <td className="py-3 px-2 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border ${statusMeta.badgeClass}`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`}
                                  />
                                  {t.status[doc.status]}
                                </span>
                              </td>

                              {/* Quick Edit + Open A4 + Context Menu */}
                              <td
                                className="py-3 px-2.5 whitespace-nowrap text-right"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setQuickEditDoc(doc)}
                                    title={t.fileManager.quickEditTitle}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-graphite-200 bg-white text-[11px] font-semibold text-navy-900 hover:bg-navy-50 hover:border-navy-300 transition-colors"
                                  >
                                    <SlidersHorizontal className="w-3.5 h-3.5 text-navy-700" />
                                    <span>{t.fileManager.quickEditBtn}</span>
                                  </button>

                                  <Link
                                    href={`/documents/${doc.id}`}
                                    title={t.fileManager.openA4Title}
                                    className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-navy-900 text-white text-[11px] font-semibold hover:bg-navy-800 transition-colors"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    <span>{t.fileManager.openA4Btn}</span>
                                  </Link>

                                  <ContextMenu
                                    ariaLabel={`${t.fileManager.docActionsAria} ${doc.number}`}
                                    items={[
                                      {
                                        label: t.fileManager.menuQuickEdit,
                                        icon: SlidersHorizontal,
                                        onClick: () => setQuickEditDoc(doc),
                                      },
                                      {
                                        label: t.fileManager.menuOpenA4,
                                        icon: ExternalLink,
                                        onClick: () =>
                                          router.push(`/documents/${doc.id}`),
                                      },
                                      {
                                        label: t.fileManager.menuRename,
                                        icon: Pencil,
                                        onClick: () =>
                                          setActiveModal({
                                            type: "renameDoc",
                                            doc,
                                          }),
                                      },
                                      {
                                        label: t.fileManager.menuMoveTree,
                                        icon: FolderInput,
                                        onClick: () =>
                                          setActiveModal({
                                            type: "moveDoc",
                                            doc,
                                          }),
                                      },
                                      {
                                        label: t.fileManager.menuDeleteDoc,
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
                                </div>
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

      {/* Toast Notification with Undo */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-md rounded-xl bg-navy-950 text-white px-4 py-3 shadow-2xl border border-navy-800 flex items-center gap-3 text-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="font-medium leading-snug">{toast.message}</span>
          {toast.previousState && (
            <button
              type="button"
              onClick={handleUndoMove}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/15 hover:bg-white/25 text-sky-200 font-semibold shrink-0 transition-colors"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>{t.fileManager.undo}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-navy-300 hover:text-white shrink-0"
            aria-label={t.fileManager.closeToastAria}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Quick Edit Slide-over Drawer */}
      {quickEditDoc && (
        <QuickEditDrawer
          document={quickEditDoc}
          folders={folders}
          onClose={() => setQuickEditDoc(null)}
          onSave={handleQuickEditSave}
        />
      )}

      {/* Modals */}
      {activeModal?.type === "createFolder" && (
        <FolderFormModal
          mode="create"
          parentFolderName={
            activeModal.parentFolder
              ? getLocalizedFolderName(activeModal.parentFolder, language)
              : null
          }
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
          initialName={getLocalizedFolderName(activeModal.folder, language)}
          onClose={() => setActiveModal(null)}
          onSubmit={(newName) =>
            handleRenameFolderSubmit(activeModal.folder, newName)
          }
        />
      )}

      {activeModal?.type === "deleteFolder" && (
        <DeleteConfirmModal
          entityType="folder"
          name={getLocalizedFolderName(activeModal.folder, language)}
          {...getDeleteFolderCounts(activeModal.folder.id)}
          onClose={() => setActiveModal(null)}
          onConfirm={() => handleDeleteFolderConfirm(activeModal.folder)}
        />
      )}

      {activeModal?.type === "renameDoc" && (
        <RenameDocumentModal
          initialName={getDocumentDisplayName(
            getLocalizedDocDisplay(activeModal.doc, language)
          )}
          docNumber={activeModal.doc.number}
          onClose={() => setActiveModal(null)}
          onSubmit={(newName) =>
            handleRenameDocSubmit(activeModal.doc, newName)
          }
        />
      )}

      {activeModal?.type === "moveDoc" && (
        <MoveDocumentModal
          documentName={getDocumentDisplayName(
            getLocalizedDocDisplay(activeModal.doc, language)
          )}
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
          name={getDocumentDisplayName(
            getLocalizedDocDisplay(activeModal.doc, language)
          )}
          onClose={() => setActiveModal(null)}
          onConfirm={() => handleDeleteDocConfirm(activeModal.doc)}
        />
      )}

      {activeModal?.type === "pickTemplate" && (
        <TemplatePickerModal
          currentFolderName={
            currentFolder
              ? getLocalizedFolderName(currentFolder, language)
              : null
          }
          recommendedTemplate={recommendedTemplate}
          onClose={() => setActiveModal(null)}
          onSelectTemplate={handleSelectTemplateForNewDoc}
        />
      )}
    </div>
  );
}
