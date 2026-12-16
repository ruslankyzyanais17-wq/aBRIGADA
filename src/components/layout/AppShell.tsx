"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  FileCheck2,
  FilePlus2,
  FolderKanban,
  Globe,
  HardHat,
  Menu,
  ShieldCheck,
  X,
} from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefix?: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Файловый менеджер",
    icon: FolderKanban,
  },
  {
    href: "/templates",
    label: "Библиотека шаблонов",
    icon: FileCheck2,
    matchPrefix: "/templates",
  },
  {
    href: "/constructor?template=aosr",
    label: "Конструктор (АОСР)",
    icon: FilePlus2,
    matchPrefix: "/constructor",
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [langHintVisible, setLangHintVisible] = useState(false);

  const isNavActive = (item: NavItem) => {
    if (item.href === "/") {
      return pathname === "/";
    }
    if (item.matchPrefix) {
      return (
        pathname.startsWith(item.matchPrefix) ||
        (item.matchPrefix === "/constructor" && pathname.startsWith("/documents"))
      );
    }
    return pathname === item.href;
  };

  return (
    <div className="min-h-screen bg-graphite-50 text-graphite-900 flex flex-col">
      {/* Top Corporate Header */}
      <header className="sticky top-0 z-30 h-16 bg-white border-b border-graphite-200 print:hidden">
        <div className="h-full max-w-[1600px] mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-lg bg-navy-900 text-white flex items-center justify-center shadow-sm group-hover:bg-navy-800 transition-colors">
                <HardHat className="w-5 h-5" />
              </div>
              <div className="flex flex-col leading-tight">
                <span className="text-base font-bold tracking-tight text-navy-950">
                  aBRIGADA
                </span>
                <span className="text-[11px] font-medium text-graphite-500">
                  ЭДО Строительство • РК
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? "bg-navy-50 text-navy-900 border border-navy-200/70"
                        : "text-graphite-600 hover:text-navy-900 hover:bg-graphite-100"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-graphite-100 border border-graphite-200 text-xs font-medium text-graphite-700">
              <ShieldCheck className="w-3.5 h-3.5 text-navy-800" />
              <span>СН РК / СП РК / ГОСТ</span>
            </div>

            {/* Language Switcher (RU active, KZ prepared for i18n) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setLangHintVisible((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-graphite-200 bg-white text-xs font-semibold text-graphite-700 hover:bg-graphite-50 transition-colors"
                title="Переключение языка интерфейса"
              >
                <Globe className="w-3.5 h-3.5 text-navy-700" />
                <span>RU</span>
                <span className="text-graphite-300">|</span>
                <span className="text-graphite-400">KZ</span>
              </button>
              {langHintVisible && (
                <div className="absolute right-0 mt-2 w-64 rounded-lg bg-white border border-graphite-200 shadow-lg p-3 text-xs text-graphite-600 z-50">
                  <p className="font-semibold text-graphite-900 mb-1">
                    Язык интерфейса
                  </p>
                  <p>
                    Текущий язык: <strong>Русский (RU)</strong>. Поддержка
                    казахского языка (<strong>Қазақша / KZ</strong>) и двуязычных
                    бланков запланирована на следующий этап релиза.
                  </p>
                </div>
              )}
            </div>

            <Link
              href="/constructor?template=aosr"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-navy-900 text-white text-sm font-medium hover:bg-navy-800 transition-colors shadow-sm"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>Создать документ</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg text-graphite-600 hover:bg-graphite-100"
              aria-label="Открыть меню"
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
          <div className="md:hidden bg-white border-b border-graphite-200 px-4 py-3 space-y-1 shadow-md">
            {NAV_ITEMS.map((item) => {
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
            <span>
              aBRIGADA MVP — Цифровой документооборот ПТО для строительства в
              Республике Казахстан
            </span>
          </div>
          <span>Хранение MVP: LocalStorage • ЭЦП: NCALayer (демо-модуль)</span>
        </div>
      </footer>
    </div>
  );
}
