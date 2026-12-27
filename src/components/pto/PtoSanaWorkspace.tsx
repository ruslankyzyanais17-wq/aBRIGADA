"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bot,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Crown,
  FileCheck,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FolderPlus,
  Layers,
  Menu,
  Package,
  Plus,
  Scale,
  Upload,
  UserCircle2,
  X,
} from "lucide-react";
import {
  PTO_ROLE_LABELS,
  PtoAccountingInvoice,
  PtoAsrPackage,
  PtoAvrFormulaSettings,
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
  classifySanaKind,
  computePtoFinancialAnalytics,
  findDisciplineAndSubsection,
  parseBlueprintPdfAlbum,
  parseSanaEstimateFile,
} from "@/lib/pto/sanaEngine";
import { preloadSheetImages } from "@/lib/pto/pdfMediaStore";
import { AsrPrintPackageModal } from "./AsrPrintPackageModal";
import {
  AccountingOverpaymentsTab,
  SupplyChainRoleTab,
} from "./PtoSupplyAndAccountingTabs";
import { CompanyProfileBillingTab } from "./CompanyProfileBillingTab";
import { PtoDocsAvrTab } from "./PtoDocsAvrTab";
import { PtoAiAssistantTab } from "./PtoAiAssistantTab";
import {
  BlueprintLibraryDrawer,
  ProjectPassportModal,
  SubsectionCertsModal,
  SubsectionSheetsPickerModal,
  UploadedEstimatesModal,
} from "./PtoDrawersAndModals";

type PtoTabId =
  | "estimates"
  | "docs"
  | "supply"
  | "overpayments"
  | "ai"
  | "profile";

function fmtKzt(n: number): string {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(
    Math.round(n)
  );
}

function fmtQty(n: number): string {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  }).format(n);
}

export function PtoSanaWorkspace() {
  const router = useRouter();
  const [company, setCompany] = useState<SaasCompanyAccount>(() =>
    createDemoCompanyAccount()
  );
  const [hydrated, setHydrated] = useState(false);

  const [activeTab, setActiveTab] = useState<PtoTabId>("estimates");
  const [activeRole, setActiveRole] = useState<PtoUserRole>("PTO");
  const [uiLang, setUiLang] = useState<"ru" | "kz">("ru");
  const [mobileMenuSheetOpen, setMobileMenuSheetOpen] = useState(false);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string>("all");
  const [selectedDisciplineId, setSelectedDisciplineId] =
    useState<string>("all");

  // Checked line items across subsections (drives Floating Sticky Action Bar)
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  // Accordion collapse state per subsection
  const [collapsedSubs, setCollapsedSubs] = useState<Record<string, boolean>>(
    {}
  );

  // Modals & Drawers (keeps main screen 100% clean)
  const [passportOpen, setPassportOpen] = useState(false);
  const [openAsrModalId, setOpenAsrModalId] = useState<string | null>(null);
  const [drawerDiscId, setDrawerDiscId] = useState<string | null>(null);
  const [estimatesModalDiscId, setEstimatesModalDiscId] = useState<
    string | null
  >(null);
  const [sheetPickerTarget, setSheetPickerTarget] = useState<{
    discId: string;
    subId: string;
  } | null>(null);
  const [certsModalTarget, setCertsModalTarget] = useState<{
    discId: string;
    subId: string;
  } | null>(null);

  // Add Discipline inline state
  const [addingDiscipline, setAddingDiscipline] = useState(false);
  const [newMarkCode, setNewMarkCode] = useState("КЖ");
  const [customMarkCode, setCustomMarkCode] = useState("");
  const [newMarkBuildingId, setNewMarkBuildingId] = useState("");

  // Upload refs & toast banner
  const sanaUploadRef = useRef<HTMLInputElement>(null);
  const rpUploadRef = useRef<HTMLInputElement>(null);
  const [uploadTargetDiscId, setUploadTargetDiscId] = useState<string>("");
  const [toastBanner, setToastBanner] = useState<string | null>(null);

  // Inline quick add manual position per subsection
  const [addingItemSubId, setAddingItemSubId] = useState<string | null>(null);
  const [manualItemCode, setManualItemCode] = useState("");
  const [manualItemName, setManualItemName] = useState("");
  const [manualItemUnit, setManualItemUnit] = useState("м3");
  const [manualItemQty, setManualItemQty] = useState("1");
  const [manualItemPrice, setManualItemPrice] = useState("0");

  // Selected subsections for Consolidated AVR
  const [selectedAvrSubIds, setSelectedAvrSubIds] = useState<string[]>([
    "sub-as-pit",
    "sub-as-fl2000",
    "sub-ov-p1",
    "sub-vk-v1k1",
  ]);

  const showToast = (msg: string, ms = 5000) => {
    setToastBanner(msg);
    window.setTimeout(() => {
      setToastBanner((curr) => (curr === msg ? null : curr));
    }, ms);
  };

  // Active project derived from multi-tenant company store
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

  // Hydrate persisted company account
  useEffect(() => {
    const stored = loadSaasCompany();
    if (stored) {
      setCompany(stored);
      const activeProj =
        stored.projects.find((p) => p.id === stored.activeProjectId) ??
        stored.projects[0];
      if (activeProj) {
        const subIds = activeProj.state.disciplines.flatMap((d) =>
          d.sections.flatMap((s) => s.subsections.map((sub) => sub.id))
        );
        setSelectedAvrSubIds(subIds.slice(0, 6));
      }
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveSaasCompany(company);
  }, [hydrated, company]);

  // Preload real uploaded PDF images from IndexedDB
  useEffect(() => {
    const uploadedIds = state.sheets
      .filter((s) => s.hasUploadedImage)
      .map((s) => s.id);
    if (uploadedIds.length > 0) {
      void preloadSheetImages(uploadedIds);
    }
  }, [state.sheets]);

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

  // Selection summary for Floating Sticky Bottom Action Bar
  const selectedItemIds = useMemo(
    () => Object.keys(checkedItems).filter((id) => checkedItems[id]),
    [checkedItems]
  );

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

  // Add new discipline mark
  const handleAddDiscipline = () => {
    const code = (customMarkCode.trim() || newMarkCode).toUpperCase();
    if (!code) return;
    const preset = STANDARD_DISCIPLINE_MARKS.find((m) => m.code === code);
    const bldId =
      newMarkBuildingId || state.project.buildings[0]?.id || "bld-main";
    const newDisc: PtoDiscipline = {
      id: `disc-${code.toLowerCase()}-${Date.now()}`,
      buildingId: bldId,
      code,
      title: preset?.title || `Раздел ${code}`,
      estimateFiles: [],
      sections: [
        {
          id: `sec-${Date.now()}`,
          title: `Раздел 1. Основные работы (${code})`,
          subsections: [
            {
              id: `sub-${Date.now()}`,
              code: `${code}-01`,
              title: `Подраздел 1 (${code})`,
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

  // Upload SANA Estimate (with duplicate filename replacement!)
  const handleUploadSanaFile = async (file: File, discId: string) => {
    const disc = state.disciplines.find((d) => d.id === discId);
    if (!disc) return;
    setToastBanner(`Читаю смету «${file.name}»...`);
    try {
      const { sections, itemCount, usedFallbackRow } =
        await parseSanaEstimateFile(file, disc.code);

      // Link only up to 3 relevant graphic sheets by default (never 35!)
      const defaultGraphicIds = state.sheets
        .filter((s) => s.disciplineId === discId && s.isGraphic)
        .slice(0, 3)
        .map((s) => s.id);

      const cleanBase = file.name.replace(/\.[^.]+$/, "");
      const isDuplicate = disc.estimateFiles.includes(file.name);

      const enrichedSections = sections.map((sec) => ({
        ...sec,
        subsections: sec.subsections.map((sub) => ({
          ...sub,
          linkedSheetIds:
            sub.linkedSheetIds.length > 0
              ? sub.linkedSheetIds
              : defaultGraphicIds,
        })),
      }));

      const newSubIds = enrichedSections.flatMap((sec) =>
        sec.subsections.map((sub) => sub.id)
      );

      setState((prev) => ({
        ...prev,
        disciplines: prev.disciplines.map((d) => {
          if (d.id !== discId) return d;
          // Remove empty placeholder sections AND replace previous sections from the same duplicate file
          const keptSections = d.sections.filter((sec) => {
            const hasItems = sec.subsections.some(
              (sub) => sub.items.length > 0
            );
            if (!hasItems) return false;
            if (isDuplicate && sec.title.includes(cleanBase)) return false;
            return true;
          });
          const nextFiles = isDuplicate
            ? d.estimateFiles
            : [...d.estimateFiles, file.name];
          return {
            ...d,
            estimateFiles: nextFiles,
            sections: [...keptSections, ...enrichedSections],
          };
        }),
      }));

      if (newSubIds.length > 0) {
        setSelectedAvrSubIds((prev) =>
          Array.from(new Set([...prev, ...newSubIds]))
        );
      }

      if (isDuplicate) {
        showToast(
          `Смета «${file.name}» обновлена (${itemCount} поз.) — дубликат заменён.`
        );
      } else if (usedFallbackRow) {
        showToast(
          `Файл «${file.name}» загружен (скан). Добавлена строка — можно редактировать и формировать АСР.`
        );
      } else {
        showToast(
          `Смета «${file.name}» загружена: ${itemCount} поз. Отметьте выполненные работы для АСР.`
        );
      }
    } catch (err) {
      showToast(
        `Ошибка чтения «${file.name}»: ${
          err instanceof Error ? err.message : "проверьте формат"
        }`
      );
    }
  };

  // Upload Working Project REAL PDF Album (replaces duplicate filename, attaches ONLY top 2–3 relevant graphic sheets!)
  const handleUploadBlueprintAlbum = async (file: File, discId: string) => {
    const disc = state.disciplines.find((d) => d.id === discId);
    if (!disc) return;
    setToastBanner(`Извлекаю листы из «${file.name}»...`);
    try {
      const { album, sheets } = await parseBlueprintPdfAlbum(
        file,
        disc.id,
        disc.code,
        (msg) => setToastBanner(msg)
      );

      // Attach only top 2–3 relevant graphic sheets by default so we never clutter a subsection with 35 sheets
      const graphicSheets = sheets.filter((s) => s.isGraphic);
      const defaultAttachIds = (
        graphicSheets.length > 0 ? graphicSheets : sheets
      )
        .slice(0, 3)
        .map((s) => s.id);

      setState((prev) => {
        const duplicateAlbumIds = new Set(
          prev.albums
            .filter(
              (a) => a.disciplineId === discId && a.fileName === file.name
            )
            .map((a) => a.id)
        );
        const removedSheetIds = new Set(
          prev.sheets
            .filter(
              (s) =>
                s.disciplineId === discId &&
                (!s.hasUploadedImage || duplicateAlbumIds.has(s.albumId))
            )
            .map((s) => s.id)
        );

        const keptAlbums = prev.albums.filter(
          (a) => !duplicateAlbumIds.has(a.id)
        );
        const keptSheets = prev.sheets.filter(
          (s) => !removedSheetIds.has(s.id)
        );

        return {
          ...prev,
          albums: [...keptAlbums, album],
          sheets: [...keptSheets, ...sheets],
          disciplines: prev.disciplines.map((d) =>
            d.id !== discId
              ? d
              : {
                  ...d,
                  sections: d.sections.map((sec) => ({
                    ...sec,
                    subsections: sec.subsections.map((sub) => {
                      const keptLinks = sub.linkedSheetIds.filter(
                        (id) => !removedSheetIds.has(id)
                      );
                      return {
                        ...sub,
                        linkedSheetIds:
                          keptLinks.length > 0 ? keptLinks : defaultAttachIds,
                      };
                    }),
                  })),
                }
          ),
        };
      });

      showToast(
        `Альбом РП «${file.name}» загружен (${sheets.length} стр.). К подразделам привязаны ключевые схемы — остальные доступны по кнопке «Схемы РП».`
      );
    } catch (err) {
      showToast(
        `Не удалось открыть «${file.name}»: ${
          err instanceof Error ? err.message : "проверьте PDF"
        }`
      );
    }
  };

  // Toggle single sheet link on a subsection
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

  // Add manual position inline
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

  // FLOATING ACTION BAR: Generate ASR PDF package(s) from checked items!
  const handleGenerateAsrFromSelection = () => {
    if (selectedItemIds.length === 0) return;
    const selectedSet = new Set(selectedItemIds);

    // Group checked items by subsection
    const groups: Array<{
      disc: PtoDiscipline;
      secTitle: string;
      subId: string;
      subCode: string;
      subTitle: string;
      subcontractorId: string | null;
      linkedSheetIds: string[];
      itemIds: string[];
    }> = [];

    for (const disc of state.disciplines) {
      for (const sec of disc.sections) {
        for (const sub of sec.subsections) {
          const matched = sub.items
            .filter((it) => selectedSet.has(it.id))
            .map((it) => it.id);
          if (matched.length > 0) {
            const fallbackSheets = state.sheets
              .filter((s) => s.disciplineId === disc.id && s.isGraphic)
              .slice(0, 3)
              .map((s) => s.id);
            groups.push({
              disc,
              secTitle: sec.title,
              subId: sub.id,
              subCode: sub.code,
              subTitle: sub.title,
              subcontractorId: sub.subcontractorId,
              linkedSheetIds:
                sub.linkedSheetIds.length > 0
                  ? sub.linkedSheetIds
                  : fallbackSheets,
              itemIds: matched,
            });
          }
        }
      }
    }

    if (groups.length === 0) return;

    const createdPackages: PtoAsrPackage[] = [];
    const closedMap = new Map<string, string>(); // itemId -> asrId

    groups.forEach((g, idx) => {
      const seq = String(state.asrPackages.length + idx + 1).padStart(3, "0");
      const asrId = `asr-${Date.now()}-${idx}`;
      const subCertIds = state.certificates
        .filter((c) => c.subsectionId === g.subId)
        .map((c) => c.id);

      g.itemIds.forEach((id) => closedMap.set(id, asrId));

      createdPackages.push({
        id: asrId,
        actNumber: `АСР-${g.disc.code}-${seq}`,
        actDate: new Date().toLocaleDateString("ru-RU"),
        workStartDate: "24.03.2026",
        workEndDate: new Date().toLocaleDateString("ru-RU"),
        buildingId: g.disc.buildingId,
        disciplineId: g.disc.id,
        disciplineCode: g.disc.code,
        sectionTitle: g.secTitle,
        subsectionId: g.subId,
        subsectionCode: g.subCode,
        subsectionTitle: g.subTitle,
        subcontractorId: g.subcontractorId,
        itemIds: g.itemIds,
        linkedSheetIds: g.linkedSheetIds,
        certificateIds: subCertIds,
        nextWorkAllowed: `Выполнение последующих работ по разделу ${g.disc.code}`,
        createdAt: new Date().toISOString(),
      });
    });

    setState((prev) => ({
      ...prev,
      asrPackages: [...createdPackages, ...prev.asrPackages],
      disciplines: prev.disciplines.map((d) => ({
        ...d,
        sections: d.sections.map((sec) => ({
          ...sec,
          subsections: sec.subsections.map((sub) => ({
            ...sub,
            items: sub.items.map((it) =>
              closedMap.has(it.id)
                ? { ...it, closedInAsrId: closedMap.get(it.id)! }
                : it
            ),
          })),
        })),
      })),
    }));

    setCheckedItems({});
    setOpenAsrModalId(createdPackages[0].id);
  };

  // FLOATING ACTION BAR: Add selected subsections to Consolidated AVR and switch to Docs tab
  const handleAddSelectionToAvr = () => {
    if (selectedItemIds.length === 0) return;
    const selectedSet = new Set(selectedItemIds);
    const subIdsToAdd: string[] = [];

    for (const d of state.disciplines) {
      for (const sec of d.sections) {
        for (const sub of sec.subsections) {
          if (sub.items.some((it) => selectedSet.has(it.id))) {
            subIdsToAdd.push(sub.id);
          }
        }
      }
    }

    if (subIdsToAdd.length > 0) {
      setSelectedAvrSubIds((prev) =>
        Array.from(new Set([...prev, ...subIdsToAdd]))
      );
      setCheckedItems({});
      setActiveTab("docs");
      showToast(
        `Подразделы (${subIdsToAdd.length}) добавлены в Сводный АВР.`
      );
    }
  };

  // Accounting & Supply handlers
  const handleAddInvoice = (inv: PtoAccountingInvoice) => {
    setState((prev) => ({
      ...prev,
      invoices: [inv, ...prev.invoices],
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

  const handleUpdateAvrSettings = (patch: Partial<PtoAvrFormulaSettings>) => {
    setState((prev) => ({
      ...prev,
      project: {
        ...prev.project,
        avrSettings: { ...prev.project.avrSettings, ...patch },
      },
    }));
  };

  // Active modals lookups
  const activeAsr = useMemo(
    () => state.asrPackages.find((a) => a.id === openAsrModalId) ?? null,
    [openAsrModalId, state.asrPackages]
  );

  const drawerDisc = useMemo(
    () => state.disciplines.find((d) => d.id === drawerDiscId) ?? null,
    [drawerDiscId, state.disciplines]
  );

  const estimatesModalDisc = useMemo(
    () => state.disciplines.find((d) => d.id === estimatesModalDiscId) ?? null,
    [estimatesModalDiscId, state.disciplines]
  );

  const sheetPickerData = useMemo(() => {
    if (!sheetPickerTarget) return null;
    const found = findDisciplineAndSubsection(
      state.disciplines,
      sheetPickerTarget.subId
    );
    if (!found) return null;
    return {
      disc: found.discipline,
      sub: found.subsection,
      sheets: state.sheets.filter((s) => s.disciplineId === found.discipline.id),
    };
  }, [sheetPickerTarget, state.disciplines, state.sheets]);

  const certsModalData = useMemo(() => {
    if (!certsModalTarget) return null;
    const found = findDisciplineAndSubsection(
      state.disciplines,
      certsModalTarget.subId
    );
    if (!found) return null;
    return {
      disc: found.discipline,
      sub: found.subsection,
      certs: state.certificates.filter(
        (c) => c.subsectionId === found.subsection.id
      ),
    };
  }, [certsModalTarget, state.certificates, state.disciplines]);

  // Clean 5 Desktop tabs (human language, RU/KZ, zero jargon!)
  const mainTabs: Array<{
    id: PtoTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
    isAlert?: boolean;
  }> = [
    {
      id: "estimates",
      label: uiLang === "kz" ? "Смета және АСР" : "Смета и АСР",
      icon: Layers,
    },
    {
      id: "docs",
      label: uiLang === "kz" ? "Құжаттар" : "Документы",
      icon: FileCheck2,
      badge:
        state.asrPackages.length > 0
          ? String(state.asrPackages.length)
          : undefined,
    },
    {
      id: "supply",
      label: uiLang === "kz" ? "Жабдықтау" : "Снабжение",
      icon: Package,
    },
    {
      id: "overpayments",
      label: uiLang === "kz" ? "Артық төлемдер" : "Переплаты",
      icon: Scale,
      badge:
        analytics.totalLossRiskKzt > 0
          ? `+${fmtKzt(analytics.totalLossRiskKzt)} ₸`
          : undefined,
      isAlert: analytics.totalLossRiskKzt > 0,
    },
    {
      id: "ai",
      label: uiLang === "kz" ? "ЖИ-көмекші" : "ИИ-помощник",
      icon: Bot,
    },
  ];

  const currentPlanSpec = SAAS_PLANS[company.plan];

  return (
    <div
      className={`space-y-4 ${
        selectedItemIds.length > 0 ? "pb-36 md:pb-24" : "pb-20 md:pb-8"
      }`}
    >
      {/* Hidden File Inputs */}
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

      {/* ==================== 1. ARMETA CLEAN WHITE TOP HEADER (1 ROW) ==================== */}
      <div className="bg-white rounded-2xl border border-slate-200 px-3.5 sm:px-4 py-2.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Left: Object Switcher + Паспорт объекта */}
          <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
            <div className="flex items-center gap-2 min-w-0 max-w-full sm:max-w-md">
              <Building2 className="w-4 h-4 text-blue-600 shrink-0" />
              <select
                value={company.activeProjectId}
                onChange={(e) => handleSelectProject(e.target.value)}
                aria-label="Выбор строительного объекта"
                className="min-w-0 flex-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white text-xs sm:text-sm font-bold text-slate-900 truncate focus:outline-none focus:border-blue-600"
              >
                {company.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.state.project.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setPassportOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 hover:text-slate-900 transition-colors shrink-0"
            >
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              <span>
                {uiLang === "kz" ? "Нысан паспорты" : "Паспорт объекта"}
              </span>
            </button>
          </div>

          {/* Right: РУС | ҚАЗ + Demo Role (demo only) + Profile / Plan Pill */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setUiLang("ru")}
                className={`px-2 py-0.5 rounded-md transition-colors ${
                  uiLang === "ru"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                РУС
              </button>
              <button
                type="button"
                onClick={() => setUiLang("kz")}
                className={`px-2 py-0.5 rounded-md transition-colors ${
                  uiLang === "kz"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                ҚАЗ
              </button>
            </div>

            {company.isDemo && (
              <select
                value={activeRole}
                onChange={(e) => setActiveRole(e.target.value as PtoUserRole)}
                aria-label="Роль (демо)"
                className="px-2.5 py-1.5 rounded-xl border border-amber-200 bg-amber-50/70 text-[11px] font-semibold text-amber-950 focus:outline-none"
              >
                {(Object.keys(PTO_ROLE_LABELS) as PtoUserRole[]).map((r) => (
                  <option key={r} value={r}>
                    {PTO_ROLE_LABELS[r].short}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() =>
                setActiveTab((prev) =>
                  prev === "profile" ? "estimates" : "profile"
                )
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                activeTab === "profile"
                  ? "bg-blue-600 border-blue-600 text-white"
                  : "bg-white border-slate-200 text-slate-900 hover:bg-slate-50"
              }`}
            >
              <UserCircle2 className="w-4 h-4 shrink-0" />
              <span className="hidden lg:inline max-w-[140px] truncate">
                {company.companyName}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold ${
                  activeTab === "profile"
                    ? "bg-white/20 text-white"
                    : "bg-blue-50 text-blue-700"
                }`}
              >
                {currentPlanSpec.name}
              </span>
            </button>
          </div>
        </div>

        {/* Clean Single-Row Desktop Navigation Tabs (5 crisp tabs) */}
        <nav
          aria-label="Навигация ПТО"
          className="hidden md:flex items-center gap-1 pt-2 border-t border-slate-100"
        >
          {mainTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  active
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                      tab.isAlert
                        ? "bg-red-600 text-white"
                        : active
                        ? "bg-white/20 text-white"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Compact Toast Feedback */}
      {toastBanner && (
        <div className="px-4 py-2.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-semibold text-sky-950 flex items-center justify-between gap-2">
          <span>{toastBanner}</span>
          <button
            type="button"
            onClick={() => setToastBanner(null)}
            className="text-sky-700 hover:text-navy-950"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ==================== TAB 1: СМЕТА И АСР (VISIBLE IMMEDIATELY!) ==================== */}
      {activeTab === "estimates" && (
        <div className="space-y-3.5">
          {/* Ultra-Compact Discipline Filter Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedDisciplineId("all")}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  selectedDisciplineId === "all"
                    ? "bg-navy-900 text-white border-navy-900"
                    : "bg-white text-graphite-700 border-graphite-200 hover:bg-slate-50"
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
                  const hasOverpay =
                    stat && stat.overpayKzt + stat.unbudgetedKzt > 0;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setSelectedDisciplineId(d.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                        active
                          ? "bg-navy-900 text-white border-navy-900"
                          : hasOverpay
                          ? "bg-red-50 text-red-900 border-red-200 hover:bg-red-100"
                          : "bg-white text-graphite-700 border-graphite-200 hover:bg-slate-50"
                      }`}
                    >
                      <span>{d.code}</span>
                      {hasOverpay && (
                        <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                      )}
                    </button>
                  );
                })}

              <button
                type="button"
                onClick={() => setAddingDiscipline((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-dashed border-graphite-300 text-graphite-700 hover:border-navy-500 hover:text-navy-950 bg-white"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>+ Раздел</span>
              </button>
            </div>

            {state.project.buildings.length > 1 && (
              <select
                value={selectedBuildingId}
                onChange={(e) => setSelectedBuildingId(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl border border-graphite-200 bg-white text-xs font-medium text-graphite-700"
              >
                <option value="all">Все здания</option>
                {state.project.buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Inline Add Discipline Panel */}
          {addingDiscipline && (
            <div className="p-3 rounded-2xl bg-white border border-navy-200 shadow-xs flex flex-wrap items-center gap-2 text-xs">
              {state.project.buildings.length > 1 && (
                <select
                  value={
                    newMarkBuildingId || state.project.buildings[0]?.id || ""
                  }
                  onChange={(e) => setNewMarkBuildingId(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-graphite-300 bg-white"
                >
                  {state.project.buildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              )}
              <select
                value={newMarkCode}
                onChange={(e) => setNewMarkCode(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl border border-graphite-300 bg-white font-semibold"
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
                placeholder="Или своя марка (АТХ...)"
                className="px-2.5 py-1.5 rounded-xl border border-graphite-300 bg-white w-44"
              />
              <button
                type="button"
                onClick={handleAddDiscipline}
                className="px-3.5 py-1.5 rounded-xl bg-navy-900 text-white font-semibold"
              >
                Создать
              </button>
              <button
                type="button"
                onClick={() => setAddingDiscipline(false)}
                className="p-1.5 text-graphite-400 hover:text-graphite-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Discipline Cards — Estimate Immediately on Screen! */}
          {visibleDisciplines.map((disc) => {
            const discSheets = state.sheets.filter(
              (s) => s.disciplineId === disc.id
            );

            return (
              <div
                key={disc.id}
                className="bg-white rounded-2xl border border-graphite-200 shadow-xs overflow-hidden"
              >
                {/* SINGLE-ROW CLEAN DISCIPLINE BAR */}
                <div className="px-4 py-3 bg-slate-50/70 border-b border-graphite-200 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="px-2.5 py-1 rounded-lg bg-navy-900 text-white text-xs font-extrabold shrink-0">
                      {disc.code}
                    </span>
                    <span className="text-sm font-bold text-navy-950 truncate">
                      {disc.title}
                    </span>
                  </div>

                  {/* Compact File Counters + Upload Actions */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEstimatesModalDiscId(disc.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-graphite-200 bg-white hover:bg-slate-50 text-xs font-semibold text-graphite-700"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Сметы ({disc.estimateFiles.length})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDrawerDiscId(disc.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-graphite-200 bg-white hover:bg-slate-50 text-xs font-semibold text-graphite-700"
                    >
                      <FileText className="w-3.5 h-3.5 text-sky-700" />
                      <span>Чертежи РП ({discSheets.length} стр.)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setUploadTargetDiscId(disc.id);
                        sanaUploadRef.current?.click();
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Загрузить смету</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setUploadTargetDiscId(disc.id);
                        rpUploadRef.current?.click();
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold shadow-xs"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Загрузить РП</span>
                    </button>
                  </div>
                </div>

                {/* Sections & Collapsible Accordion Subsections */}
                <div className="p-3 sm:p-4 space-y-4">
                  {disc.sections.map((sec) => (
                    <div key={sec.id} className="space-y-2.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-graphite-500 px-1">
                        {sec.title}
                      </div>

                      {sec.subsections.map((sub) => {
                        const subCerts = state.certificates.filter(
                          (c) => c.subsectionId === sub.id
                        );
                        const closedCount = sub.items.filter((i) =>
                          Boolean(i.closedInAsrId)
                        ).length;
                        const isCollapsed = Boolean(collapsedSubs[sub.id]);
                        const allSubChecked =
                          sub.items.length > 0 &&
                          sub.items.every((it) => Boolean(checkedItems[it.id]));

                        return (
                          <div
                            key={sub.id}
                            className="rounded-xl border border-graphite-200 overflow-hidden bg-white"
                          >
                            {/* CLEAN SINGLE SUBSECTION HEADER (Accordion + 3 Compact Pills) */}
                            <div className="px-3.5 py-2.5 bg-slate-50/80 border-b border-graphite-100 flex flex-col lg:flex-row lg:items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCollapsedSubs((prev) => ({
                                      ...prev,
                                      [sub.id]: !prev[sub.id],
                                    }))
                                  }
                                  className="p-1 rounded-lg hover:bg-graphite-200/70 text-graphite-600 shrink-0"
                                  aria-label={
                                    isCollapsed ? "Развернуть" : "Свернуть"
                                  }
                                >
                                  {isCollapsed ? (
                                    <ChevronRight className="w-4 h-4" />
                                  ) : (
                                    <ChevronDown className="w-4 h-4" />
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setCollapsedSubs((prev) => ({
                                      ...prev,
                                      [sub.id]: !prev[sub.id],
                                    }))
                                  }
                                  className="flex flex-wrap items-center gap-2 text-left min-w-0"
                                >
                                  <span className="px-2 py-0.5 rounded-md bg-navy-100 text-navy-950 text-xs font-extrabold shrink-0">
                                    {sub.code}
                                  </span>
                                  <span className="text-xs sm:text-sm font-bold text-navy-950 truncate">
                                    {sub.title}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                                      sub.items.length > 0 &&
                                      closedCount === sub.items.length
                                        ? "bg-emerald-100 text-emerald-800"
                                        : "bg-slate-200/80 text-graphite-700"
                                    }`}
                                  >
                                    Закрыто: {closedCount}/{sub.items.length}
                                  </span>
                                </button>
                              </div>

                              {/* Compact Controls: Subcontractor + Схемы РП pill + Сертификаты pill + Add Row */}
                              <div className="flex flex-wrap items-center gap-1.5 pl-7 lg:pl-0">
                                <select
                                  value={sub.subcontractorId || ""}
                                  onChange={(e) =>
                                    handleAssignSubcontractor(
                                      disc.id,
                                      sub.id,
                                      e.target.value || null
                                    )
                                  }
                                  className="px-2.5 py-1 rounded-lg border border-graphite-200 bg-white text-[11px] font-medium text-graphite-700 max-w-[165px]"
                                >
                                  <option value="">Субподрядчик</option>
                                  {state.project.subcontractors.map((sc) => (
                                    <option key={sc.id} value={sc.id}>
                                      {sc.name}
                                    </option>
                                  ))}
                                </select>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setSheetPickerTarget({
                                      discId: disc.id,
                                      subId: sub.id,
                                    })
                                  }
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                                    sub.linkedSheetIds.length > 0
                                      ? "bg-sky-50 border-sky-200 text-sky-900 hover:bg-sky-100"
                                      : "bg-white border-graphite-200 text-graphite-600 hover:bg-slate-50"
                                  }`}
                                >
                                  <FileText className="w-3 h-3" />
                                  <span>
                                    Схемы РП: выбрано{" "}
                                    {sub.linkedSheetIds.length}
                                  </span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setCertsModalTarget({
                                      discId: disc.id,
                                      subId: sub.id,
                                    })
                                  }
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                                    subCerts.length > 0
                                      ? "bg-emerald-50 border-emerald-200 text-emerald-900 hover:bg-emerald-100"
                                      : "bg-white border-graphite-200 text-graphite-600 hover:bg-slate-50"
                                  }`}
                                >
                                  <FileCheck className="w-3 h-3" />
                                  <span>Сертификаты: {subCerts.length}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isCollapsed) {
                                      setCollapsedSubs((p) => ({
                                        ...p,
                                        [sub.id]: false,
                                      }));
                                    }
                                    setAddingItemSubId((prev) =>
                                      prev === sub.id ? null : sub.id
                                    );
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-graphite-200 bg-white hover:bg-slate-100 text-[11px] font-semibold text-navy-900"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>Позиция</span>
                                </button>
                              </div>
                            </div>

                            {/* Collapsible Body */}
                            {!isCollapsed && (
                              <div>
                                {/* Quick Inline Add Position Row */}
                                {addingItemSubId === sub.id && (
                                  <div className="p-3 bg-sky-50/70 border-b border-sky-200 flex flex-wrap items-center gap-2 text-xs">
                                    <input
                                      type="text"
                                      value={manualItemCode}
                                      onChange={(e) =>
                                        setManualItemCode(e.target.value)
                                      }
                                      placeholder="Шифр"
                                      className="w-24 px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white font-mono"
                                    />
                                    <input
                                      type="text"
                                      value={manualItemName}
                                      onChange={(e) =>
                                        setManualItemName(e.target.value)
                                      }
                                      placeholder="Наименование работы или материала..."
                                      className="flex-1 min-w-[180px] px-2.5 py-1.5 rounded-lg border border-graphite-300 bg-white"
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
                                      className="px-3.5 py-1.5 rounded-lg bg-navy-900 text-white font-semibold disabled:opacity-45"
                                    >
                                      Добавить
                                    </button>
                                  </div>
                                )}

                                {sub.items.length === 0 ? (
                                  <div className="p-6 text-center space-y-3 bg-slate-50/40">
                                    <p className="text-xs text-graphite-500">
                                      В этом подразделе пока нет позиций.
                                      Загрузите смету (Excel / PDF) или добавьте
                                      работы вручную.
                                    </p>
                                    <div className="flex flex-wrap items-center justify-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setUploadTargetDiscId(disc.id);
                                          sanaUploadRef.current?.click();
                                        }}
                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                                      >
                                        <Upload className="w-3.5 h-3.5" />
                                        <span>Загрузить смету</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setAddingItemSubId(sub.id)
                                        }
                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-graphite-300 bg-white hover:bg-slate-50 text-navy-950 text-xs font-semibold"
                                      >
                                        <Plus className="w-3.5 h-3.5" />
                                        <span>Добавить позицию</span>
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    {/* ==================== DESKTOP CLEAN 5-COLUMN TABLE (md+) ==================== */}
                                    <div className="hidden md:block overflow-x-auto">
                                      <table className="w-full text-xs border-collapse">
                                        <thead>
                                          <tr className="bg-white border-b border-graphite-200 text-[11px] font-semibold text-graphite-500">
                                            <th className="px-3 py-2.5 w-10 text-center">
                                              <input
                                                type="checkbox"
                                                checked={allSubChecked}
                                                onChange={(e) => {
                                                  const checked =
                                                    e.target.checked;
                                                  setCheckedItems((prev) => {
                                                    const next = { ...prev };
                                                    sub.items.forEach((it) => {
                                                      next[it.id] = checked;
                                                    });
                                                    return next;
                                                  });
                                                }}
                                                title="Выбрать все позиции подраздела"
                                                className="rounded border-graphite-300 text-navy-900"
                                              />
                                            </th>
                                            <th className="px-3 py-2.5 text-left">
                                              Наименование
                                            </th>
                                            <th className="px-3 py-2.5 text-right whitespace-nowrap">
                                              План
                                            </th>
                                            <th className="px-3 py-2.5 text-right whitespace-nowrap">
                                              Факт (объём и цена)
                                            </th>
                                            <th className="px-3 py-2.5 text-right whitespace-nowrap">
                                              Статус / Отклонение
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
                                            const diffKzt = factTot - planTot;
                                            const diffQty =
                                              Math.round(
                                                (it.factQty - it.planQty) * 1000
                                              ) / 1000;
                                            const isOverpay = diffKzt > 500;
                                            const isUnder =
                                              it.kind === "MATERIAL" &&
                                              it.planQty > 0 &&
                                              it.factQty < it.planQty * 0.9;
                                            const isChecked = Boolean(
                                              checkedItems[it.id]
                                            );

                                            return (
                                              <tr
                                                key={it.id}
                                                className={`transition-colors ${
                                                  isChecked
                                                    ? "bg-sky-50/70"
                                                    : it.closedInAsrId
                                                    ? "bg-emerald-50/30"
                                                    : isOverpay
                                                    ? "bg-red-50/35"
                                                    : isUnder
                                                    ? "bg-amber-50/35"
                                                    : "hover:bg-slate-50/60"
                                                }`}
                                              >
                                                {/* 1. Checkbox */}
                                                <td className="px-3 py-3 text-center align-top">
                                                  <input
                                                    type="checkbox"
                                                    checked={isChecked}
                                                    onChange={(e) =>
                                                      setCheckedItems(
                                                        (prev) => ({
                                                          ...prev,
                                                          [it.id]:
                                                            e.target.checked,
                                                        })
                                                      )
                                                    }
                                                    className="w-4 h-4 rounded border-graphite-300 text-navy-900 mt-0.5 cursor-pointer"
                                                  />
                                                </td>

                                                {/* 2. Наименование + subtle code & Work/Material badge */}
                                                <td className="px-3 py-3 align-top">
                                                  <div className="font-semibold text-navy-950 leading-snug">
                                                    {it.name}
                                                  </div>
                                                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-graphite-500">
                                                    <span
                                                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                                        it.kind === "WORK"
                                                          ? "bg-slate-100 text-slate-700"
                                                          : "bg-amber-100/80 text-amber-900"
                                                      }`}
                                                    >
                                                      {it.kind === "WORK"
                                                        ? "Работа"
                                                        : "Материал"}
                                                    </span>
                                                    {(it.normCode ||
                                                      it.localPosNo) && (
                                                      <span className="font-mono text-[10.5px]">
                                                        {it.normCode ||
                                                          `Поз. ${it.localPosNo}`}
                                                      </span>
                                                    )}
                                                    {it.closedInAsrId && (
                                                      <span className="inline-flex items-center gap-0.5 text-emerald-700 font-semibold">
                                                        <CheckCircle2 className="w-3 h-3" />
                                                        Закрыто в АСР
                                                      </span>
                                                    )}
                                                  </div>
                                                </td>

                                                {/* 3. План (volume + unit, sum ₸ + unit price) */}
                                                <td className="px-3 py-3 text-right align-top whitespace-nowrap">
                                                  <div className="font-mono font-bold text-navy-950">
                                                    {fmtQty(it.planQty)}{" "}
                                                    <span className="font-sans font-medium text-graphite-600">
                                                      {it.unit}
                                                    </span>
                                                  </div>
                                                  <div className="font-mono text-[11px] text-graphite-600 mt-0.5">
                                                    {fmtKzt(planTot)} ₸
                                                  </div>
                                                  {it.unitPriceKzt > 0 && (
                                                    <div className="font-mono text-[10px] text-graphite-400">
                                                      {fmtKzt(it.unitPriceKzt)}{" "}
                                                      ₸/{it.unit}
                                                    </div>
                                                  )}
                                                </td>

                                                {/* 4. Факт (generous wide inputs, zero clipped numbers) */}
                                                <td className="px-3 py-3 text-right align-top whitespace-nowrap">
                                                  <div className="inline-flex flex-col items-end gap-1.5">
                                                    <div className="inline-flex items-center gap-1">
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
                                                                Number(
                                                                  e.target.value
                                                                ) || 0,
                                                            }
                                                          )
                                                        }
                                                        aria-label="Фактический объём"
                                                        className={`w-24 text-right font-mono px-2 py-1 rounded-lg border text-xs ${
                                                          isOverpay
                                                            ? "border-red-400 bg-white text-red-800 font-bold"
                                                            : "border-graphite-300 bg-white text-navy-950"
                                                        }`}
                                                      />
                                                      <span className="text-[11px] text-graphite-500 w-9 text-left truncate">
                                                        {it.unit}
                                                      </span>
                                                    </div>
                                                    <div className="inline-flex items-center gap-1">
                                                      <input
                                                        type="number"
                                                        step="100"
                                                        value={
                                                          it.factUnitPriceKzt
                                                        }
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
                                                        aria-label="Фактическая цена за ед."
                                                        className="w-24 text-right font-mono px-2 py-1 rounded-lg border border-graphite-200 bg-white text-[11px] text-graphite-700"
                                                      />
                                                      <span className="text-[11px] text-graphite-400 w-9 text-left">
                                                        ₸/ед
                                                      </span>
                                                    </div>
                                                  </div>
                                                </td>

                                                {/* 5. Статус / Отклонение */}
                                                <td className="px-3 py-3 text-right align-top whitespace-nowrap">
                                                  {isOverpay ? (
                                                    <div className="inline-flex flex-col items-end gap-0.5">
                                                      <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-800 font-mono text-[11px] font-extrabold">
                                                        +{fmtKzt(diffKzt)} ₸
                                                      </span>
                                                      {diffQty > 0 && (
                                                        <span className="text-[10.5px] font-mono text-red-700">
                                                          +{fmtQty(diffQty)}{" "}
                                                          {it.unit}
                                                        </span>
                                                      )}
                                                    </div>
                                                  ) : isUnder ? (
                                                    <div className="inline-flex flex-col items-end gap-0.5">
                                                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                                                        Недорасход
                                                      </span>
                                                      <span className="text-[10.5px] font-mono text-amber-800">
                                                        {fmtQty(diffQty)}{" "}
                                                        {it.unit}
                                                      </span>
                                                    </div>
                                                  ) : (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                                                      ОК
                                                    </span>
                                                  )}
                                                </td>
                                              </tr>
                                            );
                                          })}
                                        </tbody>
                                      </table>
                                    </div>

                                    {/* ==================== MOBILE CARD LAYOUT (< 768px, ZERO HORIZONTAL SCROLL!) ==================== */}
                                    <div className="md:hidden divide-y divide-graphite-100">
                                      {sub.items.map((it) => {
                                        const planTot = Math.round(
                                          it.planQty * it.unitPriceKzt
                                        );
                                        const factTot = Math.round(
                                          it.factQty * it.factUnitPriceKzt
                                        );
                                        const diffKzt = factTot - planTot;
                                        const diffQty =
                                          Math.round(
                                            (it.factQty - it.planQty) * 1000
                                          ) / 1000;
                                        const isOverpay = diffKzt > 500;
                                        const isUnder =
                                          it.kind === "MATERIAL" &&
                                          it.planQty > 0 &&
                                          it.factQty < it.planQty * 0.9;
                                        const isChecked = Boolean(
                                          checkedItems[it.id]
                                        );

                                        return (
                                          <div
                                            key={it.id}
                                            className={`p-3.5 space-y-3 ${
                                              isChecked
                                                ? "bg-sky-50/70"
                                                : isOverpay
                                                ? "bg-red-50/35"
                                                : ""
                                            }`}
                                          >
                                            {/* Top: Checkbox + Name */}
                                            <label className="flex items-start gap-2.5 cursor-pointer">
                                              <input
                                                type="checkbox"
                                                checked={isChecked}
                                                onChange={(e) =>
                                                  setCheckedItems((prev) => ({
                                                    ...prev,
                                                    [it.id]: e.target.checked,
                                                  }))
                                                }
                                                className="w-5 h-5 mt-0.5 rounded border-graphite-300 text-navy-900 shrink-0"
                                              />
                                              <div className="min-w-0 flex-1">
                                                <div className="text-xs font-bold text-navy-950 leading-snug">
                                                  {it.name}
                                                </div>
                                                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10.5px] text-graphite-500">
                                                  <span
                                                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                                      it.kind === "WORK"
                                                        ? "bg-slate-100 text-slate-700"
                                                        : "bg-amber-100 text-amber-900"
                                                    }`}
                                                  >
                                                    {it.kind === "WORK"
                                                      ? "Работа"
                                                      : "Материал"}
                                                  </span>
                                                  {(it.normCode ||
                                                    it.localPosNo) && (
                                                    <span className="font-mono">
                                                      {it.normCode ||
                                                        it.localPosNo}
                                                    </span>
                                                  )}
                                                  {it.closedInAsrId && (
                                                    <span className="text-emerald-700 font-bold">
                                                      ✓ АСР
                                                    </span>
                                                  )}
                                                </div>
                                              </div>
                                            </label>

                                            {/* Middle: 2-column Plan vs Fact */}
                                            <div className="grid grid-cols-2 gap-2.5 text-xs">
                                              <div className="rounded-xl bg-slate-50 border border-graphite-200 p-2.5 space-y-1">
                                                <div className="text-[10px] font-bold uppercase text-graphite-500">
                                                  План
                                                </div>
                                                <div className="font-mono font-bold text-navy-950">
                                                  {fmtQty(it.planQty)} {it.unit}
                                                </div>
                                                <div className="font-mono text-[11px] text-graphite-600">
                                                  {fmtKzt(planTot)} ₸
                                                </div>
                                              </div>

                                              <div className="rounded-xl bg-white border border-graphite-200 p-2.5 space-y-1.5">
                                                <div className="text-[10px] font-bold uppercase text-graphite-500">
                                                  Факт ({it.unit} / ₸)
                                                </div>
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
                                                          Number(
                                                            e.target.value
                                                          ) || 0,
                                                      }
                                                    )
                                                  }
                                                  className="w-full px-2 py-1 rounded-lg border border-graphite-300 font-mono text-xs text-right"
                                                />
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
                                                  className="w-full px-2 py-1 rounded-lg border border-graphite-200 font-mono text-[11px] text-right text-graphite-700"
                                                />
                                              </div>
                                            </div>

                                            {/* Bottom: Status Badge */}
                                            <div className="flex items-center justify-between text-[11px]">
                                              <span className="text-graphite-500">
                                                Факт сумма:{" "}
                                                <strong className="font-mono text-navy-950">
                                                  {fmtKzt(factTot)} ₸
                                                </strong>
                                              </span>
                                              {isOverpay ? (
                                                <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-800 font-mono font-bold">
                                                  {diffQty > 0
                                                    ? `+${fmtQty(diffQty)} ${
                                                        it.unit
                                                      } / `
                                                    : ""}
                                                  +{fmtKzt(diffKzt)} ₸
                                                </span>
                                              ) : isUnder ? (
                                                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold">
                                                  Недорасход
                                                </span>
                                              ) : (
                                                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                                                  ОК
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </>
                                )}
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

      {/* ==================== TAB 2: ДОКУМЕНТЫ (АСР / АВР) ==================== */}
      {activeTab === "docs" && (
        <PtoDocsAvrTab
          state={state}
          selectedAvrSubIds={selectedAvrSubIds}
          onChangeSelectedAvrSubIds={setSelectedAvrSubIds}
          onUpdateAvrSettings={handleUpdateAvrSettings}
          onOpenAsrModal={setOpenAsrModalId}
        />
      )}

      {/* ==================== TAB 3: СНАБЖЕНИЕ ==================== */}
      {activeTab === "supply" &&
        (company.plan === "START" ? (
          <div className="bg-white rounded-2xl border border-graphite-200 p-8 text-center shadow-xs space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 mx-auto flex items-center justify-center">
              <Crown className="w-6 h-6" />
            </div>
            <div className="space-y-1 max-w-lg mx-auto">
              <h2 className="text-base font-extrabold text-navy-950">
                Модуль «Снабжение» доступен на тарифе «Бизнес»
              </h2>
              <p className="text-xs text-graphite-600 leading-relaxed">
                Контроль заявок, оплаты и приёмки на объекте с фото накладной и
                фиксацией недостач входит в тариф «Бизнес» (10 000 ₸ / месяц).
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleChangePlan("BUSINESS")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold"
            >
              <Crown className="w-4 h-4 text-amber-300" />
              <span>Перейти на «Бизнес» (10 000 ₸ / мес)</span>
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

      {/* ==================== TAB 4: ПЕРЕПЛАТЫ ==================== */}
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

      {/* ==================== TAB 5: ИИ-ПОМОЩНИК (ARMETA 2-STEP) ==================== */}
      {activeTab === "ai" && (
        <PtoAiAssistantTab
          state={state}
          analytics={analytics}
          plan={company.plan}
          onUpgradeToBusiness={() => handleChangePlan("BUSINESS")}
        />
      )}

      {/* ==================== TAB 6: ПРОФИЛЬ КОМПАНИИ И ТАРИФ ==================== */}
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

      {/* ==================== FLOATING STICKY BOTTOM ACTION BAR (WHEN 1+ ITEMS CHECKED) ==================== */}
      {activeTab === "estimates" && selectedItemIds.length > 0 && (
        <div className="fixed bottom-16 md:bottom-5 inset-x-3 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 z-40 print:hidden">
          <div className="bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700 px-4 py-3 flex flex-wrap items-center justify-between gap-3 md:min-w-[560px]">
            <div className="flex items-center gap-2 text-xs font-semibold tabular-nums">
              <span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-[11px] font-bold">
                {selectedItemIds.length}
              </span>
              <span>Выбрано: {selectedItemIds.length}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleGenerateAsrFromSelection}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
              >
                <FileCheck2 className="w-4 h-4" />
                <span>Собрать АСР (PDF)</span>
              </button>
              <button
                type="button"
                onClick={handleAddSelectionToAvr}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>В АВР (Excel/PDF)</span>
              </button>
              <button
                type="button"
                onClick={() => setCheckedItems({})}
                className="px-2.5 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 text-xs font-medium"
              >
                Сбросить
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODALS & DRAWERS ==================== */}
      {passportOpen && (
        <ProjectPassportModal
          project={state.project}
          onChangeProject={(updater) =>
            setState((prev) => ({ ...prev, project: updater(prev.project) }))
          }
          onClose={() => setPassportOpen(false)}
        />
      )}

      {drawerDisc && (
        <BlueprintLibraryDrawer
          disciplineCode={drawerDisc.code}
          albums={state.albums.filter((a) => a.disciplineId === drawerDisc.id)}
          sheets={state.sheets.filter((s) => s.disciplineId === drawerDisc.id)}
          onUploadMore={() => {
            setUploadTargetDiscId(drawerDisc.id);
            rpUploadRef.current?.click();
          }}
          onClose={() => setDrawerDiscId(null)}
        />
      )}

      {estimatesModalDisc && (
        <UploadedEstimatesModal
          disciplineCode={estimatesModalDisc.code}
          estimateFiles={estimatesModalDisc.estimateFiles}
          onUploadEstimate={() => {
            setUploadTargetDiscId(estimatesModalDisc.id);
            sanaUploadRef.current?.click();
          }}
          onClose={() => setEstimatesModalDiscId(null)}
        />
      )}

      {sheetPickerData && (
        <SubsectionSheetsPickerModal
          subsectionLabel={`${sheetPickerData.sub.code} — ${sheetPickerData.sub.title}`}
          disciplineCode={sheetPickerData.disc.code}
          sheets={sheetPickerData.sheets}
          linkedSheetIds={sheetPickerData.sub.linkedSheetIds}
          onToggleSheet={(sheetId) =>
            handleToggleSheetLink(
              sheetPickerData.disc.id,
              sheetPickerData.sub.id,
              sheetId
            )
          }
          onUploadRp={() => {
            setUploadTargetDiscId(sheetPickerData.disc.id);
            rpUploadRef.current?.click();
          }}
          onClose={() => setSheetPickerTarget(null)}
        />
      )}

      {certsModalData && (
        <SubsectionCertsModal
          disciplineId={certsModalData.disc.id}
          subsectionId={certsModalData.sub.id}
          subsectionLabel={`${certsModalData.sub.code} — ${certsModalData.sub.title}`}
          certificates={certsModalData.certs}
          onAddCertificate={handleAddCertificate}
          onDeleteCertificate={handleDeleteCertificate}
          onClose={() => setCertsModalTarget(null)}
        />
      )}

      {activeAsr &&
        (() => {
          const found = findDisciplineAndSubsection(
            state.disciplines,
            activeAsr.subsectionId
          );
          const bldName =
            state.project.buildings.find((b) => b.id === activeAsr.buildingId)
              ?.name || "Объект";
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

      {/* ==================== MOBILE MENU BOTTOM SHEET (Документы, ИИ, Паспорт, Профиль, Язык) ==================== */}
      {mobileMenuSheetOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-slate-950/45 flex items-end"
          onClick={() => setMobileMenuSheetOpen(false)}
        >
          <div
            className="w-full bg-white rounded-t-3xl border-t border-slate-200 p-5 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-sm font-bold text-slate-900">
                {uiLang === "kz" ? "Мәзір" : "Меню"}
              </span>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setUiLang("ru")}
                    className={`px-2 py-0.5 rounded-md ${
                      uiLang === "ru"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500"
                    }`}
                  >
                    РУС
                  </button>
                  <button
                    type="button"
                    onClick={() => setUiLang("kz")}
                    className={`px-2 py-0.5 rounded-md ${
                      uiLang === "kz"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500"
                    }`}
                  >
                    ҚАЗ
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuSheetOpen(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 text-sm font-semibold">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("docs");
                  setMobileMenuSheetOpen(false);
                }}
                className="flex items-center justify-between px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
              >
                <span className="inline-flex items-center gap-2.5">
                  <FileCheck2 className="w-4 h-4 text-blue-600" />
                  <span>Документы (АСР / АВР)</span>
                </span>
                <span className="text-xs text-slate-500 tabular-nums">
                  {state.asrPackages.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("ai");
                  setMobileMenuSheetOpen(false);
                }}
                className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
              >
                <Bot className="w-4 h-4 text-blue-600" />
                <span>ИИ-помощник</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPassportOpen(true);
                  setMobileMenuSheetOpen(false);
                }}
                className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
              >
                <FileText className="w-4 h-4 text-slate-600" />
                <span>Паспорт объекта</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("profile");
                  setMobileMenuSheetOpen(false);
                }}
                className="flex items-center justify-between px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
              >
                <span className="inline-flex items-center gap-2.5">
                  <UserCircle2 className="w-4 h-4 text-slate-600" />
                  <span>Профиль и тариф</span>
                </span>
                <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-xs">
                  {currentPlanSpec.name}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MOBILE BOTTOM NAVIGATION BAR (< 768px — EXACT 4 TABS) ==================== */}
      <nav
        aria-label="Мобильная навигация"
        className="fixed bottom-0 inset-x-0 z-30 md:hidden bg-white/95 backdrop-blur border-t border-slate-200 px-2 py-1.5 grid grid-cols-4 gap-1 print:hidden shadow-lg"
      >
        {[
          {
            id: "estimates" as const,
            label: uiLang === "kz" ? "Смета" : "Смета",
            icon: Layers,
            alert: false,
          },
          {
            id: "supply" as const,
            label: uiLang === "kz" ? "Жабдықтау" : "Снабжение",
            icon: Package,
            alert: false,
          },
          {
            id: "overpayments" as const,
            label: uiLang === "kz" ? "Артық төлем" : "Переплаты",
            icon: Scale,
            alert: analytics.totalLossRiskKzt > 0,
          },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl text-[10.5px] font-semibold transition-colors ${
                active
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="truncate max-w-full">{item.label}</span>
              {item.alert && !active && (
                <span className="absolute top-1.5 right-4 w-2 h-2 rounded-full bg-red-600" />
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileMenuSheetOpen(true)}
          className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10.5px] font-semibold transition-colors ${
            activeTab === "docs" ||
            activeTab === "ai" ||
            activeTab === "profile" ||
            mobileMenuSheetOpen
              ? "bg-blue-600 text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Menu className="w-4 h-4 mb-0.5" />
          <span>{uiLang === "kz" ? "Мәзір" : "Меню"}</span>
        </button>
      </nav>
    </div>
  );
}
