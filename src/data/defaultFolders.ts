import { DocumentTemplateId, Folder } from "@/types/document";

export const DEFAULT_FOLDER_IDS: Record<DocumentTemplateId, string> = {
  aosr: "folder-root-aosr",
  avr: "folder-root-avr",
  structures: "folder-root-structures",
  geodesy: "folder-root-geodesy",
};

export const INITIAL_DEFAULT_FOLDERS: Folder[] = [
  {
    id: DEFAULT_FOLDER_IDS.aosr,
    name: "Акты скрытых работ (АОСР)",
    parentId: null,
    defaultTemplateType: "aosr",
    createdAt: "2026-12-01T08:00:00.000Z",
  },
  {
    id: DEFAULT_FOLDER_IDS.avr,
    name: "Акты выполненных работ (АВР)",
    parentId: null,
    defaultTemplateType: "avr",
    createdAt: "2026-12-01T08:01:00.000Z",
  },
  {
    id: DEFAULT_FOLDER_IDS.structures,
    name: "Акты ответственных конструкций",
    parentId: null,
    defaultTemplateType: "structures",
    createdAt: "2026-12-01T08:02:00.000Z",
  },
  {
    id: DEFAULT_FOLDER_IDS.geodesy,
    name: "Геодезическая документация",
    parentId: null,
    defaultTemplateType: "geodesy",
    createdAt: "2026-12-01T08:03:00.000Z",
  },
];

/**
 * Finds the best default folder ID for a given template type.
 * Prefers root folders bound to `defaultTemplateType`, then falls back to known default IDs.
 */
export function findDefaultFolderIdForTemplate(
  templateId: DocumentTemplateId,
  folders: Folder[]
): string | null {
  const rootMatch = folders.find(
    (f) => f.parentId === null && f.defaultTemplateType === templateId
  );
  if (rootMatch) return rootMatch.id;

  const anyMatch = folders.find((f) => f.defaultTemplateType === templateId);
  if (anyMatch) return anyMatch.id;

  const idMatch = folders.find((f) => f.id === DEFAULT_FOLDER_IDS[templateId]);
  if (idMatch) return idMatch.id;

  return folders[0]?.id ?? null;
}

/**
 * Builds the breadcrumb chain from root down to `folderId`.
 */
export function getFolderBreadcrumbs(
  folderId: string | null,
  folders: Folder[]
): Folder[] {
  if (!folderId) return [];
  const map = new Map(folders.map((f) => [f.id, f]));
  const chain: Folder[] = [];
  const visited = new Set<string>();
  let current = map.get(folderId);

  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    chain.unshift(current);
    current = current.parentId ? map.get(current.parentId) : undefined;
  }

  return chain;
}

/**
 * Returns all descendant folder IDs (excluding `folderId` itself).
 */
export function getDescendantFolderIds(
  folderId: string,
  folders: Folder[]
): string[] {
  const result: string[] = [];
  const queue = [folderId];
  const visited = new Set<string>([folderId]);

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    for (const folder of folders) {
      if (folder.parentId === currentId && !visited.has(folder.id)) {
        visited.add(folder.id);
        result.push(folder.id);
        queue.push(folder.id);
      }
    }
  }

  return result;
}

/**
 * Resolves the recommended template type for a folder, walking up ancestors if needed.
 */
export function getInheritedTemplateType(
  folderId: string | null,
  folders: Folder[]
): DocumentTemplateId | null {
  const chain = getFolderBreadcrumbs(folderId, folders);
  for (let i = chain.length - 1; i >= 0; i -= 1) {
    const tpl = chain[i].defaultTemplateType;
    if (tpl) return tpl;
  }
  return null;
}

export interface FlattenedFolderOption {
  folder: Folder;
  depth: number;
  label: string;
}

/**
 * Flattens folders into depth-first order with readable indentation for `<select>` controls.
 */
export function getFlattenedFolderOptions(
  folders: Folder[]
): FlattenedFolderOption[] {
  const result: FlattenedFolderOption[] = [];
  const visited = new Set<string>();

  const walk = (parentId: string | null, depth: number) => {
    const children = folders.filter((f) => f.parentId === parentId);
    for (const child of children) {
      if (visited.has(child.id)) continue;
      visited.add(child.id);
      const prefix = depth === 0 ? "" : `${"— ".repeat(depth)}`;
      result.push({
        folder: child,
        depth,
        label: `${prefix}${child.name}`,
      });
      walk(child.id, depth + 1);
    }
  };

  walk(null, 0);
  return result;
}
