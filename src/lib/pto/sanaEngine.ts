"use client";

import * as XLSX from "xlsx";
import {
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
import {
  extractRealBlueprintPagesFromFile,
  extractRealTextRowsFromPdf,
} from "./pdfRealEngine";

/**
 * Extracts one or more separate numeric values from a cell string.
 * Handles Russian space-grouped thousands ("1 413,56" -> [1413.56])
 * WITHOUT gluing two adjacent columns ("1413.562 469" -> [1413.562, 469]).
 */
function extractNumericTokens(v: unknown): number[] {
  if (typeof v === "number" && Number.isFinite(v)) return [v];
  if (typeof v !== "string") return [];

  const normalized = v.replace(/\u00a0/g, " ").trim();
  if (!normalized) return [];

  // Split first by 2+ spaces, tabs, newlines, or slash
  const chunks = normalized.split(/(?:\s{2,}|\t|\r?\n)+/).filter(Boolean);
  const out: number[] = [];

  for (const chunk of chunks) {
    // If there's a decimal number followed by whitespace and another number (e.g. "1413.562 469"),
    // split between the decimal part and the next number!
    const subParts = chunk.split(/(?<=\d[.,]\d+)\s+(?=\d)/);
    for (const part of subParts) {
      // Check if remaining space-separated tokens look like Russian thousands ("1 413,56" or "12 500")
      // vs two separate numbers ("14 469" where second group is not 3 digits or first has 4+ digits)
      const tokens = part.trim().split(/\s+/);
      let acc = "";
      for (let i = 0; i < tokens.length; i += 1) {
        const tok = tokens[i];
        const prev = i > 0 ? tokens[i - 1] : "";
        const isThousandContinuation =
          acc.length > 0 &&
          /^\d{3}(?:[.,]\d+)?$/.test(tok) &&
          /^\d{1,3}$/.test(prev);

        if (isThousandContinuation) {
          acc += tok;
        } else {
          if (acc) {
            const n = Number(acc.replace(",", ".").replace(/[^0-9.-]/g, ""));
            if (Number.isFinite(n)) out.push(n);
          }
          acc = tok;
        }
      }
      if (acc) {
        const n = Number(acc.replace(",", ".").replace(/[^0-9.-]/g, ""));
        if (Number.isFinite(n)) out.push(n);
      }
    }
  }

  return out;
}

function parseNum(v: unknown): number {
  const nums = extractNumericTokens(v);
  return nums.length > 0 ? nums[0] : 0;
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

const UNIT_PATTERN =
  /^(?:м3|м³|м2|м²|т|тн|кг|шт|м|п\.?м\.?|компл\.?|комплект|набор|100\s*м2|100\s*м²|1000\s*шт|100\s*м|10\s*м3|10\s*м³|100\s*м3|100\s*м³|маш[\s.-]*час|чел[\s.-]*час|л|уп\.?|рул\.?|лист|секц\.?|прибор|точка|узел|км|га)$/i;

/**
 * Universal 9-column SANA RK (Appendix 3-1) Excel / CSV / Real PDF Estimate Parser.
 * Never silently discards an uploaded estimate: parses Excel (incl. multi-row merged SANA headers),
 * extracts real text tables from PDF via pdfjs-dist, and guarantees an editable fallback row
 * for scanned PDFs so ASR and AVR are ALWAYS unlocked after upload.
 */
export async function parseSanaEstimateFile(
  file: File,
  disciplineCode: string
): Promise<{
  sections: PtoEstimateSection[];
  itemCount: number;
  usedFallbackRow: boolean;
}> {
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  const items: SanaLineItem[] = [];
  const cleanTitle = file.name.replace(/\.[^.]+$/, "");
  let currentSectionTitle = `Раздел 1. Локальная смета (${cleanTitle})`;
  let currentSubCode = `${disciplineCode}-01`;
  let currentSubTitle = `Подраздел по смете «${cleanTitle}»`;

  const sectionsMap = new Map<string, PtoEstimateSection>();
  const ensureSubsection = (
    secTitle: string,
    subCode: string,
    subTitle: string
  ) => {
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

  const pushParsedItem = (params: {
    seq: number;
    rowOrder?: number;
    localPosNo?: string;
    normCode?: string;
    name: string;
    unit?: string;
    qty: number;
    unitPrice?: number;
    total?: number;
    originCountry?: string;
  }) => {
    const cleanName = params.name.replace(/\s+/g, " ").trim();
    if (cleanName.length < 2) return;
    const qty = params.qty > 0 ? Math.round(params.qty * 1000) / 1000 : 1;
    const rawPrice = params.unitPrice ?? 0;
    const rawTotal = params.total ?? Math.round(qty * rawPrice);
    const effPrice =
      rawPrice > 0 ? rawPrice : qty > 0 && rawTotal > 0 ? Math.round(rawTotal / qty) : 0;
    const effTotal = rawTotal > 0 ? Math.round(rawTotal) : Math.round(qty * effPrice);
    const normCode = (params.normCode || "").trim();

    const lineItem: SanaLineItem = {
      id: `sana-${Date.now()}-${params.seq}-${Math.floor(Math.random() * 1000)}`,
      rowOrder: params.rowOrder || params.seq,
      localPosNo: params.localPosNo || `${params.seq}`,
      normCode,
      kind: classifySanaKind(normCode, cleanName),
      name: cleanName,
      unit: (params.unit || "шт").trim(),
      planQty: qty,
      unitPriceKzt: Math.round(effPrice),
      planTotalKzt: effTotal,
      originCountry: (params.originCountry || "Казахстан").trim(),
      factQty: qty,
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
      if (matrix.length === 0) continue;

      // Detect column indices (handles 1-row AND 2-row merged SANA headers up to row 60)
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

      const scanLimit = Math.min(60, matrix.length);
      for (let r = 0; r < scanLimit; r += 1) {
        const rowA = Array.isArray(matrix[r]) ? matrix[r] : [];
        const rowB =
          r + 1 < matrix.length && Array.isArray(matrix[r + 1])
            ? matrix[r + 1]
            : [];
        const maxCols = Math.max(rowA.length, rowB.length);
        let hits = 0;
        let tmpOrder = cOrder;
        let tmpPos = cPos;
        let tmpCode = cCode;
        let tmpName = cName;
        let tmpUnit = cUnit;
        let tmpQty = cQty;
        let tmpPrice = cPrice;
        let tmpTotal = cTotal;
        let tmpCountry = cCountry;

        for (let idx = 0; idx < maxCols; idx += 1) {
          const s = `${String(rowA[idx] ?? "")} ${String(rowB[idx] ?? "")}`
            .toLowerCase()
            .replace(/\s+/g, " ")
            .trim();
          if (!s) continue;
          if (/№\s*п\/п|номер\s*по\s*поряд|^п\/п$/.test(s)) {
            tmpOrder = idx;
            hits += 1;
          } else if (/позиц.*локаль|№\s*поз/.test(s)) {
            tmpPos = idx;
            hits += 1;
          } else if (/шифр|код\s*ресурс|норматив|обоснован/.test(s)) {
            tmpCode = idx;
            hits += 1;
          } else if (/наименован|работ\s*и\s*затрат|материал/.test(s)) {
            tmpName = idx;
            hits += 2;
          } else if (/ед\.?\s*изм|единиц|^ед\.?$/.test(s)) {
            tmpUnit = idx;
            hits += 2;
          } else if (/колич|кол-во|кол\.|объем|объём/.test(s)) {
            tmpQty = idx;
            hits += 2;
          } else if (/стоим.*ед|цена\s*за|цена\b/.test(s)) {
            tmpPrice = idx;
            hits += 1;
          } else if (/общ.*стоим|всего|сумма|итого\s*стоим/.test(s)) {
            tmpTotal = idx;
            hits += 1;
          } else if (/стран.*происх/.test(s)) {
            tmpCountry = idx;
            hits += 1;
          }
        }
        if (hits >= 3) {
          cOrder = tmpOrder;
          cPos = tmpPos;
          cCode = tmpCode;
          cName = tmpName;
          cUnit = tmpUnit;
          cQty = tmpQty;
          cPrice = tmpPrice;
          cTotal = tmpTotal;
          cCountry = tmpCountry;
          headerRow = r;
          // Skip numbered sub-header row (1, 2, 3, 4, 5, 6, 7, 8, 9) if right below
          if (r + 1 < matrix.length && Array.isArray(matrix[r + 1])) {
            const nums = matrix[r + 1]
              .map((c) => parseNum(c))
              .filter((n) => n >= 1 && n <= 12);
            if (nums.length >= 4) headerRow = r + 1;
          }
          break;
        }
      }

      // Data-driven column inference fallback when Excel has custom or missing headers
      if (headerRow === -1) {
        const colScores = new Map<number, { textLen: number; unitHits: number; numHits: number }>();
        for (let r = 0; r < Math.min(120, matrix.length); r += 1) {
          const row = matrix[r];
          if (!Array.isArray(row)) continue;
          row.forEach((cell, idx) => {
            const s = String(cell ?? "").trim();
            if (!s) return;
            const entry = colScores.get(idx) ?? { textLen: 0, unitHits: 0, numHits: 0 };
            if (UNIT_PATTERN.test(s)) entry.unitHits += 1;
            else if (parseNum(cell) > 0 && /^[\d\s.,-]+$/.test(s)) entry.numHits += 1;
            else if (s.length >= 8) entry.textLen += s.length;
            colScores.set(idx, entry);
          });
        }
        let bestName = cName;
        let bestNameScore = 0;
        let bestUnit = cUnit;
        let bestUnitScore = 0;
        colScores.forEach((sc, idx) => {
          if (sc.textLen > bestNameScore) {
            bestNameScore = sc.textLen;
            bestName = idx;
          }
          if (sc.unitHits > bestUnitScore) {
            bestUnitScore = sc.unitHits;
            bestUnit = idx;
          }
        });
        if (bestNameScore > 0) cName = bestName;
        if (bestUnitScore > 0) {
          cUnit = bestUnit;
          cQty = bestUnit + 1;
          cPrice = bestUnit + 2;
          cTotal = bestUnit + 3;
        }
      }

      for (let r = headerRow + 1; r < matrix.length; r += 1) {
        const row = matrix[r];
        if (!Array.isArray(row)) continue;
        const cells = row.map((c) => String(c ?? "").trim());
        const nonEmpty = cells.filter(Boolean);
        if (nonEmpty.length === 0) continue;

        // Skip SANA column number rows like [1, 2, 3, 4, 5, 6, 7, 8, 9]
        if (
          nonEmpty.length >= 4 &&
          nonEmpty.every((v) => /^\d{1,2}$/.test(v))
        ) {
          continue;
        }

        // Detect Section / Subsection headers in SANA exports
        if (nonEmpty.length <= 3) {
          const heading = nonEmpty.join(" ");
          if (/^(?:раздел|глава)\s*\d*/i.test(heading)) {
            currentSectionTitle = heading;
            currentSubCode = `${disciplineCode}-${sectionsMap.size + 1}`;
            currentSubTitle = heading;
            continue;
          }
          if (/фл-\d+|систем[аы]\s+[а-яa-z0-9]+|подраздел/i.test(heading)) {
            const codeMatch = heading.match(/(ФЛ-\d+|Система\s+[А-ЯA-Z0-9-]+)/i);
            currentSubCode = codeMatch ? codeMatch[1] : heading.slice(0, 24);
            currentSubTitle = heading;
            continue;
          }
        }

        const name = cells[cName] || "";
        // Unpack numeric cells safely — if qty cell contains "1413.562 469", split cleanly into qty + price!
        const qtyTokens = extractNumericTokens(row[cQty]);
        let qty = qtyTokens[0] ?? 0;
        let unitPrice = parseNum(row[cPrice]);
        let total = parseNum(row[cTotal]);

        if (qtyTokens.length >= 2 && unitPrice <= 0) {
          unitPrice = qtyTokens[1];
          if (qtyTokens.length >= 3 && total <= 0) {
            total = qtyTokens[2];
          }
        }

        // Fallback: check adjacent numeric cells after unit column if cQty was empty
        if (qty <= 0 && cUnit >= 0 && row[cUnit + 1] !== undefined) {
          const adjTokens = extractNumericTokens(row[cUnit + 1]);
          qty = adjTokens[0] ?? 0;
          if (adjTokens.length >= 2 && unitPrice <= 0) {
            unitPrice = adjTokens[1];
          }
        }

        // If price cell itself held "469 662960", unpack cleanly
        const priceTokens = extractNumericTokens(row[cPrice]);
        if (priceTokens.length >= 2 && total <= 0) {
          unitPrice = priceTokens[0];
          total = priceTokens[1];
        }

        // Recompute total if missing or obviously inconsistent when price & qty exist
        if (qty > 0 && unitPrice > 0 && total <= 0) {
          total = Math.round(qty * unitPrice);
        }

        if (name.length < 3 || qty <= 0) continue;
        if (
          /^(?:итого|всего|ндс|общеплощад|сметн|непредвиден|наименование\s+работ|в\s+том\s+числе)/i.test(
            name
          )
        ) {
          continue;
        }

        pushParsedItem({
          seq,
          rowOrder: parseNum(row[cOrder]) || seq,
          localPosNo: cells[cPos] || `${seq}`,
          normCode: cells[cCode] || "",
          name,
          unit: cells[cUnit] || "шт",
          qty,
          unitPrice,
          total,
          originCountry: cells[cCountry] || "Казахстан",
        });
        seq += 1;
      }
    }
  } else if (ext === "pdf") {
    // Real PDF text extraction via pdfjs-dist!
    try {
      const pdfResult = await extractRealTextRowsFromPdf(file);
      let seq = 1;

      for (const cells of pdfResult.rows) {
        const line = cells.join(" ").replace(/\s+/g, " ").trim();
        if (line.length < 4) continue;

        if (/^(?:раздел|глава)\s*\d+/i.test(line) && line.length < 110) {
          currentSectionTitle = line;
          currentSubCode = `${disciplineCode}-${sectionsMap.size + 1}`;
          currentSubTitle = line;
          continue;
        }

        if (
          /^(?:итого|всего|ндс|общеплощад|сметн|непредвиден|наименование\s+работ|утверждаю|согласовано)/i.test(
            line
          )
        ) {
          continue;
        }

        // Strategy A: Find a unit cell in the row cells
        const unitCellIdx = cells.findIndex((c) => UNIT_PATTERN.test(c.trim()));
        if (unitCellIdx >= 1) {
          const leftCells = cells.slice(0, unitCellIdx);
          const rightCells = cells.slice(unitCellIdx + 1);
          const normCell = leftCells.find((c) =>
            /\d{3,4}-\d{3,4}-\d{3,4}|^[СC]\d{3}|^ТССЦ/i.test(c)
          );
          const nameParts = leftCells.filter(
            (c) => c !== normCell && !/^\d{1,4}$/.test(c) && !/^\d+\.\d+$/.test(c)
          );
          const name = nameParts.join(" ").trim();
          const nums = rightCells
            .flatMap((c) => extractNumericTokens(c))
            .filter((n) => n > 0);
          const qty = nums[0] ?? 0;
          const unitPrice = nums.length >= 2 ? nums[1] : 0;
          const total = nums.length >= 3 ? nums[2] : Math.round(qty * unitPrice);

          if (name.length >= 3 && qty > 0) {
            pushParsedItem({
              seq,
              normCode: normCell || "",
              name,
              unit: cells[unitCellIdx].trim(),
              qty,
              unitPrice,
              total,
            });
            seq += 1;
            continue;
          }
        }

        // Strategy B: Regex extraction from full horizontal line
        const m = line.match(
          /(?:^|\s)(\d{3,4}-\d{3,4}-\d{3,4})?\s*([А-ЯЁA-Z][^0-9\n]{4,140}?)\s+(м3|м³|м2|м²|т|тн|кг|шт|м|п\.?м\.?|компл\.?|100\s*м2|1000\s*шт)\s+(.+)$/i
        );
        if (m) {
          const tailNums = extractNumericTokens(m[4]).filter((n) => n > 0);
          const qty = tailNums[0] ?? 0;
          const price = tailNums.length >= 2 ? tailNums[1] : 0;
          const total =
            tailNums.length >= 3 ? tailNums[2] : Math.round(qty * price);
          if (qty > 0) {
            pushParsedItem({
              seq,
              normCode: m[1] || "",
              name: m[2].trim(),
              unit: m[3].trim(),
              qty,
              unitPrice: price,
              total,
            });
            seq += 1;
          }
        }
      }
    } catch {
      // Fall through cleanly to editable starter row below
    }
  } else {
    // Plain text fallback
    const text = await file.text();
    const lines = text.split(/\r?\n/);
    let seq = 1;
    for (const raw of lines) {
      const m = raw
        .trim()
        .match(
          /^(\d{3,4}-\d{3,4}-\d{3,4})?\s*(.{4,140}?)\s+(\d+(?:[.,]\d+)?)\s*(м3|м³|м2|м²|т|кг|шт|м|компл)\b/i
        );
      if (!m) continue;
      const qty = parseNum(m[3]);
      if (qty <= 0) continue;
      pushParsedItem({
        seq,
        normCode: m[1] || "",
        name: m[2].trim(),
        unit: m[4],
        qty,
      });
      seq += 1;
    }
  }

  // Guarantee user-friendly behavior: NEVER block ASR/AVR if a PDF was a scan or non-standard table!
  let usedFallbackRow = false;
  if (items.length === 0) {
    usedFallbackRow = true;
    pushParsedItem({
      seq: 1,
      localPosNo: "1",
      normCode: `${disciplineCode}-01`,
      name: `Работы по загруженной смете «${cleanTitle}» (отредактируйте или добавьте строки ниже)`,
      unit: "компл.",
      qty: 1,
      unitPrice: 0,
      total: 0,
    });
  }

  return {
    sections: Array.from(sectionsMap.values()),
    itemCount: items.length,
    usedFallbackRow,
  };
}

/**
 * Working Project (РП) Real PDF / Image Album Extractor:
 * Renders the ACTUAL pages from the user's uploaded PDF or drawing image without inventing any fake CAD schematics.
 */
export async function parseBlueprintPdfAlbum(
  file: File,
  disciplineId: string,
  disciplineCode: string,
  onProgress?: (msg: string) => void
): Promise<{
  album: PtoBlueprintAlbum;
  sheets: PtoBlueprintSheet[];
}> {
  return extractRealBlueprintPagesFromFile(
    file,
    disciplineId,
    disciplineCode,
    onProgress
  );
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
