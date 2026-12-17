"use client";

import React from "react";
import {
  ChevronDown,
  ChevronRight,
  Folder as FolderIcon,
  FolderOpen,
  FolderPlus,
  HardDrive,
  MoveRight,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { ConstructionDocument, Folder } from "@/types/document";
import { getDescendantFolderIds } from "@/data/defaultFolders";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { getLocalizedFolderName } from "@/lib/i18n/translations";
import { ContextMenu } from "./ContextMenu";

interface FolderTreeProps {
  folders: Folder[];
  documents: ConstructionDocument[];
  selectedFolderId: string | null;
  expandedIds: Set<string>;
  dragOverFolderId: string | null;
  isDraggingFiles: boolean;
  onSelectFolder: (folderId: string | null) => void;
  onToggleExpand: (folderId: string) => void;
  onCreateRootFolder: () => void;
  onCreateSubfolder: (parentFolder: Folder) => void;
  onRenameFolder: (folder: Folder) => void;
  onDeleteFolder: (folder: Folder) => void;
  onDragOverFolder: (folderId: string) => void;
  onDragLeaveFolder: (folderId: string) => void;
  onDropDocsToFolder: (folderId: string, event: React.DragEvent) => void;
}

interface FolderTreeNodeProps {
  folder: Folder;
  depth: number;
  allFolders: Folder[];
  documents: ConstructionDocument[];
  selectedFolderId: string | null;
  expandedIds: Set<string>;
  dragOverFolderId: string | null;
  onSelectFolder: (folderId: string | null) => void;
  onToggleExpand: (folderId: string) => void;
  onCreateSubfolder: (parentFolder: Folder) => void;
  onRenameFolder: (folder: Folder) => void;
  onDeleteFolder: (folder: Folder) => void;
  onDragOverFolder: (folderId: string) => void;
  onDragLeaveFolder: (folderId: string) => void;
  onDropDocsToFolder: (folderId: string, event: React.DragEvent) => void;
}

function FolderTreeNode({
  folder,
  depth,
  allFolders,
  documents,
  selectedFolderId,
  expandedIds,
  dragOverFolderId,
  onSelectFolder,
  onToggleExpand,
  onCreateSubfolder,
  onRenameFolder,
  onDeleteFolder,
  onDragOverFolder,
  onDragLeaveFolder,
  onDropDocsToFolder,
}: FolderTreeNodeProps) {
  const { language, t } = useLanguage();
  const displayName = getLocalizedFolderName(folder, language);
  const children = allFolders.filter((f) => f.parentId === folder.id);
  const hasChildren = children.length > 0;
  const isExpanded = expandedIds.has(folder.id);
  const isSelected = selectedFolderId === folder.id;
  const isDragTarget = dragOverFolderId === folder.id;

  const subtreeIds = new Set<string>([
    folder.id,
    ...getDescendantFolderIds(folder.id, allFolders),
  ]);
  const docCount = documents.filter(
    (d) => d.folderId && subtreeIds.has(d.folderId)
  ).length;

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelectFolder(folder.id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelectFolder(folder.id);
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
          onDragOverFolder(folder.id);
        }}
        onDragLeave={() => onDragLeaveFolder(folder.id)}
        onDrop={(e) => onDropDocsToFolder(folder.id, e)}
        style={{ paddingLeft: `${8 + depth * 14}px` }}
        className={`group flex items-center justify-between gap-1 pr-1.5 py-2 rounded-lg cursor-pointer transition-all ${
          isDragTarget
            ? "bg-sky-100 text-navy-950 ring-2 ring-navy-700 shadow-sm"
            : isSelected
            ? "bg-navy-900 text-white shadow-sm"
            : "text-graphite-700 hover:bg-graphite-100 hover:text-navy-950"
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (hasChildren) onToggleExpand(folder.id);
            }}
            aria-label={
              isExpanded
                ? t.fileManager.collapseFolder
                : t.fileManager.expandFolder
            }
            className={`w-4 h-4 flex items-center justify-center rounded shrink-0 ${
              hasChildren
                ? isSelected && !isDragTarget
                  ? "hover:bg-white/15 text-navy-200"
                  : "hover:bg-graphite-200 text-graphite-500"
                : "opacity-0 pointer-events-none"
            }`}
          >
            {isExpanded ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </button>

          {isSelected || isExpanded || isDragTarget ? (
            <FolderOpen
              className={`w-4 h-4 shrink-0 ${
                isDragTarget
                  ? "text-navy-900"
                  : isSelected
                  ? "text-sky-300"
                  : "text-navy-700"
              }`}
            />
          ) : (
            <FolderIcon className="w-4 h-4 shrink-0 text-navy-700" />
          )}

          <span className="text-xs font-medium truncate" title={displayName}>
            {displayName}
          </span>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {isDragTarget ? (
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-navy-900 text-white">
              {t.fileManager.dropHere}
            </span>
          ) : (
            <span
              className={`text-[10.5px] font-semibold px-1.5 py-0.5 rounded-full ${
                isSelected
                  ? "bg-white/15 text-white"
                  : "bg-graphite-100 text-graphite-500 group-hover:bg-white"
              }`}
            >
              {docCount}
            </span>
          )}

          <ContextMenu
            ariaLabel={`${t.fileManager.folderActionsAria} ${displayName}`}
            buttonClassName={
              isSelected && !isDragTarget
                ? "text-navy-200 hover:text-white hover:bg-white/15 p-1"
                : "opacity-0 group-hover:opacity-100 focus:opacity-100 p-1"
            }
            items={[
              {
                label: t.fileManager.menuCreateSubfolder,
                icon: FolderPlus,
                onClick: () => onCreateSubfolder(folder),
              },
              {
                label: t.fileManager.menuRename,
                icon: Pencil,
                onClick: () => onRenameFolder(folder),
              },
              {
                label: t.fileManager.menuDeleteFolder,
                icon: Trash2,
                danger: true,
                dividerBefore: true,
                onClick: () => onDeleteFolder(folder),
              },
            ]}
          />
        </div>
      </div>

      {hasChildren && isExpanded && (
        <div className="mt-0.5 space-y-0.5">
          {children.map((child) => (
            <FolderTreeNode
              key={child.id}
              folder={child}
              depth={depth + 1}
              allFolders={allFolders}
              documents={documents}
              selectedFolderId={selectedFolderId}
              expandedIds={expandedIds}
              dragOverFolderId={dragOverFolderId}
              onSelectFolder={onSelectFolder}
              onToggleExpand={onToggleExpand}
              onCreateSubfolder={onCreateSubfolder}
              onRenameFolder={onRenameFolder}
              onDeleteFolder={onDeleteFolder}
              onDragOverFolder={onDragOverFolder}
              onDragLeaveFolder={onDragLeaveFolder}
              onDropDocsToFolder={onDropDocsToFolder}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function FolderTree({
  folders,
  documents,
  selectedFolderId,
  expandedIds,
  dragOverFolderId,
  isDraggingFiles,
  onSelectFolder,
  onToggleExpand,
  onCreateRootFolder,
  onCreateSubfolder,
  onRenameFolder,
  onDeleteFolder,
  onDragOverFolder,
  onDragLeaveFolder,
  onDropDocsToFolder,
}: FolderTreeProps) {
  const { t } = useLanguage();
  const rootFolders = folders.filter((f) => f.parentId === null);

  return (
    <aside className="bg-white rounded-xl border border-graphite-200 shadow-sm flex flex-col">
      {/* Sidebar Tree Header */}
      <div className="p-3.5 border-b border-graphite-200 flex items-center justify-between gap-2 bg-graphite-50/70 rounded-t-xl">
        <div className="flex items-center gap-2 min-w-0">
          <HardDrive className="w-4 h-4 text-navy-800 shrink-0" />
          <span className="text-xs font-bold uppercase tracking-wider text-navy-950 truncate">
            {t.fileManager.storageTitle}
          </span>
        </div>
        <button
          type="button"
          onClick={onCreateRootFolder}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-navy-900 text-white text-[11px] font-semibold hover:bg-navy-800 transition-colors shadow-sm shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t.fileManager.newFolder}</span>
        </button>
      </div>

      {/* Drag & Drop Live Hint */}
      {isDraggingFiles && (
        <div className="mx-2.5 mt-2.5 px-2.5 py-2 rounded-lg bg-sky-50 border border-sky-200 text-[11px] font-semibold text-navy-900 flex items-center gap-1.5">
          <MoveRight className="w-3.5 h-3.5 text-navy-700 shrink-0" />
          <span>{t.fileManager.dragHintActive}</span>
        </div>
      )}

      {/* Tree Navigation */}
      <div className="p-2.5 pb-4 space-y-1 md:max-h-[calc(100vh-260px)] overflow-y-auto">
        {/* All Documents Root Item */}
        <button
          type="button"
          onClick={() => onSelectFolder(null)}
          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition-colors ${
            selectedFolderId === null
              ? "bg-navy-900 text-white shadow-sm"
              : "text-graphite-800 hover:bg-graphite-100"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <HardDrive
              className={`w-4 h-4 shrink-0 ${
                selectedFolderId === null ? "text-sky-300" : "text-navy-700"
              }`}
            />
            <span className="text-xs font-semibold truncate">
              {t.fileManager.allDocuments}
            </span>
          </div>
          <span
            className={`text-[10.5px] font-semibold px-2 py-0.5 rounded-full ${
              selectedFolderId === null
                ? "bg-white/15 text-white"
                : "bg-graphite-100 text-graphite-600"
            }`}
          >
            {documents.length}
          </span>
        </button>

        <div className="pt-2 pb-1 px-2 text-[10px] font-semibold uppercase tracking-wider text-graphite-400">
          {t.fileManager.foldersAndSections}
        </div>

        {/* Recursive Folder Tree */}
        <div className="space-y-0.5">
          {rootFolders.map((folder) => (
            <FolderTreeNode
              key={folder.id}
              folder={folder}
              depth={0}
              allFolders={folders}
              documents={documents}
              selectedFolderId={selectedFolderId}
              expandedIds={expandedIds}
              dragOverFolderId={dragOverFolderId}
              onSelectFolder={onSelectFolder}
              onToggleExpand={onToggleExpand}
              onCreateSubfolder={onCreateSubfolder}
              onRenameFolder={onRenameFolder}
              onDeleteFolder={onDeleteFolder}
              onDragOverFolder={onDragOverFolder}
              onDragLeaveFolder={onDragLeaveFolder}
              onDropDocsToFolder={onDropDocsToFolder}
            />
          ))}
        </div>
      </div>

      {/* Subtle Drag Hint Footer */}
      <div className="px-3 py-2 border-t border-graphite-100 bg-graphite-50/60 rounded-b-xl text-[10.5px] text-graphite-500">
        {t.fileManager.dragHintFooter}
      </div>
    </aside>
  );
}
