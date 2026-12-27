"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Crown,
  Download,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FolderPlus,
  HardHat,
  Laptop,
  Layers,
  Loader2,
  Package,
  Plus,
  RotateCcw,
  Scale,
  Smartphone,
  Upload,
  UserCircle2,
} from "lucide-react";
import {
  PTO_ROLE_LABELS,
  PtoAccountingInvoice,
  PtoAsrPackage,
  PtoDiscipline,
  PtoQualityCertificate,
  PtoSupplyRequest,
  PtoUserRole,
  PtoWorkspaceState,
  STANDARD_DISCIPLINE_MARKS,
} from "@/lib/pto/types";
import { createInitialPtoDemoState } from "@/lib/pto/demoSeed";
import {
  SAAS_PLANS,
  SaasCompanyAccount,
  SubscriptionPlan,
  buildCleanProjectRecord,
  createDemoCompanyAccount,
  loadSaasCompany,
  logoutSaasCompany,
  saveSaasCompany,
} from "@/lib/pto/companyStore";
import {
  calculateAvrRk,
  classifySanaKind,
  computePtoFinancialAnalytics,
  exportConsolidatedAvrToExcel,
  findDisciplineAndSubsection,
  parseBlueprintPdfAlbum,
  parseSanaEstimateFile,
} from "@/lib/pto/sanaEngine";
import { preloadSheetImages } from "@/lib/pto/pdfMediaStore";
import { exportA4ElementToPdf } from "@/lib/pdfExport";
import {
  AsrPrintPackageModal,
  BlueprintVectorPreview,
} from "./AsrPrintPackageModal";
import {
  AccountingOverpaymentsTab,
  SupplyChainRoleTab,
} from "./PtoSupplyAndAccountingTabs";
import { CompanyProfileBillingTab } from "./CompanyProfileBillingTab";

type PtoTabId =
  | "project"
  | "estimates"
  | "docs"
  | "overpayments"
  | "supply"
  | "profile";

function fmtKzt(n: number): string {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(
    Math.round(n)
  );
}

export function PtoSanaWorkspace() {
  const router = useRouter();
  const [company, setCompany] = useState<SaasCompanyAccount>(() =>
    createDemoCompanyAccount()
  );
  const [hydrated, setHydrated] = useState(false);
  const [mobilePreviewMode, setMobilePreviewMode] = useState(false);

  const [activeTab, setActiveTab] = useState<PtoTabId>("estimates");
  const [activeRole, setActiveRole] = useState<PtoUserRole>("PTO");
  const [selectedBuildingId, setSelectedBuildingId] = useState<string>("all");
  const [selectedDisciplineId, setSelectedDisciplineId] =
    useState<string>("all");

  // Derived active project state for current companyId
  const activeProjectRecord = useMemo(() => {
    return (
      company.projects.find((p) => p.id === company.activeProjectId) ??
      company.projects[0]
    );
  }, [company.activeProjectId, company.projects]);

  const state = activeProjectRecord.state;

  const setState: React.Dispatch<React.SetStateAction<PtoWorkspaceState>> = (
    updater
  ) => {
    setCompany((prev) => {
      const targetId = prev.activeProjectId || prev.projects[0]?.id;
      return {
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== targetId) return p;
          const nextState =
            typeof updater === "function" ? updater(p.state) : updater;
          return { ...p, state: nextState };
        }),
      };
    });
  };

  // Selection of completed items per subsection for 1-click ASR
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [openAsrModalId, setOpenAsrModalId] = useState<string | null>(null);

  // Add Discipline modal inline state
  const [addingDiscipline, setAddingDiscipline] = useState(false);
  const [newMarkCode, setNewMarkCode] = useState("КЖ");
  const [customMarkCode, setCustomMarkCode] = useState("");
  const [newMarkBuildingId, setNewMarkBuildingId] = useState("bld-abk");

  // Upload refs
  const sanaUploadRef = useRef<HTMLInputElement>(null);
  const rpUploadRef = useRef<HTMLInputElement>(null);
  const [uploadTargetDiscId, setUploadTargetDiscId] = useState<string>("");
  const [uploadingBanner, setUploadingBanner] = useState<string | null>(null);
  const [showAllPdfPagesByDisc, setShowAllPdfPagesByDisc] = useState<
    Record<string, boolean>
  >({});

  // Quick manual line-item adder (inline per subsection)
  const [addingItemSubId, setAddingItemSubId] = useState<string | null>(null);
  const [manualItemCode, setManualItemCode] = useState("");
  const [manualItemName, setManualItemName] = useState("");
  const [manualItemUnit, setManualItemUnit] = useState("м3");
  const [manualItemQty, setManualItemQty] = useState("1");
  const [manualItemPrice, setManualItemPrice] = useState("0");

  // Add Building / Subcontractor inline inputs
  const [newBuildingName, setNewBuildingName] = useState("");
  const [newSubName, setNewSubName] = useState("");
  const [newSubSpec, setNewSubSpec] = useState("");
  const [newSubDirector, setNewSubDirector] = useState("");

  // Consolidated AVR state
  const [avrNumber, setAvrNumber] = useState("№ 01-2026");
  const [avrPeriod, setAvrPeriod] = useState("Апрель 2026");
  const [selectedAvrSubIds, setSelectedAvrSubIds] = useState<string[]>([
    "sub-as-pit",
    "sub-as-fl2000",
    "sub-ov-p1",
    "sub-vk-v1k1",
  ]);
  const [exportingAvrPdf, setExportingAvrPdf] = useState(false);
  const avrPrintRef = useRef<HTMLDivElement>(null);

  // Hydrate persisted multi-tenant company workspace
  useEffect(() => {
    const stored = loadSaasCompany();
    if (stored) {
      setCompany(stored);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveSaasCompany(company);
  }, [hydrated, company]);

  // Preload real uploaded PDF page images from IndexedDB for current project
  useEffect(() => {
    const uploadedIds = state.sheets
      .filter((s) => s.hasUploadedImage)
      .map((s) => s.id);
    if (uploadedIds.length > 0) {
      void preloadSheetImages(uploadedIds);
    }
  }, [state.sheets]);

  // Company-level handlers
  const handleSelectProject = (projectId: string) => {
    setCompany((prev) => ({ ...prev, activeProjectId: projectId }));
    setCheckedItems({});
    setSelectedBuildingId("all");
    setSelectedDisciplineId("all");
    const target = company.projects.find((p) => p.id === projectId);
    if (target) {
      const subIds = target.state.disciplines.flatMap((d) =>
        d.sections.flatMap((s) => s.subsections.map((sub) => sub.id))
      );
      setSelectedAvrSubIds(subIds.slice(0, 6));
    }
  };

  const handleCreateEmptyProject = (name: string, address: string) => {
    const planSpec = SAAS_PLANS[company.plan];
    if (company.projects.length >= planSpec.maxProjects) return;
    const rec = buildCleanProjectRecord({
      projectName: name,
      address,
      companyName: company.companyName,
      bin: company.bin,
      companyAddress: company.address,
      directorName: company.directorName,
    });
    setCompany((prev) => ({
      ...prev,
      projects: [rec, ...prev.projects],
      activeProjectId: rec.id,
    }));
    setCheckedItems({});
    setSelectedBuildingId("all");
    setSelectedDisciplineId("all");
    setSelectedAvrSubIds([]);
    setActiveTab("estimates");
  };

  const handleLoadDemoProject = () => {
    const planSpec = SAAS_PLANS[company.plan];
    if (company.projects.length >= planSpec.maxProjects) return;
    const demoRec = {
      id: `proj-demo-${Date.now()}`,
      createdAt: new Date().toISOString(),
      isDemo: true,
      state: createInitialPtoDemoState(),
    };
    setCompany((prev) => ({
      ...prev,
      projects: [demoRec, ...prev.projects],
      activeProjectId: demoRec.id,
    }));
    setCheckedItems({});
    setSelectedBuildingId("all");
    setSelectedDisciplineId("all");
    setSelectedAvrSubIds([
      "sub-as-pit",
      "sub-as-fl2000",
      "sub-ov-p1",
      "sub-vk-v1k1",
    ]);
    setActiveTab("estimates");
  };

  const handleChangePlan = (nextPlan: SubscriptionPlan) => {
    setCompany((prev) => ({ ...prev, plan: nextPlan }));
  };

  const handleUpdateCompanyInfo = (patch: {
    companyName?: string;
    bin?: string;
    address?: string;
    directorName?: string;
    contact?: string;
  }) => {
    setCompany((prev) => ({ ...prev, ...patch }));
  };

  const handleInviteMember = (input: {
    fullName: string;
    contact: string;
    role: PtoUserRole;
  }) => {
    const planSpec = SAAS_PLANS[company.plan];
    if (company.members.length >= planSpec.maxUsers) return;
    setCompany((prev) => ({
      ...prev,
      members: [
        ...prev.members,
        {
          id: `mem-${Date.now()}`,
          fullName: input.fullName,
          contact: input.contact,
          role: input.role,
          invitedAt: new Date().toLocaleDateString("ru-RU"),
        },
      ],
    }));
  };

  const handleRemoveMember = (memberId: string) => {
    setCompany((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.id !== memberId || m.isOwner),
    }));
  };

  const handleLogoutToLanding = () => {
    logoutSaasCompany();
    router.push("/");
  };

  const analytics = useMemo(() => computePtoFinancialAnalytics(state), [state]);

  const visibleDisciplines = useMemo(() => {
    return state.disciplines.filter((d) => {
      if (selectedBuildingId !== "all" && d.buildingId !== selectedBuildingId) {
        return false;
      }
      if (
        selectedDisciplineId !== "all" &&
        d.id !== selectedDisciplineId
      ) {
        return false;
      }
      return true;
    });
  }, [selectedBuildingId, selectedDisciplineId, state.disciplines]);

  const handleResetDemo = () => {
    const fresh = createInitialPtoDemoState();
    setState(fresh);
    setCheckedItems({});
    setSelectedBuildingId("all");
    setSelectedDisciplineId("all");
  };

  // Add a new discipline mark (standard or custom)
  const handleAddDiscipline = () => {
    const code = (customMarkCode.trim() || newMarkCode).toUpperCase();
    if (!code) return;
    const preset = STANDARD_DISCIPLINE_MARKS.find((m) => m.code === code);
    const bldId = newMarkBuildingId || state.project.buildings[0]?.id || "bld-abk";
    const newDisc: PtoDiscipline = {
      id: `disc-${code.toLowerCase()}-${Date.now()}`,
      buildingId: bldId,
      code,
      title: preset?.title || `Раздел проектной документации ${code}`,
      estimateFiles: [],
      sections: [
        {
          id: `sec-${Date.now()}`,
          title: `Раздел 1. Основные работы (${code})`,
          subsections: [
            {
              id: `sub-${Date.now()}`,
              code: `${code}-01`,
              title: `Подраздел 1 (${code}) — загрузите смету SANA`,
              subcontractorId: null,
              linkedSheetIds: [],
              items: [],
            },
          ],
        },
      ],
    };
    setState((prev) => ({
      ...prev,
      disciplines: [...prev.disciplines, newDisc],
    }));
    setSelectedDisciplineId(newDisc.id);
    setCustomMarkCode("");
    setAddingDiscipline(false);
  };

  // Upload SANA 9-column Excel/CSV/Real PDF estimate into a discipline
  const handleUploadSanaFile = async (file: File, discId: string) => {
    const disc = state.disciplines.find((d) => d.id === discId);
    if (!disc) return;
    setUploadingBanner(`Читаю и разбираю смету «${file.name}»...`);
    try {
      const { sections, itemCount, usedFallbackRow } =
        await parseSanaEstimateFile(file, disc.code);

      // Auto-link any real graphic sheets already uploaded for this discipline
      const existingGraphicIds = state.sheets
        .filter((s) => s.disciplineId === discId && s.isGraphic)
        .map((s) => s.id);

      const enrichedSections = sections.map((sec) => ({
        ...sec,
        subsections: sec.subsections.map((sub) => ({
          ...sub,
          linkedSheetIds:
            sub.linkedSheetIds.length > 0
              ? sub.linkedSheetIds
              : existingGraphicIds,
        })),
      }));

      const newSubIds = enrichedSections.flatMap((sec) =>
        sec.subsections.map((sub) => sub.id)
      );

      setState((prev) => ({
        ...prev,
        disciplines: prev.disciplines.map((d) => {
          if (d.id !== discId) return d;
          // Remove empty starter placeholder sections once real estimate data is uploaded
          const nonEmptyExisting = d.sections.filter((sec) =>
            sec.subsections.some((sub) => sub.items.length > 0)
          );
          return {
            ...d,
            estimateFiles: [...d.estimateFiles, file.name],
            sections: [...nonEmptyExisting, ...enrichedSections],
          };
        }),
      }));

      // Automatically include newly loaded subsections in Consolidated AVR selection
      if (newSubIds.length > 0) {
        setSelectedAvrSubIds((prev) =>
          Array.from(new Set([...prev, ...newSubIds]))
        );
      }

      setUploadingBanner(
        usedFallbackRow
          ? `Файл «${file.name}» загружен в раздел ${disc.code} (скан или нестандартная таблица). Создана редактируемая строка — можно сразу добавлять позиции и формировать АСР / АВР!`
          : `✓ Смета «${file.name}» загружена в раздел ${disc.code}: распознано ${itemCount} поз. Кнопки «Сформировать АСР» и «Сводный АВР» готовы к работе!`
      );
    } catch (err) {
      setUploadingBanner(
        `Ошибка чтения «${file.name}»: ${
          err instanceof Error ? err.message : "проверьте формат файла"
        }`
      );
    } finally {
      window.setTimeout(() => setUploadingBanner(null), 6500);
    }
  };

  // Upload Working Project REAL PDF Album or Drawing Image into a discipline
  const handleUploadBlueprintAlbum = async (file: File, discId: string) => {
    const disc = state.disciplines.find((d) => d.id === discId);
    if (!disc) return;
    setUploadingBanner(
      `Открываю «${file.name}» и извлекаю оригинальные листы чертежей...`
    );
    try {
      const { album, sheets } = await parseBlueprintPdfAlbum(
        file,
        disc.id,
        disc.code,
        (msg) => setUploadingBanner(msg)
      );
      const graphicIds = sheets.filter((s) => s.isGraphic).map((s) => s.id);
      const allNewSheetIds = sheets.map((s) => s.id);
      const attachIds =
        graphicIds.length > 0 ? graphicIds : allNewSheetIds.slice(0, 3);

      setState((prev) => {
        // Replace old demo-only sheets (without real uploaded images) in this discipline
        const existingRealSheets = prev.sheets.filter(
          (s) => s.disciplineId !== discId || Boolean(s.hasUploadedImage)
        );
        const removedDemoIds = new Set(
          prev.sheets
            .filter((s) => s.disciplineId === discId && !s.hasUploadedImage)
            .map((s) => s.id)
        );

        return {
          ...prev,
          albums: [...prev.albums, album],
          sheets: [...existingRealSheets, ...sheets],
          // Link real extracted PDF pages to subsections in THIS discipline
          disciplines: prev.disciplines.map((d) =>
            d.id === discId
              ? {
                  ...d,
                  sections: d.sections.map((sec) => ({
                    ...sec,
                    subsections: sec.subsections.map((sub) => {
                      const keptRealLinks = sub.linkedSheetIds.filter(
                        (id) => !removedDemoIds.has(id)
                      );
                      return {
                        ...sub,
                        linkedSheetIds:
                          keptRealLinks.length > 0
                            ? Array.from(new Set([...keptRealLinks, ...attachIds]))
                            : attachIds,
                      };
                    }),
                  })),
                }
              : d
          ),
        };
      });

      setUploadingBanner(
        `✓ Альбом РП «${file.name}» (${disc.code}): извлечено ${sheets.length} оригинальных стр. из PDF (графических: ${graphicIds.length}). Вы можете выбрать любые страницы прямо под заголовком раздела.`
      );
    } catch (err) {
      setUploadingBanner(
        `Не удалось открыть «${file.name}»: ${
          err instanceof Error ? err.message : "проверьте файл PDF/изображение"
        }`
      );
    } finally {
      window.setTimeout(() => setUploadingBanner(null), 6500);
    }
  };

  // Add a manual work/material line item to any subsection (super user-friendly fallback)
  const handleAddManualItem = (discId: string, subsectionId: string) => {
    const cleanName = manualItemName.trim();
    if (!cleanName) return;
    const qty = Number(manualItemQty) > 0 ? Number(manualItemQty) : 1;
    const price = Number(manualItemPrice) >= 0 ? Number(manualItemPrice) : 0;
    const code = manualItemCode.trim();

    setState((prev) => ({
      ...prev,
      disciplines: prev.disciplines.map((d) =>
        d.id !== discId
          ? d
          : {
              ...d,
              sections: d.sections.map((sec) => ({
                ...sec,
                subsections: sec.subsections.map((sub) => {
                  if (sub.id !== subsectionId) return sub;
                  const nextSeq = sub.items.length + 1;
                  return {
                    ...sub,
                    items: [
                      ...sub.items,
                      {
                        id: `manual-${Date.now()}`,
                        rowOrder: nextSeq,
                        localPosNo: String(nextSeq),
                        normCode: code || `${d.code}-${nextSeq}`,
                        kind: classifySanaKind(code, cleanName),
                        name: cleanName,
                        unit: manualItemUnit.trim() || "шт",
                        planQty: qty,
                        unitPriceKzt: Math.round(price),
                        planTotalKzt: Math.round(qty * price),
                        originCountry: "Казахстан",
                        factQty: qty,
                        factUnitPriceKzt: Math.round(price),
                        closedInAsrId: null,
                      },
                    ],
                  };
                }),
              })),
            }
      ),
    }));

    setSelectedAvrSubIds((prev) =>
      prev.includes(subsectionId) ? prev : [...prev, subsectionId]
    );
    setManualItemCode("");
    setManualItemName("");
    setManualItemQty("1");
    setManualItemPrice("0");
    setAddingItemSubId(null);
  };

  // Toggle graphic sheet link on a subsection
  const handleToggleSheetLink = (
    discId: string,
    subsectionId: string,
    sheetId: string
  ) => {
    setState((prev) => ({
      ...prev,
      disciplines: prev.disciplines.map((d) =>
        d.id !== discId
          ? d
          : {
              ...d,
              sections: d.sections.map((sec) => ({
                ...sec,
                subsections: sec.subsections.map((sub) => {
                  if (sub.id !== subsectionId) return sub;
                  const exists = sub.linkedSheetIds.includes(sheetId);
                  return {
                    ...sub,
                    linkedSheetIds: exists
                      ? sub.linkedSheetIds.filter((id) => id !== sheetId)
                      : [...sub.linkedSheetIds, sheetId],
                  };
                }),
              })),
            }
      ),
    }));
  };

  // Assign subcontractor to a subsection
  const handleAssignSubcontractor = (
    discId: string,
    subsectionId: string,
    subcontractorId: string | null
  ) => {
    setState((prev) => ({
      ...prev,
      disciplines: prev.disciplines.map((d) =>
        d.id !== discId
          ? d
          : {
              ...d,
              sections: d.sections.map((sec) => ({
                ...sec,
                subsections: sec.subsections.map((sub) =>
                  sub.id === subsectionId ? { ...sub, subcontractorId } : sub
                ),
              })),
            }
      ),
    }));
  };

  // Update Fact qty or Fact price inline in SANA table
  const handleUpdateLineItemFact = (
    discId: string,
    subsectionId: string,
    itemId: string,
    patch: { factQty?: number; factUnitPriceKzt?: number }
  ) => {
    setState((prev) => ({
      ...prev,
      disciplines: prev.disciplines.map((d) =>
        d.id !== discId
          ? d
          : {
              ...d,
              sections: d.sections.map((sec) => ({
                ...sec,
                subsections: sec.subsections.map((sub) =>
                  sub.id !== subsectionId
                    ? sub
                    : {
                        ...sub,
                        items: sub.items.map((it) =>
                          it.id === itemId ? { ...it, ...patch } : it
                        ),
                      }
                ),
              })),
            }
      ),
    }));
  };

  // MODULE 1: Generate 1-Click ASR Print Package & Mark Items Closed!
  const handleGenerateAsr = (subsectionId: string) => {
    const found = findDisciplineAndSubsection(state.disciplines, subsectionId);
    if (!found) return;
    const { discipline, section, subsection } = found;

    const checkedIds = subsection.items
      .filter((it) => checkedItems[it.id])
      .map((it) => it.id);
    const targetItemIds =
      checkedIds.length > 0
        ? checkedIds
        : subsection.items.map((it) => it.id);

    const discSheetIds = state.sheets
      .filter((s) => s.disciplineId === discipline.id && s.isGraphic)
      .map((s) => s.id);
    const attachedSheetIds =
      subsection.linkedSheetIds.length > 0
        ? subsection.linkedSheetIds
        : discSheetIds;

    if (
      targetItemIds.length === 0 &&
      attachedSheetIds.length === 0 &&
      discipline.estimateFiles.length === 0
    ) {
      return;
    }

    const subCertIds = state.certificates
      .filter((c) => c.subsectionId === subsection.id)
      .map((c) => c.id);

    const nextSeq = String(state.asrPackages.length + 1).padStart(3, "0");
    const newAsr: PtoAsrPackage = {
      id: `asr-${Date.now()}`,
      actNumber: `АСР-${discipline.code}-${nextSeq}`,
      actDate: new Date().toLocaleDateString("ru-RU"),
      workStartDate: "24.03.2026",
      workEndDate: new Date().toLocaleDateString("ru-RU"),
      buildingId: discipline.buildingId,
      disciplineId: discipline.id,
      disciplineCode: discipline.code,
      sectionTitle: section.title,
      subsectionId: subsection.id,
      subsectionCode: subsection.code,
      subsectionTitle: subsection.title,
      subcontractorId: subsection.subcontractorId,
      itemIds: targetItemIds,
      linkedSheetIds: attachedSheetIds,
      certificateIds: subCertIds,
      nextWorkAllowed: `Выполнение последующих строительно-монтажных работ по разделу ${discipline.code}`,
      createdAt: new Date().toISOString(),
    };

    const closedSet = new Set(targetItemIds);

    setState((prev) => ({
      ...prev,
      asrPackages: [newAsr, ...prev.asrPackages],
      disciplines: prev.disciplines.map((d) =>
        d.id !== discipline.id
          ? d
          : {
              ...d,
              sections: d.sections.map((sec) => ({
                ...sec,
                subsections: sec.subsections.map((sub) =>
                  sub.id !== subsection.id
                    ? sub
                    : {
                        ...sub,
                        items: sub.items.map((it) =>
                          closedSet.has(it.id)
                            ? { ...it, closedInAsrId: newAsr.id }
                            : it
                        ),
                      }
                ),
              })),
            }
      ),
    }));

    setOpenAsrModalId(newAsr.id);
  };

  // Accounting & Supply mutation callbacks
  const handleAddInvoice = (inv: PtoAccountingInvoice) => {
    setState((prev) => ({
      ...prev,
      invoices: [inv, ...prev.invoices],
      // Sync linked estimate item fact quantities & unit prices immediately
      disciplines: inv.estimateItemId
        ? prev.disciplines.map((d) =>
            d.id !== inv.disciplineId
              ? d
              : {
                  ...d,
                  sections: d.sections.map((sec) => ({
                    ...sec,
                    subsections: sec.subsections.map((sub) =>
                      sub.id !== inv.subsectionId
                        ? sub
                        : {
                            ...sub,
                            subcontractorId:
                              inv.subcontractorId || sub.subcontractorId,
                            items: sub.items.map((it) =>
                              it.id === inv.estimateItemId
                                ? {
                                    ...it,
                                    factQty: inv.factQty,
                                    factUnitPriceKzt: inv.factUnitPriceKzt,
                                  }
                                : it
                            ),
                          }
                    ),
                  })),
                }
          )
        : prev.disciplines,
    }));
  };

  const handleDeleteInvoice = (id: string) => {
    setState((prev) => ({
      ...prev,
      invoices: prev.invoices.filter((i) => i.id !== id),
    }));
  };

  const handleAddCertificate = (cert: PtoQualityCertificate) => {
    setState((prev) => ({
      ...prev,
      certificates: [cert, ...prev.certificates],
    }));
  };

  const handleDeleteCertificate = (id: string) => {
    setState((prev) => ({
      ...prev,
      certificates: prev.certificates.filter((c) => c.id !== id),
    }));
  };

  const handleAddSupplyRequest = (req: PtoSupplyRequest) => {
    setState((prev) => ({
      ...prev,
      supplyRequests: [req, ...prev.supplyRequests],
    }));
  };

  const handleUpdateSupplyRequest = (
    id: string,
    patch: Partial<PtoSupplyRequest>
  ) => {
    setState((prev) => ({
      ...prev,
      supplyRequests: prev.supplyRequests.map((s) =>
        s.id === id ? { ...s, ...patch } : s
      ),
    }));
  };

  // Consolidated Multi-Discipline AVR computed items
  const allSubsectionsFlat = useMemo(() => {
    const out: Array<{
      disciplineId: string;
      disciplineCode: string;
      sectionTitle: string;
      subsectionId: string;
      subsectionCode: string;
      subsectionTitle: string;
      items: PtoDiscipline["sections"][number]["subsections"][number]["items"];
      hasClosedAsr: boolean;
    }> = [];
    for (const d of state.disciplines) {
      for (const sec of d.sections) {
        for (const sub of sec.subsections) {
          out.push({
            disciplineId: d.id,
            disciplineCode: d.code,
            sectionTitle: sec.title,
            subsectionId: sub.id,
            subsectionCode: sub.code,
            subsectionTitle: sub.title,
            items: sub.items,
            hasClosedAsr: sub.items.some((i) => Boolean(i.closedInAsrId)),
          });
        }
      }
    }
    return out;
  }, [state.disciplines]);

  const selectedAvrItems = useMemo(() => {
    const subSet = new Set(selectedAvrSubIds);
    return allSubsectionsFlat
      .filter((s) => subSet.has(s.subsectionId))
      .flatMap((s) =>
        s.items.map((it) => ({
          ...it,
          disciplineCode: s.disciplineCode,
          subsectionCode: s.subsectionCode,
        }))
      );
  }, [allSubsectionsFlat, selectedAvrSubIds]);

  const selectedAvrMarks = useMemo(
    () => Array.from(new Set(selectedAvrItems.map((i) => i.disciplineCode))),
    [selectedAvrItems]
  );

  const avrCalc = useMemo(
    () => calculateAvrRk(selectedAvrItems, state.project.avrSettings),
    [selectedAvrItems, state.project.avrSettings]
  );

  // Active ASR Modal lookup
  const activeAsr = useMemo(
    () => state.asrPackages.find((a) => a.id === openAsrModalId) ?? null,
    [openAsrModalId, state.asrPackages]
  );

  const tabs: Array<{
    id: PtoTabId;
    label: string;
    mobileLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
    businessOnly?: boolean;
  }> = [
    {
      id: "project",
      label: "Объекты и паспорт",
      mobileLabel: "Объекты",
      icon: Building2,
    },
    {
      id: "estimates",
      label: "Смета SANA / АСР",
      mobileLabel: "Смета/АСР",
      icon: Layers,
      badge: String(state.disciplines.length),
    },
    {
      id: "docs",
      label: "Пакеты АСР & АВР",
      mobileLabel: "АСР/АВР",
      icon: FileCheck2,
      badge: String(state.asrPackages.length),
    },
    {
      id: "supply",
      label: "Снабжение (RBAC)",
      mobileLabel: "Снабжение",
      icon: Package,
      badge: String(state.supplyRequests.length),
      businessOnly: true,
    },
    {
      id: "overpayments",
      label: "Аналитика и переплаты",
      mobileLabel: "Аналитика",
      icon: Scale,
      badge:
        analytics.totalLossRiskKzt > 0
          ? `+${Math.round(analytics.totalLossRiskKzt / 1000)}к`
          : undefined,
    },
    {
      id: "profile",
      label: "Профиль и тариф",
      mobileLabel: "Профиль",
      icon: UserCircle2,
    },
  ];

  // Exact 5-item Mobile PWA Bottom Nav: Объекты | Смета / АСР | Снабжение | Аналитика | Профиль
  const mobileBottomTabs: Array<{
    id: PtoTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "project", label: "Объекты", icon: Building2 },
    { id: "estimates", label: "Смета/АСР", icon: Layers },
    { id: "supply", label: "Снабжение", icon: Package },
    { id: "overpayments", label: "Аналитика", icon: Scale },
    { id: "profile", label: "Профиль", icon: UserCircle2 },
  ];

  const currentPlanSpec = SAAS_PLANS[company.plan];

  return (
    <div
      className={
        mobilePreviewMode
          ? "max-w-[430px] mx-auto border-[6px] border-navy-950 rounded-[32px] bg-slate-50 shadow-2xl overflow-hidden relative min-h-[760px] flex flex-col"
          : "flex flex-col lg:flex-row gap-5 pb-20 md:pb-6 items-start"
      }
    >
      {/* Hidden File Inputs for SANA & Blueprint PDF */}
      <input
        ref={sanaUploadRef}
        type="file"
        accept=".xlsx,.xls,.csv,.pdf,.txt"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f && uploadTargetDiscId) {
            void handleUploadSanaFile(f, uploadTargetDiscId);
            e.target.value = "";
          }
        }}
      />
      <input
        ref={rpUploadRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg,.webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f && uploadTargetDiscId) {
            void handleUploadBlueprintAlbum(f, uploadTargetDiscId);
            e.target.value = "";
          }
        }}
      />

      {/* ==================== DESKTOP LEFT SAAS SIDEBAR ==================== */}
      {!mobilePreviewMode && (
        <aside className="hidden lg:flex flex-col w-60 shrink-0 sticky top-20 bg-white rounded-2xl border border-graphite-200 shadow-sm overflow-hidden print:hidden">
          {/* Company Header */}
          <div className="p-4 bg-navy-950 text-white space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-sky-200 text-[10px] font-bold">
                <Crown className="w-3 h-3 text-amber-300" />
                Тариф «{currentPlanSpec.name}»
              </span>
              <span className="text-[10px] font-mono text-navy-200">
                {currentPlanSpec.priceKzt.toLocaleString("ru-RU")} ₸
              </span>
            </div>
            <div className="text-xs font-bold leading-snug truncate">
              {company.companyName}
            </div>
            <div className="text-[10.5px] font-mono text-navy-200">
              БИН {company.bin}
            </div>
          </div>

          {/* Multi-Project Switcher */}
          <div className="p-3 border-b border-graphite-100 space-y-1.5">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-graphite-500">
              Объект строительства
            </label>
            <select
              value={company.activeProjectId}
              onChange={(e) => handleSelectProject(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white text-xs font-semibold text-navy-950 truncate"
            >
              {company.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.state.project.name}
                </option>
              ))}
            </select>
          </div>

          {/* Sidebar Navigation */}
          <nav className="p-2 space-y-1 flex-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    active
                      ? "bg-navy-900 text-white shadow-sm"
                      : "text-graphite-700 hover:bg-graphite-100 hover:text-navy-950"
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </span>
                  {tab.badge && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        tab.id === "overpayments"
                          ? "bg-red-600 text-white"
                          : active
                          ? "bg-white/20 text-white"
                          : "bg-graphite-100 text-graphite-700"
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Desktop -> Mobile Preview Switch */}
          <div className="p-3 border-t border-graphite-100 bg-slate-50 space-y-2">
            <button
              type="button"
              onClick={() => setMobilePreviewMode(true)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-graphite-200 hover:border-navy-400 text-[11px] font-bold text-navy-950 transition-colors"
            >
              <Smartphone className="w-3.5 h-3.5 text-sky-700" />
              <span>Открыть мобильный PWA</span>
            </button>
          </div>
        </aside>
      )}

      {/* ==================== MAIN CONTENT AREA ==================== */}
      <div
        className={`flex-1 min-w-0 w-full space-y-4 ${
          mobilePreviewMode ? "p-3 pb-20 overflow-y-auto flex-1" : ""
        }`}
      >
        {/* Top Context Banner */}
        <div className="bg-navy-950 text-white rounded-2xl p-4 sm:p-5 shadow-md space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-400/20 text-sky-200 text-[10.5px] font-bold">
                  <HardHat className="w-3 h-3" />
                  {company.companyName} • {currentPlanSpec.name}
                </span>
                <span className="text-[11px] text-navy-200">
                  Договор {state.project.contractNumber} от{" "}
                  {state.project.contractDate}
                </span>
              </div>
              <h1 className="text-base sm:text-xl font-bold mt-1 leading-snug">
                {state.project.name}
              </h1>
              <p className="text-xs text-navy-200 mt-0.5">
                {state.project.address} • Заказчик:{" "}
                {state.project.customer.name} • Генподрядчик:{" "}
                {state.project.contractor.name}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {analytics.totalLossRiskKzt > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab("overpayments")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-sm transition-colors"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>
                    Переплаты: +{fmtKzt(analytics.totalLossRiskKzt)} ₸
                  </span>
                </button>
              )}

              <select
                value={activeRole}
                onChange={(e) => setActiveRole(e.target.value as PtoUserRole)}
                aria-label="Активная роль RBAC"
                className="px-2.5 py-1.5 rounded-xl bg-white/10 border border-white/20 text-xs font-semibold text-white focus:outline-none"
              >
                {(Object.keys(PTO_ROLE_LABELS) as PtoUserRole[]).map((r) => (
                  <option key={r} value={r} className="text-navy-950 bg-white">
                    Роль: {PTO_ROLE_LABELS[r].label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setMobilePreviewMode((v) => !v)}
                title={
                  mobilePreviewMode
                    ? "Вернуться в веб-версию (Desktop)"
                    : "Посмотреть мобильный режим PWA"
                }
                className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white"
              >
                {mobilePreviewMode ? (
                  <>
                    <Laptop className="w-3.5 h-3.5 text-sky-300" />
                    <span>Веб-версия</span>
                  </>
                ) : (
                  <>
                    <Smartphone className="w-3.5 h-3.5 text-sky-300" />
                    <span>PWA</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleResetDemo}
                title="Сбросить текущий объект к демо-данным (АС, ОВ, ВК)"
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-navy-200 hover:text-white"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Tablet Tab Strip (md to lg) */}
          {!mobilePreviewMode && (
            <div className="hidden md:flex lg:hidden flex-wrap items-center gap-1.5 pt-1 border-t border-white/10">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                      active
                        ? "bg-white text-navy-950 shadow-sm"
                        : "text-navy-100 hover:bg-white/10"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Quick 1-tap Mobile ASR / AVR sub-switch when in Estimates or Docs */}
          {(mobilePreviewMode || activeTab === "estimates" || activeTab === "docs") && (
            <div className="flex md:hidden items-center gap-1.5 pt-1 border-t border-white/10">
              <button
                type="button"
                onClick={() => setActiveTab("estimates")}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold ${
                  activeTab === "estimates"
                    ? "bg-white text-navy-950"
                    : "bg-white/10 text-navy-100"
                }`}
              >
                Смета и РП
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("docs")}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold ${
                  activeTab === "docs"
                    ? "bg-white text-navy-950"
                    : "bg-white/10 text-navy-100"
                }`}
              >
                Пакеты АСР ({state.asrPackages.length}) & АВР
              </button>
            </div>
          )}
        </div>

      {uploadingBanner && (
        <div className="px-4 py-2.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-semibold text-sky-900">
          {uploadingBanner}
        </div>
      )}

      {/* ==================== TAB 1: PROJECT CARD (FILLED ONCE) ==================== */}
      {activeTab === "project" && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-graphite-200 p-4 shadow-sm space-y-3">
            <h2 className="text-sm font-bold text-navy-950">
              Паспорт объекта строительства (автоподстановка в АСР и АВР)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="md:col-span-2">
                <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                  Наименование стройки
                </label>
                <input
                  type="text"
                  value={state.project.name}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      project: { ...prev.project, name: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-graphite-300"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                  Адрес объекта
                </label>
                <input
                  type="text"
                  value={state.project.address}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      project: { ...prev.project, address: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-graphite-300"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                    Договор подряда №
                  </label>
                  <input
                    type="text"
                    value={state.project.contractNumber}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        project: {
                          ...prev.project,
                          contractNumber: e.target.value,
                        },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-graphite-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                    Дата договора
                  </label>
                  <input
                    type="text"
                    value={state.project.contractDate}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        project: {
                          ...prev.project,
                          contractDate: e.target.value,
                        },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-graphite-300"
                  />
                </div>
              </div>
            </div>

            {/* Buildings inside project */}
            <div className="pt-2 border-t border-graphite-100 space-y-2">
              <div className="text-[11px] font-bold text-graphite-600">
                Здания и сооружения внутри стройки:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {state.project.buildings.map((b) => (
                  <span
                    key={b.id}
                    className="px-2.5 py-1 rounded-lg bg-navy-50 border border-navy-200 text-xs font-semibold text-navy-900"
                  >
                    {b.name}
                  </span>
                ))}
                <div className="inline-flex items-center gap-1">
                  <input
                    type="text"
                    value={newBuildingName}
                    onChange={(e) => setNewBuildingName(e.target.value)}
                    placeholder="Новое здание..."
                    className="px-2.5 py-1 rounded-lg border border-graphite-300 text-xs w-36"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newBuildingName.trim()) return;
                      setState((prev) => ({
                        ...prev,
                        project: {
                          ...prev.project,
                          buildings: [
                            ...prev.project.buildings,
                            {
                              id: `bld-${Date.now()}`,
                              name: newBuildingName.trim(),
                            },
                          ],
                        },
                      }));
                      setNewBuildingName("");
                    }}
                    className="px-2.5 py-1 rounded-lg bg-navy-900 text-white text-xs font-semibold"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 4 Official Sides */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* 1. Customer */}
            <div className="bg-white rounded-xl border border-graphite-200 p-4 shadow-sm space-y-2">
              <div className="font-bold text-navy-950">1. Заказчик</div>
              <input
                type="text"
                value={state.project.customer.name}
                onChange={(e) =>
                  setState((p) => ({
                    ...p,
                    project: {
                      ...p.project,
                      customer: { ...p.project.customer, name: e.target.value },
                    },
                  }))
                }
                placeholder="Наименование"
                className="w-full px-2.5 py-1.5 rounded-lg border border-graphite-300"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={state.project.customer.bin}
                  onChange={(e) =>
                    setState((p) => ({
                      ...p,
                      project: {
                        ...p.project,
                        customer: { ...p.project.customer, bin: e.target.value },
                      },
                    }))
                  }
                  placeholder="БИН"
                  className="px-2.5 py-1.5 rounded-lg border border-graphite-300 font-mono"
                />
                <input
                  type="text"
                  value={state.project.customer.director}
                  onChange={(e) =>
                    setState((p) => ({
                      ...p,
                      project: {
                        ...p.project,
                        customer: {
                          ...p.project.customer,
                          director: e.target.value,
                        },
                      },
                    }))
                  }
                  placeholder="ФИО директора"
                  className="px-2.5 py-1.5 rounded-lg border border-graphite-300"
                />
              </div>
              <input
                type="text"
                value={state.project.customer.address}
                onChange={(e) =>
                  setState((p) => ({
                    ...p,
                    project: {
                      ...p.project,
                      customer: {
                        ...p.project.customer,
                        address: e.target.value,
                      },
                    },
                  }))
                }
                placeholder="Адрес"
                className="w-full px-2.5 py-1.5 rounded-lg border border-graphite-300"
              />
            </div>

            {/* 2. General Contractor */}
            <div className="bg-white rounded-xl border border-graphite-200 p-4 shadow-sm space-y-2">
              <div className="font-bold text-navy-950">2. Генподрядчик</div>
              <input
                type="text"
                value={state.project.contractor.name}
                onChange={(e) =>
                  setState((p) => ({
                    ...p,
                    project: {
                      ...p.project,
                      contractor: {
                        ...p.project.contractor,
                        name: e.target.value,
                      },
                    },
                  }))
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-graphite-300"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={state.project.contractor.bin}
                  onChange={(e) =>
                    setState((p) => ({
                      ...p,
                      project: {
                        ...p.project,
                        contractor: {
                          ...p.project.contractor,
                          bin: e.target.value,
                        },
                      },
                    }))
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-graphite-300 font-mono"
                />
                <input
                  type="text"
                  value={state.project.contractor.director}
                  onChange={(e) =>
                    setState((p) => ({
                      ...p,
                      project: {
                        ...p.project,
                        contractor: {
                          ...p.project.contractor,
                          director: e.target.value,
                        },
                      },
                    }))
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-graphite-300"
                />
              </div>
              <input
                type="text"
                value={state.project.contractor.address}
                onChange={(e) =>
                  setState((p) => ({
                    ...p,
                    project: {
                      ...p.project,
                      contractor: {
                        ...p.project.contractor,
                        address: e.target.value,
                      },
                    },
                  }))
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-graphite-300"
              />
            </div>

            {/* 3. Technical Supervision */}
            <div className="bg-white rounded-xl border border-graphite-200 p-4 shadow-sm space-y-2">
              <div className="font-bold text-navy-950">
                3. Технический надзор
              </div>
              <input
                type="text"
                value={state.project.techSupervision.organization}
                onChange={(e) =>
                  setState((p) => ({
                    ...p,
                    project: {
                      ...p.project,
                      techSupervision: {
                        ...p.project.techSupervision,
                        organization: e.target.value,
                      },
                    },
                  }))
                }
                placeholder="Организация технадзора"
                className="w-full px-2.5 py-1.5 rounded-lg border border-graphite-300"
              />
              <input
                type="text"
                value={state.project.techSupervision.expert}
                onChange={(e) =>
                  setState((p) => ({
                    ...p,
                    project: {
                      ...p.project,
                      techSupervision: {
                        ...p.project.techSupervision,
                        expert: e.target.value,
                      },
                    },
                  }))
                }
                placeholder="ФИО эксперта"
                className="w-full px-2.5 py-1.5 rounded-lg border border-graphite-300"
              />
            </div>

            {/* 4. Author Supervision */}
            <div className="bg-white rounded-xl border border-graphite-200 p-4 shadow-sm space-y-2">
              <div className="font-bold text-navy-950">
                4. Авторский надзор (Проектировщик)
              </div>
              <input
                type="text"
                value={state.project.authorSupervision.organization}
                onChange={(e) =>
                  setState((p) => ({
                    ...p,
                    project: {
                      ...p.project,
                      authorSupervision: {
                        ...p.project.authorSupervision,
                        organization: e.target.value,
                      },
                    },
                  }))
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-graphite-300"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={state.project.authorSupervision.gslLicense}
                  onChange={(e) =>
                    setState((p) => ({
                      ...p,
                      project: {
                        ...p.project,
                        authorSupervision: {
                          ...p.project.authorSupervision,
                          gslLicense: e.target.value,
                        },
                      },
                    }))
                  }
                  placeholder="ГСЛ №..."
                  className="px-2.5 py-1.5 rounded-lg border border-graphite-300 font-mono"
                />
                <input
                  type="text"
                  value={state.project.authorSupervision.expert}
                  onChange={(e) =>
                    setState((p) => ({
                      ...p,
                      project: {
                        ...p.project,
                        authorSupervision: {
                          ...p.project.authorSupervision,
                          expert: e.target.value,
                        },
                      },
                    }))
                  }
                  placeholder="ФИО эксперта"
                  className="px-2.5 py-1.5 rounded-lg border border-graphite-300"
                />
              </div>
            </div>
          </div>

          {/* Subcontractors Directory */}
          <div className="bg-white rounded-xl border border-graphite-200 p-4 shadow-sm space-y-3">
            <div className="text-sm font-bold text-navy-950">
              Справочник субподрядчиков (привязываются к подразделам сметы)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {state.project.subcontractors.map((sc) => (
                <div
                  key={sc.id}
                  className="rounded-lg border border-graphite-200 bg-graphite-50/70 p-3 text-xs space-y-0.5"
                >
                  <div className="font-bold text-navy-950">{sc.name}</div>
                  <div className="text-navy-700 font-medium">
                    {sc.specialization}
                  </div>
                  <div className="text-[11px] text-graphite-500">
                    Рук.: {sc.director} • {sc.phone}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-1 text-xs">
              <input
                type="text"
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                placeholder="Новый субподрядчик (ИП / ТОО)"
                className="px-2.5 py-1.5 rounded-lg border border-graphite-300 flex-1 min-w-[180px]"
              />
              <input
                type="text"
                value={newSubSpec}
                onChange={(e) => setNewSubSpec(e.target.value)}
                placeholder="Профиль (напр. КМ / ЭОМ)"
                className="px-2.5 py-1.5 rounded-lg border border-graphite-300 w-44"
              />
              <input
                type="text"
                value={newSubDirector}
                onChange={(e) => setNewSubDirector(e.target.value)}
                placeholder="ФИО руководителя"
                className="px-2.5 py-1.5 rounded-lg border border-graphite-300 w-44"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newSubName.trim()) return;
                  setState((prev) => ({
                    ...prev,
                    project: {
                      ...prev.project,
                      subcontractors: [
                        ...prev.project.subcontractors,
                        {
                          id: `sub-${Date.now()}`,
                          name: newSubName.trim(),
                          bin: "",
                          director: newSubDirector.trim() || newSubName.trim(),
                          specialization: newSubSpec.trim() || "СМР",
                          phone: "",
                        },
                      ],
                    },
                  }));
                  setNewSubName("");
                  setNewSubSpec("");
                  setNewSubDirector("");
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-900 text-white font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Добавить</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: MULTI-DISCIPLINE SANA ESTIMATES & RP ALBUMS ==================== */}
      {activeTab === "estimates" && (
        <div className="space-y-4">
          {/* Building + Multi-Discipline Filter Strip */}
          <div className="bg-white rounded-xl border border-graphite-200 p-3.5 shadow-sm space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedBuildingId("all")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                    selectedBuildingId === "all"
                      ? "bg-navy-900 text-white border-navy-900"
                      : "bg-graphite-50 text-graphite-700 border-graphite-200"
                  }`}
                >
                  Все здания
                </button>
                {state.project.buildings.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBuildingId(b.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                      selectedBuildingId === b.id
                        ? "bg-navy-900 text-white border-navy-900"
                        : "bg-graphite-50 text-graphite-700 border-graphite-200"
                    }`}
                  >
                    {b.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Marks Filter Bar */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-graphite-100">
              <button
                type="button"
                onClick={() => setSelectedDisciplineId("all")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                  selectedDisciplineId === "all"
                    ? "bg-sky-700 text-white border-sky-700"
                    : "bg-white text-graphite-700 border-graphite-300 hover:bg-graphite-50"
                }`}
              >
                Все разделы ({state.disciplines.length})
              </button>
              {state.disciplines
                .filter(
                  (d) =>
                    selectedBuildingId === "all" ||
                    d.buildingId === selectedBuildingId
                )
                .map((d) => {
                  const active = selectedDisciplineId === d.id;
                  const stat = analytics.byDiscipline.find(
                    (x) => x.disciplineId === d.id
                  );
                  const hasBad =
                    stat && stat.overpayKzt + stat.unbudgetedKzt > 0;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setSelectedDisciplineId(d.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                        active
                          ? "bg-navy-900 text-white border-navy-900"
                          : hasBad
                          ? "bg-red-50 text-red-900 border-red-200 hover:bg-red-100"
                          : "bg-white text-graphite-700 border-graphite-300 hover:bg-graphite-50"
                      }`}
                    >
                      <span>{d.code}</span>
                      {hasBad && (
                        <span className="w-2 h-2 rounded-full bg-red-500" />
                      )}
                    </button>
                  );
                })}

              <button
                type="button"
                onClick={() => setAddingDiscipline((v) => !v)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border border-dashed border-navy-400 text-navy-900 hover:bg-navy-50"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>+ Добавить раздел</span>
              </button>
            </div>

            {addingDiscipline && (
              <div className="p-3 rounded-lg bg-navy-50/70 border border-navy-200 flex flex-wrap items-center gap-2 text-xs">
                <select
                  value={newMarkBuildingId}
                  onChange={(e) => setNewMarkBuildingId(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white"
                >
                  {state.project.buildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <select
                  value={newMarkCode}
                  onChange={(e) => setNewMarkCode(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white font-semibold"
                >
                  {STANDARD_DISCIPLINE_MARKS.map((m) => (
                    <option key={m.code} value={m.code}>
                      {m.code} — {m.title}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={customMarkCode}
                  onChange={(e) => setCustomMarkCode(e.target.value)}
                  placeholder="Или своя марка (напр. АТХ)"
                  className="px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white w-48"
                />
                <button
                  type="button"
                  onClick={handleAddDiscipline}
                  className="px-3.5 py-1.5 rounded-lg bg-navy-900 text-white font-semibold"
                >
                  Создать раздел
                </button>
              </div>
            )}
          </div>

          {/* Discipline Cards (SANA Estimate Tree + Linked RP Graphic Sheets + 1-Click ASR) */}
          {visibleDisciplines.map((disc) => {
            const buildingName =
              state.project.buildings.find((b) => b.id === disc.buildingId)
                ?.name || "Здание";
            const discAlbums = state.albums.filter(
              (a) => a.disciplineId === disc.id
            );
            const discSheets = state.sheets.filter(
              (s) => s.disciplineId === disc.id
            );
            const graphicSheets = discSheets.filter((s) => s.isGraphic);
            const filteredOutCount = discSheets.length - graphicSheets.length;
            const showAllPages = Boolean(showAllPdfPagesByDisc[disc.id]);
            const displayedSheets = showAllPages ? discSheets : graphicSheets;
            const hasUploadedAnyFile =
              disc.estimateFiles.length > 0 || discAlbums.length > 0;

            return (
              <div
                key={disc.id}
                className="bg-white rounded-2xl border border-graphite-200 shadow-sm overflow-hidden"
              >
                {/* Discipline Header */}
                <div className="px-4 py-3 bg-graphite-50 border-b border-graphite-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="px-2.5 py-1 rounded-lg bg-navy-900 text-white text-xs font-extrabold">
                      {disc.code}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-navy-950 truncate">
                        {disc.title}
                      </div>
                      <div className="text-[11px] text-graphite-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span>{buildingName}</span>
                        <span>•</span>
                        <span
                          className={
                            disc.estimateFiles.length > 0
                              ? "text-emerald-700 font-semibold"
                              : ""
                          }
                        >
                          {disc.estimateFiles.length > 0
                            ? `✓ Смет: ${disc.estimateFiles.length}`
                            : "Смет: 0"}
                        </span>
                        <span>•</span>
                        <span
                          className={
                            discAlbums.length > 0
                              ? "text-sky-800 font-semibold"
                              : ""
                          }
                        >
                          {discAlbums.length > 0
                            ? `✓ Альбомов РП: ${discAlbums.length} (${discSheets.length} стр.)`
                            : "Альбомов РП: 0"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setUploadTargetDiscId(disc.id);
                        sanaUploadRef.current?.click();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold shadow-sm"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Загрузить смету (Excel/PDF)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUploadTargetDiscId(disc.id);
                        rpUploadRef.current?.click();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-navy-300 bg-white hover:bg-navy-50 text-navy-900 text-[11px] font-semibold"
                    >
                      <FileText className="w-3.5 h-3.5 text-navy-700" />
                      <span>Загрузить альбом РП (PDF / фото)</span>
                    </button>
                  </div>
                </div>

                {/* Uploaded Files Status Pills */}
                {hasUploadedAnyFile && (
                  <div className="px-4 py-2 bg-emerald-50/50 border-b border-emerald-100 flex flex-wrap items-center gap-1.5 text-[11px]">
                    {disc.estimateFiles.map((fname, idx) => (
                      <span
                        key={`est-${idx}`}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-emerald-200 text-emerald-900 font-medium"
                      >
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        Смета: {fname}
                      </span>
                    ))}
                    {discAlbums.map((alb) => (
                      <span
                        key={alb.id}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-sky-200 text-sky-900 font-medium"
                      >
                        <FileText className="w-3 h-3 text-sky-700" />
                        РП: {alb.fileName} ({alb.totalPages} стр.)
                      </span>
                    ))}
                  </div>
                )}

                {/* Real Extracted Blueprint Sheets Strip for THIS Discipline ONLY */}
                {discSheets.length > 0 && (
                  <div className="px-4 py-3 bg-sky-50/40 border-b border-graphite-200 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[11px] font-bold text-navy-900">
                        Листы из альбома РП марки {disc.code}{" "}
                        <span className="font-normal text-graphite-600">
                          (берутся оригинальные страницы из вашего PDF, без
                          дорисовки)
                        </span>
                      </div>
                      {filteredOutCount > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setShowAllPdfPagesByDisc((prev) => ({
                              ...prev,
                              [disc.id]: !prev[disc.id],
                            }))
                          }
                          className="text-[11px] font-semibold text-sky-800 hover:text-navy-950 underline"
                        >
                          {showAllPages
                            ? `Скрыть текстовые (${filteredOutCount})`
                            : `Показать все страницы PDF (${discSheets.length})`}
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {displayedSheets.map((sh) => (
                        <div
                          key={sh.id}
                          className="rounded-lg border border-sky-200 bg-white p-2 space-y-1.5"
                        >
                          <BlueprintVectorPreview
                            sheet={sh}
                            albumCode={discAlbums[0]?.albumCode}
                            compact
                          />
                          <div className="text-[11px] font-bold text-navy-950 leading-snug">
                            Лист {sh.sheetNumber} — {sh.title}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Sections & Subsections SANA Tree */}
                <div className="p-3 sm:p-4 space-y-4">
                  {disc.sections.map((sec) => (
                    <div key={sec.id} className="space-y-3">
                      <div className="text-xs font-extrabold uppercase tracking-wider text-navy-800 border-b border-graphite-200 pb-1">
                        {sec.title}
                      </div>

                      {sec.subsections.map((sub) => {
                        const subCerts = state.certificates.filter(
                          (c) => c.subsectionId === sub.id
                        );
                        const checkedCount = sub.items.filter(
                          (i) => checkedItems[i.id]
                        ).length;
                        const closedCount = sub.items.filter((i) =>
                          Boolean(i.closedInAsrId)
                        ).length;
                        const canBuildAsr =
                          sub.items.length > 0 ||
                          sub.linkedSheetIds.length > 0 ||
                          hasUploadedAnyFile;

                        return (
                          <div
                            key={sub.id}
                            className="rounded-xl border border-graphite-200 overflow-hidden"
                          >
                            {/* Subsection Action Header (Mobile-First 1-Click ASR + AVR!) */}
                            <div className="px-3.5 py-2.5 bg-graphite-50/90 border-b border-graphite-200 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                              <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="px-2 py-0.5 rounded bg-navy-100 text-navy-950 text-xs font-extrabold">
                                    {sub.code}
                                  </span>
                                  <span className="text-xs font-bold text-navy-950">
                                    {sub.title}
                                  </span>
                                  {closedCount > 0 && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10.5px] font-bold">
                                      <CheckCircle2 className="w-3 h-3" />
                                      Закрыто АСР: {closedCount}/
                                      {sub.items.length}
                                    </span>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                  <select
                                    value={sub.subcontractorId || ""}
                                    onChange={(e) =>
                                      handleAssignSubcontractor(
                                        disc.id,
                                        sub.id,
                                        e.target.value || null
                                      )
                                    }
                                    className="px-2 py-0.5 rounded border border-graphite-300 bg-white text-[11px] font-medium text-graphite-700"
                                  >
                                    <option value="">
                                      Субподрядчик не назначен
                                    </option>
                                    {state.project.subcontractors.map((sc) => (
                                      <option key={sc.id} value={sc.id}>
                                        Субподрядчик: {sc.name}
                                      </option>
                                    ))}
                                  </select>

                                  {/* Linked Real RP Sheets toggles */}
                                  {displayedSheets.map((sh) => {
                                    const linked =
                                      sub.linkedSheetIds.includes(sh.id);
                                    return (
                                      <button
                                        key={sh.id}
                                        type="button"
                                        onClick={() =>
                                          handleToggleSheetLink(
                                            disc.id,
                                            sub.id,
                                            sh.id
                                          )
                                        }
                                        className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold border transition-colors ${
                                          linked
                                            ? "bg-sky-100 text-sky-900 border-sky-300"
                                            : "bg-white text-graphite-500 border-graphite-300"
                                        }`}
                                      >
                                        {linked ? "✓ " : "+ "}Лист{" "}
                                        {sh.sheetNumber} РП
                                      </button>
                                    );
                                  })}

                                  <span className="text-[10.5px] text-graphite-500">
                                    Сертификатов: {subCerts.length}
                                  </span>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setAddingItemSubId((prev) =>
                                      prev === sub.id ? null : sub.id
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-graphite-300 bg-white hover:bg-graphite-100 text-navy-950 text-xs font-semibold"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Позиция</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={!canBuildAsr}
                                  onClick={() => handleGenerateAsr(sub.id)}
                                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm disabled:opacity-45"
                                >
                                  <FileCheck2 className="w-4 h-4" />
                                  <span>
                                    Сформировать АСР
                                    {checkedCount > 0
                                      ? ` (${checkedCount})`
                                      : ""}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  disabled={sub.items.length === 0}
                                  onClick={() => {
                                    setSelectedAvrSubIds((prev) =>
                                      prev.includes(sub.id)
                                        ? prev
                                        : [...prev, sub.id]
                                    );
                                    setActiveTab("docs");
                                  }}
                                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold shadow-sm disabled:opacity-45"
                                >
                                  <FileSpreadsheet className="w-3.5 h-3.5" />
                                  <span>АВР</span>
                                </button>
                              </div>
                            </div>

                            {/* Inline Quick Add Position Row */}
                            {addingItemSubId === sub.id && (
                              <div className="p-3 bg-sky-50/70 border-b border-sky-200 flex flex-wrap items-center gap-2 text-xs">
                                <input
                                  type="text"
                                  value={manualItemCode}
                                  onChange={(e) =>
                                    setManualItemCode(e.target.value)
                                  }
                                  placeholder="Шифр (необяз.)"
                                  className="w-28 px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white font-mono"
                                />
                                <input
                                  type="text"
                                  value={manualItemName}
                                  onChange={(e) =>
                                    setManualItemName(e.target.value)
                                  }
                                  placeholder="Наименование работы или материала..."
                                  className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white"
                                />
                                <input
                                  type="number"
                                  step="any"
                                  value={manualItemQty}
                                  onChange={(e) =>
                                    setManualItemQty(e.target.value)
                                  }
                                  placeholder="Кол-во"
                                  className="w-20 px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white font-mono"
                                />
                                <input
                                  type="text"
                                  value={manualItemUnit}
                                  onChange={(e) =>
                                    setManualItemUnit(e.target.value)
                                  }
                                  placeholder="Ед."
                                  className="w-16 px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white"
                                />
                                <input
                                  type="number"
                                  step="100"
                                  value={manualItemPrice}
                                  onChange={(e) =>
                                    setManualItemPrice(e.target.value)
                                  }
                                  placeholder="Цена ₸"
                                  className="w-24 px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white font-mono"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAddManualItem(disc.id, sub.id)
                                  }
                                  disabled={!manualItemName.trim()}
                                  className="px-3 py-1.5 rounded-lg bg-navy-900 text-white font-semibold disabled:opacity-45"
                                >
                                  Добавить
                                </button>
                              </div>
                            )}

                            {/* 9-Column SANA Items Table */}
                            {sub.items.length === 0 ? (
                              <div className="p-5 text-center space-y-2.5 bg-slate-50/50">
                                <div className="text-xs text-graphite-600">
                                  {hasUploadedAnyFile
                                    ? "Альбом РП загружен! Вы уже можете нажать «Сформировать АСР» или добавить строки работ из сметы:"
                                    : "Загрузите смету SANA (Excel / PDF) или добавьте позицию вручную — после этого сразу откроются АСР и АВР."}
                                </div>
                                <div className="flex flex-wrap items-center justify-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setUploadTargetDiscId(disc.id);
                                      sanaUploadRef.current?.click();
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                                  >
                                    <Upload className="w-3.5 h-3.5" />
                                    <span>Загрузить смету (Excel/PDF)</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setAddingItemSubId(sub.id)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-graphite-300 hover:border-navy-400 text-navy-950 text-xs font-semibold"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Добавить позицию вручную</span>
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="overflow-x-auto">
                                <table className="w-full text-[11.5px] border-collapse">
                                  <thead>
                                    <tr className="bg-white border-b border-graphite-200 text-[10.5px] text-graphite-500">
                                      <th className="px-2 py-2 w-8 text-center">
                                        ✓
                                      </th>
                                      <th className="px-2 py-2 text-left">
                                        Поз / Шифр SANA
                                      </th>
                                      <th className="px-2 py-2 text-left min-w-[210px]">
                                        Наименование работ и затрат
                                      </th>
                                      <th className="px-2 py-2 text-right">
                                        План
                                      </th>
                                      <th className="px-2 py-2 text-right">
                                        Цена (₸)
                                      </th>
                                      <th className="px-2 py-2 text-right bg-red-50/30">
                                        Факт
                                      </th>
                                      <th className="px-2 py-2 text-right bg-red-50/30">
                                        Отклонение
                                      </th>
                                      <th className="px-2 py-2 text-left">
                                        Страна
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-graphite-100">
                                    {sub.items.map((it) => {
                                      const planTot = Math.round(
                                        it.planQty * it.unitPriceKzt
                                      );
                                      const factTot = Math.round(
                                        it.factQty * it.factUnitPriceKzt
                                      );
                                      const diff = factTot - planTot;
                                      const isOverpay = diff > 500;
                                      const isUnder =
                                        it.kind === "MATERIAL" &&
                                        it.planQty > 0 &&
                                        it.factQty < it.planQty * 0.9;

                                      return (
                                        <tr
                                          key={it.id}
                                          className={
                                            it.closedInAsrId
                                              ? "bg-emerald-50/40"
                                              : isOverpay
                                              ? "bg-red-50/40"
                                              : isUnder
                                              ? "bg-amber-50/40"
                                              : ""
                                          }
                                        >
                                          <td className="px-2 py-2 text-center align-top">
                                            <input
                                              type="checkbox"
                                              checked={Boolean(
                                                checkedItems[it.id]
                                              )}
                                              onChange={(e) =>
                                                setCheckedItems((prev) => ({
                                                  ...prev,
                                                  [it.id]: e.target.checked,
                                                }))
                                              }
                                              className="rounded border-graphite-300 text-emerald-600"
                                            />
                                          </td>
                                          <td className="px-2 py-2 align-top whitespace-nowrap">
                                            <div className="font-mono text-[10.5px] font-semibold text-navy-900">
                                              {it.normCode || it.localPosNo}
                                            </div>
                                            <span
                                              className={`inline-block mt-0.5 px-1.5 py-0.2 rounded text-[9.5px] font-bold ${
                                                it.kind === "WORK"
                                                  ? "bg-navy-100 text-navy-900"
                                                  : "bg-amber-100 text-amber-900"
                                              }`}
                                            >
                                              {it.kind === "WORK"
                                                ? "Работа"
                                                : "Материал"}
                                            </span>
                                          </td>
                                          <td className="px-2 py-2 align-top">
                                            <div className="font-medium text-graphite-900 leading-snug">
                                              {it.name}
                                            </div>
                                            {it.closedInAsrId && (
                                              <span className="inline-flex items-center gap-0.5 mt-0.5 text-[10px] font-bold text-emerald-700">
                                                <CheckCircle2 className="w-3 h-3" />
                                                Закрыто в АСР
                                              </span>
                                            )}
                                          </td>
                                          <td className="px-2 py-2 text-right align-top font-mono whitespace-nowrap">
                                            <div className="font-semibold text-navy-950">
                                              {it.planQty} {it.unit}
                                            </div>
                                            <div className="text-[10px] text-graphite-500">
                                              {fmtKzt(planTot)} ₸
                                            </div>
                                          </td>
                                          <td className="px-2 py-2 text-right align-top font-mono whitespace-nowrap text-graphite-700">
                                            {fmtKzt(it.unitPriceKzt)}
                                          </td>
                                          <td className="px-2 py-2 text-right align-top bg-red-50/20 whitespace-nowrap">
                                            <input
                                              type="number"
                                              step="any"
                                              value={it.factQty}
                                              onChange={(e) =>
                                                handleUpdateLineItemFact(
                                                  disc.id,
                                                  sub.id,
                                                  it.id,
                                                  {
                                                    factQty:
                                                      Number(e.target.value) ||
                                                      0,
                                                  }
                                                )
                                              }
                                              className={`w-16 text-right font-mono px-1 py-0.5 rounded border text-[11px] ${
                                                isOverpay
                                                  ? "border-red-400 bg-white text-red-800 font-bold"
                                                  : "border-graphite-200 bg-white"
                                              }`}
                                            />
                                            <div className="mt-0.5">
                                              <input
                                                type="number"
                                                step="100"
                                                value={it.factUnitPriceKzt}
                                                onChange={(e) =>
                                                  handleUpdateLineItemFact(
                                                    disc.id,
                                                    sub.id,
                                                    it.id,
                                                    {
                                                      factUnitPriceKzt:
                                                        Number(
                                                          e.target.value
                                                        ) || 0,
                                                    }
                                                  )
                                                }
                                                className="w-20 text-right font-mono px-1 py-0.5 rounded border border-graphite-200 bg-white text-[10px] text-graphite-700"
                                              />
                                            </div>
                                          </td>
                                          <td className="px-2 py-2 text-right align-top bg-red-50/20 whitespace-nowrap font-mono">
                                            {isOverpay ? (
                                              <span className="font-extrabold text-red-700">
                                                +{fmtKzt(diff)} ₸
                                              </span>
                                            ) : isUnder ? (
                                              <span className="font-bold text-amber-800">
                                                Недорасход
                                              </span>
                                            ) : (
                                              <span className="text-emerald-700 font-semibold">
                                                OK
                                              </span>
                                            )}
                                          </td>
                                          <td className="px-2 py-2 align-top text-[10.5px] text-graphite-500 whitespace-nowrap">
                                            {it.originCountry}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ==================== TAB 3: ASR PACKAGES & CONSOLIDATED AVR (FORM 2 / APP 3-1) ==================== */}
      {activeTab === "docs" && (
        <div className="space-y-5">
          {/* Generated ASR PDF Packages */}
          <div className="bg-white rounded-xl border border-graphite-200 p-4 shadow-sm space-y-3">
            <h2 className="text-sm font-bold text-navy-950">
              Сформированные пакеты АСР (Бланк РК + Исп. схема + Сертификаты)
            </h2>
            {state.asrPackages.length === 0 ? (
              <p className="text-xs text-graphite-500">
                Отметьте выполненные позиции во вкладке «Сметы SANA & РП» и
                нажмите «Сформировать АСР».
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {state.asrPackages.map((asr) => (
                  <div
                    key={asr.id}
                    className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-navy-950">
                          {asr.actNumber}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-navy-900 text-white text-[10px] font-bold">
                          {asr.disciplineCode}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-graphite-800 mt-1">
                        {asr.subsectionCode} — {asr.subsectionTitle}
                      </div>
                      <div className="text-[10.5px] text-graphite-500 mt-1">
                        Дата: {asr.actDate} • Позиций: {asr.itemIds.length} •
                        Схем РП: {asr.linkedSheetIds.length} • Сертификатов:{" "}
                        {asr.certificateIds.length}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOpenAsrModalId(asr.id)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold"
                    >
                      <FileCheck2 className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Открыть и скачать PDF-пакет</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Consolidated Multi-Discipline AVR (Form 2 / Appendix 3-1) */}
          <div className="bg-white rounded-xl border border-graphite-200 p-4 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-graphite-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-navy-950">
                  Сводный АВР (Форма 2 / Приложение 3-1 РК) — мультираздельный
                </h2>
                <p className="text-xs text-graphite-500">
                  Выберите подразделы одного или сразу нескольких разделов (АС +
                  ОВ + ВК) за отчётный период
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={selectedAvrItems.length === 0}
                  onClick={() =>
                    exportConsolidatedAvrToExcel({
                      project: state.project,
                      avrNumber,
                      periodLabel: avrPeriod,
                      selectedMarks: selectedAvrMarks,
                      items: selectedAvrItems,
                      settings: state.project.avrSettings,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-45"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Экспорт АВР (Excel .xlsx)</span>
                </button>
                <button
                  type="button"
                  disabled={selectedAvrItems.length === 0 || exportingAvrPdf}
                  onClick={async () => {
                    setExportingAvrPdf(true);
                    try {
                      await exportA4ElementToPdf(
                        avrPrintRef.current,
                        `AVR_Forma2_${selectedAvrMarks.join("_")}.pdf`
                      );
                    } finally {
                      setExportingAvrPdf(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold disabled:opacity-45"
                >
                  {exportingAvrPdf ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>Скачать АВР (PDF)</span>
                </button>
              </div>
            </div>

            {/* AVR Period + Multi-Discipline Subsection Checkboxes + RK Formula Settings */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-5 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                      Номер АВР
                    </label>
                    <input
                      type="text"
                      value={avrNumber}
                      onChange={(e) => setAvrNumber(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-graphite-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-graphite-600 mb-1">
                      Отчётный период
                    </label>
                    <input
                      type="text"
                      value={avrPeriod}
                      onChange={(e) => setAvrPeriod(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-graphite-300"
                    />
                  </div>
                </div>

                {/* Subsection Selector across ALL disciplines */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-navy-950">
                    Включить в сводный АВР подразделы:
                  </div>
                  <div className="space-y-1 max-h-[210px] overflow-y-auto pr-1">
                    {allSubsectionsFlat.map((sub) => {
                      const checked = selectedAvrSubIds.includes(
                        sub.subsectionId
                      );
                      return (
                        <label
                          key={sub.subsectionId}
                          className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border cursor-pointer ${
                            checked
                              ? "bg-navy-50 border-navy-300"
                              : "bg-white border-graphite-200"
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setSelectedAvrSubIds((prev) =>
                                  e.target.checked
                                    ? [...prev, sub.subsectionId]
                                    : prev.filter(
                                        (id) => id !== sub.subsectionId
                                      )
                                )
                              }
                              className="rounded border-graphite-300 text-navy-900"
                            />
                            <span className="px-1.5 py-0.5 rounded bg-navy-900 text-white text-[10px] font-bold">
                              {sub.disciplineCode}
                            </span>
                            <span className="font-semibold text-navy-950 truncate">
                              {sub.subsectionCode}
                            </span>
                          </span>
                          <span className="text-[10.5px] text-graphite-500 shrink-0">
                            {sub.items.length} поз.
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Configurable RK Final Block Coefficients */}
                <div className="rounded-xl bg-graphite-50 border border-graphite-200 p-3 space-y-2">
                  <div className="text-[11px] font-bold text-navy-950">
                    Итоговый расчётный блок РК (настраиваемый):
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px]">
                    <div>
                      <label className="block text-[10px] text-graphite-600">
                        ОПЗ (%)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={state.project.avrSettings.overheadPercent}
                        onChange={(e) =>
                          setState((p) => ({
                            ...p,
                            project: {
                              ...p.project,
                              avrSettings: {
                                ...p.project.avrSettings,
                                overheadPercent: Number(e.target.value) || 0,
                              },
                            },
                          }))
                        }
                        className="w-full px-2 py-1 rounded border border-graphite-300 bg-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-graphite-600">
                        Сметн. приб. (%)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={state.project.avrSettings.profitPercent}
                        onChange={(e) =>
                          setState((p) => ({
                            ...p,
                            project: {
                              ...p.project,
                              avrSettings: {
                                ...p.project.avrSettings,
                                profitPercent: Number(e.target.value) || 0,
                              },
                            },
                          }))
                        }
                        className="w-full px-2 py-1 rounded border border-graphite-300 bg-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-graphite-600">
                        Непредвид. (%)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={state.project.avrSettings.contingencyPercent}
                        onChange={(e) =>
                          setState((p) => ({
                            ...p,
                            project: {
                              ...p.project,
                              avrSettings: {
                                ...p.project.avrSettings,
                                contingencyPercent: Number(e.target.value) || 0,
                              },
                            },
                          }))
                        }
                        className="w-full px-2 py-1 rounded border border-graphite-300 bg-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-graphite-600">
                        Кпер
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={state.project.avrSettings.kPer}
                        onChange={(e) =>
                          setState((p) => ({
                            ...p,
                            project: {
                              ...p.project,
                              avrSettings: {
                                ...p.project.avrSettings,
                                kPer: Number(e.target.value) || 1,
                              },
                            },
                          }))
                        }
                        className="w-full px-2 py-1 rounded border border-graphite-300 bg-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-graphite-600">
                        Пониж. К
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={state.project.avrSettings.kDiscount}
                        onChange={(e) =>
                          setState((p) => ({
                            ...p,
                            project: {
                              ...p.project,
                              avrSettings: {
                                ...p.project.avrSettings,
                                kDiscount: Number(e.target.value) || 1,
                              },
                            },
                          }))
                        }
                        className="w-full px-2 py-1 rounded border border-graphite-300 bg-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-graphite-600">
                        НДС (%)
                      </label>
                      <input
                        type="number"
                        step="1"
                        value={state.project.avrSettings.vatPercent}
                        onChange={(e) =>
                          setState((p) => ({
                            ...p,
                            project: {
                              ...p.project,
                              avrSettings: {
                                ...p.project.avrSettings,
                                vatPercent: Number(e.target.value) || 0,
                              },
                            },
                          }))
                        }
                        className="w-full px-2 py-1 rounded border border-graphite-300 bg-white font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Live Printable Form 2 AVR Sheet */}
              <div className="lg:col-span-7 overflow-auto rounded-xl border border-graphite-300 bg-graphite-100 p-3">
                <div
                  ref={avrPrintRef}
                  data-a4-page="true"
                  className="bg-white text-black p-5 shadow-md mx-auto box-border"
                  style={{
                    minWidth: "580px",
                    fontFamily: '"Times New Roman", Times, Georgia, serif',
                  }}
                >
                  <div className="text-right text-[9pt] text-slate-600">
                    Приложение 3-1 (Форма 2В) • РК
                  </div>
                  <h3 className="text-[12.5pt] font-bold text-center uppercase mt-1">
                    СВОДНЫЙ АКТ ВЫПОЛНЕННЫХ РАБОТ (АВР) {avrNumber}
                  </h3>
                  <div className="text-center text-[9.5pt] mb-2">
                    За период: {avrPeriod} • Разделы:{" "}
                    <strong>{selectedAvrMarks.join(", ") || "—"}</strong>
                  </div>
                  <div className="text-[9pt] space-y-0.5 mb-3 border-b border-black/30 pb-2">
                    <div>
                      <strong>Объект:</strong> {state.project.name} (
                      {state.project.address})
                    </div>
                    <div>
                      <strong>Договор:</strong> {state.project.contractNumber}{" "}
                      от {state.project.contractDate} •{" "}
                      <strong>Заказчик:</strong> {state.project.customer.name}{" "}
                      • <strong>Генподрядчик:</strong>{" "}
                      {state.project.contractor.name}
                    </div>
                  </div>

                  <table className="w-full border-collapse border border-black/60 text-[8.5pt]">
                    <thead>
                      <tr className="bg-slate-100">
                        <th className="border border-black/60 px-1 py-1">№</th>
                        <th className="border border-black/60 px-1 py-1 text-left">
                          Марка / Шифр
                        </th>
                        <th className="border border-black/60 px-1 py-1 text-left">
                          Наименование
                        </th>
                        <th className="border border-black/60 px-1 py-1 text-right">
                          Кол-во
                        </th>
                        <th className="border border-black/60 px-1 py-1 text-right">
                          Сумма, ₸
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedAvrItems.map((it, idx) => (
                        <tr key={`${it.id}-${idx}`}>
                          <td className="border border-black/60 px-1 py-0.5 text-center">
                            {idx + 1}
                          </td>
                          <td className="border border-black/60 px-1 py-0.5 font-mono text-[8pt]">
                            {it.disciplineCode} / {it.normCode}
                          </td>
                          <td className="border border-black/60 px-1 py-0.5">
                            {it.name}
                          </td>
                          <td className="border border-black/60 px-1 py-0.5 text-right whitespace-nowrap">
                            {it.planQty} {it.unit}
                          </td>
                          <td className="border border-black/60 px-1 py-0.5 text-right font-mono whitespace-nowrap">
                            {fmtKzt(it.planQty * it.unitPriceKzt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* RK Final Financial Block */}
                  <div className="mt-3 ml-auto max-w-md space-y-1 text-[9.5pt]">
                    <div className="flex justify-between">
                      <span>Всего по позициям:</span>
                      <span className="font-mono font-semibold">
                        {fmtKzt(avrCalc.baseTotal)} ₸
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>
                        Общеплощадочные затраты (
                        {state.project.avrSettings.overheadPercent}%):
                      </span>
                      <span className="font-mono">
                        {fmtKzt(avrCalc.overheadKzt)} ₸
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>
                        Сметная прибыль (
                        {state.project.avrSettings.profitPercent}%):
                      </span>
                      <span className="font-mono">
                        {fmtKzt(avrCalc.profitKzt)} ₸
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>
                        Непредвиденные работы и затраты (
                        {state.project.avrSettings.contingencyPercent}%):
                      </span>
                      <span className="font-mono">
                        {fmtKzt(avrCalc.contingencyKzt)} ₸
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-700">
                      <span>
                        С учётом Кпер={state.project.avrSettings.kPer} и К=
                        {state.project.avrSettings.kDiscount}:
                      </span>
                      <span className="font-mono font-semibold">
                        {fmtKzt(avrCalc.afterKDiscount)} ₸
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>
                        НДС ({state.project.avrSettings.vatPercent}%):
                      </span>
                      <span className="font-mono">
                        {fmtKzt(avrCalc.vatKzt)} ₸
                      </span>
                    </div>
                    <div className="flex justify-between text-[11pt] font-bold border-t-2 border-black pt-1 mt-1">
                      <span>ИТОГО К ОПЛАТЕ (с НДС):</span>
                      <span className="font-mono">
                        {fmtKzt(avrCalc.grandTotal)} ₸
                      </span>
                    </div>
                  </div>

                  {/* 4-Side Signatures Block */}
                  <div className="mt-5 pt-2 border-t border-black/40 grid grid-cols-2 gap-3 text-[8.5pt]">
                    <div>
                      <strong>Заказчик:</strong> {state.project.customer.name}
                      <br />
                      {state.project.customer.director} ______________
                    </div>
                    <div>
                      <strong>Генподрядчик:</strong>{" "}
                      {state.project.contractor.name}
                      <br />
                      {state.project.contractor.director} ______________
                    </div>
                    <div>
                      <strong>Технадзор:</strong>{" "}
                      {state.project.techSupervision.organization}
                      <br />
                      {state.project.techSupervision.expert} ______________
                    </div>
                    <div>
                      <strong>Авторский надзор:</strong>{" "}
                      {state.project.authorSupervision.organization} (
                      {state.project.authorSupervision.gslLicense})
                      <br />
                      {state.project.authorSupervision.expert} ______________
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 4: ACCOUNTING & OVERPAYMENTS & AI REPORTS ==================== */}
      {activeTab === "overpayments" && (
        <AccountingOverpaymentsTab
          state={state}
          analytics={analytics}
          plan={company.plan}
          onUpgradeToBusiness={() => handleChangePlan("BUSINESS")}
          onAddInvoice={handleAddInvoice}
          onDeleteInvoice={handleDeleteInvoice}
          onAddCertificate={handleAddCertificate}
          onDeleteCertificate={handleDeleteCertificate}
        />
      )}

      {/* ==================== TAB 5: SUPPLY CHAIN & RBAC ACCEPTANCE (BUSINESS) ==================== */}
      {activeTab === "supply" &&
        (company.plan === "START" ? (
          <div className="bg-white rounded-2xl border border-graphite-200 p-8 text-center shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 mx-auto flex items-center justify-center">
              <Crown className="w-6 h-6" />
            </div>
            <div className="space-y-1 max-w-lg mx-auto">
              <h2 className="text-lg font-extrabold text-navy-950">
                Модуль «Снабжение и приёмка материалов» доступен на тарифе
                «Бизнес»
              </h2>
              <p className="text-xs text-graphite-600 leading-relaxed">
                5-этапная ролевая цепочка (Заявка → Снабженец → Бухгалтерия →
                Прораб с фото накладной → Подрядчик) с автоматической фиксацией
                недостач входит в подписку «Бизнес» (10 000 ₸ / месяц).
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleChangePlan("BUSINESS")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold shadow-sm transition-colors"
            >
              <Crown className="w-4 h-4 text-amber-300" />
              <span>Перейти на тариф «Бизнес» (10 000 ₸ / мес)</span>
            </button>
          </div>
        ) : (
          <SupplyChainRoleTab
            state={state}
            activeRole={activeRole}
            onChangeRole={setActiveRole}
            onAddSupplyRequest={handleAddSupplyRequest}
            onUpdateSupplyRequest={handleUpdateSupplyRequest}
          />
        ))}

      {/* ==================== TAB 6: COMPANY PROFILE, TEAM RBAC & BILLING ==================== */}
      {activeTab === "profile" && (
        <CompanyProfileBillingTab
          company={company}
          activeRole={activeRole}
          onChangeRole={setActiveRole}
          onUpdateCompanyInfo={handleUpdateCompanyInfo}
          onChangePlan={handleChangePlan}
          onInviteMember={handleInviteMember}
          onRemoveMember={handleRemoveMember}
          onSelectProject={handleSelectProject}
          onCreateEmptyProject={handleCreateEmptyProject}
          onLoadDemoProject={handleLoadDemoProject}
          onLogoutToLanding={handleLogoutToLanding}
        />
      )}

      {/* 1-CLICK ASR PRINT PACKAGE MODAL */}
      {activeAsr &&
        (() => {
          const found = findDisciplineAndSubsection(
            state.disciplines,
            activeAsr.subsectionId
          );
          const bldName =
            state.project.buildings.find((b) => b.id === activeAsr.buildingId)
              ?.name || "Здание АБК";
          const asrItems =
            found?.subsection.items.filter((i) =>
              activeAsr.itemIds.includes(i.id)
            ) ?? [];
          const asrSheets = state.sheets.filter((s) =>
            activeAsr.linkedSheetIds.includes(s.id)
          );
          const asrCerts = state.certificates.filter((c) =>
            activeAsr.certificateIds.includes(c.id)
          );
          const asrSub =
            state.project.subcontractors.find(
              (sc) => sc.id === activeAsr.subcontractorId
            ) ?? null;
          const albumCode = state.albums.find(
            (a) => a.disciplineId === activeAsr.disciplineId
          )?.albumCode;

          return (
            <AsrPrintPackageModal
              asr={activeAsr}
              project={state.project}
              buildingName={bldName}
              items={asrItems}
              sheets={asrSheets}
              certificates={asrCerts}
              subcontractor={asrSub}
              albumCode={albumCode}
              onClose={() => setOpenAsrModalId(null)}
            />
          );
        })()}
      </div>

      {/* MOBILE-FIRST STICKY BOTTOM PWA NAVIGATION BAR (5 TABS: Объекты | Смета/АСР | Снабжение | Аналитика | Профиль) */}
      <nav
        aria-label="Мобильная навигация ПТО PWA"
        className={`${
          mobilePreviewMode
            ? "sticky bottom-0 inset-x-0"
            : "fixed bottom-0 inset-x-0 md:hidden"
        } z-40 bg-white/95 backdrop-blur border-t border-graphite-200 px-1 py-1.5 grid grid-cols-5 gap-1 print:hidden shadow-lg`}
      >
        {mobileBottomTabs.map((tab) => {
          const Icon = tab.icon;
          const active =
            activeTab === tab.id ||
            (tab.id === "estimates" && activeTab === "docs");
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-bold transition-colors ${
                active
                  ? "bg-navy-900 text-white"
                  : "text-graphite-600 hover:bg-graphite-100"
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="truncate max-w-full">{tab.label}</span>
              {tab.id === "overpayments" && analytics.totalLossRiskKzt > 0 && (
                <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-red-600" />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
