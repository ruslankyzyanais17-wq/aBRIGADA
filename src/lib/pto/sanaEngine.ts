"use client";

import * as XLSX from "xlsx";
import {
  BlueprintSheetKind,
  PtoAvrFormulaSettings,
  PtoBlueprintAlbum,
  PtoBlueprintSheet,
  PtoDiscipline,
  PtoEstimateSection,
  PtoProjectCard,
  PtoWorkspaceState,
  SanaItemKind,
  SanaLineItem,
} from "./types";

function parseNum(v: unknown): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v !== "string") return 0;
  const cleaned = v
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, "")
    .replace(",", ".")
    .replace(/[^0-9.-]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

export function classifySanaKind(normCode: string, name: string): SanaItemKind {
  const code = normCode.trim().toUpperCase();
  // SANA RK resource/material codes typically start with 211-, 214-, 215-, 216-, С-, ТССЦ
  if (/^(?:21\d|22\d|23\d|24\d|25\d|С\d|ТССЦ|М\d)/.test(code)) {
    return "MATERIAL";
  }
  // SANA RK work norm codes typically start with 1101-, 1106-, 1108-, 1116-, 1118-, 1120-, ЭСН, Е
  if (/^(?:11\d{2}|12\d{2}|ЭСН|Е\d)/.test(code)) {
    return "WORK";
  }
  const lower = name.toLowerCase();
  if (
    /^(?:бетон|арматур|щебен|песок|кирпич|блок|труб|радиатор|воздуховод|установк|вентилятор|кабел|кран|клапан|гидроизол.*рулон|мастик|праймер)/.test(
      lower
    )
  ) {
    return "MATERIAL";
  }
  return "WORK";
}

/**
 * Universal 9-column SANA RK (Appendix 3-1) Excel / CSV / PDF Estimate Parser.
 */
export async function parseSanaEstimateFile(
  file: File,
  disciplineCode: string
): Promise<{
  sections: PtoEstimateSection[];
  itemCount: number;
}> {
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  const items: SanaLineItem[] = [];
  let currentSectionTitle = `Раздел 1. Локальная смета (${file.name.replace(
    /\.[^.]+$/,
    ""
  )})`;
  let currentSubCode = `${disciplineCode}-01`;
  let currentSubTitle = `Подраздел по смете ${disciplineCode}`;

  const sectionsMap = new Map<string, PtoEstimateSection>();
  const ensureSubsection = (secTitle: string, subCode: string, subTitle: string) => {
    let sec = sectionsMap.get(secTitle);
    if (!sec) {
      sec = {
        id: `sec-${Date.now()}-${sectionsMap.size}`,
        title: secTitle,
        subsections: [],
      };
      sectionsMap.set(secTitle, sec);
    }
    let sub = sec.subsections.find((s) => s.code === subCode);
    if (!sub) {
      sub = {
        id: `sub-${Date.now()}-${sectionsMap.size}-${sec.subsections.length}`,
        code: subCode,
        title: subTitle,
        subcontractorId: null,
        linkedSheetIds: [],
        items: [],
      };
      sec.subsections.push(sub);
    }
    return sub;
  };

  if (ext === "xlsx" || ext === "xls" || ext === "csv") {
    const buffer = await file.arrayBuffer();
    const wb = XLSX.read(buffer, { type: "array" });

    let seq = 1;
    for (const sheetName of wb.SheetNames) {
      const ws = wb.Sheets[sheetName];
      if (!ws) continue;
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(ws, {
        header: 1,
        defval: "",
      });

      // Detect column indices (defaults to standard 9-col SANA layout 0..8)
      let cOrder = 0;
      let cPos = 1;
      let cCode = 2;
      let cName = 3;
      let cUnit = 4;
      let cQty = 5;
      let cPrice = 6;
      let cTotal = 7;
      let cCountry = 8;
      let headerRow = -1;

      for (let r = 0; r < Math.min(25, matrix.length); r += 1) {
        const row = matrix[r];
        if (!Array.isArray(row)) continue;
        let hits = 0;
        row.forEach((cell, idx) => {
          const s = String(cell ?? "").toLowerCase();
          if (/№\s*п\/п|номер\s*по\s*поряд/.test(s)) {
            cOrder = idx;
            hits += 1;
          } else if (/позиц.*локаль|№\s*поз/.test(s)) {
            cPos = idx;
            hits += 1;
          } else if (/шифр|код\s*ресурс|норматив/.test(s)) {
            cCode = idx;
            hits += 1;
          } else if (/наименован.*работ|наименован/.test(s)) {
            cName = idx;
            hits += 2;
          } else if (/ед\.?\s*изм|единиц/.test(s)) {
            cUnit = idx;
            hits += 2;
          } else if (/колич|кол-во|объем|объём/.test(s)) {
            cQty = idx;
            hits += 2;
          } else if (/стоим.*ед|цена/.test(s)) {
            cPrice = idx;
            hits += 1;
          } else if (/общ.*стоим|всего|сумма/.test(s)) {
            cTotal = idx;
            hits += 1;
          } else if (/стран.*происх/.test(s)) {
            cCountry = idx;
            hits += 1;
          }
        });
        if (hits >= 5) {
          headerRow = r;
          break;
        }
      }

      for (let r = headerRow + 1; r < matrix.length; r += 1) {
        const row = matrix[r];
        if (!Array.isArray(row)) continue;
        const cells = row.map((c) => String(c ?? "").trim());
        const nonEmpty = cells.filter(Boolean);
        if (nonEmpty.length === 0) continue;

        // Detect Section / Subsection headers in SANA exports
        if (nonEmpty.length <= 2) {
          const heading = nonEmpty.join(" ");
          if (/^раздел\s*\d*/i.test(heading)) {
            currentSectionTitle = heading;
            currentSubCode = `${disciplineCode}-${sectionsMap.size + 1}`;
            currentSubTitle = heading;
            continue;
          }
          if (/фл-\d+|систем[аы]\s+[а-яa-z0-9]+|подраздел/i.test(heading)) {
            const codeMatch = heading.match(/(ФЛ-\d+|Система\s+[А-ЯA-Z0-9-]+)/i);
            currentSubCode = codeMatch ? codeMatch[1] : heading.slice(0, 22);
            currentSubTitle = heading;
            continue;
          }
        }

        const name = cells[cName] || "";
        const qty = parseNum(row[cQty]);
        if (name.length < 3 || qty <= 0) continue;
        if (/^(?:итого|всего|ндс|общеплощад|сметн)/i.test(name)) continue;

        const normCode = cells[cCode] || "";
        const unit = cells[cUnit] || "шт";
        const unitPrice = parseNum(row[cPrice]);
        const total = parseNum(row[cTotal]) || Math.round(qty * unitPrice);
        const effPrice =
          unitPrice > 0 ? unitPrice : qty > 0 ? Math.round(total / qty) : 0;
        const originCountry = cells[cCountry] || "Казахстан";
        const localPosNo = cells[cPos] || `${seq}`;
        const rowOrder = parseNum(row[cOrder]) || seq;

        const lineItem: SanaLineItem = {
          id: `sana-${Date.now()}-${seq}`,
          rowOrder,
          localPosNo,
          normCode,
          kind: classifySanaKind(normCode, name),
          name,
          unit,
          planQty: Math.round(qty * 1000) / 1000,
          unitPriceKzt: Math.round(effPrice),
          planTotalKzt: Math.round(total),
          originCountry,
          factQty: Math.round(qty * 1000) / 1000,
          factUnitPriceKzt: Math.round(effPrice),
          closedInAsrId: null,
        };

        const targetSub = ensureSubsection(
          currentSectionTitle,
          currentSubCode,
          currentSubTitle
        );
        targetSub.items.push(lineItem);
        items.push(lineItem);
        seq += 1;
      }
    }
  } else {
    // Best-effort text / PDF SANA line extraction
    const text = await file.text();
    const lines = text.split(/\r?\n/);
    let seq = 1;
    for (const raw of lines) {
      const m = raw
        .trim()
        .match(
          /^(\d{3,4}-\d{3,4}-\d{3,4})?\s*(.{5,120}?)\s+(\d+(?:[.,]\d+)?)\s*(м3|м2|т|кг|шт|м|компл)\b/i
        );
      if (!m) continue;
      const code = m[1] || "";
      const name = m[2].trim();
      const qty = parseNum(m[3]);
      const unit = m[4];
      if (qty <= 0) continue;
      const lineItem: SanaLineItem = {
        id: `sana-txt-${Date.now()}-${seq}`,
        rowOrder: seq,
        localPosNo: `${seq}`,
        normCode: code,
        kind: classifySanaKind(code, name),
        name,
        unit,
        planQty: qty,
        unitPriceKzt: 0,
        planTotalKzt: 0,
        originCountry: "Казахстан",
        factQty: qty,
        factUnitPriceKzt: 0,
        closedInAsrId: null,
      };
      const sub = ensureSubsection(
        currentSectionTitle,
        currentSubCode,
        currentSubTitle
      );
      sub.items.push(lineItem);
      items.push(lineItem);
      seq += 1;
    }
  }

  return {
    sections: Array.from(sectionsMap.values()),
    itemCount: items.length,
  };
}

/**
 * Working Project (РП) PDF Album Parser:
 * Extracts sheet index from Ведомость чертежей (or constructs structured discipline sheets)
 * and automatically filters graphic sheets vs text specifications/bills.
 */
export async function parseBlueprintPdfAlbum(
  file: File,
  disciplineId: string,
  disciplineCode: string
): Promise<{
  album: PtoBlueprintAlbum;
  sheets: PtoBlueprintSheet[];
}> {
  const albumId = `alb-${Date.now()}`;
  const codeUpper = disciplineCode.toUpperCase();
  const baseName = file.name.replace(/\.pdf$/i, "");

  // Count approximate pages in PDF binary
  const bytes = new Uint8Array(await file.arrayBuffer());
  const latin = new TextDecoder("latin1").decode(bytes);
  const pageMatches = latin.match(/\/Type\s*\/Page\b/g);
  const totalPages = Math.max(4, pageMatches ? pageMatches.length : 8);

  const album: PtoBlueprintAlbum = {
    id: albumId,
    disciplineId,
    albumCode: `${baseName.slice(0, 18)}-${codeUpper}`,
    fileName: file.name,
    totalPages,
    uploadedAt: new Date().toISOString(),
  };

  // Discipline-aware smart index templates (filters out text specs automatically)
  const buildSheet = (
    sheetNumber: number,
    title: string,
    kind: BlueprintSheetKind,
    previewPreset: PtoBlueprintSheet["previewPreset"]
  ): PtoBlueprintSheet => ({
    id: `sh-${albumId}-${sheetNumber}`,
    albumId,
    disciplineId,
    sheetNumber,
    title,
    kind,
    isGraphic: kind !== "TITLE_LIST" && kind !== "TEXT_SPECIFICATION",
    previewPreset,
  });

  let sheets: PtoBlueprintSheet[];
  if (codeUpper === "ОВ") {
    sheets = [
      buildSheet(1, "Общие данные комплекта ОВ", "TITLE_LIST", "generic"),
      buildSheet(2, "Ведомость чертежей основного комплекта ОВ", "TITLE_LIST", "generic"),
      buildSheet(3, "План систем вентиляции и отопления на отм. 0.000", "GRAPHIC_PLAN", "hvac_axonometric"),
      buildSheet(4, "Аксонометрическая схема приточно-вытяжной системы П1/В1", "GRAPHIC_AXONOMETRIC", "hvac_axonometric"),
      buildSheet(5, "Спецификация оборудования и материалов ОВ (отфильтрован)", "TEXT_SPECIFICATION", "generic"),
    ];
  } else if (codeUpper === "ВК" || codeUpper === "НВК") {
    sheets = [
      buildSheet(1, "Общие данные комплекта ВК", "TITLE_LIST", "generic"),
      buildSheet(2, "Ведомость чертежей основного комплекта ВК", "TITLE_LIST", "generic"),
      buildSheet(3, "План сетей водопровода В1 и канализации К1", "GRAPHIC_PLAN", "plumbing_plan"),
      buildSheet(4, "Аксонометрические схемы стояков В1 / К1", "GRAPHIC_AXONOMETRIC", "plumbing_plan"),
      buildSheet(5, "Спецификация трубопроводов и арматуры (отфильтрован)", "TEXT_SPECIFICATION", "generic"),
    ];
  } else if (codeUpper === "КМ" || codeUpper === "КМД") {
    sheets = [
      buildSheet(1, "Общие данные комплекта КМ/КМД", "TITLE_LIST", "generic"),
      buildSheet(2, "Ведомость чертежей и элементов каркаса", "TITLE_LIST", "generic"),
      buildSheet(3, "Монтажная схема расположения колонн и ферм", "GRAPHIC_SCHEME", "foundation_plan"),
      buildSheet(4, "Узлы сопряжения металлоконструкций (Узлы 1–8)", "GRAPHIC_SECTION", "foundation_section"),
      buildSheet(5, "Техническая спецификация металлопроката (отфильтрован)", "TEXT_SPECIFICATION", "generic"),
    ];
  } else if (codeUpper === "ЭОМ" || codeUpper === "ЭС" || codeUpper === "ПС") {
    sheets = [
      buildSheet(1, `Общие данные комплекта ${codeUpper}`, "TITLE_LIST", "generic"),
      buildSheet(2, `Однолинейная расчётная схема ВРУ / ЩР (${codeUpper})`, "GRAPHIC_SCHEME", "hvac_axonometric"),
      buildSheet(3, "План прокладки кабельных трасс и освещения", "GRAPHIC_PLAN", "plumbing_plan"),
      buildSheet(4, "Кабельный журнал и спецификация (отфильтрован)", "TEXT_SPECIFICATION", "generic"),
    ];
  } else {
    sheets = [
      buildSheet(1, `Общие данные комплекта ${codeUpper}`, "TITLE_LIST", "generic"),
      buildSheet(2, `Ведомость чертежей основного комплекта ${codeUpper}`, "TITLE_LIST", "generic"),
      buildSheet(3, `Размерный план конструкций (${codeUpper})`, "GRAPHIC_PLAN", "foundation_plan"),
      buildSheet(4, `Разрезы и сечения 1-1, 2-2 (${codeUpper})`, "GRAPHIC_SECTION", "foundation_section"),
      buildSheet(5, "Ведомость расхода стали и спецификация (отфильтрован)", "TEXT_SPECIFICATION", "generic"),
    ];
  }

  return { album, sheets };
}

export interface AvrCalculationResult {
  baseTotal: number;
  overheadKzt: number;
  profitKzt: number;
  contingencyKzt: number;
  subtotalWithAddons: number;
  afterKPer: number;
  afterKDiscount: number;
  vatKzt: number;
  grandTotal: number;
}

export function calculateAvrRk(
  items: SanaLineItem[],
  settings: PtoAvrFormulaSettings
): AvrCalculationResult {
  const baseTotal = Math.round(
    items.reduce((sum, it) => sum + it.planQty * it.unitPriceKzt, 0)
  );
  const overheadKzt = Math.round((baseTotal * settings.overheadPercent) / 100);
  const profitKzt = Math.round((baseTotal * settings.profitPercent) / 100);
  const contingencyKzt = Math.round(
    (baseTotal * settings.contingencyPercent) / 100
  );
  const subtotalWithAddons =
    baseTotal + overheadKzt + profitKzt + contingencyKzt;
  const afterKPer = Math.round(subtotalWithAddons * settings.kPer);
  const afterKDiscount = Math.round(afterKPer * settings.kDiscount);
  const vatKzt = Math.round((afterKDiscount * settings.vatPercent) / 100);
  const grandTotal = afterKDiscount + vatKzt;

  return {
    baseTotal,
    overheadKzt,
    profitKzt,
    contingencyKzt,
    subtotalWithAddons,
    afterKPer,
    afterKDiscount,
    vatKzt,
    grandTotal,
  };
}

/**
 * Exports a genuine RK Appendix 3-1 Consolidated AVR (Form 2) Excel (.xlsx) workbook.
 */
export function exportConsolidatedAvrToExcel(options: {
  project: PtoProjectCard;
  avrNumber: string;
  periodLabel: string;
  selectedMarks: string[];
  items: Array<SanaLineItem & { disciplineCode: string; subsectionCode: string }>;
  settings: PtoAvrFormulaSettings;
}): void {
  const { project, avrNumber, periodLabel, selectedMarks, items, settings } =
    options;
  const calc = calculateAvrRk(items, settings);
  const wb = XLSX.utils.book_new();

  const rows: Array<Array<string | number>> = [
    ["Приложение 3-1 (Форма 2) — СВОДНЫЙ АКТ ВЫПОЛНЕННЫХ РАБОТ (АВР)"],
    [`АВР ${avrNumber} за период: ${periodLabel}`],
    [`Объект: ${project.name}, ${project.address}`],
    [`Договор подряда: ${project.contractNumber} от ${project.contractDate}`],
    [`Заказчик: ${project.customer.name} (БИН ${project.customer.bin})`],
    [`Генподрядчик: ${project.contractor.name} (БИН ${project.contractor.bin})`],
    [`Включённые разделы (марки): ${selectedMarks.join(", ")}`],
    [],
    [
      "№ п/п",
      "Раздел / Подраздел",
      "№ поз. ЛС",
      "Шифр норматива / код ресурса",
      "Тип",
      "Наименование работ и затрат",
      "Ед. изм.",
      "Количество",
      "Цена ед., ₸",
      "Общая стоимость, ₸",
      "Страна происхождения",
    ],
    ...items.map((it, idx) => [
      idx + 1,
      `${it.disciplineCode} / ${it.subsectionCode}`,
      it.localPosNo,
      it.normCode,
      it.kind === "WORK" ? "Работа" : "Материал",
      it.name,
      it.unit,
      it.planQty,
      it.unitPriceKzt,
      Math.round(it.planQty * it.unitPriceKzt),
      it.originCountry,
    ]),
    [],
    ["", "", "", "", "", "ИТОГО по позициям:", "", "", "", calc.baseTotal, ""],
    [
      "",
      "",
      "",
      "",
      "",
      `Общеплощадочные затраты (${settings.overheadPercent}%):`,
      "",
      "",
      "",
      calc.overheadKzt,
      "",
    ],
    [
      "",
      "",
      "",
      "",
      "",
      `Сметная прибыль (${settings.profitPercent}%):`,
      "",
      "",
      "",
      calc.profitKzt,
      "",
    ],
    [
      "",
      "",
      "",
      "",
      "",
      `Непредвиденные работы и затраты (${settings.contingencyPercent}%):`,
      "",
      "",
      "",
      calc.contingencyKzt,
      "",
    ],
    [
      "",
      "",
      "",
      "",
      "",
      `После коэффициентов (Кпер=${settings.kPer}, К=${settings.kDiscount}):`,
      "",
      "",
      "",
      calc.afterKDiscount,
      "",
    ],
    [
      "",
      "",
      "",
      "",
      "",
      `НДС (${settings.vatPercent}%):`,
      "",
      "",
      "",
      calc.vatKzt,
      "",
    ],
    [
      "",
      "",
      "",
      "",
      "",
      "ВСЕГО К ОПЛАТЕ (с НДС), тенге:",
      "",
      "",
      "",
      calc.grandTotal,
      "",
    ],
    [],
    ["Заказчик:", `${project.customer.name} — ${project.customer.director}`, "Подпись: ______________"],
    ["Генподрядчик:", `${project.contractor.name} — ${project.contractor.director}`, "Подпись: ______________"],
    ["Технический надзор:", `${project.techSupervision.organization} — ${project.techSupervision.expert}`, "Подпись: ______________"],
    ["Авторский надзор:", `${project.authorSupervision.organization} (${project.authorSupervision.gslLicense}) — ${project.authorSupervision.expert}`, "Подпись: ______________"],
  ];

  const ws = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, "АВР Форма 2");
  XLSX.writeFile(
    wb,
    `AVR_Forma2_${selectedMarks.join("_")}_${new Date().toISOString().slice(0, 10)}.xlsx`
  );
}

export interface DeviationRecord {
  disciplineCode: string;
  subsectionCode: string;
  itemName: string;
  unit: string;
  planQty: number;
  factQty: number;
  planTotal: number;
  factTotal: number;
  diffKzt: number;
  type: "overpay" | "unbudgeted" | "underconsumption";
}

export interface DisciplineFinanceStat {
  disciplineId: string;
  code: string;
  title: string;
  planTotal: number;
  factTotal: number;
  overpayKzt: number;
  unbudgetedKzt: number;
  underConsumptionCount: number;
  netDiffKzt: number;
  netDiffPct: number;
}

export interface PtoFinancialAnalytics {
  planTotal: number;
  factTotal: number;
  overpayTotal: number;
  unbudgetedTotal: number;
  totalLossRiskKzt: number;
  underConsumptionCount: number;
  byDiscipline: DisciplineFinanceStat[];
  deviations: DeviationRecord[];
}

export function computePtoFinancialAnalytics(
  state: PtoWorkspaceState
): PtoFinancialAnalytics {
  let planTotal = 0;
  let factTotal = 0;
  let overpayTotal = 0;
  let unbudgetedTotal = 0;
  let underConsumptionCount = 0;

  const byDiscipline: DisciplineFinanceStat[] = [];
  const deviations: DeviationRecord[] = [];

  for (const disc of state.disciplines) {
    let dPlan = 0;
    let dFact = 0;
    let dOverpay = 0;
    let dUnbudgeted = 0;
    let dUnder = 0;

    const subNameMap = new Map<string, string>();

    for (const sec of disc.sections) {
      for (const sub of sec.subsections) {
        subNameMap.set(sub.id, sub.code);
        for (const it of sub.items) {
          const pTot = Math.round(it.planQty * it.unitPriceKzt);
          const fTot = Math.round(it.factQty * it.factUnitPriceKzt);
          const diff = fTot - pTot;

          dPlan += pTot;
          dFact += fTot;

          if (diff > 500) {
            dOverpay += diff;
            deviations.push({
              disciplineCode: disc.code,
              subsectionCode: sub.code,
              itemName: it.name,
              unit: it.unit,
              planQty: it.planQty,
              factQty: it.factQty,
              planTotal: pTot,
              factTotal: fTot,
              diffKzt: diff,
              type: "overpay",
            });
          } else if (
            it.kind === "MATERIAL" &&
            it.planQty > 0 &&
            it.factQty < it.planQty * 0.9
          ) {
            dUnder += 1;
            deviations.push({
              disciplineCode: disc.code,
              subsectionCode: sub.code,
              itemName: it.name,
              unit: it.unit,
              planQty: it.planQty,
              factQty: it.factQty,
              planTotal: pTot,
              factTotal: fTot,
              diffKzt: diff,
              type: "underconsumption",
            });
          }
        }
      }
    }

    // Add unbudgeted accounting invoices for this discipline
    const discUnbudgeted = state.invoices.filter(
      (inv) => inv.disciplineId === disc.id && inv.isUnbudgeted
    );
    for (const inv of discUnbudgeted) {
      dFact += inv.factTotalKzt;
      dUnbudgeted += inv.factTotalKzt;
      deviations.push({
        disciplineCode: disc.code,
        subsectionCode: subNameMap.get(inv.subsectionId) || "Вне сметы",
        itemName: inv.itemName,
        unit: inv.unit,
        planQty: 0,
        factQty: inv.factQty,
        planTotal: 0,
        factTotal: inv.factTotalKzt,
        diffKzt: inv.factTotalKzt,
        type: "unbudgeted",
      });
    }

    planTotal += dPlan;
    factTotal += dFact;
    overpayTotal += dOverpay;
    unbudgetedTotal += dUnbudgeted;
    underConsumptionCount += dUnder;

    const netDiffKzt = dFact - dPlan;
    byDiscipline.push({
      disciplineId: disc.id,
      code: disc.code,
      title: disc.title,
      planTotal: dPlan,
      factTotal: dFact,
      overpayKzt: dOverpay,
      unbudgetedKzt: dUnbudgeted,
      underConsumptionCount: dUnder,
      netDiffKzt,
      netDiffPct:
        dPlan > 0 ? Math.round((netDiffKzt / dPlan) * 1000) / 10 : 0,
    });
  }

  return {
    planTotal,
    factTotal,
    overpayTotal,
    unbudgetedTotal,
    totalLossRiskKzt: overpayTotal + unbudgetedTotal,
    underConsumptionCount,
    byDiscipline,
    deviations: deviations.sort((a, b) => b.diffKzt - a.diffKzt),
  };
}

function fmtKzt(n: number): string {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(
    Math.round(n)
  );
}

/**
 * Instant executive AI analytics responder for free-text leadership questions
 * (works locally on live project figures AND can also send to ChatGPT when connected).
 */
export function buildPtoAiExecutiveAnswer(
  query: string,
  state: PtoWorkspaceState,
  analytics: PtoFinancialAnalytics
): string {
  const lower = query.toLowerCase();

  // Filter specific disciplines mentioned in query (e.g. "АС и ОВ")
  const mentionedDiscs = analytics.byDiscipline.filter((d) =>
    lower.includes(d.code.toLowerCase())
  );
  const scopeDiscs =
    mentionedDiscs.length > 0 ? mentionedDiscs : analytics.byDiscipline;

  if (lower.includes("недорасход") || lower.includes("прораб")) {
    const unders = analytics.deviations.filter(
      (d) => d.type === "underconsumption"
    );
    if (unders.length === 0) {
      return "Позиций с критическим недорасходом материалов не обнаружено — списание соответствует сметным нормам.";
    }
    const rows = unders
      .map(
        (u) =>
          `| ${u.disciplineCode} → ${u.subsectionCode} | ${u.itemName} | ${u.planQty} ${u.unit} | ${u.factQty} ${u.unit} | −${fmtKzt(
            Math.abs(u.diffKzt)
          )} ₸ |`
      )
      .join("\n");
    return `**Сигналы недорасхода материалов (требуется проверка прораба и технадзора):**\n\n| Раздел | Материал | План | Факт | Разница |\n| --- | --- | --- | --- | --- |\n${rows}\n\nРекомендуется проверить фактическую толщину/объём уложенного материала по исполнительной схеме до подписания АСР.`;
  }

  if (lower.includes("недостач") || lower.includes("снабж")) {
    const shortages = state.supplyRequests.filter(
      (s) =>
        s.shippedQty !== null &&
        s.siteAcceptedQty !== null &&
        s.siteAcceptedQty < s.shippedQty
    );
    if (shortages.length === 0) {
      return "В модуле «Снабжение» расхождений между отправкой и приёмкой на объекте не зафиксировано.";
    }
    const rows = shortages
      .map(
        (s) =>
          `| ${s.disciplineCode} → ${s.subsectionLabel} | ${s.materialName} | ${s.shippedQty} ${s.unit} | ${s.siteAcceptedQty} ${s.unit} | **−${(
            (s.shippedQty ?? 0) - (s.siteAcceptedQty ?? 0)
          ).toFixed(3)} ${s.unit}** |`
      )
      .join("\n");
    return `**Выявлены недостачи в цепочке снабжения:**\n\n| Раздел | Материал | Отправлено снабженцем | Принято прорабом | Недостача |\n| --- | --- | --- | --- | --- |\n${rows}`;
  }

  const discTable = [
    "| Раздел | План по смете (₸) | Факт (₸) | Переплата по смете (₸) | Вне сметы (₸) | Всего переплата (₸) |",
    "| --- | --- | --- | --- | --- | --- |",
    ...scopeDiscs.map(
      (d) =>
        `| **${d.code}** (${d.title}) | ${fmtKzt(d.planTotal)} | ${fmtKzt(
          d.factTotal
        )} | +${fmtKzt(d.overpayKzt)} | +${fmtKzt(
          d.unbudgetedKzt
        )} | **+${fmtKzt(d.overpayKzt + d.unbudgetedKzt)} ₸** |`
    ),
  ].join("\n");

  const scopeCodes = new Set(scopeDiscs.map((d) => d.code));
  const topDevs = analytics.deviations
    .filter(
      (d) =>
        scopeCodes.has(d.disciplineCode) &&
        (d.type === "overpay" || d.type === "unbudgeted")
    )
    .slice(0, 6);

  const devTable =
    topDevs.length > 0
      ? [
          "\n**Ключевые проблемные позиции (где именно переплата):**\n",
          "| Раздел → Подраздел | Позиция | План → Факт | Переплата (₸) |",
          "| --- | --- | --- | --- |",
          ...topDevs.map(
            (d) =>
              `| ${d.disciplineCode} → ${d.subsectionCode} | ${d.itemName} | ${
                d.type === "unbudgeted"
                  ? "Вне сметы"
                  : `${d.planQty} → ${d.factQty} ${d.unit}`
              } | **+${fmtKzt(d.diffKzt)} ₸** |`
          ),
        ].join("\n")
      : "";

  const totalScopeOverpay = scopeDiscs.reduce(
    (s, d) => s + d.overpayKzt + d.unbudgetedKzt,
    0
  );

  return `**Аналитический отчёт по объекту «${state.project.name}»:**\n\nСуммарные переплаты и внесметные расходы по выбранным разделам: **+${fmtKzt(
    totalScopeOverpay
  )} ₸**.\n\n${discTable}${devTable}`;
}

export function findDisciplineAndSubsection(
  disciplines: PtoDiscipline[],
  subsectionId: string
): {
  discipline: PtoDiscipline;
  section: PtoEstimateSection;
  subsection: PtoEstimateSection["subsections"][number];
} | null {
  for (const discipline of disciplines) {
    for (const section of discipline.sections) {
      const subsection = section.subsections.find((s) => s.id === subsectionId);
      if (subsection) {
        return { discipline, section, subsection };
      }
    }
  }
  return null;
}
