"use client";

import React, { useMemo, useState } from "react";
import {
  Building2,
  Check,
  FileCheck,
  FileSpreadsheet,
  FileText,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  PtoBlueprintAlbum,
  PtoBlueprintSheet,
  PtoProjectCard,
  PtoQualityCertificate,
} from "@/lib/pto/types";
import { BlueprintVectorPreview } from "./AsrPrintPackageModal";

/* ============================================================================
 * 1. PROJECT PASSPORT MODAL (Object, Contract, Buildings, 4 Sides, Subcontractors)
 * ========================================================================== */
export function ProjectPassportModal({
  project,
  onChangeProject,
  onClose,
}: {
  project: PtoProjectCard;
  onChangeProject: (updater: (prev: PtoProjectCard) => PtoProjectCard) => void;
  onClose: () => void;
}) {
  const [newBuildingName, setNewBuildingName] = useState("");
  const [newSubName, setNewSubName] = useState("");
  const [newSubSpec, setNewSubSpec] = useState("");
  const [newSubDirector, setNewSubDirector] = useState("");

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-2xl border border-graphite-200 shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-graphite-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-navy-900" />
            <h2 className="text-sm font-bold text-navy-950">
              Паспорт объекта и участники (автоподстановка в АСР и АВР)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-graphite-500 hover:bg-graphite-100 hover:text-navy-950"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                Наименование стройки
              </label>
              <input
                type="text"
                value={project.name}
                onChange={(e) =>
                  onChangeProject((p) => ({ ...p, name: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-xl border border-graphite-300"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                Адрес объекта
              </label>
              <input
                type="text"
                value={project.address}
                onChange={(e) =>
                  onChangeProject((p) => ({ ...p, address: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-xl border border-graphite-300"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                  Договор №
                </label>
                <input
                  type="text"
                  value={project.contractNumber}
                  onChange={(e) =>
                    onChangeProject((p) => ({
                      ...p,
                      contractNumber: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-graphite-300"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                  Дата договора
                </label>
                <input
                  type="text"
                  value={project.contractDate}
                  onChange={(e) =>
                    onChangeProject((p) => ({
                      ...p,
                      contractDate: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-graphite-300"
                />
              </div>
            </div>
          </div>

          {/* Buildings */}
          <div className="space-y-2 pt-3 border-t border-graphite-100">
            <div className="text-[11px] font-bold text-graphite-600">
              Здания и сооружения
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {project.buildings.map((b) => (
                <span
                  key={b.id}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 border border-graphite-200 font-semibold text-navy-950"
                >
                  {b.name}
                </span>
              ))}
              <div className="inline-flex items-center gap-1">
                <input
                  type="text"
                  value={newBuildingName}
                  onChange={(e) => setNewBuildingName(e.target.value)}
                  placeholder="Добавить здание..."
                  className="px-2.5 py-1 rounded-lg border border-graphite-300 w-36"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newBuildingName.trim()) return;
                    onChangeProject((p) => ({
                      ...p,
                      buildings: [
                        ...p.buildings,
                        {
                          id: `bld-${Date.now()}`,
                          name: newBuildingName.trim(),
                        },
                      ],
                    }));
                    setNewBuildingName("");
                  }}
                  className="px-2.5 py-1 rounded-lg bg-navy-900 text-white font-semibold"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* 4 Official Sides */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-graphite-100">
            {/* Customer */}
            <div className="rounded-xl border border-graphite-200 p-3.5 space-y-2 bg-slate-50/40">
              <div className="font-bold text-navy-950">1. Заказчик</div>
              <input
                type="text"
                value={project.customer.name}
                onChange={(e) =>
                  onChangeProject((p) => ({
                    ...p,
                    customer: { ...p.customer, name: e.target.value },
                  }))
                }
                placeholder="Наименование"
                className="w-full px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={project.customer.bin}
                  onChange={(e) =>
                    onChangeProject((p) => ({
                      ...p,
                      customer: { ...p.customer, bin: e.target.value },
                    }))
                  }
                  placeholder="БИН"
                  className="px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white font-mono"
                />
                <input
                  type="text"
                  value={project.customer.director}
                  onChange={(e) =>
                    onChangeProject((p) => ({
                      ...p,
                      customer: { ...p.customer, director: e.target.value },
                    }))
                  }
                  placeholder="Директор"
                  className="px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white"
                />
              </div>
            </div>

            {/* General Contractor */}
            <div className="rounded-xl border border-graphite-200 p-3.5 space-y-2 bg-slate-50/40">
              <div className="font-bold text-navy-950">2. Генподрядчик</div>
              <input
                type="text"
                value={project.contractor.name}
                onChange={(e) =>
                  onChangeProject((p) => ({
                    ...p,
                    contractor: { ...p.contractor, name: e.target.value },
                  }))
                }
                placeholder="Наименование"
                className="w-full px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={project.contractor.bin}
                  onChange={(e) =>
                    onChangeProject((p) => ({
                      ...p,
                      contractor: { ...p.contractor, bin: e.target.value },
                    }))
                  }
                  placeholder="БИН"
                  className="px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white font-mono"
                />
                <input
                  type="text"
                  value={project.contractor.director}
                  onChange={(e) =>
                    onChangeProject((p) => ({
                      ...p,
                      contractor: { ...p.contractor, director: e.target.value },
                    }))
                  }
                  placeholder="Директор"
                  className="px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white"
                />
              </div>
            </div>

            {/* Tech Supervision */}
            <div className="rounded-xl border border-graphite-200 p-3.5 space-y-2 bg-slate-50/40">
              <div className="font-bold text-navy-950">
                3. Технический надзор
              </div>
              <input
                type="text"
                value={project.techSupervision.organization}
                onChange={(e) =>
                  onChangeProject((p) => ({
                    ...p,
                    techSupervision: {
                      ...p.techSupervision,
                      organization: e.target.value,
                    },
                  }))
                }
                placeholder="Организация"
                className="w-full px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white"
              />
              <input
                type="text"
                value={project.techSupervision.expert}
                onChange={(e) =>
                  onChangeProject((p) => ({
                    ...p,
                    techSupervision: {
                      ...p.techSupervision,
                      expert: e.target.value,
                    },
                  }))
                }
                placeholder="ФИО эксперта"
                className="w-full px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white"
              />
            </div>

            {/* Author Supervision */}
            <div className="rounded-xl border border-graphite-200 p-3.5 space-y-2 bg-slate-50/40">
              <div className="font-bold text-navy-950">4. Авторский надзор</div>
              <input
                type="text"
                value={project.authorSupervision.organization}
                onChange={(e) =>
                  onChangeProject((p) => ({
                    ...p,
                    authorSupervision: {
                      ...p.authorSupervision,
                      organization: e.target.value,
                    },
                  }))
                }
                placeholder="Проектировщик"
                className="w-full px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={project.authorSupervision.gslLicense}
                  onChange={(e) =>
                    onChangeProject((p) => ({
                      ...p,
                      authorSupervision: {
                        ...p.authorSupervision,
                        gslLicense: e.target.value,
                      },
                    }))
                  }
                  placeholder="ГСЛ №..."
                  className="px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white font-mono"
                />
                <input
                  type="text"
                  value={project.authorSupervision.expert}
                  onChange={(e) =>
                    onChangeProject((p) => ({
                      ...p,
                      authorSupervision: {
                        ...p.authorSupervision,
                        expert: e.target.value,
                      },
                    }))
                  }
                  placeholder="ФИО эксперта"
                  className="px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white"
                />
              </div>
            </div>
          </div>

          {/* Subcontractors */}
          <div className="space-y-2.5 pt-3 border-t border-graphite-100">
            <div className="font-bold text-navy-950">Субподрядчики</div>
            {project.subcontractors.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {project.subcontractors.map((sc) => (
                  <div
                    key={sc.id}
                    className="rounded-xl border border-graphite-200 px-3 py-2 flex items-center justify-between gap-2 bg-slate-50/60"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-navy-950 truncate">
                        {sc.name}
                      </div>
                      <div className="text-[11px] text-graphite-500 truncate">
                        {sc.specialization} • {sc.director}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                placeholder="ИП / ТОО субподрядчика"
                className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg border border-graphite-300"
              />
              <input
                type="text"
                value={newSubSpec}
                onChange={(e) => setNewSubSpec(e.target.value)}
                placeholder="Профиль (АС / ОВ)"
                className="w-36 px-2.5 py-1.5 rounded-lg border border-graphite-300"
              />
              <input
                type="text"
                value={newSubDirector}
                onChange={(e) => setNewSubDirector(e.target.value)}
                placeholder="Руководитель"
                className="w-36 px-2.5 py-1.5 rounded-lg border border-graphite-300"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newSubName.trim()) return;
                  onChangeProject((p) => ({
                    ...p,
                    subcontractors: [
                      ...p.subcontractors,
                      {
                        id: `sub-${Date.now()}`,
                        name: newSubName.trim(),
                        bin: "",
                        director: newSubDirector.trim() || newSubName.trim(),
                        specialization: newSubSpec.trim() || "СМР",
                        phone: "",
                      },
                    ],
                  }));
                  setNewSubName("");
                  setNewSubSpec("");
                  setNewSubDirector("");
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-900 text-white font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Добавить</span>
              </button>
            </div>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-graphite-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold"
          >
            Готово
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. BLUEPRINT LIBRARY DRAWER (Searchable RP PDF pages — zero page bloat!)
 * ========================================================================== */
export function BlueprintLibraryDrawer({
  disciplineCode,
  albums,
  sheets,
  onUploadMore,
  onClose,
}: {
  disciplineCode: string;
  albums: PtoBlueprintAlbum[];
  sheets: PtoBlueprintSheet[];
  onUploadMore: () => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [onlyGraphic, setOnlyGraphic] = useState(true);
  const [zoomedSheet, setZoomedSheet] = useState<PtoBlueprintSheet | null>(
    null
  );
  const [zoomPct, setZoomPct] = useState(100);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sheets.filter((s) => {
      if (onlyGraphic && !s.isGraphic) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        `лист ${s.sheetNumber}`.includes(q) ||
        String(s.sheetNumber) === q
      );
    });
  }, [onlyGraphic, query, sheets]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex justify-end">
      <div className="bg-white w-full max-w-2xl h-full shadow-2xl flex flex-col border-l border-graphite-200">
        <div className="px-5 py-4 border-b border-graphite-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-navy-950">
              Чертежи РП — раздел {disciplineCode} ({sheets.length} стр.)
            </h2>
            <p className="text-[11px] text-graphite-500 truncate">
              {albums.length > 0
                ? albums.map((a) => a.fileName).join(", ")
                : "Загрузите PDF-альбом или фото чертежей"}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onUploadMore}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Загрузить РП</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-graphite-500 hover:bg-graphite-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="px-5 py-3 border-b border-graphite-100 bg-slate-50 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-graphite-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск по названию или номеру листа..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-graphite-300 bg-white text-xs focus:outline-none focus:border-navy-700"
            />
          </div>
          <div className="inline-flex rounded-lg border border-graphite-200 bg-white p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setOnlyGraphic(true)}
              className={`px-2.5 py-1 rounded-md ${
                onlyGraphic
                  ? "bg-navy-900 text-white"
                  : "text-graphite-600 hover:text-navy-950"
              }`}
            >
              Схемы ({sheets.filter((s) => s.isGraphic).length})
            </button>
            <button
              type="button"
              onClick={() => setOnlyGraphic(false)}
              className={`px-2.5 py-1 rounded-md ${
                !onlyGraphic
                  ? "bg-navy-900 text-white"
                  : "text-graphite-600 hover:text-navy-950"
              }`}
            >
              Все ({sheets.length})
            </button>
          </div>
        </div>

        {/* Grid of Real PDF Pages */}
        <div className="flex-1 overflow-y-auto p-5">
          {filtered.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <FileText className="w-8 h-8 text-graphite-300 mx-auto" />
              <div className="text-xs text-graphite-500">
                {sheets.length === 0
                  ? "Альбом чертежей РП пока не загружен."
                  : "По вашему запросу листы не найдены."}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {filtered.map((sh) => (
                <button
                  key={sh.id}
                  type="button"
                  onClick={() => {
                    setZoomedSheet(sh);
                    setZoomPct(100);
                  }}
                  className="text-left rounded-xl border border-slate-200 bg-white p-2.5 space-y-2 hover:border-blue-500 transition-colors"
                >
                  <BlueprintVectorPreview
                    sheet={sh}
                    albumCode={albums[0]?.albumCode}
                    compact
                  />
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-bold text-slate-900 leading-snug">
                      Лист {sh.sheetNumber} — {sh.title}
                    </div>
                    {!sh.isGraphic && (
                      <span className="shrink-0 px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                        Текст
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen Zoomable Blueprint Viewer (for mobile pinch/zoom & desktop detail) */}
      {zoomedSheet && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/85 flex flex-col"
          onClick={() => setZoomedSheet(null)}
        >
          <div
            className="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
              Лист {zoomedSheet.sheetNumber} — {zoomedSheet.title}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setZoomPct((z) => Math.max(75, z - 25))}
                className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold text-slate-700"
              >
                −
              </button>
              <span className="text-xs font-semibold text-slate-700 w-11 text-center tabular-nums">
                {zoomPct}%
              </span>
              <button
                type="button"
                onClick={() => setZoomPct((z) => Math.min(250, z + 25))}
                className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold text-slate-700"
              >
                +
              </button>
              <button
                type="button"
                onClick={() => setZoomedSheet(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div
            className="flex-1 overflow-auto p-4 flex items-start justify-center touch-pinch-zoom"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{ width: `${zoomPct}%`, maxWidth: "1400px" }}
              className="bg-white rounded-xl p-2 shadow-2xl transition-all"
            >
              <BlueprintVectorPreview
                sheet={zoomedSheet}
                albumCode={albums[0]?.albumCode}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 3. SUBSECTION SHEETS PICKER MODAL (Replaces wall of 30+ chips!)
 * ========================================================================== */
export function SubsectionSheetsPickerModal({
  subsectionLabel,
  disciplineCode,
  sheets,
  linkedSheetIds,
  onToggleSheet,
  onUploadRp,
  onClose,
}: {
  subsectionLabel: string;
  disciplineCode: string;
  sheets: PtoBlueprintSheet[];
  linkedSheetIds: string[];
  onToggleSheet: (sheetId: string) => void;
  onUploadRp: () => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [onlyGraphic, setOnlyGraphic] = useState(true);
  const [zoomedSheet, setZoomedSheet] = useState<PtoBlueprintSheet | null>(
    null
  );
  const [zoomPct, setZoomPct] = useState(100);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sheets.filter((s) => {
      if (onlyGraphic && !s.isGraphic && !linkedSheetIds.includes(s.id)) {
        return false;
      }
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        `лист ${s.sheetNumber}`.includes(q) ||
        String(s.sheetNumber) === q
      );
    });
  }, [linkedSheetIds, onlyGraphic, query, sheets]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="bg-white rounded-2xl border border-graphite-200 shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden">
        <div className="px-4 py-3.5 border-b border-graphite-200 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-navy-950 truncate">
              Схемы РП для «{subsectionLabel}»
            </h3>
            <p className="text-[11px] text-graphite-500">
              Выбрано листов: {linkedSheetIds.length} (войдут в PDF-пакет АСР)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-graphite-500 hover:bg-graphite-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-2.5 border-b border-graphite-100 bg-slate-50 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-graphite-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Найти лист..."
              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white text-xs"
            />
          </div>
          <button
            type="button"
            onClick={() => setOnlyGraphic((v) => !v)}
            className="px-2.5 py-1.5 rounded-lg border border-graphite-200 bg-white text-[11px] font-semibold text-graphite-700 hover:bg-graphite-50 shrink-0"
          >
            {onlyGraphic ? `Показать все (${sheets.length})` : "Только схемы"}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {sheets.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-xs text-graphite-500">
                В разделе {disciplineCode} ещё нет загруженных чертежей РП.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onUploadRp();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-navy-900 text-white text-xs font-semibold"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Загрузить PDF-альбом РП</span>
              </button>
            </div>
          ) : (
            filtered.map((sh) => {
              const checked = linkedSheetIds.includes(sh.id);
              return (
                <button
                  key={sh.id}
                  type="button"
                  onClick={() => onToggleSheet(sh.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl border flex items-center gap-3 transition-colors ${
                    checked
                      ? "bg-sky-50 border-sky-300 text-navy-950"
                      : "bg-white border-graphite-200 hover:bg-slate-50 text-graphite-800"
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 ${
                      checked
                        ? "bg-navy-900 border-navy-900 text-white"
                        : "bg-white border-graphite-300"
                    }`}
                  >
                    {checked && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold truncate">
                      Лист {sh.sheetNumber} — {sh.title}
                    </div>
                    <div className="text-[10.5px] text-graphite-500">
                      {sh.hasUploadedImage
                        ? "Оригинал страницы PDF"
                        : "Демо-ссылка"}
                      {!sh.isGraphic ? " • Текстовый лист" : ""}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-3 border-t border-graphite-200 bg-slate-50 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              onClose();
              onUploadRp();
            }}
            className="text-xs font-semibold text-sky-800 hover:text-navy-950"
          >
            + Загрузить другой PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold"
          >
            Готово ({linkedSheetIds.length})
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. SUBSECTION CERTIFICATES QUICK MODAL (Attach PDF/photo in 1 click)
 * ========================================================================== */
export function SubsectionCertsModal({
  disciplineId,
  subsectionId,
  subsectionLabel,
  certificates,
  onAddCertificate,
  onDeleteCertificate,
  onClose,
}: {
  disciplineId: string;
  subsectionId: string;
  subsectionLabel: string;
  certificates: PtoQualityCertificate[];
  onAddCertificate: (cert: PtoQualityCertificate) => void;
  onDeleteCertificate: (id: string) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState("");
  const [certNumber, setCertNumber] = useState("");
  const [manufacturer, setManufacturer] = useState("");
  const [fileName, setFileName] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !fileName) return;
    const cleanTitle =
      title.trim() || fileName.replace(/\.[^.]+$/, "") || "Сертификат качества";
    onAddCertificate({
      id: `cert-${Date.now()}`,
      disciplineId,
      subsectionId,
      title: cleanTitle,
      certNumber: certNumber.trim() || "СТ РК",
      materialName: cleanTitle,
      manufacturer: manufacturer.trim() || "Производитель РК",
      validUntil: "31.12.2027",
      fileName: fileName || "Certificate.pdf",
    });
    setTitle("");
    setCertNumber("");
    setManufacturer("");
    setFileName("");
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="bg-white rounded-2xl border border-graphite-200 shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden">
        <div className="px-4 py-3.5 border-b border-graphite-200 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <h3 className="text-sm font-bold text-navy-950 truncate">
              Сертификаты — {subsectionLabel}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-graphite-500 hover:bg-graphite-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {/* Quick Add Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-xl border border-graphite-200 bg-slate-50 p-3.5 space-y-2.5"
          >
            <label className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl border border-dashed border-navy-300 bg-white hover:bg-navy-50/40 cursor-pointer text-xs font-semibold text-navy-900">
              <Upload className="w-4 h-4 text-sky-700" />
              <span>
                {fileName ? `Файл: ${fileName}` : "Выбрать PDF или фото сертификата"}
              </span>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setFileName(f.name);
                    if (!title.trim()) {
                      setTitle(f.name.replace(/\.[^.]+$/, ""));
                    }
                  }
                }}
              />
            </label>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Название материала / сертификата"
              className="w-full px-3 py-2 rounded-lg border border-graphite-300 bg-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={certNumber}
                onChange={(e) => setCertNumber(e.target.value)}
                placeholder="Номер (СТ РК / паспорт)"
                className="px-3 py-2 rounded-lg border border-graphite-300 bg-white"
              />
              <input
                type="text"
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
                placeholder="Завод / поставщик"
                className="px-3 py-2 rounded-lg border border-graphite-300 bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={!title.trim() && !fileName}
              className="w-full py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold disabled:opacity-45"
            >
              Прикрепить сертификат
            </button>
          </form>

          {/* Existing Certificates */}
          <div className="space-y-2">
            {certificates.length === 0 ? (
              <p className="text-center text-graphite-500 py-4">
                К этому подразделу сертификаты ещё не прикреплены.
              </p>
            ) : (
              certificates.map((cert) => (
                <div
                  key={cert.id}
                  className="rounded-xl border border-graphite-200 px-3 py-2.5 flex items-center justify-between gap-2 bg-white"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-navy-950 truncate">
                      {cert.title}
                    </div>
                    <div className="text-[11px] text-graphite-500 truncate">
                      № {cert.certNumber} • {cert.manufacturer} • {cert.fileName}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteCertificate(cert.id)}
                    className="p-1.5 text-graphite-400 hover:text-red-600 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. UPLOADED ESTIMATES MODAL (Shows loaded files cleanly, prevents clutter)
 * ========================================================================== */
export function UploadedEstimatesModal({
  disciplineCode,
  estimateFiles,
  onUploadEstimate,
  onClose,
}: {
  disciplineCode: string;
  estimateFiles: string[];
  onUploadEstimate: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="bg-white rounded-2xl border border-graphite-200 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="px-4 py-3.5 border-b border-graphite-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-navy-950">
              Загруженные сметы — {disciplineCode}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-graphite-500 hover:bg-graphite-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 text-xs">
          {estimateFiles.length === 0 ? (
            <p className="text-center text-graphite-500 py-4">
              В этот раздел ещё не загружено ни одной сметы.
            </p>
          ) : (
            <div className="space-y-1.5">
              {estimateFiles.map((fname, idx) => (
                <div
                  key={`${fname}-${idx}`}
                  className="px-3 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50/50 flex items-center gap-2"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span className="font-semibold text-navy-950 truncate">
                    {fname}
                  </span>
                </div>
              ))}
            </div>
          )}

          <p className="text-[11px] text-graphite-500">
            При повторной загрузке файла с таким же именем смета обновится без
            создания дубликатов.
          </p>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-graphite-200 text-graphite-700 font-semibold"
            >
              Закрыть
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onUploadEstimate();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Загрузить смету</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
