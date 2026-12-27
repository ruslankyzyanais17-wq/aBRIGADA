export type PtoUserRole =
  | "DIRECTOR"
  | "PTO"
  | "ACCOUNTANT"
  | "SUPPLIER"
  | "FOREMAN"
  | "CONTRACTOR";

export const PTO_ROLE_LABELS: Record<
  PtoUserRole,
  { label: string; short: string; color: string }
> = {
  DIRECTOR: {
    label: "Руководитель",
    short: "Руководитель",
    color: "bg-navy-900 text-white",
  },
  PTO: {
    label: "Инженер ПТО",
    short: "ПТО",
    color: "bg-sky-700 text-white",
  },
  ACCOUNTANT: {
    label: "Бухгалтер",
    short: "Бухгалтер",
    color: "bg-emerald-700 text-white",
  },
  SUPPLIER: {
    label: "Снабженец",
    short: "Снабженец",
    color: "bg-amber-600 text-white",
  },
  FOREMAN: {
    label: "Прораб",
    short: "Прораб",
    color: "bg-orange-600 text-white",
  },
  CONTRACTOR: {
    label: "Подрядчик",
    short: "Подрядчик",
    color: "bg-indigo-700 text-white",
  },
};

export const STANDARD_DISCIPLINE_MARKS: Array<{ code: string; title: string }> =
  [
    { code: "АР", title: "Архитектурные решения" },
    { code: "АС", title: "Архитектурно-строительные решения" },
    { code: "КЖ", title: "Конструкции железобетонные" },
    { code: "КМ", title: "Конструкции металлические" },
    { code: "КМД", title: "Конструкции металлические деталировочные" },
    { code: "ОВ", title: "Отопление, вентиляция и кондиционирование" },
    { code: "ВК", title: "Внутренний водопровод и канализация" },
    { code: "ЭОМ", title: "Силовое электрооборудование и освещение" },
    { code: "ПС", title: "Пожарная сигнализация" },
    { code: "СС", title: "Слаботочные сети" },
    { code: "ТХ", title: "Технологические решения" },
    { code: "ГП", title: "Генеральный план" },
    { code: "НВК", title: "Наружные сети водопровода и канализации" },
    { code: "ГСН", title: "Наружное газоснабжение" },
    { code: "ЭС", title: "Электроснабжение" },
    { code: "ЭН", title: "Наружное электроосвещение" },
    { code: "ЭХЗ", title: "Электрохимическая защита" },
  ];

export interface PtoPartyOrg {
  name: string;
  bin: string;
  address: string;
  director: string;
}

export interface PtoSubcontractor {
  id: string;
  name: string;
  bin: string;
  director: string;
  specialization: string;
  phone: string;
}

export interface PtoBuilding {
  id: string;
  name: string;
}

export interface PtoAvrFormulaSettings {
  overheadPercent: number; // default 8.6%
  profitPercent: number; // default 5%
  contingencyPercent: number; // default 3%
  kPer: number; // Коэффициент пересчета
  kDiscount: number; // Понижающий коэффициент К
  vatPercent: number; // НДС 16%
}

export interface PtoProjectCard {
  name: string;
  address: string;
  contractNumber: string;
  contractDate: string;
  buildings: PtoBuilding[];
  customer: PtoPartyOrg;
  contractor: PtoPartyOrg;
  techSupervision: {
    organization: string;
    expert: string;
  };
  authorSupervision: {
    organization: string;
    gslLicense: string;
    expert: string;
  };
  subcontractors: PtoSubcontractor[];
  avrSettings: PtoAvrFormulaSettings;
}

export type SanaItemKind = "WORK" | "MATERIAL";

/**
 * 9-column SANA RK Estimate Item (Appendix 3-1) + Fact & ASR closure tracking
 */
export interface SanaLineItem {
  id: string;
  rowOrder: number; // 1. № п/п
  localPosNo: string; // 2. № позиции локальной сметы
  normCode: string; // 3. Шифр норматива / код ресурса
  kind: SanaItemKind; // Auto-detected WORK vs MATERIAL
  name: string; // 4. Наименование работ и затрат
  unit: string; // 5. Ед. изм.
  planQty: number; // 6. Количество (план)
  unitPriceKzt: number; // 7. Стоимость ед. изм., ₸
  planTotalKzt: number; // 8. Общая стоимость, ₸
  originCountry: string; // 9. Страна происхождения
  // Execution & Fact tracking
  factQty: number;
  factUnitPriceKzt: number;
  closedInAsrId: string | null;
}

export type BlueprintSheetKind =
  | "GRAPHIC_PLAN"
  | "GRAPHIC_SECTION"
  | "GRAPHIC_AXONOMETRIC"
  | "GRAPHIC_SCHEME"
  | "TEXT_SPECIFICATION"
  | "TITLE_LIST";

export interface PtoBlueprintSheet {
  id: string;
  albumId: string;
  disciplineId: string;
  sheetNumber: number;
  title: string;
  kind: BlueprintSheetKind;
  isGraphic: boolean;
  /** True when the sheet image was extracted directly from a real uploaded PDF/image file */
  hasUploadedImage?: boolean;
  /** Original uploaded file name */
  sourceFileName?: string;
  /** Optional legacy preset identifier for demo metadata only (no fake drawings rendered) */
  previewPreset?: "foundation_plan" | "foundation_section" | "hvac_axonometric" | "plumbing_plan" | "generic";
}

export interface PtoBlueprintAlbum {
  id: string;
  disciplineId: string;
  albumCode: string;
  fileName: string;
  totalPages: number;
  uploadedAt: string;
}

export interface PtoSubsection {
  id: string;
  code: string; // e.g. ФЛ-2000, ФЛ-1200, Система П1
  title: string;
  subcontractorId: string | null;
  linkedSheetIds: string[];
  items: SanaLineItem[];
}

export interface PtoEstimateSection {
  id: string;
  title: string;
  subsections: PtoSubsection[];
}

export interface PtoDiscipline {
  id: string;
  buildingId: string;
  code: string; // АС, ОВ, ВК, КЖ, КМ, ЭОМ...
  title: string;
  estimateFiles: string[];
  sections: PtoEstimateSection[];
}

export interface PtoAccountingInvoice {
  id: string;
  disciplineId: string;
  subsectionId: string;
  estimateItemId: string | null; // null = внесметная покупка!
  subcontractorId: string | null;
  invoiceNumber: string;
  invoiceDate: string;
  supplierName: string;
  itemName: string;
  unit: string;
  factQty: number;
  factUnitPriceKzt: number;
  factTotalKzt: number;
  isUnbudgeted: boolean;
  scanFileName: string;
}

export interface PtoQualityCertificate {
  id: string;
  disciplineId: string;
  subsectionId: string;
  title: string;
  certNumber: string;
  materialName: string;
  manufacturer: string;
  validUntil: string;
  fileName: string;
}

export interface PtoAsrPackage {
  id: string;
  actNumber: string;
  actDate: string;
  workStartDate: string;
  workEndDate: string;
  buildingId: string;
  disciplineId: string;
  disciplineCode: string;
  sectionTitle: string;
  subsectionId: string;
  subsectionCode: string;
  subsectionTitle: string;
  subcontractorId: string | null;
  itemIds: string[];
  linkedSheetIds: string[];
  certificateIds: string[];
  nextWorkAllowed: string;
  createdAt: string;
}

export interface PtoSupplyRequest {
  id: string;
  disciplineId: string;
  disciplineCode: string;
  subsectionLabel: string;
  materialName: string;
  unit: string;
  // 1. Заявка (Подрядчик)
  requestedChecked: boolean;
  requestedQty: number;
  requestedBy: string;
  requestedDate: string;
  // 2. Закуп / Отправка (Снабженец)
  shippedChecked: boolean;
  shippedQty: number | null;
  shippedBy: string;
  // 3. Оплата (Бухгалтерия)
  paidChecked: boolean;
  paidQty: number | null;
  paidAmountKzt: number | null;
  paidBy: string;
  // 4. Приемка на объекте (Прораб)
  siteAcceptedChecked: boolean;
  siteAcceptedQty: number | null;
  siteAcceptedBy: string;
  invoicePhotoDataUrl?: string | null;
  invoicePhotoName?: string;
  // 5. Приемка в работу (Подрядчик)
  workAcceptedChecked: boolean;
  workAcceptedQty: number | null;
  workAcceptedBy: string;
}

export interface PtoWorkspaceState {
  project: PtoProjectCard;
  disciplines: PtoDiscipline[];
  albums: PtoBlueprintAlbum[];
  sheets: PtoBlueprintSheet[];
  invoices: PtoAccountingInvoice[];
  certificates: PtoQualityCertificate[];
  asrPackages: PtoAsrPackage[];
  supplyRequests: PtoSupplyRequest[];
}
