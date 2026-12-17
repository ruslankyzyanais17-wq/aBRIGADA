"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  Building2,
  CheckCircle2,
  Clock,
  Database,
  ExternalLink,
  FileCheck2,
  FilePlus2,
  FileText,
  FolderKanban,
  History,
  LogIn,
  LogOut,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  UserCheck,
  UserCircle2,
  Users,
  X,
} from "lucide-react";
import {
  ActivityLogRecord,
  ConstructionDocument,
  ConstructionProjectRecord,
  DocumentStatus,
  MaterialCertificateRecord,
  SignatoryRecord,
  SignatoryRole,
} from "@/types/document";
import { useAuth } from "@/lib/auth/AuthContext";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  PROFILE_TRANSLATIONS,
  SIGNATORY_ROLE_LABELS,
  SIGNATORY_ROLE_ORDER,
} from "@/lib/i18n/profileTranslations";
import {
  formatLocalizedDate,
  getLocalizedTemplate,
} from "@/lib/i18n/translations";
import {
  computeSignedCount,
  getDocumentDisplayName,
  STATUS_META,
} from "@/lib/utils";

type ProfileTab = "docs" | "signatories" | "projects" | "certs" | "account";

const ROLE_BADGE_COLORS: Record<SignatoryRole, string> = {
  gip: "bg-purple-50 text-purple-800 border-purple-200",
  authorSupervision: "bg-indigo-50 text-indigo-800 border-indigo-200",
  techSupervision: "bg-amber-50 text-amber-800 border-amber-200",
  customer: "bg-sky-50 text-sky-800 border-sky-200",
  contractor: "bg-navy-50 text-navy-900 border-navy-200",
  subcontractor: "bg-slate-100 text-slate-700 border-slate-200",
  siteManager: "bg-emerald-50 text-emerald-800 border-emerald-200",
  ptoEngineer: "bg-teal-50 text-teal-800 border-teal-200",
  geodesist: "bg-cyan-50 text-cyan-800 border-cyan-200",
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function ProfileHub() {
  const router = useRouter();
  const { user, loading: authLoading, logout, updateProfile } = useAuth();
  const { language, t } = useLanguage();
  const pt = PROFILE_TRANSLATIONS[language].profile;
  const roleLabels = SIGNATORY_ROLE_LABELS[language];

  const [activeTab, setActiveTab] = useState<ProfileTab>("docs");
  const [dataLoading, setDataLoading] = useState(false);

  // DB State
  const [documents, setDocuments] = useState<ConstructionDocument[]>([]);
  const [signatories, setSignatories] = useState<SignatoryRecord[]>([]);
  const [projects, setProjects] = useState<ConstructionProjectRecord[]>([]);
  const [certificates, setCertificates] = useState<MaterialCertificateRecord[]>(
    []
  );
  const [logs, setLogs] = useState<ActivityLogRecord[]>([]);

  // Filters
  const [docSearch, setDocSearch] = useState("");
  const [docStatusFilter, setDocStatusFilter] = useState<
    DocumentStatus | "all"
  >("all");
  const [roleFilter, setRoleFilter] = useState<SignatoryRole | "all">("all");

  // Signatory Form State
  const [showSignatoryForm, setShowSignatoryForm] = useState(false);
  const [editingSignatoryId, setEditingSignatoryId] = useState<string | null>(
    null
  );
  const [sigForm, setSigForm] = useState({
    role: "gip" as SignatoryRole,
    fullName: "",
    position: "",
    organization: "",
    bin: "",
    attestationNumber: "",
    orderInfo: "",
    phone: "",
    email: "",
    isDefault: false,
  });

  // Project Form State
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [projForm, setProjForm] = useState({
    name: "",
    address: "",
    city: "г. Астана",
    cadastralNumber: "",
    permitNumber: "",
    customerOrg: "",
    contractorOrg: "",
    status: "active" as "active" | "completed" | "paused",
  });

  // Certificate Form State
  const [showCertForm, setShowCertForm] = useState(false);
  const [certForm, setCertForm] = useState({
    materialName: "",
    standardCode: "",
    certificateNumber: "",
    supplier: "",
    validUntil: "",
  });

  // Account Form State
  const [accForm, setAccForm] = useState({
    fullName: "",
    position: "",
    organization: "",
    bin: "",
    phone: "",
    city: "",
  });
  const [accSaved, setAccSaved] = useState(false);

  const loadAllData = useCallback(async () => {
    if (!user) return;
    setDataLoading(true);
    try {
      const [docsRes, sigsRes, projsRes, certsRes, logsRes] = await Promise.all([
        fetch("/api/documents", { cache: "no-store" }),
        fetch("/api/signatories", { cache: "no-store" }),
        fetch("/api/projects", { cache: "no-store" }),
        fetch("/api/certificates", { cache: "no-store" }),
        fetch("/api/activity", { cache: "no-store" }),
      ]);

      if (docsRes.ok) {
        const d = (await docsRes.json()) as {
          documents: ConstructionDocument[];
        };
        setDocuments(d.documents ?? []);
      }
      if (sigsRes.ok) {
        const s = (await sigsRes.json()) as { signatories: SignatoryRecord[] };
        setSignatories(s.signatories ?? []);
      }
      if (projsRes.ok) {
        const p = (await projsRes.json()) as {
          projects: ConstructionProjectRecord[];
        };
        setProjects(p.projects ?? []);
      }
      if (certsRes.ok) {
        const c = (await certsRes.json()) as {
          certificates: MaterialCertificateRecord[];
        };
        setCertificates(c.certificates ?? []);
      }
      if (logsRes.ok) {
        const l = (await logsRes.json()) as { logs: ActivityLogRecord[] };
        setLogs(l.logs ?? []);
      }
    } finally {
      setDataLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      setAccForm({
        fullName: user.fullName,
        position: user.position,
        organization: user.organization,
        bin: user.bin,
        phone: user.phone,
        city: user.city,
      });
      void loadAllData();
    }
  }, [user, loadAllData]);

  const filteredDocs = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    return documents.filter((d) => {
      if (docStatusFilter !== "all" && d.status !== docStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        getDocumentDisplayName(d).toLowerCase().includes(q) ||
        d.number.toLowerCase().includes(q) ||
        d.objectName.toLowerCase().includes(q) ||
        d.workName.toLowerCase().includes(q)
      );
    });
  }, [documents, docSearch, docStatusFilter]);

  const filteredSignatories = useMemo(() => {
    if (roleFilter === "all") return signatories;
    return signatories.filter((s) => s.role === roleFilter);
  }, [signatories, roleFilter]);

  const signedDocsCount = useMemo(
    () => documents.filter((d) => d.status === "signed").length,
    [documents]
  );

  /* ==========================================================================
   * Handlers
   * ======================================================================== */

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  const handleDeleteDoc = async (id: string) => {
    const res = await fetch(`/api/documents/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = (await res.json()) as { documents: ConstructionDocument[] };
      setDocuments(data.documents ?? []);
      void refreshLogs();
    }
  };

  const refreshLogs = async () => {
    const res = await fetch("/api/activity", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { logs: ActivityLogRecord[] };
      setLogs(data.logs ?? []);
    }
  };

  const openNewSignatoryForm = () => {
    setEditingSignatoryId(null);
    setSigForm({
      role: "gip",
      fullName: "",
      position: "",
      organization: "",
      bin: "",
      attestationNumber: "",
      orderInfo: "",
      phone: "",
      email: "",
      isDefault: false,
    });
    setShowSignatoryForm(true);
  };

  const openEditSignatoryForm = (sig: SignatoryRecord) => {
    setEditingSignatoryId(sig.id);
    setSigForm({
      role: sig.role,
      fullName: sig.fullName,
      position: sig.position,
      organization: sig.organization,
      bin: sig.bin,
      attestationNumber: sig.attestationNumber,
      orderInfo: sig.orderInfo,
      phone: sig.phone,
      email: sig.email,
      isDefault: sig.isDefault,
    });
    setShowSignatoryForm(true);
  };

  const handleSaveSignatory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sigForm.fullName.trim()) return;

    const url = editingSignatoryId
      ? `/api/signatories/${encodeURIComponent(editingSignatoryId)}`
      : "/api/signatories";
    const method = editingSignatoryId ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sigForm),
    });

    if (res.ok) {
      const data = (await res.json()) as { signatories: SignatoryRecord[] };
      setSignatories(data.signatories ?? []);
      setShowSignatoryForm(false);
      setEditingSignatoryId(null);
      void refreshLogs();
    }
  };

  const handleDeleteSignatory = async (id: string) => {
    const res = await fetch(`/api/signatories/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = (await res.json()) as { signatories: SignatoryRecord[] };
      setSignatories(data.signatories ?? []);
      void refreshLogs();
    }
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projForm.name.trim()) return;
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(projForm),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        projects: ConstructionProjectRecord[];
      };
      setProjects(data.projects ?? []);
      setShowProjectForm(false);
      setProjForm({
        name: "",
        address: "",
        city: "г. Астана",
        cadastralNumber: "",
        permitNumber: "",
        customerOrg: "",
        contractorOrg: "",
        status: "active",
      });
      void refreshLogs();
    }
  };

  const handleDeleteProject = async (id: string) => {
    const res = await fetch(`/api/projects/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = (await res.json()) as {
        projects: ConstructionProjectRecord[];
      };
      setProjects(data.projects ?? []);
      void refreshLogs();
    }
  };

  const handleSaveCert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certForm.materialName.trim()) return;
    const res = await fetch("/api/certificates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(certForm),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        certificates: MaterialCertificateRecord[];
      };
      setCertificates(data.certificates ?? []);
      setShowCertForm(false);
      setCertForm({
        materialName: "",
        standardCode: "",
        certificateNumber: "",
        supplier: "",
        validUntil: "",
      });
      void refreshLogs();
    }
  };

  const handleDeleteCert = async (id: string) => {
    const res = await fetch(`/api/certificates/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = (await res.json()) as {
        certificates: MaterialCertificateRecord[];
      };
      setCertificates(data.certificates ?? []);
    }
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccSaved(false);
    const res = await updateProfile(accForm);
    if (!res.error) {
      setAccSaved(true);
      void refreshLogs();
      window.setTimeout(() => setAccSaved(false), 3000);
    }
  };

  /* ==========================================================================
   * Guest State
   * ======================================================================== */

  if (authLoading) {
    return (
      <div className="py-20 text-center text-sm text-graphite-500">
        {t.fileManager.loading}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto py-12">
        <div className="bg-white rounded-2xl border border-graphite-200 p-8 text-center shadow-sm space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-navy-900 text-white flex items-center justify-center mx-auto shadow-sm">
            <Database className="w-7 h-7 text-sky-300" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-navy-950">
              {pt.guestTitle}
            </h1>
            <p className="text-sm text-graphite-600 leading-relaxed max-w-lg mx-auto">
              {pt.guestSubtitle}
            </p>
          </div>
          <div className="pt-2">
            <Link
              href="/auth"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 transition-colors shadow-sm"
            >
              <LogIn className="w-4 h-4" />
              <span>{pt.guestCta}</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  /* ==========================================================================
   * Logged-in User Profile Hub
   * ======================================================================== */

  return (
    <div className="space-y-6">
      {/* Top Hero Profile Card */}
      <div className="rounded-2xl bg-gradient-to-r from-navy-950 via-navy-900 to-navy-800 text-white p-5 sm:p-6 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/20 text-white text-lg font-bold flex items-center justify-center shrink-0">
              {getInitials(user.fullName)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight truncate">
                  {user.fullName}
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-400/30 text-[11px] font-semibold text-emerald-200">
                  <Database className="w-3 h-3" />
                  SQLite DB
                </span>
              </div>
              <div className="text-xs text-navy-100 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                {user.position && <span>{user.position}</span>}
                {user.organization && (
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-sky-300" />
                    {user.organization}
                  </span>
                )}
                {user.bin && <span className="font-mono">БИН: {user.bin}</span>}
                <span className="text-navy-200">{user.email}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors"
            >
              <FolderKanban className="w-3.5 h-3.5" />
              <span>{pt.goToDrive}</span>
            </Link>
            <Link
              href="/editor?template=aosr"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-400 hover:bg-sky-300 text-xs font-bold text-navy-950 transition-colors"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>{pt.newActBtn}</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/20 hover:bg-white/10 text-xs font-semibold text-navy-100 hover:text-white transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{pt.logoutBtn}</span>
            </button>
          </div>
        </div>

        {/* Clickable KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mt-5 pt-5 border-t border-white/15">
          {[
            {
              tab: "docs" as ProfileTab,
              label: pt.statDocs,
              value: documents.length,
              icon: FileText,
            },
            {
              tab: "docs" as ProfileTab,
              label: pt.statSigned,
              value: signedDocsCount,
              icon: CheckCircle2,
            },
            {
              tab: "signatories" as ProfileTab,
              label: pt.statSignatories,
              value: signatories.length,
              icon: Users,
            },
            {
              tab: "projects" as ProfileTab,
              label: pt.statProjects,
              value: projects.length,
              icon: Building2,
            },
            {
              tab: "certs" as ProfileTab,
              label: pt.statCerts,
              value: certificates.length,
              icon: Award,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.label}
                type="button"
                onClick={() => setActiveTab(card.tab)}
                className="text-left rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 px-3.5 py-2.5 transition-colors"
              >
                <div className="flex items-center justify-between text-navy-200 text-[11px] font-medium">
                  <span>{card.label}</span>
                  <Icon className="w-3.5 h-3.5 text-sky-300" />
                </div>
                <div className="text-xl font-bold mt-1">{card.value}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <div className="bg-white rounded-xl border border-graphite-200 p-1.5 shadow-sm flex flex-wrap gap-1">
        {[
          { id: "docs" as ProfileTab, label: pt.tabDocs, icon: FileCheck2, count: documents.length },
          { id: "signatories" as ProfileTab, label: pt.tabSignatories, icon: Users, count: signatories.length },
          { id: "projects" as ProfileTab, label: pt.tabProjects, icon: Building2, count: projects.length },
          { id: "certs" as ProfileTab, label: pt.tabCerts, icon: Award, count: certificates.length },
          { id: "account" as ProfileTab, label: pt.tabAccount, icon: UserCircle2, count: null },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                active
                  ? "bg-navy-900 text-white shadow-sm"
                  : "text-graphite-600 hover:text-navy-950 hover:bg-graphite-100"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
              {tab.count !== null && (
                <span
                  className={`text-[10.5px] px-1.5 py-0.5 rounded-full font-bold ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-graphite-100 text-graphite-600"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ====================================================================
       * TAB 1: MY SAVED DOCUMENTS
       * ================================================================== */}
      {activeTab === "docs" && (
        <div className="bg-white rounded-xl border border-graphite-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-graphite-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-graphite-50/50">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-graphite-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={docSearch}
                onChange={(e) => setDocSearch(e.target.value)}
                placeholder={pt.docsSearchPlaceholder}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-graphite-300 bg-white focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={docStatusFilter}
                onChange={(e) =>
                  setDocStatusFilter(e.target.value as DocumentStatus | "all")
                }
                className="px-3 py-2 text-xs font-medium rounded-lg border border-graphite-300 bg-white"
              >
                <option value="all">{t.fileManager.allStatuses}</option>
                <option value="draft">{t.status.draft}</option>
                <option value="review">{t.status.review}</option>
                <option value="signed">{t.status.signed}</option>
              </select>

              <Link
                href="/editor?template=aosr"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>{pt.newActBtn}</span>
              </Link>
            </div>
          </div>

          {dataLoading ? (
            <div className="py-12 text-center text-xs text-graphite-500">
              {t.fileManager.loadingStorage}
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="py-14 text-center px-4">
              <FileText className="w-10 h-10 text-graphite-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-graphite-700">
                {pt.docsEmpty}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-graphite-200">
              {filteredDocs.map((doc) => {
                const tpl = getLocalizedTemplate(doc.templateId, language);
                const statusMeta = STATUS_META[doc.status];
                const signedCount = computeSignedCount(doc);
                return (
                  <div
                    key={doc.id}
                    className="p-4 hover:bg-navy-50/30 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-navy-50 text-navy-800 flex items-center justify-center shrink-0 mt-0.5">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/documents/${doc.id}`}
                            className="text-sm font-bold text-navy-950 hover:text-navy-700 hover:underline truncate"
                          >
                            {getDocumentDisplayName(doc)}
                          </Link>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-navy-50 text-navy-800 border border-navy-200/70">
                            {tpl.shortTitle}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${statusMeta.badgeClass}`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`}
                            />
                            {t.status[doc.status]}
                          </span>
                        </div>
                        <div className="text-xs text-graphite-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                          <span className="font-mono font-semibold text-graphite-700">
                            {doc.number}
                          </span>
                          <span>{doc.objectName}</span>
                          <span>{formatLocalizedDate(doc.date, language)}</span>
                          <span>
                            {signedCount}/4 {t.fileManager.signedShort}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        href={`/documents/${doc.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{pt.openA4}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDeleteDoc(doc.id)}
                        className="p-2 rounded-lg border border-graphite-200 text-graphite-500 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors"
                        title={t.fileManager.menuDeleteDoc}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
       * TAB 2: PARTICIPANTS & SIGNATORIES (ГИП, Авторский/Технадзор и др.)
       * ================================================================== */}
      {activeTab === "signatories" && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-graphite-200 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-navy-950">
                {pt.signatoriesTitle}
              </h2>
              <p className="text-xs text-graphite-600 mt-0.5">
                {pt.signatoriesSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={openNewSignatoryForm}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 shrink-0 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>{pt.addSignatoryBtn}</span>
            </button>
          </div>

          {/* Add / Edit Signatory Form */}
          {showSignatoryForm && (
            <form
              onSubmit={handleSaveSignatory}
              className="bg-white rounded-xl border-2 border-navy-800/30 p-5 shadow-md space-y-4"
            >
              <div className="flex items-center justify-between pb-2 border-b border-graphite-100">
                <h3 className="text-sm font-bold text-navy-950">
                  {editingSignatoryId
                    ? pt.editSignatoryTitle
                    : pt.newSignatoryTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowSignatoryForm(false)}
                  className="p-1 rounded-lg text-graphite-400 hover:text-graphite-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.roleLabel} *
                  </label>
                  <select
                    value={sigForm.role}
                    onChange={(e) =>
                      setSigForm((f) => ({
                        ...f,
                        role: e.target.value as SignatoryRole,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 bg-white focus:outline-none focus:ring-2 focus:ring-navy-800/20"
                  >
                    {SIGNATORY_ROLE_ORDER.map((r) => (
                      <option key={r} value={r}>
                        {roleLabels[r]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.fullNameLabel} *
                  </label>
                  <input
                    type="text"
                    required
                    value={sigForm.fullName}
                    onChange={(e) =>
                      setSigForm((f) => ({ ...f, fullName: e.target.value }))
                    }
                    placeholder="Ким Елена Владимировна"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.positionLabel}
                  </label>
                  <input
                    type="text"
                    value={sigForm.position}
                    onChange={(e) =>
                      setSigForm((f) => ({ ...f, position: e.target.value }))
                    }
                    placeholder="Главный инженер проекта (ГИП)"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.orgLabel}
                  </label>
                  <input
                    type="text"
                    value={sigForm.organization}
                    onChange={(e) =>
                      setSigForm((f) => ({
                        ...f,
                        organization: e.target.value,
                      }))
                    }
                    placeholder="ТОО «ПИ КазГражданПроект»"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.binLabel}
                  </label>
                  <input
                    type="text"
                    value={sigForm.bin}
                    onChange={(e) =>
                      setSigForm((f) => ({ ...f, bin: e.target.value }))
                    }
                    placeholder="140940045678"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.attestationLabel}
                  </label>
                  <input
                    type="text"
                    value={sigForm.attestationNumber}
                    onChange={(e) =>
                      setSigForm((f) => ({
                        ...f,
                        attestationNumber: e.target.value,
                      }))
                    }
                    placeholder={pt.attestationPlaceholder}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.orderInfoLabel}
                  </label>
                  <input
                    type="text"
                    value={sigForm.orderInfo}
                    onChange={(e) =>
                      setSigForm((f) => ({ ...f, orderInfo: e.target.value }))
                    }
                    placeholder={pt.orderInfoPlaceholder}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.phoneLabel}
                  </label>
                  <input
                    type="text"
                    value={sigForm.phone}
                    onChange={(e) =>
                      setSigForm((f) => ({ ...f, phone: e.target.value }))
                    }
                    placeholder="+7 (701) 000-00-00"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.emailLabel}
                  </label>
                  <input
                    type="email"
                    value={sigForm.email}
                    onChange={(e) =>
                      setSigForm((f) => ({ ...f, email: e.target.value }))
                    }
                    placeholder="gip@project.kz"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-graphite-800 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={sigForm.isDefault}
                  onChange={(e) =>
                    setSigForm((f) => ({ ...f, isDefault: e.target.checked }))
                  }
                  className="rounded border-graphite-300 text-navy-900"
                />
                <span>{pt.isDefaultLabel}</span>
              </label>

              <div className="flex justify-end gap-2 pt-2 border-t border-graphite-100">
                <button
                  type="button"
                  onClick={() => setShowSignatoryForm(false)}
                  className="px-4 py-2 rounded-lg border border-graphite-300 text-xs font-semibold text-graphite-700 hover:bg-graphite-50"
                >
                  {pt.cancelBtn}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{pt.saveBtn}</span>
                </button>
              </div>
            </form>
          )}

          {/* Role Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRoleFilter("all")}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                roleFilter === "all"
                  ? "bg-navy-900 text-white border-navy-900"
                  : "bg-white text-graphite-700 border-graphite-200 hover:bg-graphite-100"
              }`}
            >
              {pt.allRoles} ({signatories.length})
            </button>
            {SIGNATORY_ROLE_ORDER.map((r) => {
              const count = signatories.filter((s) => s.role === r).length;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    roleFilter === r
                      ? "bg-navy-900 text-white border-navy-900"
                      : "bg-white text-graphite-700 border-graphite-200 hover:bg-graphite-100"
                  }`}
                >
                  {roleLabels[r]} {count > 0 ? `(${count})` : ""}
                </button>
              );
            })}
          </div>

          {/* Signatory Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredSignatories.map((sig) => (
              <div
                key={sig.id}
                className="bg-white rounded-xl border border-graphite-200 p-4 shadow-sm hover:border-navy-300 transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${ROLE_BADGE_COLORS[sig.role]}`}
                      >
                        <UserCheck className="w-3 h-3" />
                        {roleLabels[sig.role]}
                      </span>
                      {sig.isDefault && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <Star className="w-3 h-3 fill-emerald-500 text-emerald-500" />
                          {pt.defaultBadge}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditSignatoryForm(sig)}
                        className="p-1.5 rounded-lg text-graphite-500 hover:text-navy-900 hover:bg-graphite-100"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSignatory(sig.id)}
                        className="p-1.5 rounded-lg text-graphite-500 hover:text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="text-sm font-bold text-navy-950">
                      {sig.fullName}
                    </div>
                    <div className="text-xs text-graphite-600">
                      {[sig.position, sig.organization]
                        .filter(Boolean)
                        .join(" • ")}
                    </div>
                  </div>

                  <div className="text-[11px] text-graphite-500 space-y-1 pt-1 border-t border-graphite-100">
                    {sig.attestationNumber && (
                      <div className="flex items-center gap-1.5 text-navy-800 font-medium">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>{sig.attestationNumber}</span>
                      </div>
                    )}
                    {sig.orderInfo && <div>{sig.orderInfo}</div>}
                    <div className="flex flex-wrap items-center gap-3">
                      {sig.bin && <span className="font-mono">БИН: {sig.bin}</span>}
                      {sig.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          {sig.phone}
                        </span>
                      )}
                      {sig.email && <span>{sig.email}</span>}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ====================================================================
       * TAB 3: CONSTRUCTION PROJECTS (Справочник объектов строительства)
       * ================================================================== */}
      {activeTab === "projects" && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-graphite-200 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-navy-950">
                {pt.projectsTitle}
              </h2>
              <p className="text-xs text-graphite-600 mt-0.5">
                {pt.projectsSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowProjectForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{pt.addProjectBtn}</span>
            </button>
          </div>

          {showProjectForm && (
            <form
              onSubmit={handleSaveProject}
              className="bg-white rounded-xl border-2 border-navy-800/30 p-5 shadow-md space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.projectNameLabel} *
                  </label>
                  <input
                    type="text"
                    required
                    value={projForm.name}
                    onChange={(e) =>
                      setProjForm((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="ЖК «Алатау Сити», Блок Б"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.projectCityLabel}
                  </label>
                  <input
                    type="text"
                    value={projForm.city}
                    onChange={(e) =>
                      setProjForm((p) => ({ ...p, city: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.projectStatusLabel}
                  </label>
                  <select
                    value={projForm.status}
                    onChange={(e) =>
                      setProjForm((p) => ({
                        ...p,
                        status: e.target.value as
                          | "active"
                          | "completed"
                          | "paused",
                      }))
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300 bg-white"
                  >
                    <option value="active">{pt.projectStatuses.active}</option>
                    <option value="completed">
                      {pt.projectStatuses.completed}
                    </option>
                    <option value="paused">{pt.projectStatuses.paused}</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.projectAddressLabel}
                  </label>
                  <input
                    type="text"
                    value={projForm.address}
                    onChange={(e) =>
                      setProjForm((p) => ({ ...p, address: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.cadastralLabel}
                  </label>
                  <input
                    type="text"
                    value={projForm.cadastralNumber}
                    onChange={(e) =>
                      setProjForm((p) => ({
                        ...p,
                        cadastralNumber: e.target.value,
                      }))
                    }
                    placeholder="21-318-042-119"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.permitLabel}
                  </label>
                  <input
                    type="text"
                    value={projForm.permitNumber}
                    onChange={(e) =>
                      setProjForm((p) => ({
                        ...p,
                        permitNumber: e.target.value,
                      }))
                    }
                    placeholder="Уведомление ГАСК № ..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.customerOrgLabel}
                  </label>
                  <input
                    type="text"
                    value={projForm.customerOrg}
                    onChange={(e) =>
                      setProjForm((p) => ({
                        ...p,
                        customerOrg: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.contractorOrgLabel}
                  </label>
                  <input
                    type="text"
                    value={projForm.contractorOrg}
                    onChange={(e) =>
                      setProjForm((p) => ({
                        ...p,
                        contractorOrg: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowProjectForm(false)}
                  className="px-4 py-2 rounded-lg border border-graphite-300 text-xs font-semibold text-graphite-700"
                >
                  {pt.cancelBtn}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{pt.saveBtn}</span>
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projects.map((proj) => (
              <div
                key={proj.id}
                className="bg-white rounded-xl border border-graphite-200 p-4 shadow-sm space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={`inline-block text-[10.5px] font-bold px-2 py-0.5 rounded-full border mb-1.5 ${
                        proj.status === "active"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : proj.status === "completed"
                          ? "bg-navy-50 text-navy-800 border-navy-200"
                          : "bg-amber-50 text-amber-800 border-amber-200"
                      }`}
                    >
                      {pt.projectStatuses[proj.status]}
                    </span>
                    <h3 className="text-sm font-bold text-navy-950">
                      {proj.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteProject(proj.id)}
                    className="p-1.5 rounded-lg text-graphite-400 hover:text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {proj.address && (
                  <div className="flex items-start gap-1.5 text-xs text-graphite-600">
                    <MapPin className="w-3.5 h-3.5 text-navy-700 shrink-0 mt-0.5" />
                    <span>{proj.address}</span>
                  </div>
                )}

                <div className="text-[11px] text-graphite-500 pt-2 border-t border-graphite-100 space-y-1">
                  {proj.permitNumber && (
                    <div className="font-medium text-navy-800">
                      {proj.permitNumber}
                    </div>
                  )}
                  {proj.cadastralNumber && (
                    <div className="font-mono">
                      {pt.cadastralLabel}: {proj.cadastralNumber}
                    </div>
                  )}
                  {(proj.customerOrg || proj.contractorOrg) && (
                    <div>
                      {[proj.customerOrg, proj.contractorOrg]
                        .filter(Boolean)
                        .join(" • ")}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ====================================================================
       * TAB 4: MATERIAL CERTIFICATES (СТ РК / ГОСТ)
       * ================================================================== */}
      {activeTab === "certs" && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-graphite-200 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-navy-950">
                {pt.certsTitle}
              </h2>
              <p className="text-xs text-graphite-600 mt-0.5">
                {pt.certsSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCertForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{pt.addCertBtn}</span>
            </button>
          </div>

          {showCertForm && (
            <form
              onSubmit={handleSaveCert}
              className="bg-white rounded-xl border-2 border-navy-800/30 p-5 shadow-md space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.materialNameLabel} *
                  </label>
                  <input
                    type="text"
                    required
                    value={certForm.materialName}
                    onChange={(e) =>
                      setCertForm((c) => ({
                        ...c,
                        materialName: e.target.value,
                      }))
                    }
                    placeholder="Бетон товарный БСТ В30 П4 F150 W6"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.standardCodeLabel}
                  </label>
                  <input
                    type="text"
                    value={certForm.standardCode}
                    onChange={(e) =>
                      setCertForm((c) => ({
                        ...c,
                        standardCode: e.target.value,
                      }))
                    }
                    placeholder="СТ РК 2463-2014 / ГОСТ 26633-2015"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.certNumberLabel}
                  </label>
                  <input
                    type="text"
                    value={certForm.certificateNumber}
                    onChange={(e) =>
                      setCertForm((c) => ({
                        ...c,
                        certificateNumber: e.target.value,
                      }))
                    }
                    placeholder="Паспорт качества № 418-Б"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.supplierLabel}
                  </label>
                  <input
                    type="text"
                    value={certForm.supplier}
                    onChange={(e) =>
                      setCertForm((c) => ({ ...c, supplier: e.target.value }))
                    }
                    placeholder="ТОО «Астана-Бетон»"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.validUntilLabel}
                  </label>
                  <input
                    type="date"
                    value={certForm.validUntil}
                    onChange={(e) =>
                      setCertForm((c) => ({ ...c, validUntil: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCertForm(false)}
                  className="px-4 py-2 rounded-lg border border-graphite-300 text-xs font-semibold text-graphite-700"
                >
                  {pt.cancelBtn}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{pt.saveBtn}</span>
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {certificates.map((cert) => (
              <div
                key={cert.id}
                className="bg-white rounded-xl border border-graphite-200 p-4 shadow-sm flex items-start justify-between gap-3"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-navy-800 shrink-0" />
                    <h3 className="text-sm font-bold text-navy-950 truncate">
                      {cert.materialName}
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {cert.standardCode && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-navy-50 text-navy-800 border border-navy-200/70">
                        {cert.standardCode}
                      </span>
                    )}
                    {cert.certificateNumber && (
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-graphite-100 text-graphite-700">
                        {cert.certificateNumber}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-graphite-500 flex flex-wrap gap-3">
                    {cert.supplier && <span>{cert.supplier}</span>}
                    {cert.validUntil && (
                      <span>
                        {pt.validUntilLabel}:{" "}
                        {formatLocalizedDate(cert.validUntil, language)}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCert(cert.id)}
                  className="p-1.5 rounded-lg text-graphite-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ====================================================================
       * TAB 5: ACCOUNT SETTINGS & AUDIT LOG
       * ================================================================== */}
      {activeTab === "account" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Edit Account Form */}
          <form
            onSubmit={handleSaveAccount}
            className="lg:col-span-6 bg-white rounded-xl border border-graphite-200 p-5 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-graphite-100">
              <h2 className="text-sm font-bold text-navy-950">
                {pt.accountTitle}
              </h2>
              {accSaved && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {pt.accountSaved}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-graphite-700 mb-1">
                  {pt.fullNameLabel}
                </label>
                <input
                  type="text"
                  required
                  value={accForm.fullName}
                  onChange={(e) =>
                    setAccForm((a) => ({ ...a, fullName: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-graphite-700 mb-1">
                  {pt.positionLabel}
                </label>
                <input
                  type="text"
                  value={accForm.position}
                  onChange={(e) =>
                    setAccForm((a) => ({ ...a, position: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-graphite-700 mb-1">
                  {pt.orgLabel}
                </label>
                <input
                  type="text"
                  value={accForm.organization}
                  onChange={(e) =>
                    setAccForm((a) => ({ ...a, organization: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-graphite-700 mb-1">
                  {pt.binLabel}
                </label>
                <input
                  type="text"
                  value={accForm.bin}
                  onChange={(e) =>
                    setAccForm((a) => ({ ...a, bin: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-graphite-700 mb-1">
                  {pt.phoneLabel}
                </label>
                <input
                  type="text"
                  value={accForm.phone}
                  onChange={(e) =>
                    setAccForm((a) => ({ ...a, phone: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-graphite-700 mb-1">
                  {pt.projectCityLabel}
                </label>
                <input
                  type="text"
                  value={accForm.city}
                  onChange={(e) =>
                    setAccForm((a) => ({ ...a, city: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-graphite-300"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{pt.saveBtn}</span>
              </button>
            </div>
          </form>

          {/* Activity Audit Log */}
          <div className="lg:col-span-6 bg-white rounded-xl border border-graphite-200 p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-graphite-100">
              <History className="w-4 h-4 text-navy-800" />
              <h2 className="text-sm font-bold text-navy-950">
                {pt.auditTitle}
              </h2>
            </div>

            {logs.length === 0 ? (
              <p className="text-xs text-graphite-500 py-6 text-center">
                {pt.auditEmpty}
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start gap-2.5 text-xs pb-2.5 border-b border-graphite-100 last:border-b-0"
                  >
                    <Clock className="w-3.5 h-3.5 text-navy-600 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-graphite-800">
                        {log.summary}
                      </div>
                      <div className="text-[10.5px] text-graphite-400 mt-0.5 font-mono">
                        {new Date(log.createdAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
