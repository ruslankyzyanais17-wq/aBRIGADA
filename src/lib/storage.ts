import {
  ConstructionDocument,
  DocumentTemplateId,
  Folder,
} from "@/types/document";
import { INITIAL_MOCK_DOCUMENTS } from "@/data/mockDocuments";
import {
  findDefaultFolderIdForTemplate,
  getDescendantFolderIds,
  INITIAL_DEFAULT_FOLDERS,
} from "@/data/defaultFolders";

const DOCS_STORAGE_KEY = "abrigada_edo_documents_v1";
const FOLDERS_STORAGE_KEY = "abrigada_edo_folders_v1";

function isBrowser(): boolean {
  return (
    typeof window !== "undefined" && typeof window.localStorage !== "undefined"
  );
}

/* ============================================================================
 * Folders CRUD
 * ========================================================================== */

export function getFolders(): Folder[] {
  if (!isBrowser()) {
    return INITIAL_DEFAULT_FOLDERS;
  }

  try {
    const raw = window.localStorage.getItem(FOLDERS_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(
        FOLDERS_STORAGE_KEY,
        JSON.stringify(INITIAL_DEFAULT_FOLDERS)
      );
      return INITIAL_DEFAULT_FOLDERS;
    }

    const parsed = JSON.parse(raw) as Folder[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      window.localStorage.setItem(
        FOLDERS_STORAGE_KEY,
        JSON.stringify(INITIAL_DEFAULT_FOLDERS)
      );
      return INITIAL_DEFAULT_FOLDERS;
    }
    return parsed;
  } catch {
    return INITIAL_DEFAULT_FOLDERS;
  }
}

export function saveFolders(folders: Folder[]): Folder[] {
  if (isBrowser()) {
    window.localStorage.setItem(FOLDERS_STORAGE_KEY, JSON.stringify(folders));
  }
  return folders;
}

export function createFolder(params: {
  name: string;
  parentId: string | null;
  defaultTemplateType?: DocumentTemplateId | null;
}): { folders: Folder[]; created: Folder } {
  const folders = getFolders();
  const trimmedName = params.name.trim() || "Новая папка";
  const created: Folder = {
    id: `folder-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: trimmedName,
    parentId: params.parentId,
    defaultTemplateType: params.defaultTemplateType ?? null,
    createdAt: new Date().toISOString(),
  };

  const nextFolders = [...folders, created];
  saveFolders(nextFolders);
  return { folders: nextFolders, created };
}

export function renameFolder(folderId: string, newName: string): Folder[] {
  const trimmed = newName.trim();
  if (!trimmed) return getFolders();

  const folders = getFolders();
  const nextFolders = folders.map((f) =>
    f.id === folderId ? { ...f, name: trimmed } : f
  );
  return saveFolders(nextFolders);
}

/**
 * Deletes a folder along with all nested subfolders and documents inside them.
 */
export function deleteFolderCascade(folderId: string): {
  folders: Folder[];
  documents: ConstructionDocument[];
} {
  const folders = getFolders();
  const descendantIds = getDescendantFolderIds(folderId, folders);
  const removedSet = new Set<string>([folderId, ...descendantIds]);

  const nextFolders = folders.filter((f) => !removedSet.has(f.id));
  saveFolders(nextFolders);

  const docs = getDocuments();
  const nextDocs = docs.filter(
    (doc) => !doc.folderId || !removedSet.has(doc.folderId)
  );
  if (isBrowser()) {
    window.localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(nextDocs));
  }

  return { folders: nextFolders, documents: nextDocs };
}

/* ============================================================================
 * Documents CRUD (with Folder Binding & Auto-Sorting)
 * ========================================================================== */

export function getDocuments(): ConstructionDocument[] {
  const folders = getFolders();
  const folderIds = new Set(folders.map((f) => f.id));

  if (!isBrowser()) {
    return INITIAL_MOCK_DOCUMENTS;
  }

  try {
    const raw = window.localStorage.getItem(DOCS_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(
        DOCS_STORAGE_KEY,
        JSON.stringify(INITIAL_MOCK_DOCUMENTS)
      );
      return INITIAL_MOCK_DOCUMENTS;
    }

    const parsed = JSON.parse(raw) as ConstructionDocument[];
    if (!Array.isArray(parsed)) {
      return INITIAL_MOCK_DOCUMENTS;
    }

    // Auto-migrate legacy documents that do not yet have a valid folderId
    let changed = false;
    const normalized = parsed.map((doc) => {
      if (!doc.folderId || !folderIds.has(doc.folderId)) {
        changed = true;
        return {
          ...doc,
          folderId: findDefaultFolderIdForTemplate(doc.templateId, folders),
        };
      }
      return doc;
    });

    if (changed) {
      window.localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(normalized));
    }

    return normalized;
  } catch {
    return INITIAL_MOCK_DOCUMENTS;
  }
}

export function getDocumentById(id: string): ConstructionDocument | null {
  const docs = getDocuments();
  return docs.find((doc) => doc.id === id) ?? null;
}

/**
 * Saves a document. If `folderId` is not set (created from root / "Все документы"),
 * automatically routes it into the default root folder matching its `templateId`.
 */
export function saveDocument(doc: ConstructionDocument): {
  documents: ConstructionDocument[];
  savedDoc: ConstructionDocument;
} {
  const folders = getFolders();
  const folderIds = new Set(folders.map((f) => f.id));

  const resolvedFolderId =
    doc.folderId && folderIds.has(doc.folderId)
      ? doc.folderId
      : findDefaultFolderIdForTemplate(doc.templateId, folders);

  const docs = getDocuments();
  const savedDoc: ConstructionDocument = {
    ...doc,
    folderId: resolvedFolderId,
    updatedAt: new Date().toISOString(),
  };

  const exists = docs.some((item) => item.id === doc.id);
  const nextDocs = exists
    ? docs.map((item) => (item.id === doc.id ? savedDoc : item))
    : [savedDoc, ...docs];

  if (isBrowser()) {
    window.localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(nextDocs));
  }

  return { documents: nextDocs, savedDoc };
}

export function renameDocument(
  id: string,
  newName: string
): ConstructionDocument[] {
  const trimmed = newName.trim();
  if (!trimmed) return getDocuments();

  const docs = getDocuments();
  const nextDocs = docs.map((item) =>
    item.id === id
      ? {
          ...item,
          fileName: trimmed,
          workName: item.workName.trim() ? item.workName : trimmed,
          updatedAt: new Date().toISOString(),
        }
      : item
  );

  if (isBrowser()) {
    window.localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(nextDocs));
  }
  return nextDocs;
}

export function moveDocumentToFolder(
  id: string,
  targetFolderId: string
): ConstructionDocument[] {
  return moveMultipleDocumentsToFolder([id], targetFolderId);
}

export function moveMultipleDocumentsToFolder(
  ids: string[],
  targetFolderId: string
): ConstructionDocument[] {
  const idSet = new Set(ids);
  const docs = getDocuments();
  const nowIso = new Date().toISOString();
  const nextDocs = docs.map((item) =>
    idSet.has(item.id)
      ? {
          ...item,
          folderId: targetFolderId,
          updatedAt: nowIso,
        }
      : item
  );

  if (isBrowser()) {
    window.localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(nextDocs));
  }
  return nextDocs;
}

export function restoreDocumentFolders(
  previousMap: Array<{ id: string; folderId: string | null }>
): ConstructionDocument[] {
  const lookup = new Map(previousMap.map((entry) => [entry.id, entry.folderId]));
  const docs = getDocuments();
  const nextDocs = docs.map((item) =>
    lookup.has(item.id)
      ? {
          ...item,
          folderId: lookup.get(item.id) ?? item.folderId,
          updatedAt: new Date().toISOString(),
        }
      : item
  );

  if (isBrowser()) {
    window.localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(nextDocs));
  }
  return nextDocs;
}

export function autoSortDocumentsByTemplate(
  ids?: string[]
): ConstructionDocument[] {
  const folders = getFolders();
  const docs = getDocuments();
  const idSet = ids ? new Set(ids) : null;
  const nowIso = new Date().toISOString();

  const nextDocs = docs.map((item) => {
    if (idSet && !idSet.has(item.id)) return item;
    const defaultFolderId = findDefaultFolderIdForTemplate(
      item.templateId,
      folders
    );
    return {
      ...item,
      folderId: defaultFolderId ?? item.folderId,
      updatedAt: nowIso,
    };
  });

  if (isBrowser()) {
    window.localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(nextDocs));
  }
  return nextDocs;
}

export function deleteDocument(id: string): ConstructionDocument[] {
  const docs = getDocuments();
  const nextDocs = docs.filter((item) => item.id !== id);
  if (isBrowser()) {
    window.localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(nextDocs));
  }
  return nextDocs;
}

export function resetDemoData(): {
  folders: Folder[];
  documents: ConstructionDocument[];
} {
  if (isBrowser()) {
    window.localStorage.setItem(
      FOLDERS_STORAGE_KEY,
      JSON.stringify(INITIAL_DEFAULT_FOLDERS)
    );
    window.localStorage.setItem(
      DOCS_STORAGE_KEY,
      JSON.stringify(INITIAL_MOCK_DOCUMENTS)
    );
  }
  return {
    folders: INITIAL_DEFAULT_FOLDERS,
    documents: INITIAL_MOCK_DOCUMENTS,
  };
}
