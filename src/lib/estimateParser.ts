"use client";

import * as XLSX from "xlsx";
import {
  EstimateItem,
  EstimateMaterialCategory,
  EstimateSummary,
  UploadedEstimateDoc,
} from "@/types/document";
import { emptyEstimateSummary } from "./estimateStore";

function parseLocalizedNumber(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw !== "string") return null;
  const cleaned = raw
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, "")
    .replace(/₸|тг|kzt/gi, "")
    .replace(",", ".");
  if (!cleaned) return null;
  const match = cleaned.match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;
  const n = Number(match[0]);
  return Number.isFinite(n) ? n : null;
}

function classifyItem(name: string, unit: string): EstimateMaterialCategory {
  const lower = `${name} ${unit}`.toLowerCase();
  if (
    /бетон|железобетон|монолит|фундамент.*плит|ростверк|колонн|пилон|перекрыт|балка|раствор/.test(
      lower
    ) &&
    !/опалуб|арматур|армир|гидроизол|демонтаж|разбор/.test(lower)
  ) {
    return "concrete";
  }
  if (/арматур|армир|сетк.*свар|прокат|металлоконструкц|сталь\s*а\d|а500|а400|а240|в500/.test(lower)) {
    return "rebar";
  }
  if (/опалуб|щит.*опалуб|стойк.*телескоп/.test(lower)) {
    return "formwork";
  }
  if (/гидроизол|битум|праймер|техноникол|мембран|мастик|рубероид/.test(lower)) {
    return "waterproofing";
  }
  if (/котлован|транше|грунт|землян|подсыпк|песчан.*подготов|щебн.*подготов|обратн.*засып/.test(lower)) {
    return "earthwork";
  }
  if (/кирпич|газоблок|пеноблок|газобетон|кладк|перегородк.*блок/.test(lower)) {
    return "masonry";
  }
  if (/кабел|провод|электр|щит.*вру|автомат|светильник|лоток.*кабел|заземлен/.test(lower)) {
    return "electrical";
  }
  if (/труб|водопровод|канализ|отоплен|радиатор|вентиляц|воздуховод|насос/.test(lower)) {
    return "plumbing";
  }
  if (/штукатур|шпакл|покраск|плитк|стяжк|утеплен|фасад|кровл|окн|двер/.test(lower)) {
    return "finishing";
  }
  return "other";
}

/**
 * Handles Kazakhstan ABC-4 / SANA / ESN RK unit multipliers like "100 м3", "10 м2", "1000 м3", "кг" -> "т".
 */
function parseUnitMultiplier(unitRaw: string): {
  baseUnit: "m3" | "m2" | "ton" | "m" | "pcs" | "other";
  multiplier: number;
} {
  const u = unitRaw.toLowerCase().replace(/\s+/g, " ").trim();
  const multMatch = u.match(/^(\d+(?:[.,]\d+)?)\s*/);
  const factor = multMatch ? Number(multMatch[1].replace(",", ".")) || 1 : 1;

  if (/м3|м³|куб|m3/.test(u)) return { baseUnit: "m3", multiplier: factor };
  if (/м2|м²|кв\.?\s*м|m2/.test(u)) return { baseUnit: "m2", multiplier: factor };
  if (/\bкг\b|kg/.test(u)) return { baseUnit: "ton", multiplier: factor / 1000 };
  if (/\bт\b|тн|тонн|ton/.test(u)) return { baseUnit: "ton", multiplier: factor };
  if (/п\.?\s*м|\bм\b|метр|km|км/.test(u)) {
    const kmBoost = /км|km/.test(u) ? 1000 : 1;
    return { baseUnit: "m", multiplier: factor * kmBoost };
  }
  if (/шт|компл|ед|pcs/.test(u)) return { baseUnit: "pcs", multiplier: factor };
  return { baseUnit: "other", multiplier: factor };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function computeSummary(items: EstimateItem[], rawText: string): EstimateSummary {
  const summary = emptyEstimateSummary();
  summary.totalItems = items.length;

  const concreteGrades = new Set<string>();
  const rebarGrades = new Set<string>();

  const scanTextForGrades = (text: string) => {
    const bMatches = text.match(/\b[BВ]\s?(?:15|20|22[.,]5|25|30|35|40|45)\b/gi);
    bMatches?.forEach((m) =>
      concreteGrades.add(m.toUpperCase().replace(/^В/, "B").replace(/\s+/g, ""))
    );
    const mMatches = text.match(/\b[MМ]\s?(?:150|200|250|300|350|400|450|500)\b/gi);
    mMatches?.forEach((m) =>
      concreteGrades.add(m.toUpperCase().replace(/^M/, "М").replace(/\s+/g, ""))
    );
    const rMatches = text.match(/\b[AА]\s?(?:240|300|400|500[CС]?|600[CС]?)\b/gi);
    rMatches?.forEach((m) =>
      rebarGrades.add(
        m
          .toUpperCase()
          .replace(/^A/, "А")
          .replace(/C$/, "С")
          .replace(/\s+/g, "")
      )
    );
  };

  scanTextForGrades(rawText);

  for (const item of items) {
    scanTextForGrades(item.name);
    const { baseUnit, multiplier } = parseUnitMultiplier(item.unit);
    const normalizedQty = item.quantity * multiplier;

    if (item.totalPrice && item.totalPrice > 0) {
      summary.totalCostKzt += item.totalPrice;
    } else if (item.unitPrice && item.unitPrice > 0 && item.quantity > 0) {
      summary.totalCostKzt += item.unitPrice * item.quantity;
    }

    if (item.category === "concrete" && baseUnit === "m3") {
      summary.concreteM3 = round2(summary.concreteM3 + normalizedQty);
    } else if (item.category === "rebar" && baseUnit === "ton") {
      summary.rebarTons = round2(summary.rebarTons + normalizedQty);
    } else if (item.category === "formwork" && baseUnit === "m2") {
      summary.formworkM2 = round2(summary.formworkM2 + normalizedQty);
    } else if (item.category === "earthwork" && baseUnit === "m3") {
      summary.earthworkM3 = round2(summary.earthworkM3 + normalizedQty);
    } else if (item.category === "waterproofing" && baseUnit === "m2") {
      summary.waterproofingM2 = round2(summary.waterproofingM2 + normalizedQty);
    } else if (item.category === "masonry" && baseUnit === "m3") {
      summary.masonryM3 = round2(summary.masonryM3 + normalizedQty);
    } else if (item.category === "electrical" && baseUnit === "m") {
      summary.cableMeters = round2(summary.cableMeters + normalizedQty);
    }
  }

  summary.totalCostKzt = Math.round(summary.totalCostKzt);
  summary.concreteGrades = Array.from(concreteGrades).slice(0, 8);
  summary.rebarGrades = Array.from(rebarGrades).slice(0, 8);
  return summary;
}

const KNOWN_UNIT_REGEX =
  /^(?:\d+\s*)?(?:м3|м³|м2|м²|куб\.?\s*м|кв\.?\s*м|п\.?\s*м|т|тн|тонн|кг|м|км|шт|компл|л|уп|m3|m2|kg|ton|pcs|m)\.?$/i;

function extractItemsFromMatrix(rows: unknown[][]): {
  items: EstimateItem[];
  textLines: string[];
} {
  const items: EstimateItem[] = [];
  const textLines: string[] = [];

  // Try to detect header column indices
  let codeCol = -1;
  let nameCol = -1;
  let unitCol = -1;
  let qtyCol = -1;
  let priceCol = -1;
  let totalCol = -1;
  let headerRowIdx = -1;

  for (let r = 0; r < Math.min(25, rows.length); r += 1) {
    const row = rows[r];
    if (!Array.isArray(row)) continue;
    let score = 0;
    let cCode = -1;
    let cName = -1;
    let cUnit = -1;
    let cQty = -1;
    let cPrice = -1;
    let cTotal = -1;

    row.forEach((cell, idx) => {
      const s = String(cell ?? "").toLowerCase().trim();
      if (!s) return;
      if (/шифр|код|обоснов|расцен|code/.test(s)) {
        cCode = idx;
        score += 1;
      } else if (/наименован|работ|материал|ресурс|описан|позиц|name|item|description/.test(s)) {
        cName = idx;
        score += 2;
      } else if (/ед\.?\s*изм|единиц|unit|өлшем/.test(s)) {
        cUnit = idx;
        score += 2;
      } else if (/кол-во|колич|объем|объём|qty|quantity|көлем|саны/.test(s)) {
        cQty = idx;
        score += 2;
      } else if (/цена|стоим.*ед|тариф|price|баға/.test(s)) {
        cPrice = idx;
        score += 1;
      } else if (/всего|сумма|итого|total|сома/.test(s)) {
        cTotal = idx;
        score += 1;
      }
    });

    if (score >= 4 && cName >= 0) {
      headerRowIdx = r;
      codeCol = cCode;
      nameCol = cName;
      unitCol = cUnit;
      qtyCol = cQty;
      priceCol = cPrice;
      totalCol = cTotal;
      break;
    }
  }

  for (let r = 0; r < rows.length; r += 1) {
    const row = rows[r];
    if (!Array.isArray(row)) continue;
    const strCells = row.map((c) => String(c ?? "").trim());
    const nonEmpty = strCells.filter(Boolean);
    if (nonEmpty.length === 0) continue;

    if (textLines.length < 180) {
      textLines.push(nonEmpty.join(" | "));
    }

    if (r <= headerRowIdx) continue;

    // Skip summary/total rows
    const joinedLower = nonEmpty.join(" ").toLowerCase();
    if (/^(?:итого|всего по|ндс|накладн|сметн.*прибыл|total)/.test(joinedLower)) {
      continue;
    }

    let code = "";
    let name = "";
    let unit = "";
    let quantity: number | null = null;
    let unitPrice: number | null = null;
    let totalPrice: number | null = null;

    if (headerRowIdx >= 0 && nameCol >= 0) {
      code = codeCol >= 0 ? strCells[codeCol] ?? "" : "";
      name = strCells[nameCol] ?? "";
      unit = unitCol >= 0 ? strCells[unitCol] ?? "" : "";
      quantity = qtyCol >= 0 ? parseLocalizedNumber(row[qtyCol]) : null;
      unitPrice = priceCol >= 0 ? parseLocalizedNumber(row[priceCol]) : null;
      totalPrice = totalCol >= 0 ? parseLocalizedNumber(row[totalCol]) : null;
    } else {
      // Heuristic row parsing when no standard header row was found
      const unitIdx = strCells.findIndex((c) => KNOWN_UNIT_REGEX.test(c));
      if (unitIdx > 0) {
        unit = strCells[unitIdx];
        name = strCells
          .slice(0, unitIdx)
          .filter((c) => c.length > 3 && !/^\d+$/.test(c))
          .sort((a, b) => b.length - a.length)[0] ?? "";
        const afterUnitNums = row
          .slice(unitIdx + 1)
          .map(parseLocalizedNumber)
          .filter((n): n is number => n !== null && n > 0);
        if (afterUnitNums.length > 0) {
          quantity = afterUnitNums[0];
          if (afterUnitNums.length >= 2) unitPrice = afterUnitNums[1];
          if (afterUnitNums.length >= 3) totalPrice = afterUnitNums[2];
        }
      }
    }

    if (name.length >= 3 && quantity !== null && quantity > 0) {
      items.push({
        code,
        name,
        unit: unit || "шт",
        quantity: round2(quantity),
        unitPrice,
        totalPrice,
        category: classifyItem(name, unit),
      });
    }
  }

  return { items, textLines };
}

function extractItemsFromPlainText(text: string): EstimateItem[] {
  const items: EstimateItem[] = [];
  const lines = text.split(/\r?\n/);

  for (const raw of lines) {
    const line = raw.trim();
    if (line.length < 6) continue;

    // Pattern: "Бетон тяжелый B25 - 185,5 м3" or "Арматура А500С: 24.8 т"
    const match = line.match(
      /^(.{4,120}?)[\s:—–\-|]+(\d+(?:[.,]\d+)?)\s*(100\s*м[23³²]|10\s*м[23³²]|м3|м³|м2|м²|куб\.?\s*м|кв\.?\s*м|п\.?\s*м|тонн|тн|т|кг|км|м|шт|компл)\b/i
    );
    if (match) {
      const name = match[1].replace(/^[\d.)\-\s•]+/, "").trim();
      const qty = parseLocalizedNumber(match[2]);
      const unit = match[3].trim();
      if (name.length >= 3 && qty && qty > 0) {
        items.push({
          code: "",
          name,
          unit,
          quantity: round2(qty),
          category: classifyItem(name, unit),
        });
      }
    }
  }

  return items;
}

export async function parseEstimateFile(
  file: File
): Promise<UploadedEstimateDoc> {
  const ext = (file.name.split(".").pop() || "txt").toLowerCase();
  const id = `est-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const uploadedAt = new Date().toISOString();

  // 1. Excel (.xlsx, .xls) and CSV (.csv)
  if (ext === "xlsx" || ext === "xls" || ext === "csv") {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array" });

    const allItems: EstimateItem[] = [];
    const allTextLines: string[] = [];

    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      if (!sheet) continue;
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
        header: 1,
        defval: "",
      });
      const { items, textLines } = extractItemsFromMatrix(matrix);
      allItems.push(...items);
      if (textLines.length > 0) {
        allTextLines.push(`[Лист: ${sheetName}]`);
        allTextLines.push(...textLines);
      }
    }

    const rawText = allTextLines.join("\n").slice(0, 14000);
    const items =
      allItems.length > 0 ? allItems : extractItemsFromPlainText(rawText);
    const summary = computeSummary(items, rawText);

    return {
      id,
      fileName: file.name,
      fileType: ext === "xls" ? "xls" : ext === "csv" ? "csv" : "xlsx",
      uploadedAt,
      enabledForAi: true,
      items: items.slice(0, 120),
      summary,
      rawText,
    };
  }

  // 2. Microsoft Word (.docx)
  if (ext === "docx") {
    const mammothModule = await import("mammoth");
    const buffer = await file.arrayBuffer();
    const htmlRes = await mammothModule.convertToHtml({ arrayBuffer: buffer });

    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlRes.value, "text/html");

    const allItems: EstimateItem[] = [];
    const tableMatrices: unknown[][][] = [];
    doc.querySelectorAll("table").forEach((tbl) => {
      const matrix: unknown[][] = [];
      tbl.querySelectorAll("tr").forEach((tr) => {
        const row: string[] = [];
        tr.querySelectorAll("th, td").forEach((cell) => {
          row.push((cell.textContent ?? "").replace(/\s+/g, " ").trim());
        });
        if (row.some(Boolean)) matrix.push(row);
      });
      if (matrix.length > 0) tableMatrices.push(matrix);
    });

    for (const m of tableMatrices) {
      const { items } = extractItemsFromMatrix(m);
      allItems.push(...items);
    }

    const plainText = (doc.body.textContent ?? "")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
      .slice(0, 14000);

    const items =
      allItems.length > 0 ? allItems : extractItemsFromPlainText(plainText);
    const summary = computeSummary(items, plainText);

    return {
      id,
      fileName: file.name,
      fileType: "docx",
      uploadedAt,
      enabledForAi: true,
      items: items.slice(0, 120),
      summary,
      rawText: plainText,
    };
  }

  // 3. Plain text / Markdown / Best-effort text PDF
  const rawContent =
    ext === "pdf"
      ? await extractReadableTextFromPdf(file)
      : await file.text();
  const rawText = rawContent.slice(0, 14000);
  const items = extractItemsFromPlainText(rawText);
  const summary = computeSummary(items, rawText);

  return {
    id,
    fileName: file.name,
    fileType: ext === "pdf" ? "pdf" : "txt",
    uploadedAt,
    enabledForAi: true,
    items: items.slice(0, 120),
    summary,
    rawText,
  };
}

/**
 * Lightweight browser-native text extraction for text-layer PDFs.
 * For scanned PDFs or complex tables, users can also upload .xlsx / .docx / .csv.
 */
async function extractReadableTextFromPdf(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const latin = new TextDecoder("latin1").decode(bytes);
  const matches: string[] = [];
  const rx = /\(([^()\\]{3,200})\)/g;
  let m: RegExpExecArray | null;
  while ((m = rx.exec(latin)) !== null && matches.length < 400) {
    const cleaned = m[1].replace(/[^\x20-\x7E\u0400-\u04FF.,;:%()\-+/\s]/g, "").trim();
    if (cleaned.length >= 3) matches.push(cleaned);
  }
  if (matches.length === 0) {
    return `PDF-документ «${file.name}» (для точного табличного извлечения сметы рекомендуется формат Excel .xlsx / .xls или Word .docx).`;
  }
  return matches.join("\n");
}

/**
 * Generates a realistic Kazakhstan monolithic construction estimate (АВС-4 / ЭСН РК style)
 * so engineers can immediately test AI grounding with real volumes in 1 click.
 */
export function createSampleKazakhstanEstimate(): UploadedEstimateDoc {
  const items: EstimateItem[] = [
    {
      code: "ЭСН РК 8.04-01-002",
      name: "Устройство бетонной подготовки толщиной 100 мм из бетона класса B7.5",
      unit: "м3",
      quantity: 38.5,
      unitPrice: 36500,
      totalPrice: 1405250,
      category: "concrete",
    },
    {
      code: "ЭСН РК 8.04-01-006",
      name: "Бетонирование монолитной железобетонной фундаментной плиты из бетона B25 W6 F150",
      unit: "м3",
      quantity: 215.0,
      unitPrice: 54800,
      totalPrice: 11782000,
      category: "concrete",
    },
    {
      code: "ЭСН РК 8.04-01-012",
      name: "Бетонирование монолитных железобетонных колонн и пилонов сечением 500×500 мм из бетона B30 F150",
      unit: "м3",
      quantity: 89.0,
      unitPrice: 61200,
      totalPrice: 5446800,
      category: "concrete",
    },
    {
      code: "ЭСН РК 8.04-01-024",
      name: "Армирование фундаментной плиты и колонн арматурой горячекатаной класса А500С Ø12–25 мм (СТ РК ГОСТ 34028)",
      unit: "т",
      quantity: 34.6,
      unitPrice: 485000,
      totalPrice: 16781000,
      category: "rebar",
    },
    {
      code: "ЭСН РК 8.04-01-025",
      name: "Монтаж поперечной арматуры и хомутов класса А240 Ø8–10 мм",
      unit: "т",
      quantity: 7.2,
      unitPrice: 460000,
      totalPrice: 3312000,
      category: "rebar",
    },
    {
      code: "ЭСН РК 8.04-01-031",
      name: "Установка и разборка щитовой инвентарной опалубки фундаментов и колонн",
      unit: "м2",
      quantity: 1120,
      unitPrice: 7400,
      totalPrice: 8288000,
      category: "formwork",
    },
    {
      code: "ЭСН РК 8.04-01-045",
      name: "Устройство оклеечной двухслойной гидроизоляции фундамента (Техноэласт ЭПП) по битумному праймеру",
      unit: "м2",
      quantity: 620,
      unitPrice: 6900,
      totalPrice: 4278000,
      category: "waterproofing",
    },
    {
      code: "ЭСН РК 8.04-01-001",
      name: "Разработка грунта котлована экскаватором и обратная засыпка с послойным уплотнением",
      unit: "м3",
      quantity: 1450,
      unitPrice: 3200,
      totalPrice: 4640000,
      category: "earthwork",
    },
  ];

  const rawText = [
    "ЛОКАЛЬНАЯ СМЕТА № 02-01-01 — ЖК «Nomad Residence», Блок А (г. Астана)",
    "Шифр | Наименование работ и материалов | Ед. изм. | Кол-во | Цена (₸) | Всего (₸)",
    ...items.map(
      (it) =>
        `${it.code} | ${it.name} | ${it.unit} | ${it.quantity} | ${it.unitPrice ?? ""} | ${it.totalPrice ?? ""}`
    ),
  ].join("\n");

  const summary = computeSummary(items, rawText);

  return {
    id: `est-sample-${Date.now()}`,
    fileName: "Локальная_смета_02-01-01_Монолит_Блок_А.xlsx",
    fileType: "xlsx",
    uploadedAt: new Date().toISOString(),
    enabledForAi: true,
    items,
    summary,
    rawText,
  };
}
