"use client";

import React from "react";
import {
  ChevronDown,
  ChevronRight,
  Folder as FolderIcon,
  FolderOpen,
  FolderPlus,
  HardDrive,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { ConstructionDocument, Folder } from "@/types/document";
import { getDescendantFolderIds } from "@/data/defaultFolders";
import { ContextMenu } from "./ContextMenu";

interface FolderTreeProps {
  folders: Folder[];
  documents: ConstructionDocument[];
  selectedFolderId: string | null;
  expandedIds: Set<string>;
  onSelectFolder: (folderId: string | null) => void;
  onToggleExpand: (folderId: string) => void;
  onCreateRootFolder: () => void;
  onCreateSubfolder: (parentFolder: Folder) => void;
  onRenameFolder: (folder: Folder) => void;
  onDeleteFolder: (folder: Folder) => void;
}

interface FolderTreeNodeProps {
  folder: Folder;
  depth: number;
  allFolders: Folder[];
  documents: ConstructionDocument[];
  selectedFolderId: string | null;
  expandedIds: Set<string>;
  onSelectFolder: (folderId: string | null) => void;
  onToggleExpand: (folderId: string) => void;
  onCreateSubfolder: (parentFolder: Folder) => void;
  onRenameFolder: (folder: Folder) => void;
  onDeleteFolder: (folder: Folder) => void;
}

function FolderTreeNode({
  folder,
  depth,
  allFolders,
  documents,
  selectedFolderId,
  expandedIds,
  onSelectFolder,
  onToggleExpand,
  onCreateSubfolder,
  onRenameFolder,
  onDeleteFolder,
}: FolderTreeNodeProps) {
  const children = allFolders.filter((f) => f.parentId === folder.id);
  const hasChildren = children.length > 0;
  const isExpanded = expandedIds.has(folder.id);
  const isSelected = selectedFolderId === folder.id;

  // Count documents in this folder + all nested subfolders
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
        onClick={() => onSelectFolder(folder.id)}
        style={{ paddingLeft: `${8 + depth * 14}px` }}
        className={`group flex items-center justify-between gap-1 pr-1.5 py-1.5 rounded-lg cursor-pointer transition-colors ${
          isSelected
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
            aria-label={isExpanded ? "Свернуть папку" : "Развернуть папку"}
            className={`w-4 h-4 flex items-center justify-center rounded shrink-0 ${
              hasChildren
                ? isSelected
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

          {isSelected || isExpanded ? (
            <FolderOpen
              className={`w-4 h-4 shrink-0 ${
                isSelected ? "text-sky-300" : "text-navy-700"
              }`}
            />
          ) : (
            <FolderIcon className="w-4 h-4 shrink-0 text-navy-700" />
          )}

          <span className="text-xs font-medium truncate" title={folder.name}>
            {folder.name}
          </span>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <span
            className={`text-[10.5px] font-semibold px-1.5 py-0.5 rounded-full ${
              isSelected
                ? "bg-white/15 text-white"
                : "bg-graphite-100 text-graphite-500 group-hover:bg-white"
            }`}
          >
            {docCount}
          </span>

          <ContextMenu
            ariaLabel={`Действия для папки ${folder.name}`}
            buttonClassName={
              isSelected
                ? "text-navy-200 hover:text-white hover:bg-white/15 p-1"
                : "opacity-0 group-hover:opacity-100 focus:opacity-100 p-1"
            }
            items={[
              {
                label: "Создать подпапку внутри",
                icon: FolderPlus,
                onClick: () => onCreateSubfolder(folder),
              },
              {
                label: "Переименовать",
                icon: Pencil,
                onClick: () => onRenameFolder(folder),
              },
              {
                label: "Удалить папку",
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
              onSelectFolder={onSelectFolder}
              onToggleExpand={onToggleExpand}
              onCreateSubfolder={onCreateSubfolder}
              onRenameFolder={onRenameFolder}
              onDeleteFolder={onDeleteFolder}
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
  onSelectFolder,
  onToggleExpand,
  onCreateRootFolder,
  onCreateSubfolder,
  onRenameFolder,
  onDeleteFolder,
}: FolderTreeProps) {
  const rootFolders = folders.filter((f) => f.parentId === null);

  return (
    <aside className="bg-white rounded-xl border border-graphite-200 shadow-sm flex flex-col">
      {/* Sidebar Tree Header */}
      <div className="p-3.5 border-b border-graphite-200 flex items-center justify-between gap-2 bg-graphite-50/70 rounded-t-xl">
        <div className="flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-navy-800" />
          <span className="text-xs font-bold uppercase tracking-wider text-navy-950">
            Хранилище ПТО
          </span>
        </div>
        <button
          type="button"
          onClick={onCreateRootFolder}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-navy-900 text-white text-[11px] font-semibold hover:bg-navy-800 transition-colors shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Новая папка</span>
        </button>
      </div>

      {/* Tree Navigation */}
      <div className="p-2.5 pb-28 space-y-1 max-h-[calc(100vh-260px)] overflow-y-auto">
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
              Все документы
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
          Папки и разделы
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
              onSelectFolder={onSelectFolder}
              onToggleExpand={onToggleExpand}
              onCreateSubfolder={onCreateSubfolder}
              onRenameFolder={onRenameFolder}
              onDeleteFolder={onDeleteFolder}
            />
          ))}
        </div>
      </div>
    </aside>
  );
}
