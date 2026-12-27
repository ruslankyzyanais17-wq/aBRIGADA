"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Building2,
  Check,
  CheckCircle2,
  Crown,
  FolderPlus,
  LogOut,
  Plus,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { PTO_ROLE_LABELS, PtoUserRole } from "@/lib/pto/types";
import {
  SAAS_PLANS,
  SaasCompanyAccount,
  SubscriptionPlan,
} from "@/lib/pto/companyStore";

interface CompanyProfileBillingTabProps {
  company: SaasCompanyAccount;
  activeRole: PtoUserRole;
  onChangeRole: (role: PtoUserRole) => void;
  onUpdateCompanyInfo: (patch: {
    companyName?: string;
    bin?: string;
    address?: string;
    directorName?: string;
    contact?: string;
  }) => void;
  onChangePlan: (plan: SubscriptionPlan) => void;
  onInviteMember: (input: {
    fullName: string;
    contact: string;
    role: PtoUserRole;
  }) => void;
  onRemoveMember: (memberId: string) => void;
  onSelectProject: (projectId: string) => void;
  onCreateEmptyProject: (name: string, address: string) => void;
  onLoadDemoProject: () => void;
  onLogoutToLanding: () => void;
}

export function CompanyProfileBillingTab({
  company,
  activeRole,
  onChangeRole,
  onUpdateCompanyInfo,
  onChangePlan,
  onInviteMember,
  onRemoveMember,
  onSelectProject,
  onCreateEmptyProject,
  onLoadDemoProject,
  onLogoutToLanding,
}: CompanyProfileBillingTabProps) {
  const planSpec = SAAS_PLANS[company.plan];
  const projectsLimitReached = company.projects.length >= planSpec.maxProjects;
  const usersLimitReached = company.members.length >= planSpec.maxUsers;

  // New project form
  const [newProjName, setNewProjName] = useState("");
  const [newProjAddress, setNewProjAddress] = useState("");

  // Invite employee form
  const [empName, setEmpName] = useState("");
  const [empContact, setEmpContact] = useState("");
  const [empRole, setEmpRole] = useState<PtoUserRole>("PTO");

  const handleAddProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (projectsLimitReached || !newProjName.trim()) return;
    onCreateEmptyProject(newProjName.trim(), newProjAddress.trim());
    setNewProjName("");
    setNewProjAddress("");
  };

  const handleAddEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (usersLimitReached || !empName.trim() || !empContact.trim()) return;
    onInviteMember({
      fullName: empName.trim(),
      contact: empContact.trim(),
      role: empRole,
    });
    setEmpName("");
    setEmpContact("");
  };

  return (
    <div className="space-y-5">
      {/* Top Company Identity Banner */}
      <div className="bg-white rounded-2xl border border-graphite-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-navy-900 text-white text-[10.5px] font-bold">
              Тариф «{planSpec.name}» •{" "}
              {planSpec.priceKzt.toLocaleString("ru-RU")} ₸/мес
            </span>
            <span className="text-[11px] font-mono text-graphite-500">
              ID: {company.companyId}
            </span>
            {company.isDemo && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10.5px] font-bold">
                Демо-режим
              </span>
            )}
          </div>
          <h2 className="text-lg font-extrabold text-navy-950">
            {company.companyName}
          </h2>
          <p className="text-xs text-graphite-600">
            БИН: <span className="font-mono font-semibold">{company.bin}</span>{" "}
            • Директор: {company.directorName} • Продление: {company.renewsAt}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/register"
            className="px-3.5 py-2 rounded-xl border border-navy-200 bg-navy-50 text-navy-900 hover:bg-navy-100 text-xs font-bold transition-colors"
          >
            Создать другую компанию
          </Link>
          <button
            type="button"
            onClick={onLogoutToLanding}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-graphite-200 text-graphite-700 hover:bg-graphite-100 text-xs font-semibold transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>На главную</span>
          </button>
        </div>
      </div>

      {/* 1. COMPANY REQUISITES + PROJECTS MANAGEMENT */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Company Requisites */}
        <div className="bg-white rounded-2xl border border-graphite-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-navy-950 border-b border-graphite-100 pb-2.5">
            <Building2 className="w-4 h-4 text-navy-800" />
            <span>Реквизиты компании (автоподстановка в объекты)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                Наименование компании
              </label>
              <input
                type="text"
                value={company.companyName}
                onChange={(e) =>
                  onUpdateCompanyInfo({ companyName: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-graphite-300"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                БИН (12 цифр)
              </label>
              <input
                type="text"
                maxLength={12}
                value={company.bin}
                onChange={(e) =>
                  onUpdateCompanyInfo({ bin: e.target.value.replace(/\D/g, "") })
                }
                className="w-full px-3 py-2 rounded-lg border border-graphite-300 font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                ФИО директора
              </label>
              <input
                type="text"
                value={company.directorName}
                onChange={(e) =>
                  onUpdateCompanyInfo({ directorName: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-graphite-300"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                Юридический адрес
              </label>
              <input
                type="text"
                value={company.address}
                onChange={(e) =>
                  onUpdateCompanyInfo({ address: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-graphite-300"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                Контакт (Email / Телефон)
              </label>
              <input
                type="text"
                value={company.contact}
                onChange={(e) =>
                  onUpdateCompanyInfo({ contact: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-graphite-300"
              />
            </div>
          </div>
        </div>

        {/* Company Projects (Objects) */}
        <div className="bg-white rounded-2xl border border-graphite-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-graphite-100 pb-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-navy-950">
              <FolderPlus className="w-4 h-4 text-sky-700" />
              <span>
                Строительные объекты ({company.projects.length} /{" "}
                {Number.isFinite(planSpec.maxProjects)
                  ? planSpec.maxProjects
                  : "∞"}
                )
              </span>
            </div>
            <button
              type="button"
              onClick={onLoadDemoProject}
              disabled={projectsLimitReached}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 text-sky-900 hover:bg-sky-100 border border-sky-200 text-[11px] font-bold disabled:opacity-45"
            >
              <Sparkles className="w-3 h-3" />
              <span>+ Демо-объект (АС, ОВ, ВК)</span>
            </button>
          </div>

          <div className="space-y-2 max-h-[190px] overflow-y-auto">
            {company.projects.map((p) => {
              const active = p.id === company.activeProjectId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectProject(p.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                    active
                      ? "bg-navy-50 border-navy-900 ring-1 ring-navy-900"
                      : "bg-white border-graphite-200 hover:border-navy-300"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-navy-950 truncate">
                      {p.state.project.name}
                    </div>
                    <div className="text-[11px] text-graphite-500 truncate">
                      {p.state.project.address} • Разделов:{" "}
                      {p.state.disciplines.length}
                    </div>
                  </div>
                  {active && (
                    <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-navy-900 text-white text-[10px] font-bold">
                      <CheckCircle2 className="w-3 h-3" />
                      Активный
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {projectsLimitReached ? (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-center justify-between gap-2">
              <span>
                Лимит тарифа «Старт» (2 объекта) достигнут. Перейдите на
                «Бизнес» для безлимита.
              </span>
              <button
                type="button"
                onClick={() => onChangePlan("BUSINESS")}
                className="shrink-0 px-3 py-1.5 rounded-lg bg-navy-900 text-white text-[11px] font-bold"
              >
                На «Бизнес»
              </button>
            </div>
          ) : (
            <form onSubmit={handleAddProject} className="space-y-2 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <input
                  type="text"
                  value={newProjName}
                  onChange={(e) => setNewProjName(e.target.value)}
                  placeholder="Название нового объекта..."
                  className="px-3 py-2 rounded-lg border border-graphite-300"
                />
                <input
                  type="text"
                  value={newProjAddress}
                  onChange={(e) => setNewProjAddress(e.target.value)}
                  placeholder="Город / адрес стройки"
                  className="px-3 py-2 rounded-lg border border-graphite-300"
                />
              </div>
              <button
                type="submit"
                disabled={!newProjName.trim()}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold disabled:opacity-45"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Создать новый пустой объект</span>
              </button>
            </form>
          )}
        </div>
      </div>

      {/* 2. TEAM & RBAC ROLES */}
      <div className="bg-white rounded-2xl border border-graphite-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-graphite-100 pb-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-navy-950">
            <Users className="w-4 h-4 text-navy-800" />
            <span>
              Сотрудники и роли RBAC ({company.members.length} /{" "}
              {Number.isFinite(planSpec.maxUsers) ? planSpec.maxUsers : "∞"})
            </span>
          </div>
          <span className="text-[11px] text-graphite-500">
            Нажмите на роль сотрудника, чтобы протестировать интерфейс от его
            лица
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {company.members.map((m) => {
            const roleMeta = PTO_ROLE_LABELS[m.role];
            const isCurrentRole = activeRole === m.role;
            return (
              <div
                key={m.id}
                className={`p-3 rounded-xl border flex items-start justify-between gap-2 ${
                  isCurrentRole
                    ? "bg-sky-50/50 border-sky-300"
                    : "bg-graphite-50/50 border-graphite-200"
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-bold text-navy-950 truncate">
                    {m.fullName}
                  </div>
                  <div className="text-[11px] text-graphite-500 truncate">
                    {m.contact}
                  </div>
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => onChangeRole(m.role)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${roleMeta.color}`}
                      title="Переключить активную роль для проверки RBAC"
                    >
                      {roleMeta.label}
                    </button>
                    {m.isOwner && (
                      <span className="text-[10px] font-semibold text-graphite-500">
                        Владелец
                      </span>
                    )}
                  </div>
                </div>
                {!m.isOwner && (
                  <button
                    type="button"
                    onClick={() => onRemoveMember(m.id)}
                    className="p-1 text-graphite-400 hover:text-red-600 shrink-0"
                    title="Удалить сотрудника"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {usersLimitReached ? (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <span>
              Лимит тарифа «Старт» (5 пользователей) достигнут. Для подключения
              прорабов, снабженцев и подрядчиков перейдите на «Бизнес».
            </span>
            <button
              type="button"
              onClick={() => onChangePlan("BUSINESS")}
              className="px-3 py-1.5 rounded-lg bg-navy-900 text-white text-[11px] font-bold"
            >
              Перейти на «Бизнес»
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleAddEmployee}
            className="flex flex-wrap items-center gap-2 text-xs pt-1"
          >
            <input
              type="text"
              value={empName}
              onChange={(e) => setEmpName(e.target.value)}
              placeholder="ФИО сотрудника"
              className="flex-1 min-w-[160px] px-3 py-2 rounded-lg border border-graphite-300"
            />
            <input
              type="text"
              value={empContact}
              onChange={(e) => setEmpContact(e.target.value)}
              placeholder="Email или телефон (+7 701...)"
              className="flex-1 min-w-[160px] px-3 py-2 rounded-lg border border-graphite-300"
            />
            <select
              value={empRole}
              onChange={(e) => setEmpRole(e.target.value as PtoUserRole)}
              className="px-3 py-2 rounded-lg border border-graphite-300 bg-white"
            >
              {(Object.keys(PTO_ROLE_LABELS) as PtoUserRole[]).map((r) => (
                <option key={r} value={r}>
                  {PTO_ROLE_LABELS[r].label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={!empName.trim() || !empContact.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-semibold disabled:opacity-45"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Пригласить</span>
            </button>
          </form>
        )}
      </div>

      {/* 3. BILLING & SUBSCRIPTION PLANS */}
      <div className="bg-white rounded-2xl border border-graphite-200 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-graphite-100 pb-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-navy-950">
            <Crown className="w-4 h-4 text-amber-600" />
            <span>Биллинг и смена тарифа компании</span>
          </div>
          <span className="text-[11px] text-graphite-500">
            Следующее списание: {company.renewsAt}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(["START", "BUSINESS"] as SubscriptionPlan[]).map((planId) => {
            const spec = SAAS_PLANS[planId];
            const isCurrent = company.plan === planId;
            return (
              <div
                key={planId}
                className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                  isCurrent
                    ? "border-navy-900 bg-navy-50/40 ring-1 ring-navy-900"
                    : "border-graphite-200 bg-white"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-extrabold text-navy-950">
                      Тариф «{spec.name}»
                    </h3>
                    {isCurrent && (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                        Текущий тариф
                      </span>
                    )}
                  </div>
                  <div className="text-2xl font-black font-mono text-navy-950">
                    {spec.priceKzt.toLocaleString("ru-RU")} ₸{" "}
                    <span className="text-xs font-normal text-graphite-500">
                      / мес
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-graphite-700">
                    {spec.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => onChangePlan(planId)}
                  className={`mt-5 w-full py-2.5 rounded-xl text-xs font-bold transition-colors ${
                    isCurrent
                      ? "bg-graphite-100 text-graphite-500 cursor-default"
                      : "bg-navy-900 hover:bg-navy-800 text-white"
                  }`}
                >
                  {isCurrent
                    ? "Активен сейчас"
                    : `Переключиться на «${spec.name}»`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
