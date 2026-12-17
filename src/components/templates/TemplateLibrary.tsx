"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Compass,
  FileCheck2,
  FileSpreadsheet,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { DocumentTemplateId } from "@/types/document";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { getLocalizedTemplates } from "@/lib/i18n/translations";

const TEMPLATE_ICONS: Record<
  DocumentTemplateId,
  React.ComponentType<{ className?: string }>
> = {
  aosr: FileCheck2,
  avr: FileSpreadsheet,
  structures: Layers,
  geodesy: Compass,
};

export function TemplateLibrary() {
  const { language, t } = useLanguage();
  const templates = getLocalizedTemplates(language);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-950">
          {t.templatesPage.title}
        </h1>
        <p className="text-sm text-graphite-600 mt-1">
          {t.templatesPage.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {templates.map((template) => {
          const Icon = TEMPLATE_ICONS[template.id];
          return (
            <div
              key={template.id}
              className={`bg-white rounded-xl border p-6 flex flex-col justify-between transition-all shadow-sm hover:shadow-md ${
                template.isPrimary
                  ? "border-navy-800 ring-1 ring-navy-800/15"
                  : "border-graphite-200 hover:border-navy-300"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-11 h-11 rounded-lg flex items-center justify-center ${
                        template.isPrimary
                          ? "bg-navy-900 text-white"
                          : "bg-navy-50 text-navy-800"
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-graphite-500">
                        {template.category}
                      </span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs font-bold px-2 py-0.5 rounded bg-navy-50 text-navy-900 border border-navy-200/70">
                          {template.shortTitle}
                        </span>
                        {template.isPrimary && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <Sparkles className="w-3 h-3" />
                            {t.templatesPage.primaryBadge}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <h2 className="text-lg font-bold text-navy-950">
                  {template.title}
                </h2>
                <p className="text-sm text-graphite-600 mt-2 leading-relaxed">
                  {template.description}
                </p>

                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-graphite-700 bg-graphite-50 border border-graphite-200 px-3 py-1.5 rounded-lg">
                  <ShieldCheck className="w-3.5 h-3.5 text-navy-800" />
                  <span>
                    {t.templatesPage.normativeBasePrefix} {template.standardRef}
                  </span>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-graphite-100 flex items-center justify-between">
                <span className="text-xs text-graphite-500">
                  {t.templatesPage.cardFooter}
                </span>
                <Link
                  href={`/editor?template=${template.id}`}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    template.isPrimary
                      ? "bg-navy-900 text-white hover:bg-navy-800"
                      : "bg-navy-50 text-navy-900 hover:bg-navy-100"
                  }`}
                >
                  <span>{t.templatesPage.createActBtn}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
