"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
  Building2,
  Database,
  FileCheck2,
  FilePlus2,
  FolderKanban,
  Globe,
  HardHat,
  Kanban,
  LogIn,
  Menu,
  Scale,
  ShieldCheck,
  Sparkles,
  UserCircle2,
  X,
} from "lucide-react";
import { AppLanguage } from "@/types/document";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { useAuth } from "@/lib/auth/AuthContext";
import { PROFILE_TRANSLATIONS } from "@/lib/i18n/profileTranslations";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefix?: string;
}

const LANGUAGES: Array<{ code: AppLanguage; label: string; title: string }> = [
  { code: "ru", label: "RU", title: "Русский" },
  { code: "kz", label: "KZ", title: "Қазақша" },
  { code: "en", label: "EN", title: "English" },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { language, setLanguage, t } = useLanguage();
  const { user, loading: authLoading } = useAuth();
  const pt = PROFILE_TRANSLATIONS[language];
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Clean standalone SaaS Landing & Company Onboarding without internal app chrome
  if (pathname === "/" || pathname.startsWith("/register")) {
    return <>{children}</>;
  }

  const trackerLabel =
    language === "kz"
      ? "Құрылыс барысы"
      : language === "en"
      ? "Build Tracker"
      : "Ход строительства";

  const aiStudioLabel =
    language === "kz"
      ? "AI-Көмекші"
      : language === "en"
      ? "AI Studio"
      : "AI-Помощник";

  const auditLabel =
    language === "kz"
      ? "Смета аудиті"
      : language === "en"
      ? "Cost Audit"
      : "Аудит смет";

  const ptoLabel =
    language === "kz"
      ? "ӨТБ SANA"
      : language === "en"
      ? "PTO SANA"
      : "ПТО SANA";

  const navItems: NavItem[] = [
    {
      href: "/pto",
      label: ptoLabel,
      icon: Building2,
      matchPrefix: "/pto",
    },
    {
      href: "/files",
      label: t.shell.navFileManager,
      icon: FolderKanban,
      matchPrefix: "/files",
    },
    {
      href: "/tracker",
      label: trackerLabel,
      icon: Kanban,
      matchPrefix: "/tracker",
    },
    {
      href: "/templates",
      label: t.shell.navTemplates,
      icon: FileCheck2,
      matchPrefix: "/templates",
    },
    {
      href: "/editor?template=aosr",
      label: t.shell.navBuilder,
      icon: FilePlus2,
      matchPrefix: "/editor",
    },
    {
      href: "/ai-studio",
      label: aiStudioLabel,
      icon: Bot,
      matchPrefix: "/ai-studio",
    },
    {
      href: "/audit",
      label: auditLabel,
      icon: Scale,
      matchPrefix: "/audit",
    },
    {
      href: "/chatgpt",
      label: "ChatGPT",
      icon: Sparkles,
      matchPrefix: "/chatgpt",
    },
    {
      href: "/profile",
      label: pt.navProfile,
      icon: UserCircle2,
      matchPrefix: "/profile",
    },
  ];

  const isNavActive = (item: NavItem) => {
    if (item.href === "/") {
      return pathname === "/";
    }
    if (item.matchPrefix) {
      return (
        pathname.startsWith(item.matchPrefix) ||
        (item.matchPrefix === "/editor" && pathname.startsWith("/documents"))
      );
    }
    return pathname === item.href;
  };

  return (
    <div className="min-h-screen bg-graphite-50 text-graphite-900 flex flex-col">
      {/* Top Corporate Header */}
      <header className="sticky top-0 z-30 h-16 bg-white border-b border-graphite-200 print:hidden">
        <div className="h-full max-w-[1600px] mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 lg:gap-6 min-w-0">
            <Link href="/" className="flex items-center gap-2.5 group shrink-0">
              <div className="w-9 h-9 rounded-lg bg-navy-900 text-white flex items-center justify-center shadow-sm group-hover:bg-navy-800 transition-colors">
                <HardHat className="w-5 h-5" />
              </div>
              <div className="flex flex-col leading-tight">
                <span className="text-base font-bold tracking-tight text-navy-950">
                  aBRIGADA
                </span>
                <span className="text-[11px] font-medium text-graphite-500">
                  {t.shell.brandSubtitle}
                </span>
              </div>
            </Link>

            <nav className="hidden lg:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? "bg-navy-50 text-navy-900 border border-navy-200/70"
                        : "text-graphite-600 hover:text-navy-900 hover:bg-graphite-100"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <div className="hidden 2xl:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-graphite-100 border border-graphite-200 text-xs font-medium text-graphite-700">
              <ShieldCheck className="w-3.5 h-3.5 text-navy-800" />
              <span>{t.shell.normsBadge}</span>
            </div>

            {/* Working 3-Language Switcher: RU | KZ | EN */}
            <div
              role="group"
              aria-label={t.shell.langSwitcherTitle}
              className="inline-flex items-center gap-0.5 p-0.5 rounded-lg border border-graphite-200 bg-graphite-50"
            >
              <Globe className="w-3.5 h-3.5 text-navy-700 ml-1.5 mr-0.5 shrink-0 hidden sm:block" />
              {LANGUAGES.map((lang) => {
                const active = language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => setLanguage(lang.code)}
                    title={lang.title}
                    aria-pressed={active}
                    className={`px-2 py-1 rounded-md text-xs font-semibold transition-all ${
                      active
                        ? "bg-navy-900 text-white shadow-sm"
                        : "text-graphite-600 hover:text-navy-950 hover:bg-white"
                    }`}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>

            {/* Auth / Profile Pill */}
            {!authLoading &&
              (user ? (
                <Link
                  href="/profile"
                  className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-lg border border-navy-200 bg-navy-50/70 hover:bg-navy-100/80 transition-colors"
                  title={user.fullName}
                >
                  <span className="w-7 h-7 rounded-md bg-navy-900 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                    {getInitials(user.fullName)}
                  </span>
                  <div className="hidden sm:flex flex-col leading-tight max-w-[130px]">
                    <span className="text-xs font-bold text-navy-950 truncate">
                      {user.fullName.split(" ").slice(0, 2).join(" ")}
                    </span>
                    <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      SQLite DB
                    </span>
                  </div>
                </Link>
              ) : (
                <Link
                  href="/auth"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-navy-200 bg-white text-xs font-semibold text-navy-900 hover:bg-navy-50 transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5 text-navy-700" />
                  <span className="hidden sm:inline">{pt.navSignIn}</span>
                </Link>
              ))}

            <Link
              href="/editor?template=aosr"
              className="hidden 2xl:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 transition-colors shadow-sm"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>{t.shell.createDoc}</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg text-graphite-600 hover:bg-graphite-100"
              aria-label={t.shell.openMenu}
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-graphite-200 px-4 py-3 space-y-1 shadow-md">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium ${
                    active
                      ? "bg-navy-50 text-navy-900"
                      : "text-graphite-700 hover:bg-graphite-100"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            {!user && (
              <Link
                href="/auth"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold text-navy-900 bg-navy-50/60"
              >
                <LogIn className="w-4 h-4" />
                <span>{pt.navSignIn}</span>
              </Link>
            )}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-6 print:p-0 print:max-w-none">
        {children}
      </main>

      {/* Minimal Corporate Footer */}
      <footer className="border-t border-graphite-200 bg-white py-4 print:hidden">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-graphite-500">
          <div className="flex items-center gap-2">
            <Building2 className="w-3.5 h-3.5 text-navy-700" />
            <span>{t.shell.footerLeft}</span>
          </div>
          <span className="inline-flex items-center gap-1.5">
            {user ? (
              <>
                <Database className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700 font-medium">
                  {pt.dbConnectedFooter}
                </span>
              </>
            ) : (
              t.shell.footerRight
            )}
          </span>
        </div>
      </footer>
    </div>
  );
}
