import { PtoUserRole, PtoWorkspaceState } from "./types";
import { createInitialPtoDemoState } from "./demoSeed";

export type SubscriptionPlan = "START" | "BUSINESS";

export interface PlanSpec {
  id: SubscriptionPlan;
  name: string;
  priceKzt: number;
  subtitle: string;
  maxProjects: number;
  maxUsers: number;
  hasFullOverpayAnalytics: boolean;
  hasAiReports: boolean;
  hasSupplyModule: boolean;
  features: string[];
}

export const SAAS_PLANS: Record<SubscriptionPlan, PlanSpec> = {
  START: {
    id: "START",
    name: "Старт",
    priceKzt: 5000,
    subtitle: "Для небольших компаний и подрядчиков",
    maxProjects: 2,
    maxUsers: 5,
    hasFullOverpayAnalytics: false,
    hasAiReports: false,
    hasSupplyModule: false,
    features: [
      "До 2 активных строительных объектов",
      "До 5 пользователей (Руководитель, ПТО, Бухгалтер)",
      "Загрузка смет (SANA Excel/PDF) и любых разделов РП (АС, КЖ, КМ, ОВ, ВК и др.)",
      "Генерация АСР (со схемами и сертификатами) и сводных АВР (Форма 2) в PDF/Excel",
      "Базовый контроль «План vs Факт» по смете",
      "Доступ с веб-версии и мобильного приложения (PWA)",
    ],
  },
  BUSINESS: {
    id: "BUSINESS",
    name: "Бизнес",
    priceKzt: 10000,
    subtitle: "Для генподрядчиков и полного контроля стройки",
    maxProjects: Number.POSITIVE_INFINITY,
    maxUsers: Number.POSITIVE_INFINITY,
    hasFullOverpayAnalytics: true,
    hasAiReports: true,
    hasSupplyModule: true,
    features: [
      "Неограниченное количество объектов и пользователей",
      "Всё из тарифа «Старт»",
      "Онлайн-аналитика переплат и недорасхода с красной подсветкой отклонений",
      "ИИ-помощник и конструктор отчётов по текстовому запросу",
      "Модуль «Снабжение и приёмка» (5-этапная RBAC-цепочка с фото накладной и контролем недостач)",
      "Приоритетная поддержка и экспорт всех архивов",
    ],
  },
};

export interface CompanyTeamMember {
  id: string;
  fullName: string;
  contact: string; // email or phone
  role: PtoUserRole;
  isOwner?: boolean;
  invitedAt: string;
}

export interface CompanyProjectRecord {
  id: string;
  createdAt: string;
  isDemo?: boolean;
  state: PtoWorkspaceState;
}

export interface SaasCompanyAccount {
  companyId: string;
  companyName: string;
  bin: string;
  address: string;
  directorName: string;
  contact: string;
  plan: SubscriptionPlan;
  renewsAt: string;
  isDemo: boolean;
  members: CompanyTeamMember[];
  projects: CompanyProjectRecord[];
  activeProjectId: string;
}

export const SAAS_COMPANY_STORAGE_KEY = "abrigada_saas_company_v1";

function formatDateRu(d: Date): string {
  return d.toLocaleDateString("ru-RU");
}

function addDaysRu(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return formatDateRu(d);
}

/**
 * Creates a clean empty construction object pre-populated with the company's own details.
 */
export function createEmptyProjectState(params: {
  projectName?: string;
  address?: string;
  companyName: string;
  bin: string;
  companyAddress: string;
  directorName: string;
}): PtoWorkspaceState {
  const today = formatDateRu(new Date());
  return {
    project: {
      name: params.projectName?.trim() || "Новый строительный объект",
      address:
        params.address?.trim() ||
        params.companyAddress ||
        "Республика Казахстан, г. Астана",
      contractNumber: "№ 01-2026",
      contractDate: today,
      buildings: [{ id: `bld-${Date.now()}`, name: "Основное здание" }],
      customer: {
        name: 'ТОО "Заказчик"',
        bin: "000000000000",
        address: "Республика Казахстан",
        director: "ФИО директора Заказчика",
      },
      contractor: {
        name: params.companyName,
        bin: params.bin,
        address: params.companyAddress || "Республика Казахстан",
        director: params.directorName || "ФИО директора",
      },
      techSupervision: {
        organization: 'ТОО "Технадзор"',
        expert: "ФИО эксперта технадзора",
      },
      authorSupervision: {
        organization: 'ТОО "Проектировщик"',
        gslLicense: "ГСЛ №...",
        expert: "ФИО автора проекта",
      },
      subcontractors: [],
      avrSettings: {
        overheadPercent: 8.6,
        profitPercent: 5,
        contingencyPercent: 3,
        kPer: 1.0,
        kDiscount: 1.0,
        vatPercent: 16,
      },
    },
    disciplines: [
      {
        id: `disc-as-${Date.now()}`,
        buildingId: `bld-${Date.now()}`,
        code: "АС",
        title: "Архитектурно-строительные решения",
        estimateFiles: [],
        sections: [
          {
            id: `sec-${Date.now()}`,
            title: "Раздел 1. Основные строительные работы (загрузите смету SANA)",
            subsections: [
              {
                id: `sub-${Date.now()}`,
                code: "АС-01",
                title: "Подраздел 1 — загрузите файл Excel/PDF SANA выше",
                subcontractorId: null,
                linkedSheetIds: [],
                items: [],
              },
            ],
          },
        ],
      },
    ],
    albums: [],
    sheets: [],
    invoices: [],
    certificates: [],
    asrPackages: [],
    supplyRequests: [],
  };
}

/**
 * Ensures buildingId of initial empty discipline matches project.buildings[0].id
 */
export function buildCleanProjectRecord(params: {
  projectName?: string;
  address?: string;
  companyName: string;
  bin: string;
  companyAddress: string;
  directorName: string;
}): CompanyProjectRecord {
  const st = createEmptyProjectState(params);
  const bldId = st.project.buildings[0].id;
  st.disciplines = st.disciplines.map((d) => ({ ...d, buildingId: bldId }));
  return {
    id: `proj-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    createdAt: new Date().toISOString(),
    isDemo: false,
    state: st,
  };
}

/**
 * Full pre-populated Demo Company Account (Business Plan, Kokshetau TBO АС / ОВ / ВК)
 */
export function createDemoCompanyAccount(): SaasCompanyAccount {
  const demoProjectId = "proj-demo-tbo-kokshetau";
  return {
    companyId: "comp-demo-bsa",
    companyName: 'ТОО "BSA Building LTD" (Демо)',
    bin: "970740000659",
    address: "Акмолинская обл., г. Кокшетау, ул. Абая, д. 84",
    directorName: "Мукжанова Д.М.",
    contact: "demo@abrigada.kz",
    plan: "BUSINESS",
    renewsAt: addDaysRu(30),
    isDemo: true,
    members: [
      {
        id: "mem-1",
        fullName: "Мукжанова Д.М.",
        contact: "director@bsabuilding.kz",
        role: "DIRECTOR",
        isOwner: true,
        invitedAt: "20.03.2026",
      },
      {
        id: "mem-2",
        fullName: "Сериков А.К.",
        contact: "pto@bsabuilding.kz",
        role: "PTO",
        invitedAt: "21.03.2026",
      },
      {
        id: "mem-3",
        fullName: "Нургалиева А.Е.",
        contact: "buh@bsabuilding.kz",
        role: "ACCOUNTANT",
        invitedAt: "21.03.2026",
      },
      {
        id: "mem-4",
        fullName: "Ахметов Б.С.",
        contact: "snab@bsabuilding.kz",
        role: "SUPPLIER",
        invitedAt: "22.03.2026",
      },
      {
        id: "mem-5",
        fullName: "Касымов Д.Р.",
        contact: "+7 701 555 44 33",
        role: "FOREMAN",
        invitedAt: "22.03.2026",
      },
      {
        id: "mem-6",
        fullName: "Иванов С.П. (ИП Иванов)",
        contact: "+7 707 812 19 04",
        role: "CONTRACTOR",
        invitedAt: "23.03.2026",
      },
    ],
    projects: [
      {
        id: demoProjectId,
        createdAt: "2026-03-20T09:00:00.000Z",
        isDemo: true,
        state: createInitialPtoDemoState(),
      },
    ],
    activeProjectId: demoProjectId,
  };
}

export function loadSaasCompany(): SaasCompanyAccount | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SAAS_COMPANY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaasCompanyAccount;
    if (
      parsed?.companyId &&
      Array.isArray(parsed.projects) &&
      parsed.projects.length > 0
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSaasCompany(account: SaasCompanyAccount): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      SAAS_COMPANY_STORAGE_KEY,
      JSON.stringify(account)
    );
  } catch {
    // ignore storage quota errors
  }
}

export function registerNewCompany(input: {
  companyName: string;
  bin: string;
  directorName: string;
  contact: string;
  address?: string;
  plan: SubscriptionPlan;
  includeDemoProject: boolean;
}): SaasCompanyAccount {
  const companyId = `comp-${Date.now()}`;
  const cleanCompanyName = input.companyName.trim() || 'ТОО "СтройКомпания РК"';
  const cleanBin = input.bin.replace(/\D/g, "").slice(0, 12) || "240140012345";
  const cleanDirector = input.directorName.trim() || "Руководитель компании";
  const cleanAddress = input.address?.trim() || "Республика Казахстан, г. Астана";

  const firstProject: CompanyProjectRecord = input.includeDemoProject
    ? {
        id: `proj-demo-${Date.now()}`,
        createdAt: new Date().toISOString(),
        isDemo: true,
        state: createInitialPtoDemoState(),
      }
    : buildCleanProjectRecord({
        projectName: `Первый объект — ${cleanCompanyName}`,
        address: cleanAddress,
        companyName: cleanCompanyName,
        bin: cleanBin,
        companyAddress: cleanAddress,
        directorName: cleanDirector,
      });

  const account: SaasCompanyAccount = {
    companyId,
    companyName: cleanCompanyName,
    bin: cleanBin,
    address: cleanAddress,
    directorName: cleanDirector,
    contact: input.contact.trim(),
    plan: input.plan,
    renewsAt: addDaysRu(30),
    isDemo: false,
    members: [
      {
        id: `mem-owner-${Date.now()}`,
        fullName: cleanDirector,
        contact: input.contact.trim(),
        role: "DIRECTOR",
        isOwner: true,
        invitedAt: formatDateRu(new Date()),
      },
    ],
    projects: [firstProject],
    activeProjectId: firstProject.id,
  };

  saveSaasCompany(account);
  return account;
}

export function loginDemoCompany(): SaasCompanyAccount {
  const demo = createDemoCompanyAccount();
  saveSaasCompany(demo);
  return demo;
}

export function logoutSaasCompany(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SAAS_COMPANY_STORAGE_KEY);
  } catch {
    // ignore
  }
}
