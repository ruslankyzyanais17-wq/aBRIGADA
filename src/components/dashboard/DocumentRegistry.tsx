"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  FilePenLine,
  FilePlus2,
  FileText,
  Filter,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  ConstructionDocument,
  DocumentStatus,
  DocumentTemplateId,
} from "@/types/document";
import { DOCUMENT_TEMPLATES, TEMPLATE_LIST } from "@/data/templates";
import {
  deleteDocument,
  getDocuments,
  resetDemoDocuments,
} from "@/lib/storage";
import {
  computeSignedCount,
  formatRuDate,
  STATUS_META,
} from "@/lib/utils";

export function DocumentRegistry() {
  const [documents, setDocuments] = useState<ConstructionDocument[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<DocumentStatus | "all">(
    "all"
  );
  const [typeFilter, setTypeFilter] = useState<DocumentTemplateId | "all">(
    "all"
  );

  useEffect(() => {
    setDocuments(getDocuments());
    setLoaded(true);
  }, []);

  const stats = useMemo(() => {
    return {
      total: documents.length,
      draft: documents.filter((d) => d.status === "draft").length,
      review: documents.filter((d) => d.status === "review").length,
      signed: documents.filter((d) => d.status === "signed").length,
    };
  }, [documents]);

  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((doc) => {
      if (statusFilter !== "all" && doc.status !== statusFilter) return false;
      if (typeFilter !== "all" && doc.templateId !== typeFilter) return false;
      if (!q) return true;
      return (
        doc.workName.toLowerCase().includes(q) ||
        doc.number.toLowerCase().includes(q) ||
        doc.objectName.toLowerCase().includes(q)
      );
    });
  }, [documents, searchQuery, statusFilter, typeFilter]);

  const handleDelete = (id: string, number: string) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Удалить документ ${number} из реестра?`)
    ) {
      return;
    }
    setDocuments(deleteDocument(id));
  };

  const handleResetDemo = () => {
    setDocuments(resetDemoDocuments());
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-950">
            Реестр исполнительной документации
          </h1>
          <p className="text-sm text-graphite-600 mt-1">
            Учет, AI-генерация и подписание актов строительного контроля по
            нормам Республики Казахстан
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/templates"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-graphite-300 bg-white text-sm font-medium text-graphite-800 hover:bg-graphite-50 transition-colors"
          >
            <FileText className="w-4 h-4 text-navy-800" />
            <span>Шаблоны РК</span>
          </Link>
          <Link
            href="/constructor?template=aosr"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-navy-900 text-white text-sm font-medium hover:bg-navy-800 transition-colors shadow-sm"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>Создать документ</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-graphite-200 p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-graphite-500">
              Всего документов
            </p>
            <p className="text-2xl font-bold text-navy-950 mt-1">
              {stats.total}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-navy-50 text-navy-800 flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-graphite-200 p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-graphite-500">
              Черновики
            </p>
            <p className="text-2xl font-bold text-graphite-800 mt-1">
              {stats.draft}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
            <FilePenLine className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-graphite-200 p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-graphite-500">
              На согласовании
            </p>
            <p className="text-2xl font-bold text-amber-700 mt-1">
              {stats.review}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-graphite-200 p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-graphite-500">
              Подписано
            </p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">
              {stats.signed}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Quick AI Banner */}
      <div className="rounded-xl bg-gradient-to-r from-navy-950 via-navy-900 to-navy-800 text-white p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-sky-300" />
          </div>
          <div>
            <h2 className="text-sm font-semibold">
              AI-ассистент инженера ПТО по нормативам РК
            </h2>
            <p className="text-xs text-navy-200 mt-1 max-w-2xl">
              Введите только наименование выполненных работ — система
              сформирует описание, материалы с сертификатами, ссылки на СН РК /
              СП РК / ГОСТ и разрешение на последующие работы прямо в бланке A4.
            </p>
          </div>
        </div>
        <Link
          href="/constructor?template=aosr"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-navy-950 text-xs font-semibold hover:bg-navy-50 transition-colors shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5 text-navy-800" />
          <span>Создать АОСР с AI</span>
        </Link>
      </div>

      {/* Filter Toolbar + Table Card */}
      <div className="bg-white rounded-xl border border-graphite-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-graphite-200 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-graphite-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск по наименованию работ, номеру или объекту..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-graphite-300 bg-white text-graphite-900 placeholder:text-graphite-400 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
            />
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-graphite-500">
              <Filter className="w-3.5 h-3.5" />
              <span>Фильтры:</span>
            </div>

            <select
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as DocumentTemplateId | "all")
              }
              aria-label="Фильтр по типу документа"
              className="px-3 py-2 text-xs font-medium rounded-lg border border-graphite-300 bg-white text-graphite-800 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
            >
              <option value="all">Все типы документов</option>
              {TEMPLATE_LIST.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.shortTitle} — {tpl.title}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as DocumentStatus | "all")
              }
              aria-label="Фильтр по статусу"
              className="px-3 py-2 text-xs font-medium rounded-lg border border-graphite-300 bg-white text-graphite-800 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
            >
              <option value="all">Все статусы</option>
              <option value="draft">Черновик</option>
              <option value="review">На согласовании</option>
              <option value="signed">Подписан</option>
            </select>

            <button
              type="button"
              onClick={handleResetDemo}
              title="Восстановить демо-реестр"
              className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg border border-graphite-200 text-graphite-600 hover:bg-graphite-100 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Демо-данные</span>
            </button>
          </div>
        </div>

        {/* Registry Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-graphite-50 border-b border-graphite-200 text-[11px] font-semibold uppercase tracking-wider text-graphite-500">
                <th className="py-3 px-4 whitespace-nowrap">Номер</th>
                <th className="py-3 px-4 whitespace-nowrap">Тип документа</th>
                <th className="py-3 px-4">Наименование работ</th>
                <th className="py-3 px-4">Объект</th>
                <th className="py-3 px-4 whitespace-nowrap">Дата</th>
                <th className="py-3 px-4 whitespace-nowrap">Статус</th>
                <th className="py-3 px-4 whitespace-nowrap text-right">
                  Действия
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-graphite-200 text-sm">
              {!loaded ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 text-center text-sm text-graphite-500"
                  >
                    Загрузка реестра документов...
                  </td>
                </tr>
              ) : filteredDocuments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <p className="text-sm font-medium text-graphite-700">
                      Документы не найдены
                    </p>
                    <p className="text-xs text-graphite-500 mt-1">
                      Измените параметры поиска или создайте новый акт в
                      конструкторе.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredDocuments.map((doc) => {
                  const template = DOCUMENT_TEMPLATES[doc.templateId];
                  const statusMeta = STATUS_META[doc.status];
                  const signedCount = computeSignedCount(doc);

                  return (
                    <tr
                      key={doc.id}
                      className="hover:bg-navy-50/40 transition-colors group"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Link
                          href={`/documents/${doc.id}`}
                          className="font-semibold text-navy-900 hover:underline"
                        >
                          {doc.number}
                        </Link>
                        <div className="text-[11px] text-graphite-500 mt-0.5">
                          Подписей: {signedCount}/4
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-navy-50 text-navy-800 border border-navy-200/70">
                          {template?.shortTitle ?? doc.templateId}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <Link
                          href={`/documents/${doc.id}`}
                          className="font-medium text-graphite-900 hover:text-navy-800 line-clamp-2"
                        >
                          {doc.workName || "Без наименования работ"}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4 max-w-[240px]">
                        <div className="text-graphite-700 line-clamp-2 text-xs">
                          {doc.objectName}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-graphite-600">
                        {formatRuDate(doc.date)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${statusMeta.badgeClass}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`}
                          />
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/documents/${doc.id}`}
                            className="px-2.5 py-1.5 rounded-md text-xs font-medium text-navy-800 bg-navy-50 hover:bg-navy-100 transition-colors"
                          >
                            Открыть
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(doc.id, doc.number)}
                            className="p-1.5 rounded-md text-graphite-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                            title="Удалить документ"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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
  );
}
