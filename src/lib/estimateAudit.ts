import * as XLSX from "xlsx";
import {
  AppLanguage,
  EstimateItem,
  EstimateMaterialCategory,
  UploadedEstimateDoc,
} from "@/types/document";

export type OverpayReason =
  | "price"
  | "volume"
  | "both"
  | "market_high"
  | "savings"
  | "ok";

export interface EstimateAuditRow {
  id: string;
  code: string;
  name: string;
  unit: string;
  category: EstimateMaterialCategory;
  planQty: number;
  planPrice: number;
  factQty: number;
  factPrice: number;
  marketRefPrice: number | null;
}

export interface ComputedAuditRow extends EstimateAuditRow {
  planTotal: number;
  factTotal: number;
  diffTotal: number; // positive = overpayment, negative = savings
  diffPercent: number;
  priceOverpay: number;
  volumeOverpay: number;
  marketOverpay: number;
  reason: OverpayReason;
}

export interface AuditCategoryStat {
  category: EstimateMaterialCategory;
  planTotal: number;
  factTotal: number;
  overpayment: number;
  savings: number;
  diffPercent: number;
  overpayCount: number;
}

export interface EstimateAuditReport {
  rows: ComputedAuditRow[];
  planTotal: number;
  factTotal: number;
  overpaymentTotal: number;
  savingsTotal: number;
  netDiff: number;
  netDiffPercent: number;
  overpayItemsCount: number;
  marketFlaggedCount: number;
  byCategory: AuditCategoryStat[];
  topOverpayments: ComputedAuditRow[];
}

export const CATEGORY_LABELS: Record<
  AppLanguage,
  Record<EstimateMaterialCategory, string>
> = {
  ru: {
    concrete: "Бетон и монолит",
    rebar: "Арматура и металл",
    formwork: "Опалубка",
    waterproofing: "Гидроизоляция",
    earthwork: "Земляные работы",
    masonry: "Кладка и стены",
    electrical: "Электромонтаж",
    plumbing: "ОВиК / Сантехника",
    finishing: "Отделка и фасад",
    other: "Прочие работы",
  },
  kz: {
    concrete: "Бетон және монолит",
    rebar: "Арматура және металл",
    formwork: "Қалып жүйесі",
    waterproofing: "Гидрооқшаулау",
    earthwork: "Жер жұмыстары",
    masonry: "Қалау және қабырғалар",
    electrical: "Электр монтаждау",
    plumbing: "Желдету / Сантехника",
    finishing: "Әрлеу және қасбет",
    other: "Өзге жұмыстар",
  },
  en: {
    concrete: "Concrete & Monolithic",
    rebar: "Rebar & Steel",
    formwork: "Formwork",
    waterproofing: "Waterproofing",
    earthwork: "Earthworks",
    masonry: "Masonry & Walls",
    electrical: "Electrical",
    plumbing: "MEP / Plumbing",
    finishing: "Finishing & Facade",
    other: "Other Works",
  },
};

/**
 * Indicative Kazakhstan construction market reference prices (KZT, 2026 Astana/Almaty averages)
 * used to highlight inflated unit rates even before contractor invoices are entered.
 */
export function inferKzMarketPrice(
  name: string,
  unit: string,
  category: EstimateMaterialCategory
): number | null {
  const lower = `${name} ${unit}`.toLowerCase();
  const u = unit.toLowerCase();

  if (category === "concrete" && /м3|м³|куб/.test(u) && !/100\s*м/.test(u)) {
    if (/b35|в35|m450|м450/.test(lower)) return 64000;
    if (/b30|в30|m400|м400/.test(lower)) return 59000;
    if (/b25|в25|m350|м350/.test(lower)) return 54000;
    if (/b20|в20|m250|м250/.test(lower)) return 49000;
    if (/b7[.,]5|b10|b15|подготов/.test(lower)) return 38000;
    return 54000;
  }

  if (category === "rebar") {
    if (/\bт\b|тн|тонн/.test(u)) {
      if (/а500|a500/.test(lower)) return 475000;
      return 455000;
    }
    if (/\bкг\b/.test(u)) return 475;
  }

  if (category === "formwork" && /м2|м²/.test(u) && !/100\s*м/.test(u)) {
    return 7500;
  }

  if (category === "waterproofing" && /м2|м²/.test(u) && !/100\s*м/.test(u)) {
    return 7000;
  }

  if (category === "earthwork" && /м3|м³/.test(u) && !/100\s*м/.test(u)) {
    return 3400;
  }

  return null;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-zа-яёәіңғүұқөһ0-9]+/i)
    .filter((t) => t.length >= 3);
}

function findMatchingFactItem(
  planItem: EstimateItem,
  factItems: EstimateItem[],
  usedIndices: Set<number>
): EstimateItem | null {
  // 1. Exact code match
  if (planItem.code) {
    const codeNorm = planItem.code.trim().toLowerCase();
    const idx = factItems.findIndex(
      (f, i) => !usedIndices.has(i) && f.code.trim().toLowerCase() === codeNorm
    );
    if (idx >= 0) {
      usedIndices.add(idx);
      return factItems[idx];
    }
  }

  // 2. Best token overlap match
  const planTokens = new Set(tokenize(planItem.name));
  let bestIdx = -1;
  let bestScore = 0;

  factItems.forEach((f, i) => {
    if (usedIndices.has(i)) return;
    const fTokens = tokenize(f.name);
    let overlap = 0;
    for (const t of fTokens) {
      if (planTokens.has(t)) overlap += 1;
    }
    const bonus = f.category === planItem.category ? 1.5 : 0;
    const score = overlap + bonus;
    if (overlap >= 2 && score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  });

  if (bestIdx >= 0) {
    usedIndices.add(bestIdx);
    return factItems[bestIdx];
  }
  return null;
}

export function buildAuditRowsFromEstimates(
  planDoc: UploadedEstimateDoc,
  factDoc?: UploadedEstimateDoc | null
): EstimateAuditRow[] {
  const factItems = factDoc?.items ?? [];
  const usedFact = new Set<number>();

  const rows: EstimateAuditRow[] = planDoc.items.map((item, idx) => {
    const planQty = item.quantity || 0;
    const inferredUnitPrice =
      item.unitPrice && item.unitPrice > 0
        ? item.unitPrice
        : item.totalPrice && planQty > 0
        ? Math.round(item.totalPrice / planQty)
        : inferKzMarketPrice(item.name, item.unit, item.category) ?? 0;

    const matched = factItems.length
      ? findMatchingFactItem(item, factItems, usedFact)
      : null;

    const factQty = matched ? matched.quantity : planQty;
    const factPrice = matched
      ? matched.unitPrice && matched.unitPrice > 0
        ? matched.unitPrice
        : matched.totalPrice && matched.quantity > 0
        ? Math.round(matched.totalPrice / matched.quantity)
        : inferredUnitPrice
      : inferredUnitPrice;

    return {
      id: `aud-${idx}-${Date.now()}`,
      code: item.code,
      name: item.name,
      unit: item.unit,
      category: item.category,
      planQty: round2(planQty),
      planPrice: Math.round(inferredUnitPrice),
      factQty: round2(factQty),
      factPrice: Math.round(factPrice),
      marketRefPrice: inferKzMarketPrice(item.name, item.unit, item.category),
    };
  });

  // Append any extra unbudgeted items present ONLY in contractor's fact invoice (100% overpayment!)
  factItems.forEach((f, idx) => {
    if (usedFact.has(idx)) return;
    const unitPrice =
      f.unitPrice && f.unitPrice > 0
        ? f.unitPrice
        : f.totalPrice && f.quantity > 0
        ? Math.round(f.totalPrice / f.quantity)
        : 0;
    rows.push({
      id: `aud-extra-${idx}-${Date.now()}`,
      code: f.code || "ДОП",
      name: f.name,
      unit: f.unit,
      category: f.category,
      planQty: 0,
      planPrice: 0,
      factQty: round2(f.quantity),
      factPrice: Math.round(unitPrice),
      marketRefPrice: inferKzMarketPrice(f.name, f.unit, f.category),
    });
  });

  return rows;
}

export function computeAuditReport(rows: EstimateAuditRow[]): EstimateAuditReport {
  let planTotal = 0;
  let factTotal = 0;
  let overpaymentTotal = 0;
  let savingsTotal = 0;
  let overpayItemsCount = 0;
  let marketFlaggedCount = 0;

  const catMap = new Map<EstimateMaterialCategory, AuditCategoryStat>();

  const computedRows: ComputedAuditRow[] = rows.map((row) => {
    const pTotal = Math.round(row.planQty * row.planPrice);
    const fTotal = Math.round(row.factQty * row.factPrice);
    const diffTotal = fTotal - pTotal;
    const diffPercent =
      pTotal > 0
        ? round2((diffTotal / pTotal) * 100)
        : fTotal > 0
        ? 100
        : 0;

    // Decompose overpayment into price variance vs volume variance
    const priceOverpay = Math.round(
      Math.max(0, (row.factPrice - row.planPrice) * row.planQty)
    );
    const volumeOverpay = Math.round(
      Math.max(0, (row.factQty - row.planQty) * row.factPrice)
    );
    const marketOverpay =
      row.marketRefPrice && row.factPrice > row.marketRefPrice * 1.08
        ? Math.round((row.factPrice - row.marketRefPrice) * row.factQty)
        : 0;

    let reason: OverpayReason = "ok";
    const priceHigher = row.factPrice > row.planPrice * 1.005;
    const qtyHigher = row.factQty > row.planQty * 1.005;

    if (diffTotal > 100) {
      if (row.planQty === 0) {
        reason = "volume";
      } else if (priceHigher && qtyHigher) {
        reason = "both";
      } else if (priceHigher) {
        reason = "price";
      } else {
        reason = "volume";
      }
    } else if (diffTotal < -100) {
      reason = "savings";
    } else if (marketOverpay > 0) {
      reason = "market_high";
    }

    planTotal += pTotal;
    factTotal += fTotal;
    if (diffTotal > 0) {
      overpaymentTotal += diffTotal;
      overpayItemsCount += 1;
    } else if (diffTotal < 0) {
      savingsTotal += Math.abs(diffTotal);
    }
    if (marketOverpay > 0) {
      marketFlaggedCount += 1;
    }

    const existing = catMap.get(row.category) ?? {
      category: row.category,
      planTotal: 0,
      factTotal: 0,
      overpayment: 0,
      savings: 0,
      diffPercent: 0,
      overpayCount: 0,
    };
    existing.planTotal += pTotal;
    existing.factTotal += fTotal;
    if (diffTotal > 0) {
      existing.overpayment += diffTotal;
      existing.overpayCount += 1;
    } else if (diffTotal < 0) {
      existing.savings += Math.abs(diffTotal);
    }
    catMap.set(row.category, existing);

    return {
      ...row,
      planTotal: pTotal,
      factTotal: fTotal,
      diffTotal,
      diffPercent,
      priceOverpay,
      volumeOverpay,
      marketOverpay,
      reason,
    };
  });

  const byCategory = Array.from(catMap.values())
    .map((c) => ({
      ...c,
      diffPercent:
        c.planTotal > 0
          ? round2(((c.factTotal - c.planTotal) / c.planTotal) * 100)
          : c.factTotal > 0
          ? 100
          : 0,
    }))
    .sort((a, b) => b.overpayment - a.overpayment);

  const topOverpayments = [...computedRows]
    .filter((r) => r.diffTotal > 0)
    .sort((a, b) => b.diffTotal - a.diffTotal)
    .slice(0, 8);

  const netDiff = factTotal - planTotal;
  const netDiffPercent =
    planTotal > 0 ? round2((netDiff / planTotal) * 100) : 0;

  return {
    rows: computedRows,
    planTotal,
    factTotal,
    overpaymentTotal,
    savingsTotal,
    netDiff,
    netDiffPercent,
    overpayItemsCount,
    marketFlaggedCount,
    byCategory,
    topOverpayments,
  };
}

/**
 * Realistic Kazakhstan monolithic project demo case with clear price & volume overpayments
 * so leadership can see how the Overpayment Audit Report works in 1 click.
 */
export function createSampleOverpaymentDemo(): {
  projectName: string;
  planFileName: string;
  factFileName: string;
  rows: EstimateAuditRow[];
} {
  return {
    projectName: "ЖК «Nomad Residence», Блок А (г. Астана)",
    planFileName: "Локальная_смета_02-01-01_План.xlsx",
    factFileName: "АВР_Подрядчика_Декабрь_2026_Факт.xlsx",
    rows: [
      {
        id: "demo-1",
        code: "ЭСН РК 8.04-01-006",
        name: "Бетон товарный B25 W6 F150 (фундаментная плита)",
        unit: "м3",
        category: "concrete",
        planQty: 215,
        planPrice: 54800,
        factQty: 237,
        factPrice: 63500,
        marketRefPrice: 54000,
      },
      {
        id: "demo-2",
        code: "ЭСН РК 8.04-01-012",
        name: "Бетон B30 F150 (монолитные колонны и пилоны)",
        unit: "м3",
        category: "concrete",
        planQty: 89,
        planPrice: 61200,
        factQty: 92,
        factPrice: 68900,
        marketRefPrice: 59000,
      },
      {
        id: "demo-3",
        code: "ЭСН РК 8.04-01-024",
        name: "Арматура горячекатаная А500С Ø12–25 мм (СТ РК ГОСТ 34028)",
        unit: "т",
        category: "rebar",
        planQty: 34.6,
        planPrice: 485000,
        factQty: 38.4,
        factPrice: 542000,
        marketRefPrice: 475000,
      },
      {
        id: "demo-4",
        code: "ЭСН РК 8.04-01-031",
        name: "Установка и аренда щитовой опалубки фундаментов и колонн",
        unit: "м2",
        category: "formwork",
        planQty: 1120,
        planPrice: 7400,
        factQty: 1290,
        factPrice: 8200,
        marketRefPrice: 7500,
      },
      {
        id: "demo-5",
        code: "ЭСН РК 8.04-01-045",
        name: "Гидроизоляция оклеечная Техноэласт ЭПП (2 слоя)",
        unit: "м2",
        category: "waterproofing",
        planQty: 620,
        planPrice: 6900,
        factQty: 620,
        factPrice: 6750,
        marketRefPrice: 7000,
      },
      {
        id: "demo-6",
        code: "ЭСН РК 8.04-01-001",
        name: "Разработка грунта котлована и обратная засыпка",
        unit: "м3",
        category: "earthwork",
        planQty: 1450,
        planPrice: 3200,
        factQty: 1410,
        factPrice: 3200,
        marketRefPrice: 3400,
      },
      {
        id: "demo-7",
        code: "ДОП-01",
        name: "Дополнительный прогрев бетона и добавки (не предусмотрено сметой)",
        unit: "м3",
        category: "concrete",
        planQty: 0,
        planPrice: 0,
        factQty: 89,
        factPrice: 9500,
        marketRefPrice: null,
      },
    ],
  };
}

function fmtKzt(n: number): string {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(
    Math.round(n)
  );
}

function fmtNum(n: number): string {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 }).format(n);
}

function reasonText(reason: OverpayReason, language: AppLanguage): string {
  if (language === "kz") {
    switch (reason) {
      case "price":
        return "Баға өсірілген";
      case "volume":
        return "Көлем артық";
      case "both":
        return "Баға + Көлем";
      case "market_high":
        return "ҚР нарығынан жоғары";
      case "savings":
        return "Үнемдеу";
      default:
        return "Смета шегінде";
    }
  }
  if (language === "en") {
    switch (reason) {
      case "price":
        return "Unit Price Overcharge";
      case "volume":
        return "Volume Overrun";
      case "both":
        return "Price + Volume Overrun";
      case "market_high":
        return "Above KZ Market";
      case "savings":
        return "Savings";
      default:
        return "On Budget";
    }
  }
  switch (reason) {
    case "price":
      return "Завышение цены";
    case "volume":
      return "Перерасход объёма";
    case "both":
      return "Цена + Объём";
    case "market_high":
      return "Выше рынка РК";
    case "savings":
      return "Экономия";
    default:
      return "По смете";
  }
}

/**
 * Generates an official structured Markdown Overpayment Audit Report
 * suitable for Word (.docx) export OR direct opening in AI Studio A4 / PDF.
 */
export function buildAuditMarkdownReport(
  report: EstimateAuditReport,
  meta: {
    projectName: string;
    planFileName?: string;
    factFileName?: string;
  },
  language: AppLanguage
): string {
  const catLabels = CATEGORY_LABELS[language];
  const dateStr = new Date().toLocaleDateString(
    language === "en" ? "en-GB" : "ru-RU"
  );

  const title =
    language === "kz"
      ? "# СМЕТА БОЙЫНША АРТЫҚ ТӨЛЕМДЕР МЕН АУЫТҚУЛАР АУДИТІНІҢ ЕСЕБІ"
      : language === "en"
      ? "# CONSTRUCTION ESTIMATE OVERPAYMENT & VARIANCE AUDIT REPORT"
      : "# ОТЧЁТ ПО АУДИТУ СМЕТЫ И ВЫЯВЛЕННЫМ ПЕРЕПЛАТАМ";

  const headerIntro =
    language === "kz"
      ? `**Объект:** ${meta.projectName} | **Күні:** ${dateStr}${
          meta.planFileName ? ` | **Смета (Жоспар):** ${meta.planFileName}` : ""
        }${meta.factFileName ? ` | **Факт / АВР:** ${meta.factFileName}` : ""}`
      : language === "en"
      ? `**Project:** ${meta.projectName} | **Date:** ${dateStr}${
          meta.planFileName ? ` | **Estimate (Plan):** ${meta.planFileName}` : ""
        }${meta.factFileName ? ` | **Actual / Invoice:** ${meta.factFileName}` : ""}`
      : `**Объект строительства:** ${meta.projectName} | **Дата проверки:** ${dateStr}${
          meta.planFileName ? ` | **Смета (План):** ${meta.planFileName}` : ""
        }${meta.factFileName ? ` | **Факт / АВР:** ${meta.factFileName}` : ""}`;

  const summaryHeading =
    language === "kz"
      ? "## 1. Қаржылық қорытынды (Смета vs Факт)"
      : language === "en"
      ? "## 1. Financial Summary (Estimate vs Actual)"
      : "## 1. Финансовая сводка (По смете vs Факт)";

  const summaryBullets = [
    `- **Итого по утверждённой смете (План):** ${fmtKzt(report.planTotal)} ₸`,
    `- **Итого предъявлено / оплачено (Факт):** ${fmtKzt(report.factTotal)} ₸`,
    `- **Выявленная переплата по проблемным позициям:** **+${fmtKzt(report.overpaymentTotal)} ₸** (${report.overpayItemsCount} поз.)`,
    `- **Экономия по отдельным позициям:** −${fmtKzt(report.savingsTotal)} ₸`,
    `- **Итоговое сальдо отклонения от сметы:** ${
      report.netDiff >= 0 ? "+" : "−"
    }${fmtKzt(Math.abs(report.netDiff))} ₸ (${
      report.netDiffPercent >= 0 ? "+" : ""
    }${report.netDiffPercent}%)`,
  ].join("\n");

  const whereHeading =
    language === "kz"
      ? "## 2. Қай бөлімдерде артық төлем анықталды"
      : language === "en"
      ? "## 2. Where Overpayments Occur (By Category)"
      : "## 2. Где именно выявлены переплаты (разбивка по категориям)";

  const catTable = [
    "| Категория работ / материалов | По смете (₸) | Факт (₸) | Переплата (₸) | Отклонение |",
    "| --- | --- | --- | --- | --- |",
    ...report.byCategory
      .filter((c) => c.overpayment > 0 || c.planTotal > 0)
      .map(
        (c) =>
          `| ${catLabels[c.category]} | ${fmtKzt(c.planTotal)} | ${fmtKzt(
            c.factTotal
          )} | ${c.overpayment > 0 ? `+${fmtKzt(c.overpayment)}` : "0"} | ${
            c.diffPercent > 0 ? `+${c.diffPercent}%` : `${c.diffPercent}%`
          } |`
      ),
  ].join("\n");

  const detailHeading =
    language === "kz"
      ? "## 3. Позициялар бойынша салыстырмалы ведомость"
      : language === "en"
      ? "## 3. Line-by-Line Overpayment Register"
      : "## 3. Попозиционная ведомость переплат (Смета vs Факт)";

  const detailTable = [
    "| Позиция (Шифр / Наименование) | По смете | Факт | Переплата (₸) | Причина |",
    "| --- | --- | --- | --- | --- |",
    ...report.rows.map((r) => {
      const label = `${r.code ? `[${r.code}] ` : ""}${r.name.replace(/\|/g, "/")}`;
      const planStr = `${fmtNum(r.planQty)} ${r.unit} × ${fmtKzt(r.planPrice)} = ${fmtKzt(r.planTotal)} ₸`;
      const factStr = `${fmtNum(r.factQty)} ${r.unit} × ${fmtKzt(r.factPrice)} = ${fmtKzt(r.factTotal)} ₸`;
      const diffStr =
        r.diffTotal > 0
          ? `**+${fmtKzt(r.diffTotal)} ₸ (+${r.diffPercent}%)**`
          : r.diffTotal < 0
          ? `−${fmtKzt(Math.abs(r.diffTotal))} ₸`
          : "0 ₸";
      return `| ${label} | ${planStr} | ${factStr} | ${diffStr} | ${reasonText(
        r.reason,
        language
      )} |`;
    }),
  ].join("\n");

  const recHeading =
    language === "kz"
      ? "## 4. Тапсырыс беруші мен ӨТБ-ға ұсыныстар"
      : language === "en"
      ? "## 4. Recommendations for Project Management & Cost Control"
      : "## 4. Рекомендации для руководителя проекта и службы ПТО";

  const top3 = report.topOverpayments.slice(0, 3);
  const recBullets =
    top3.length > 0
      ? [
          ...top3.map(
            (r, i) =>
              `${i + 1}. **${r.name}:** запросить у подрядчика первичные накладные/счета-фактуры и исполнительные схемы для обоснования переплаты **+${fmtKzt(
                r.diffTotal
              )} ₸** (${reasonText(r.reason, language)}).`
          ),
          `${
            top3.length + 1
          }. Не подписывать Форму № 2В (АВР) и Справку № 3КС на сумму выявленного превышения **${fmtKzt(
            report.overpaymentTotal
          )} ₸** до утверждения дополнительного соглашения или корректировки расценок.`,
        ].join("\n")
      : "- Существенных переплат относительно утверждённой сметы не выявлено. Объёмы и расценки соответствуют договорной смете.";

  return [
    title,
    headerIntro,
    summaryHeading,
    summaryBullets,
    whereHeading,
    catTable,
    detailHeading,
    detailTable,
    recHeading,
    recBullets,
  ].join("\n\n");
}

/**
 * Exports a genuine 2-sheet Excel (.xlsx) Overpayment Audit Workbook.
 */
export function exportAuditToExcel(
  report: EstimateAuditReport,
  projectName: string,
  language: AppLanguage
): void {
  const catLabels = CATEGORY_LABELS[language];
  const wb = XLSX.utils.book_new();

  const summaryRows = [
    ["ОТЧЁТ ПО ПЕРЕПЛАТАМ И АУДИТУ СМЕТЫ (aBRIGADA ЭДО РК)"],
    ["Объект", projectName],
    ["Дата формирования", new Date().toLocaleDateString("ru-RU")],
    [],
    ["Показатель", "Сумма (₸)", "Примечание"],
    ["Итого по смете (План)", report.planTotal, `${report.rows.length} позиций`],
    ["Итого предъявлено (Факт)", report.factTotal, ""],
    [
      "Выявленная переплата",
      report.overpaymentTotal,
      `${report.overpayItemsCount} проблемных позиций`,
    ],
    ["Экономия", report.savingsTotal, ""],
    [
      "Чистое отклонение (Факт − План)",
      report.netDiff,
      `${report.netDiffPercent}%`,
    ],
    [],
    ["Категория", "По смете (₸)", "Факт (₸)", "Переплата (₸)", "Отклонение (%)"],
    ...report.byCategory.map((c) => [
      catLabels[c.category],
      c.planTotal,
      c.factTotal,
      c.overpayment,
      c.diffPercent,
    ]),
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsSummary, "Сводка переплат");

  const detailRows = [
    [
      "Шифр",
      "Наименование работ / материалов",
      "Категория",
      "Ед. изм.",
      "Объём (Смета)",
      "Цена (Смета, ₸)",
      "Сумма по смете (₸)",
      "Объём (Факт)",
      "Цена (Факт, ₸)",
      "Сумма Факт (₸)",
      "Переплата / Отклонение (₸)",
      "Отклонение (%)",
      "Рыночный ориентир РК (₸)",
      "Причина",
    ],
    ...report.rows.map((r) => [
      r.code,
      r.name,
      catLabels[r.category],
      r.unit,
      r.planQty,
      r.planPrice,
      r.planTotal,
      r.factQty,
      r.factPrice,
      r.factTotal,
      r.diffTotal,
      r.diffPercent,
      r.marketRefPrice ?? "",
      reasonText(r.reason, language),
    ]),
  ];
  const wsDetail = XLSX.utils.aoa_to_sheet(detailRows);
  XLSX.utils.book_append_sheet(wb, wsDetail, "Детализация Смета-Факт");

  const dateTag = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `Audit_Pereplat_${dateTag}.xlsx`);
}
