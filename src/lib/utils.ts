import {
  ConstructionDocument,
  DocumentStatus,
  DocumentTemplateId,
} from "@/types/document";
import { createDefaultParticipants } from "@/data/mockDocuments";
import { KZ_CONSTRUCTION_OBJECTS } from "@/data/templates";

export const STATUS_META: Record<
  DocumentStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  draft: {
    label: "Черновик",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    dotClass: "bg-slate-400",
  },
  review: {
    label: "На согласовании",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    dotClass: "bg-amber-500",
  },
  signed: {
    label: "Подписан",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dotClass: "bg-emerald-500",
  },
};

export function formatRuDate(isoDate: string): string {
  if (!isoDate) return "«___» __________ 20__ г.";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatOfficialActDate(isoDate: string): string {
  if (!isoDate) return "«___» _______________ 20__ г.";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  const day = String(parsed.getDate()).padStart(2, "0");
  const months = [
    "января",
    "февраля",
    "марта",
    "апреля",
    "мая",
    "июня",
    "июля",
    "августа",
    "сентября",
    "октября",
    "ноября",
    "декабря",
  ];
  const month = months[parsed.getMonth()];
  const year = parsed.getFullYear();
  return `«${day}» ${month} ${year} г.`;
}

export function generateDocumentNumber(templateId: DocumentTemplateId): string {
  const prefixes: Record<DocumentTemplateId, string> = {
    aosr: "АОСР",
    avr: "АВР",
    structures: "АППОК",
    geodesy: "ГРО",
  };
  const year = new Date().getFullYear();
  const seq = String(Math.floor(Math.random() * 900) + 100);
  return `${prefixes[templateId]}-${year}-${seq}`;
}

export function createEmptyDocument(
  templateId: DocumentTemplateId = "aosr",
  folderId: string | null = null
): ConstructionDocument {
  const today = new Date().toISOString().slice(0, 10);
  const defaultObj = KZ_CONSTRUCTION_OBJECTS[0];
  const nowIso = new Date().toISOString();

  return {
    id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    folderId,
    fileName: "",
    number: generateDocumentNumber(templateId),
    templateId,
    objectName: defaultObj.name,
    objectAddress: defaultObj.address,
    city: defaultObj.city,
    date: today,
    workStartDate: today,
    workEndDate: today,
    workName: "",
    workDescription: "",
    materials: "",
    normativeCompliance: "",
    nextWorkPermission: "",
    attachments: "",
    copiesCount: 4,
    status: "draft",
    participants: createDefaultParticipants(),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function getDocumentDisplayName(doc: ConstructionDocument): string {
  if (doc.fileName && doc.fileName.trim()) {
    return doc.fileName.trim();
  }
  if (doc.workName && doc.workName.trim()) {
    return doc.workName.trim();
  }
  return `Документ ${doc.number}`;
}

export function computeSignedCount(doc: ConstructionDocument): number {
  return Object.values(doc.participants).filter(
    (p) => p.edsSigned || Boolean(p.signatureDataUrl)
  ).length;
}
