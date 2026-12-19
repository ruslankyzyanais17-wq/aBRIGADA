"use client";

import {
  AiEstimateContextPayload,
  EstimateItem,
  EstimateSummary,
  UploadedEstimateDoc,
} from "@/types/document";

const STORAGE_KEY = "abrigada_source_estimates_v1";
const CHANGE_EVENT = "abrigada:estimates-changed";

export function emptyEstimateSummary(): EstimateSummary {
  return {
    totalItems: 0,
    concreteM3: 0,
    concreteGrades: [],
    rebarTons: 0,
    rebarGrades: [],
    formworkM2: 0,
    earthworkM3: 0,
    waterproofingM2: 0,
    masonryM3: 0,
    cableMeters: 0,
    totalCostKzt: 0,
  };
}

export function loadEstimateDocs(): UploadedEstimateDoc[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as UploadedEstimateDoc[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveEstimateDocs(docs: UploadedEstimateDoc[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(docs.slice(0, 12)));
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function addEstimateDoc(doc: UploadedEstimateDoc): UploadedEstimateDoc[] {
  const current = loadEstimateDocs();
  const next = [doc, ...current.filter((d) => d.id !== doc.id)].slice(0, 12);
  saveEstimateDocs(next);
  return next;
}

export function removeEstimateDoc(id: string): UploadedEstimateDoc[] {
  const next = loadEstimateDocs().filter((d) => d.id !== id);
  saveEstimateDocs(next);
  return next;
}

export function toggleEstimateDocForAi(id: string): UploadedEstimateDoc[] {
  const next = loadEstimateDocs().map((d) =>
    d.id === id ? { ...d, enabledForAi: !d.enabledForAi } : d
  );
  saveEstimateDocs(next);
  return next;
}

export function subscribeEstimateDocs(
  listener: (docs: UploadedEstimateDoc[]) => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => listener(loadEstimateDocs());
  window.addEventListener(CHANGE_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(CHANGE_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function buildActiveEstimateContext(
  docsInput?: UploadedEstimateDoc[]
): AiEstimateContextPayload | null {
  const docs = (docsInput ?? loadEstimateDocs()).filter((d) => d.enabledForAi);
  if (docs.length === 0) return null;

  const summary = emptyEstimateSummary();
  const concreteGrades = new Set<string>();
  const rebarGrades = new Set<string>();
  const items: EstimateItem[] = [];
  const rawParts: string[] = [];

  for (const doc of docs) {
    summary.totalItems += doc.summary.totalItems;
    summary.concreteM3 = round2(summary.concreteM3 + doc.summary.concreteM3);
    summary.rebarTons = round2(summary.rebarTons + doc.summary.rebarTons);
    summary.formworkM2 = round2(summary.formworkM2 + doc.summary.formworkM2);
    summary.earthworkM3 = round2(summary.earthworkM3 + doc.summary.earthworkM3);
    summary.waterproofingM2 = round2(
      summary.waterproofingM2 + doc.summary.waterproofingM2
    );
    summary.masonryM3 = round2(summary.masonryM3 + doc.summary.masonryM3);
    summary.cableMeters = round2(summary.cableMeters + doc.summary.cableMeters);
    summary.totalCostKzt = Math.round(
      summary.totalCostKzt + doc.summary.totalCostKzt
    );

    doc.summary.concreteGrades.forEach((g) => concreteGrades.add(g));
    doc.summary.rebarGrades.forEach((g) => rebarGrades.add(g));
    items.push(...doc.items);

    if (doc.rawText) {
      rawParts.push(`=== Файл: ${doc.fileName} ===\n${doc.rawText}`);
    }
  }

  summary.concreteGrades = Array.from(concreteGrades);
  summary.rebarGrades = Array.from(rebarGrades);

  return {
    fileNames: docs.map((d) => d.fileName),
    summary,
    items: items.slice(0, 80),
    rawText: rawParts.join("\n\n").slice(0, 14000),
  };
}
