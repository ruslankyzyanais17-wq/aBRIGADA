"use client";

import {
  BlueprintSheetKind,
  PtoBlueprintAlbum,
  PtoBlueprintSheet,
} from "./types";
import { saveSheetImage } from "./pdfMediaStore";

async function loadPdfJs() {
  const pdfjsLib = await import("pdfjs-dist");
  if (typeof window !== "undefined") {
    pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  }
  return pdfjsLib;
}

export interface PdfTextExtractionResult {
  pageCount: number;
  rows: string[][];
  lines: string[];
}

/**
 * Extracts real text rows from every page of an uploaded PDF file using pdfjs-dist,
 * grouping text items by Y-coordinate into clean horizontal table rows.
 */
export async function extractRealTextRowsFromPdf(
  file: File
): Promise<PdfTextExtractionResult> {
  const pdfjsLib = await loadPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjsLib.getDocument({ data });
  const pdf = await loadingTask.promise;

  const allRows: string[][] = [];
  const allLines: string[] = [];

  for (let p = 1; p <= pdf.numPages; p += 1) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();

    interface PositionedItem {
      str: string;
      x: number;
      y: number;
    }
    const items: PositionedItem[] = [];
    for (const raw of content.items) {
      if ("str" in raw && typeof raw.str === "string") {
        const text = raw.str.trim();
        if (!text) continue;
        const transform = Array.isArray(raw.transform) ? raw.transform : [1, 0, 0, 1, 0, 0];
        items.push({
          str: text,
          x: Number(transform[4]) || 0,
          y: Number(transform[5]) || 0,
        });
      }
    }

    // Group items into horizontal rows (Y within 4.5pt)
    items.sort((a, b) => {
      if (Math.abs(b.y - a.y) > 4.5) return b.y - a.y;
      return a.x - b.x;
    });

    const pageRowBuckets: Array<{ y: number; cells: PositionedItem[] }> = [];
    for (const item of items) {
      const bucket = pageRowBuckets.find((b) => Math.abs(b.y - item.y) <= 4.5);
      if (bucket) {
        bucket.cells.push(item);
      } else {
        pageRowBuckets.push({ y: item.y, cells: [item] });
      }
    }

    for (const bucket of pageRowBuckets) {
      bucket.cells.sort((a, b) => a.x - b.x);
      // Merge adjacent fragments that belong to the same column cell (small X gap)
      const mergedCells: string[] = [];
      let current = "";
      let prevX = -9999;

      for (const c of bucket.cells) {
        if (prevX >= 0 && c.x - prevX > 18) {
          if (current.trim()) mergedCells.push(current.trim());
          current = c.str;
        } else {
          current = current ? `${current} ${c.str}` : c.str;
        }
        prevX = c.x + c.str.length * 4.2;
      }
      if (current.trim()) mergedCells.push(current.trim());

      if (mergedCells.length > 0) {
        allRows.push(mergedCells);
        allLines.push(mergedCells.join("  "));
      }
    }
  }

  return {
    pageCount: pdf.numPages,
    rows: allRows,
    lines: allLines,
  };
}

/**
 * Try to parse "Ведомость рабочих чертежей" (Sheet Index) from early PDF pages
 * mapping real sheet number -> real sheet title from the document.
 */
function parseDrawingIndexMap(textLines: string[]): Map<number, string> {
  const map = new Map<number, string>();
  const joined = textLines.join("\n").toLowerCase();
  if (
    !joined.includes("ведомость") &&
    !joined.includes("содержание") &&
    !joined.includes("наименование")
  ) {
    return map;
  }

  for (const line of textLines) {
    // e.g. "3  План фундамента на отм. -1.200" or "Лист 4 — Сечение 1-1"
    const m = line.match(/^(?:лист\s*)?(\d{1,2})\s{1,6}([А-ЯЁA-Z][^\n]{5,90})$/i);
    if (!m) continue;
    const num = Number(m[1]);
    const title = m[2].replace(/\s+/g, " ").trim();
    if (
      num >= 1 &&
      num <= 60 &&
      title.length >= 5 &&
      !/^\d+$/.test(title) &&
      !map.has(num)
    ) {
      map.set(num, title);
    }
  }
  return map;
}

function classifyRealPdfPage(
  pageNumber: number,
  pageText: string,
  title: string
): { kind: BlueprintSheetKind; isGraphic: boolean } {
  const combined = `${title} ${pageText}`.toLowerCase();

  // Obvious non-graphic text/specification sheets
  if (
    /ведомость\s*(?:рабочих\s*)?чертеж|общие\s+данные|титульн|содержание\s+тома|пояснительн/.test(
      combined
    )
  ) {
    return { kind: "TITLE_LIST", isGraphic: false };
  }
  if (
    /спецификация\s+(?:оборудован|материал|элемент|металл)|ведомость\s+расхода\s+стали|кабельный\s+журнал|экспликация\s+помещений/.test(
      combined
    ) &&
    !/план\s|разрез\s|сечение\s|схема\s|узел\s/.test(title.toLowerCase())
  ) {
    return { kind: "TEXT_SPECIFICATION", isGraphic: false };
  }

  // Explicit graphic keywords
  if (/аксонометр/.test(combined)) {
    return { kind: "GRAPHIC_AXONOMETRIC", isGraphic: true };
  }
  if (/разрез|сечени|узел|узлы|фрагмент/.test(combined)) {
    return { kind: "GRAPHIC_SECTION", isGraphic: true };
  }
  if (/схема|однолинейн|монтажн/.test(combined)) {
    return { kind: "GRAPHIC_SCHEME", isGraphic: true };
  }
  if (/план|фасад|фундамент|кровл|расположени/.test(combined)) {
    return { kind: "GRAPHIC_PLAN", isGraphic: true };
  }

  // If page 1 has lots of text and looks like a cover sheet
  if (pageNumber === 1 && pageText.length > 350) {
    return { kind: "TITLE_LIST", isGraphic: false };
  }

  // Default: treat real pages in an RP album as graphic sheets so user never loses real drawings
  return { kind: "GRAPHIC_PLAN", isGraphic: true };
}

function pickBestPageTitle(
  pageNumber: number,
  indexMap: Map<number, string>,
  pageLines: string[],
  fileName: string
): string {
  const fromIndex = indexMap.get(pageNumber);
  if (fromIndex) return fromIndex;

  // Look for meaningful Russian title lines inside the page's real text
  const keywordLine = pageLines.find(
    (l) =>
      l.length >= 6 &&
      l.length <= 95 &&
      /(?:план|разрез|сечени|схема|узел|аксонометр|фасад|общие\s+данные|ведомость|спецификац|фундамент|колонн|перекрыт|вентиляц|отоплен|водопровод|канализац|электро)/i.test(
        l
      )
  );
  if (keywordLine) return keywordLine.replace(/\s+/g, " ").trim();

  const cleanFile = fileName.replace(/\.[^.]+$/, "");
  return `Страница ${pageNumber} (${cleanFile})`;
}

/**
 * Extracts ACTUAL pages from a real uploaded PDF Working Project Album (or image file),
 * renders every real page onto canvas -> JPEG dataUrl stored in IndexedDB,
 * and returns real sheets without inventing any fake CAD schematics.
 */
export async function extractRealBlueprintPagesFromFile(
  file: File,
  disciplineId: string,
  disciplineCode: string,
  onProgress?: (msg: string) => void
): Promise<{
  album: PtoBlueprintAlbum;
  sheets: PtoBlueprintSheet[];
}> {
  const albumId = `alb-${Date.now()}`;
  const codeUpper = disciplineCode.toUpperCase();
  const baseName = file.name.replace(/\.[^.]+$/, "");
  const ext = (file.name.split(".").pop() || "").toLowerCase();

  // Direct image upload (PNG / JPG / WEBP)
  if (["png", "jpg", "jpeg", "webp"].includes(ext)) {
    onProgress?.(`Сохраняю изображение чертежа «${file.name}»...`);
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Не удалось прочитать изображение"));
      reader.readAsDataURL(file);
    });

    const sheetId = `sh-${albumId}-1`;
    await saveSheetImage(sheetId, dataUrl);

    const album: PtoBlueprintAlbum = {
      id: albumId,
      disciplineId,
      albumCode: `${baseName.slice(0, 22)}-${codeUpper}`,
      fileName: file.name,
      totalPages: 1,
      uploadedAt: new Date().toISOString(),
    };
    const sheets: PtoBlueprintSheet[] = [
      {
        id: sheetId,
        albumId,
        disciplineId,
        sheetNumber: 1,
        title: baseName,
        kind: "GRAPHIC_PLAN",
        isGraphic: true,
        hasUploadedImage: true,
        sourceFileName: file.name,
      },
    ];
    return { album, sheets };
  }

  // Real PDF rendering with pdfjs-dist
  const pdfjsLib = await loadPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data }).promise;

  const totalPages = pdf.numPages;
  const maxPagesToRender = Math.min(totalPages, 35);

  // Pass 1: Read text of early pages (1..3) to capture real Ведомость чертежей if present
  const earlyLines: string[] = [];
  for (let p = 1; p <= Math.min(3, maxPagesToRender); p += 1) {
    try {
      const page = await pdf.getPage(p);
      const tc = await page.getTextContent();
      const strings = tc.items
        .map((it) => ("str" in it && typeof it.str === "string" ? it.str.trim() : ""))
        .filter(Boolean);
      earlyLines.push(strings.join(" "));
    } catch {
      // ignore text errors
    }
  }
  const indexMap = parseDrawingIndexMap(earlyLines);

  const sheets: PtoBlueprintSheet[] = [];

  for (let p = 1; p <= maxPagesToRender; p += 1) {
    onProgress?.(
      `Извлекаю оригинальный лист ${p} из ${maxPagesToRender} (${file.name})...`
    );
    const page = await pdf.getPage(p);

    // Extract page text for real title & smart graphic detection
    let pageLines: string[] = [];
    let pageText = "";
    try {
      const tc = await page.getTextContent();
      pageLines = tc.items
        .map((it) => ("str" in it && typeof it.str === "string" ? it.str.trim() : ""))
        .filter(Boolean);
      pageText = pageLines.join(" ");
    } catch {
      // scanned PDF page with no text layer — still render image!
    }

    // Render REAL PDF page onto canvas (crisp for A4 export, bounded max 1500px)
    const baseViewport = page.getViewport({ scale: 1 });
    const maxDim = Math.max(baseViewport.width, baseViewport.height) || 1000;
    const targetScale = Math.min(2.0, Math.max(1.1, 1500 / maxDim));
    const viewport = page.getViewport({ scale: targetScale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext("2d");

    const sheetId = `sh-${albumId}-${p}`;

    if (ctx) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport }).promise;
      const dataUrl = canvas.toDataURL("image/jpeg", 0.86);
      await saveSheetImage(sheetId, dataUrl);
    }

    const title = pickBestPageTitle(p, indexMap, pageLines, file.name);
    const { kind, isGraphic } = classifyRealPdfPage(p, pageText, title);

    sheets.push({
      id: sheetId,
      albumId,
      disciplineId,
      sheetNumber: p,
      title,
      kind,
      isGraphic,
      hasUploadedImage: true,
      sourceFileName: file.name,
    });
  }

  // Guarantee at least 1 sheet is marked graphic if all pages looked like title/text
  if (sheets.length > 0 && !sheets.some((s) => s.isGraphic)) {
    const fallbackIdx = sheets.length > 1 ? 1 : 0;
    sheets[fallbackIdx].isGraphic = true;
  }

  const album: PtoBlueprintAlbum = {
    id: albumId,
    disciplineId,
    albumCode: `${baseName.slice(0, 22)}-${codeUpper}`,
    fileName: file.name,
    totalPages,
    uploadedAt: new Date().toISOString(),
  };

  return { album, sheets };
}
