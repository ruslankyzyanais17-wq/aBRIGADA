"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Bold,
  Heading2,
  Italic,
  List,
  Pilcrow,
  Plus,
  Table2,
  Trash2,
} from "lucide-react";
import { AppLanguage } from "@/types/document";
import { StudioSignatoryRow } from "./PaginatedA4Document";

type EditableBlock =
  | { id: string; kind: "h1"; text: string }
  | { id: string; kind: "h2"; text: string }
  | { id: string; kind: "hr" }
  | { id: string; kind: "bullet"; text: string }
  | { id: string; kind: "numbered"; num: string; text: string }
  | { id: string; kind: "paragraph"; text: string }
  | { id: string; kind: "table"; headers: string[]; rows: string[][] };

type PageItem =
  | { kind: "content"; block: EditableBlock; contentIdx: number }
  | { kind: "sig_heading"; text: string }
  | { kind: "signatory"; row: StudioSignatoryRow };

const EDITOR_COPY: Record<
  AppLanguage,
  {
    toolbarHint: string;
    boldTitle: string;
    italicTitle: string;
    addSection: string;
    addParagraph: string;
    addBullet: string;
    addTable: string;
    addRow: string;
    addCol: string;
    moveUp: string;
    moveDown: string;
    deleteBlock: string;
    deleteRow: string;
    newSectionText: string;
    newParagraphText: string;
    newBulletText: string;
    tableCol1: string;
    tableCol2: string;
    tableCol3: string;
    sigHeading: string;
    sigCaption: string;
    fioPlaceholder: string;
    posPlaceholder: string;
    orgPlaceholder: string;
    datePlaceholder: string;
    pageLabel: (n: number, total: number) => string;
  }
> = {
  ru: {
    toolbarHint: "Нажмите на любой текст на листе A4 для редактирования",
    boldTitle: "Жирный (Ctrl+B)",
    italicTitle: "Курсив (Ctrl+I)",
    addSection: "+ Раздел",
    addParagraph: "+ Абзац",
    addBullet: "+ Пункт",
    addTable: "+ Таблица",
    addRow: "+ Строка",
    addCol: "+ Столбец",
    moveUp: "Переместить выше",
    moveDown: "Переместить ниже",
    deleteBlock: "Удалить блок",
    deleteRow: "Удалить строку",
    newSectionText: "Новый раздел документа",
    newParagraphText: "Введите текст абзаца по нормам РК...",
    newBulletText: "Новый пункт перечня требований...",
    tableCol1: "Наименование показателя",
    tableCol2: "Нормативный документ",
    tableCol3: "Требование / Допуск",
    sigHeading: "Согласование и подписи руководителей проекта",
    sigCaption: "подпись",
    fioPlaceholder: "Ф.И.О.",
    posPlaceholder: "Должность",
    orgPlaceholder: "Организация",
    datePlaceholder: "«___» __________ 20__ г.",
    pageLabel: (n, total) => `Стр. ${n} из ${total}`,
  },
  kz: {
    toolbarHint: "Өңдеу үшін A4 парағындағы кез келген мәтінді басыңыз",
    boldTitle: "Қалың (Ctrl+B)",
    italicTitle: "Көлбеу (Ctrl+I)",
    addSection: "+ Бөлім",
    addParagraph: "+ Абзац",
    addBullet: "+ Тармақ",
    addTable: "+ Кесте",
    addRow: "+ Жол",
    addCol: "+ Баған",
    moveUp: "Жоғары жылжыту",
    moveDown: "Төмен жылжыту",
    deleteBlock: "Блокты жою",
    deleteRow: "Жолды жою",
    newSectionText: "Құжаттың жаңа бөлімі",
    newParagraphText: "ҚР нормалары бойынша мәтін енгізіңіз...",
    newBulletText: "Талаптар тізімінің жаңа тармағы...",
    tableCol1: "Көрсеткіш атауы",
    tableCol2: "Нормативтік құжат",
    tableCol3: "Талап / Рұқсат",
    sigHeading: "Келісу және жауапты тұлғалардың қолдары",
    sigCaption: "қолы",
    fioPlaceholder: "Аты-жөні",
    posPlaceholder: "Лауазымы",
    orgPlaceholder: "Ұйым",
    datePlaceholder: "«___» __________ 20__ ж.",
    pageLabel: (n, total) => `${n} / ${total} бет`,
  },
  en: {
    toolbarHint: "Click any text directly on the A4 sheet to edit",
    boldTitle: "Bold (Ctrl+B)",
    italicTitle: "Italic (Ctrl+I)",
    addSection: "+ Section",
    addParagraph: "+ Paragraph",
    addBullet: "+ Bullet",
    addTable: "+ Table",
    addRow: "+ Row",
    addCol: "+ Column",
    moveUp: "Move up",
    moveDown: "Move down",
    deleteBlock: "Delete block",
    deleteRow: "Delete row",
    newSectionText: "New Document Section",
    newParagraphText: "Enter paragraph text...",
    newBulletText: "New bullet requirement...",
    tableCol1: "Parameter",
    tableCol2: "Standard Reference",
    tableCol3: "Requirement / Tolerance",
    sigHeading: "Approval & Project Signatories",
    sigCaption: "signature",
    fioPlaceholder: "Full Name",
    posPlaceholder: "Position",
    orgPlaceholder: "Organization",
    datePlaceholder: "Date",
    pageLabel: (n, total) => `Page ${n} of ${total}`,
  },
};

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function markdownInlineToSafeHtml(md: string): string {
  const escaped = escapeHtml(md);
  return escaped
    .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
}

function domNodeToMarkdown(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent ?? "";
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return "";
  const el = node as HTMLElement;
  const tag = el.tagName.toUpperCase();
  if (tag === "BR") return " ";

  let inner = "";
  el.childNodes.forEach((child) => {
    inner += domNodeToMarkdown(child);
  });

  if (tag === "STRONG" || tag === "B") {
    const trimmed = inner.trim();
    if (!trimmed) return inner;
    const leading = inner.match(/^\s*/)?.[0] ?? "";
    const trailing = inner.match(/\s*$/)?.[0] ?? "";
    return `${leading}**${trimmed}**${trailing}`;
  }
  if (tag === "EM" || tag === "I") {
    const trimmed = inner.trim();
    if (!trimmed) return inner;
    const leading = inner.match(/^\s*/)?.[0] ?? "";
    const trailing = inner.match(/\s*$/)?.[0] ?? "";
    return `${leading}*${trimmed}*${trailing}`;
  }
  return inner;
}

function parseContentBlocks(
  content: string,
  hasStructuredSignatories: boolean
): EditableBlock[] {
  const lines = content.split("\n");
  const blocks: EditableBlock[] = [];
  let i = 0;
  let seq = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i += 1;
      continue;
    }

    if (
      hasStructuredSignatories &&
      trimmed.startsWith("- ") &&
      trimmed.includes("_______")
    ) {
      i += 1;
      continue;
    }

    if (
      trimmed.startsWith("|") &&
      i + 1 < lines.length &&
      lines[i + 1].includes("---")
    ) {
      const headers = trimmed
        .split("|")
        .map((c) => c.trim())
        .filter(Boolean);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        const parsedRow = lines[i]
          .trim()
          .split("|")
          .map((c) => c.trim())
          .filter(Boolean);
        while (parsedRow.length < headers.length) parsedRow.push("");
        rows.push(parsedRow.slice(0, headers.length));
        i += 1;
      }
      blocks.push({ id: `eb-${seq++}`, kind: "table", headers, rows });
      continue;
    }

    if (trimmed.startsWith("# ")) {
      blocks.push({
        id: `eb-${seq++}`,
        kind: "h1",
        text: trimmed.slice(2).trim(),
      });
    } else if (trimmed.startsWith("## ")) {
      blocks.push({
        id: `eb-${seq++}`,
        kind: "h2",
        text: trimmed.slice(3).trim(),
      });
    } else if (trimmed === "---") {
      blocks.push({ id: `eb-${seq++}`, kind: "hr" });
    } else if (trimmed.startsWith("- ")) {
      blocks.push({
        id: `eb-${seq++}`,
        kind: "bullet",
        text: trimmed.slice(2).trim(),
      });
    } else {
      const numMatch = trimmed.match(/^(\d+\.)\s+(.*)$/);
      if (numMatch) {
        blocks.push({
          id: `eb-${seq++}`,
          kind: "numbered",
          num: numMatch[1],
          text: numMatch[2].trim(),
        });
      } else {
        blocks.push({ id: `eb-${seq++}`, kind: "paragraph", text: trimmed });
      }
    }

    i += 1;
  }

  return blocks;
}

function serializeBlocksToMarkdown(blocks: EditableBlock[]): string {
  const parts: string[] = [];

  for (let i = 0; i < blocks.length; i += 1) {
    const b = blocks[i];
    const prev = i > 0 ? blocks[i - 1] : null;
    const isListContinuation =
      prev &&
      ((prev.kind === "bullet" && b.kind === "bullet") ||
        (prev.kind === "numbered" && b.kind === "numbered"));

    let line = "";
    switch (b.kind) {
      case "h1":
        line = `# ${b.text}`;
        break;
      case "h2":
        line = `## ${b.text}`;
        break;
      case "hr":
        line = "---";
        break;
      case "bullet":
        line = `- ${b.text}`;
        break;
      case "numbered":
        line = `${b.num} ${b.text}`;
        break;
      case "paragraph":
        line = b.text;
        break;
      case "table": {
        const cleanCell = (c: string) => c.replace(/\|/g, "/").trim() || "—";
        const hdr = `| ${b.headers.map(cleanCell).join(" | ")} |`;
        const sep = `| ${b.headers.map(() => "---").join(" | ")} |`;
        const body = b.rows.map(
          (r) => `| ${r.map(cleanCell).join(" | ")} |`
        );
        line = [hdr, sep, ...body].join("\n");
        break;
      }
    }

    if (parts.length === 0) {
      parts.push(line);
    } else if (isListContinuation) {
      parts[parts.length - 1] = `${parts[parts.length - 1]}\n${line}`;
    } else {
      parts.push(line);
    }
  }

  return parts.join("\n\n");
}

interface RichInlineEditableProps {
  value: string;
  className?: string;
  placeholder?: string;
  onFocus?: () => void;
  onChange: (nextMd: string) => void;
  onBlurCommit?: () => void;
}

function RichInlineEditable({
  value,
  className = "",
  placeholder = "",
  onFocus,
  onChange,
  onBlurCommit,
}: RichInlineEditableProps) {
  const elRef = useRef<HTMLDivElement>(null);
  const focusedRef = useRef(false);
  const lastEmittedRef = useRef<string | null>(null);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    if (focusedRef.current) return;
    if (lastEmittedRef.current === value && el.innerHTML !== "") return;
    el.innerHTML = markdownInlineToSafeHtml(value);
    lastEmittedRef.current = value;
  }, [value]);

  const handleInput = () => {
    const el = elRef.current;
    if (!el) return;
    const md = domNodeToMarkdown(el).replace(/\u00a0/g, " ");
    lastEmittedRef.current = md;
    onChange(md);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const plain = e.clipboardData
      .getData("text/plain")
      .replace(/\r?\n+/g, " ")
      .trim();
    document.execCommand("insertText", false, plain);
  };

  return (
    <div
      ref={elRef}
      contentEditable
      suppressContentEditableWarning
      spellCheck
      data-placeholder={placeholder}
      onFocus={() => {
        focusedRef.current = true;
        onFocus?.();
      }}
      onBlur={() => {
        focusedRef.current = false;
        const el = elRef.current;
        if (el) {
          const md = domNodeToMarkdown(el).replace(/\u00a0/g, " ").trim();
          lastEmittedRef.current = md;
          onChange(md);
        }
        onBlurCommit?.();
      }}
      onInput={handleInput}
      onPaste={handlePaste}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          elRef.current?.blur();
        }
      }}
      className={`outline-none rounded-sm transition-colors hover:bg-sky-50/70 focus:bg-sky-50/90 focus:ring-1 focus:ring-sky-400/80 px-1 -mx-1 cursor-text ${className}`}
    />
  );
}

interface EditableA4DocumentProps {
  content: string;
  signatories: StudioSignatoryRow[];
  language: AppLanguage;
  previewZoom: number;
  onZoomChange: (nextZoom: number) => void;
  onContentChange: (nextContent: string) => void;
  onSignatoryChange: (id: string, patch: Partial<StudioSignatoryRow>) => void;
  onPageCountChange?: (count: number) => void;
}

export function EditableA4Document({
  content,
  signatories,
  language,
  previewZoom,
  onZoomChange,
  onContentChange,
  onSignatoryChange,
  onPageCountChange,
}: EditableA4DocumentProps) {
  const tr = EDITOR_COPY[language];
  const measureRef = useRef<HTMLDivElement>(null);
  const rulerRef = useRef<HTMLDivElement>(null);

  const [selectedContentIdx, setSelectedContentIdx] = useState<number | null>(
    null
  );
  const [layoutVersion, setLayoutVersion] = useState(0);

  const contentBlocks = useMemo(
    () => parseContentBlocks(content, signatories.length > 0),
    [content, signatories.length]
  );

  const pageItems = useMemo<PageItem[]>(() => {
    const items: PageItem[] = contentBlocks.map((block, contentIdx) => ({
      kind: "content",
      block,
      contentIdx,
    }));

    if (signatories.length > 0) {
      const hasSigHeading = contentBlocks.some(
        (b) =>
          b.kind === "h2" &&
          /(подпис|қолдар|signature|approval)/i.test(b.text)
      );
      if (!hasSigHeading) {
        items.push({ kind: "sig_heading", text: tr.sigHeading });
      }
      for (const row of signatories) {
        items.push({ kind: "signatory", row });
      }
    }

    return items;
  }, [contentBlocks, signatories, tr.sigHeading]);

  // Keep page breaks stable while typing; recompute when structure or blur triggers layoutVersion
  const [pageRanges, setPageRanges] = useState<Array<[number, number]>>(() =>
    pageItems.length > 0 ? [[0, pageItems.length]] : []
  );

  const itemCountKey = `${contentBlocks.length}-${signatories.length}-${layoutVersion}`;

  useEffect(() => {
    const measureEl = measureRef.current;
    const rulerEl = rulerRef.current;
    if (!measureEl || !rulerEl || pageItems.length === 0) {
      setPageRanges([]);
      onPageCountChange?.(0);
      return;
    }

    const pxPer100Mm = rulerEl.getBoundingClientRect().height;
    if (pxPer100Mm <= 0) return;

    const pxPerMm = pxPer100Mm / 100;
    const maxPageContentPx = 246 * pxPerMm;

    const childNodes = Array.from(measureEl.children) as HTMLElement[];
    const heights = childNodes.map(
      (node) => node.getBoundingClientRect().height
    );

    const ranges: Array<[number, number]> = [];
    let pageStart = 0;
    let currentHeight = 0;

    for (let idx = 0; idx < pageItems.length; idx += 1) {
      const item = pageItems[idx];
      const h = heights[idx] ?? 24;
      const nextHeight = idx + 1 < pageItems.length ? heights[idx + 1] ?? 0 : 0;

      const isHeading =
        (item.kind === "content" && item.block.kind === "h2") ||
        item.kind === "sig_heading";

      const needsKeepWithNext =
        isHeading &&
        idx > pageStart &&
        currentHeight + h + Math.min(nextHeight, 120) > maxPageContentPx;

      const overflowsPage =
        idx > pageStart && currentHeight + h > maxPageContentPx;

      if (needsKeepWithNext || overflowsPage) {
        ranges.push([pageStart, idx]);
        pageStart = idx;
        currentHeight = h;
      } else {
        currentHeight += h;
      }
    }

    if (pageStart < pageItems.length) {
      ranges.push([pageStart, pageItems.length]);
    }

    setPageRanges(ranges);
    onPageCountChange?.(ranges.length);
    // Re-paginate when item count, language, or explicit blur/structural change fires
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemCountKey, language]);

  const commitBlocks = useCallback(
    (nextBlocks: EditableBlock[], triggerRepaginate = false) => {
      onContentChange(serializeBlocksToMarkdown(nextBlocks));
      if (triggerRepaginate) {
        setLayoutVersion((v) => v + 1);
      }
    },
    [onContentChange]
  );

  const updateBlock = useCallback(
    (idx: number, updater: (b: EditableBlock) => EditableBlock) => {
      const next = contentBlocks.map((b, i) => (i === idx ? updater(b) : b));
      commitBlocks(next, false);
    },
    [commitBlocks, contentBlocks]
  );

  const insertBlock = (newBlock: EditableBlock) => {
    const insertAt =
      selectedContentIdx !== null && selectedContentIdx < contentBlocks.length
        ? selectedContentIdx + 1
        : contentBlocks.length;
    const next = [
      ...contentBlocks.slice(0, insertAt),
      newBlock,
      ...contentBlocks.slice(insertAt),
    ];
    setSelectedContentIdx(insertAt);
    commitBlocks(next, true);
  };

  const moveBlock = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= contentBlocks.length) return;
    const next = [...contentBlocks];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setSelectedContentIdx(target);
    commitBlocks(next, true);
  };

  const deleteBlock = (idx: number) => {
    const next = contentBlocks.filter((_, i) => i !== idx);
    setSelectedContentIdx(null);
    commitBlocks(next, true);
  };

  const addTableRow = (idx: number) => {
    const blk = contentBlocks[idx];
    if (!blk || blk.kind !== "table") return;
    const emptyRow = blk.headers.map(() => "—");
    const next = contentBlocks.map((b, i) =>
      i === idx && b.kind === "table"
        ? { ...b, rows: [...b.rows, emptyRow] }
        : b
    );
    commitBlocks(next, true);
  };

  const addTableColumn = (idx: number) => {
    const blk = contentBlocks[idx];
    if (!blk || blk.kind !== "table") return;
    const next = contentBlocks.map((b, i) =>
      i === idx && b.kind === "table"
        ? {
            ...b,
            headers: [...b.headers, `${tr.tableCol3}`],
            rows: b.rows.map((r) => [...r, "—"]),
          }
        : b
    );
    commitBlocks(next, true);
  };

  const deleteTableRow = (idx: number, rowIdx: number) => {
    const blk = contentBlocks[idx];
    if (!blk || blk.kind !== "table" || blk.rows.length <= 1) return;
    const next = contentBlocks.map((b, i) =>
      i === idx && b.kind === "table"
        ? { ...b, rows: b.rows.filter((_, r) => r !== rowIdx) }
        : b
    );
    commitBlocks(next, true);
  };

  const applyFormatCommand = (cmd: "bold" | "italic") => {
    document.execCommand(cmd);
  };

  const resolvedPages = useMemo(() => {
    if (pageRanges.length === 0) {
      return pageItems.length > 0 ? [pageItems] : [];
    }
    return pageRanges
      .map(([start, end]) => pageItems.slice(start, Math.min(end, pageItems.length)))
      .filter((p) => p.length > 0);
  }, [pageItems, pageRanges]);

  const totalPages = resolvedPages.length;

  return (
    <div className="bg-graphite-200/75 rounded-xl border border-graphite-300 overflow-hidden">
      {/* Sticky Word-Style A4 Editor Toolbar */}
      <div className="px-3.5 py-2 bg-navy-950 text-white flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyFormatCommand("bold")}
            title={tr.boldTitle}
            className="p-1.5 rounded bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyFormatCommand("italic")}
            title={tr.italicTitle}
            className="p-1.5 rounded bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <Italic className="w-3.5 h-3.5" />
          </button>

          <span className="w-px h-4 bg-white/20 mx-1" />

          <button
            type="button"
            onClick={() =>
              insertBlock({
                id: `eb-${Date.now()}`,
                kind: "h2",
                text: tr.newSectionText,
              })
            }
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/10 hover:bg-white/20 font-semibold transition-colors"
          >
            <Heading2 className="w-3.5 h-3.5 text-sky-300" />
            <span>{tr.addSection}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              insertBlock({
                id: `eb-${Date.now()}`,
                kind: "paragraph",
                text: tr.newParagraphText,
              })
            }
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/10 hover:bg-white/20 font-semibold transition-colors"
          >
            <Pilcrow className="w-3.5 h-3.5 text-sky-300" />
            <span>{tr.addParagraph}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              insertBlock({
                id: `eb-${Date.now()}`,
                kind: "bullet",
                text: tr.newBulletText,
              })
            }
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/10 hover:bg-white/20 font-semibold transition-colors"
          >
            <List className="w-3.5 h-3.5 text-sky-300" />
            <span>{tr.addBullet}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              insertBlock({
                id: `eb-${Date.now()}`,
                kind: "table",
                headers: [tr.tableCol1, tr.tableCol2, tr.tableCol3],
                rows: [
                  ["—", "СН РК / СП РК", "—"],
                  ["—", "ГОСТ / СТ РК", "—"],
                ],
              })
            }
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/10 hover:bg-white/20 font-semibold transition-colors"
          >
            <Table2 className="w-3.5 h-3.5 text-sky-300" />
            <span>{tr.addTable}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              onZoomChange(Math.max(0.55, Number((previewZoom - 0.1).toFixed(2))))
            }
            className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 font-mono"
          >
            −
          </button>
          <span className="font-mono w-10 text-center">
            {Math.round(previewZoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() =>
              onZoomChange(Math.min(1.0, Number((previewZoom + 0.1).toFixed(2))))
            }
            className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 font-mono"
          >
            +
          </button>
        </div>
      </div>

      {/* Subtle hint bar */}
      <div className="px-4 py-1.5 bg-sky-50 border-b border-sky-200 text-[11px] text-sky-900 flex items-center justify-between gap-2">
        <span>{tr.toolbarHint}</span>
        <span className="font-semibold text-sky-800">
          WYSIWYG • ГОСТ A4 (Times New Roman 12pt)
        </span>
      </div>

      {/* Hidden exact-width measurement container for pagination */}
      <div
        aria-hidden="true"
        className="fixed -left-[99999px] top-0 pointer-events-none opacity-0"
      >
        <div ref={rulerRef} style={{ height: "100mm", width: "1mm" }} />
        <div
          ref={measureRef}
          style={{
            width: "170mm",
            fontFamily: '"Times New Roman", Times, Georgia, serif',
            color: "#000000",
          }}
        >
          {pageItems.map((item, idx) => {
            if (item.kind === "sig_heading") {
              return (
                <div key={`m-sh-${idx}`} className="pt-3.5 pb-2">
                  <h2 className="text-[12.5pt] font-bold leading-[1.35]">
                    {item.text}
                  </h2>
                  <div className="h-[1px] bg-black/25 mt-1.5" />
                </div>
              );
            }
            if (item.kind === "signatory") {
              return (
                <div key={`m-sig-${item.row.id}`} className="py-2.5">
                  <div className="h-[58px]" />
                </div>
              );
            }
            const b = item.block;
            if (b.kind === "h1") {
              return (
                <div
                  key={`m-${idx}`}
                  className="text-[14pt] font-bold text-center uppercase pb-3 leading-[1.3]"
                >
                  {b.text}
                </div>
              );
            }
            if (b.kind === "h2") {
              return (
                <div key={`m-${idx}`} className="pt-3.5 pb-2">
                  <div className="text-[12.5pt] font-bold leading-[1.35]">
                    {b.text}
                  </div>
                  <div className="h-[1px] mt-1.5" />
                </div>
              );
            }
            if (b.kind === "hr") {
              return <div key={`m-${idx}`} className="py-2 h-4" />;
            }
            if (b.kind === "table") {
              return (
                <div key={`m-${idx}`} className="py-2">
                  <table className="w-full border-collapse text-[10pt] leading-[1.35]">
                    <thead>
                      <tr>
                        {b.headers.map((h, i) => (
                          <th key={i} className="px-2 py-1.5 border">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {b.rows.map((r, ri) => (
                        <tr key={ri}>
                          {r.map((c, ci) => (
                            <td key={ci} className="px-2 py-1.5 border">
                              {c}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            }
            return (
              <div
                key={`m-${idx}`}
                className="text-[12pt] leading-[1.45] pb-2"
              >
                {b.text}
              </div>
            );
          })}
        </div>
      </div>

      {/* Scrollable Editable A4 Sheets */}
      <div className="p-4 sm:p-6 overflow-auto max-h-[calc(100vh-240px)]">
        <div
          className="mx-auto origin-top transition-transform space-y-6"
          style={{
            width: "210mm",
            transform: `scale(${previewZoom})`,
          }}
        >
          {resolvedPages.map((pageSlice, pageIdx) => (
            <div
              key={pageIdx}
              className="relative bg-white text-black shadow-lg ring-1 ring-slate-300/80 box-border"
              style={{
                width: "210mm",
                minHeight: "297mm",
                padding: "20mm 15mm 22mm 25mm",
                fontFamily: '"Times New Roman", Times, Georgia, serif',
              }}
            >
              <div>
                {pageSlice.map((item, localIdx) => {
                  const isFirst = localIdx === 0;

                  if (item.kind === "sig_heading") {
                    return (
                      <div
                        key={`sh-${pageIdx}-${localIdx}`}
                        className={`${isFirst ? "pt-0" : "pt-3.5"} pb-2`}
                      >
                        <h2 className="text-[12.5pt] font-bold leading-[1.35] text-black">
                          {item.text}
                        </h2>
                        <div className="h-[1px] bg-black/25 mt-1.5" />
                      </div>
                    );
                  }

                  if (item.kind === "signatory") {
                    const r = item.row;
                    return (
                      <div
                        key={`sig-${r.id}`}
                        className="py-2.5 border-b border-black/20 last:border-b-0"
                      >
                        <div className="grid grid-cols-[1.35fr_0.8fr_1fr] items-end gap-3 text-[10.5pt] leading-[1.3]">
                          <div className="space-y-0.5">
                            <input
                              type="text"
                              value={r.approvalLabel}
                              onChange={(e) =>
                                onSignatoryChange(r.id, {
                                  approvalLabel: e.target.value,
                                })
                              }
                              placeholder="УТВЕРЖДАЮ"
                              className="w-full text-[9.5pt] font-bold uppercase tracking-wide text-black bg-transparent hover:bg-sky-50/80 focus:bg-sky-50 focus:outline-none focus:ring-1 focus:ring-sky-400 rounded px-1 -mx-1"
                            />
                            <input
                              type="text"
                              value={r.position}
                              onChange={(e) =>
                                onSignatoryChange(r.id, {
                                  position: e.target.value,
                                })
                              }
                              placeholder={tr.posPlaceholder}
                              className="w-full font-semibold text-black bg-transparent hover:bg-sky-50/80 focus:bg-sky-50 focus:outline-none focus:ring-1 focus:ring-sky-400 rounded px-1 -mx-1"
                            />
                            <input
                              type="text"
                              value={r.organization}
                              onChange={(e) =>
                                onSignatoryChange(r.id, {
                                  organization: e.target.value,
                                })
                              }
                              placeholder={tr.orgPlaceholder}
                              className="w-full text-[9.5pt] text-slate-700 bg-transparent hover:bg-sky-50/80 focus:bg-sky-50 focus:outline-none focus:ring-1 focus:ring-sky-400 rounded px-1 -mx-1"
                            />
                          </div>

                          <div className="text-center pb-0.5">
                            <div className="border-b border-black/70 h-7" />
                            <div className="text-[8pt] text-slate-500 mt-0.5">
                              ({tr.sigCaption})
                            </div>
                          </div>

                          <div className="text-right pb-0.5 space-y-0.5">
                            <input
                              type="text"
                              value={r.fullName}
                              onChange={(e) =>
                                onSignatoryChange(r.id, {
                                  fullName: e.target.value,
                                })
                              }
                              placeholder={tr.fioPlaceholder}
                              className="w-full text-right font-semibold text-black border-b border-black/40 pb-0.5 bg-transparent hover:bg-sky-50/80 focus:bg-sky-50 focus:outline-none focus:ring-1 focus:ring-sky-400 rounded-t px-1"
                            />
                            <input
                              type="text"
                              value={r.date}
                              onChange={(e) =>
                                onSignatoryChange(r.id, {
                                  date: e.target.value,
                                })
                              }
                              placeholder={tr.datePlaceholder}
                              className="w-full text-right text-[8.5pt] text-slate-600 bg-transparent hover:bg-sky-50/80 focus:bg-sky-50 focus:outline-none focus:ring-1 focus:ring-sky-400 rounded px-1"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  }

                  const { block, contentIdx } = item;
                  const isSelected = selectedContentIdx === contentIdx;

                  const BlockActionPills = (
                    <div
                      className={`absolute -right-2 top-0.5 translate-x-full flex flex-col gap-0.5 pl-1.5 transition-opacity ${
                        isSelected
                          ? "opacity-100"
                          : "opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => moveBlock(contentIdx, -1)}
                        disabled={contentIdx === 0}
                        title={tr.moveUp}
                        className="p-1 rounded bg-white border border-slate-200 text-slate-500 hover:text-navy-900 hover:bg-slate-50 shadow-sm disabled:opacity-30"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveBlock(contentIdx, 1)}
                        disabled={contentIdx === contentBlocks.length - 1}
                        title={tr.moveDown}
                        className="p-1 rounded bg-white border border-slate-200 text-slate-500 hover:text-navy-900 hover:bg-slate-50 shadow-sm disabled:opacity-30"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBlock(contentIdx)}
                        title={tr.deleteBlock}
                        className="p-1 rounded bg-white border border-slate-200 text-slate-500 hover:text-red-600 hover:bg-red-50 shadow-sm"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );

                  if (block.kind === "h1") {
                    return (
                      <div key={block.id} className="group relative">
                        {BlockActionPills}
                        <RichInlineEditable
                          value={block.text}
                          onFocus={() => setSelectedContentIdx(contentIdx)}
                          onChange={(nextText) =>
                            updateBlock(contentIdx, (b) =>
                              b.kind === "h1" ? { ...b, text: nextText } : b
                            )
                          }
                          onBlurCommit={() => setLayoutVersion((v) => v + 1)}
                          className="text-[14pt] font-bold text-center uppercase tracking-wide leading-[1.3] pb-3"
                        />
                      </div>
                    );
                  }

                  if (block.kind === "h2") {
                    return (
                      <div
                        key={block.id}
                        className={`group relative ${
                          isFirst ? "pt-0" : "pt-3.5"
                        } pb-2`}
                      >
                        {BlockActionPills}
                        <RichInlineEditable
                          value={block.text}
                          onFocus={() => setSelectedContentIdx(contentIdx)}
                          onChange={(nextText) =>
                            updateBlock(contentIdx, (b) =>
                              b.kind === "h2" ? { ...b, text: nextText } : b
                            )
                          }
                          onBlurCommit={() => setLayoutVersion((v) => v + 1)}
                          className="text-[12.5pt] font-bold leading-[1.35] text-black"
                        />
                        <div className="h-[1px] bg-black/25 mt-1.5" />
                      </div>
                    );
                  }

                  if (block.kind === "hr") {
                    return (
                      <div key={block.id} className="group relative py-2">
                        {BlockActionPills}
                        <div className="h-[1px] bg-black/30" />
                      </div>
                    );
                  }

                  if (block.kind === "bullet") {
                    return (
                      <div
                        key={block.id}
                        className="group relative flex items-start gap-2.5 pl-3 pb-1.5 text-[12pt] leading-[1.45]"
                      >
                        {BlockActionPills}
                        <span className="shrink-0 select-none font-bold">•</span>
                        <RichInlineEditable
                          value={block.text}
                          onFocus={() => setSelectedContentIdx(contentIdx)}
                          onChange={(nextText) =>
                            updateBlock(contentIdx, (b) =>
                              b.kind === "bullet" ? { ...b, text: nextText } : b
                            )
                          }
                          onBlurCommit={() => setLayoutVersion((v) => v + 1)}
                          className="flex-1 text-justify"
                        />
                      </div>
                    );
                  }

                  if (block.kind === "numbered") {
                    return (
                      <div
                        key={block.id}
                        className="group relative flex items-start gap-2 pl-2 pb-1.5 text-[12pt] leading-[1.45]"
                      >
                        {BlockActionPills}
                        <span className="shrink-0 font-bold">{block.num}</span>
                        <RichInlineEditable
                          value={block.text}
                          onFocus={() => setSelectedContentIdx(contentIdx)}
                          onChange={(nextText) =>
                            updateBlock(contentIdx, (b) =>
                              b.kind === "numbered"
                                ? { ...b, text: nextText }
                                : b
                            )
                          }
                          onBlurCommit={() => setLayoutVersion((v) => v + 1)}
                          className="flex-1 text-justify"
                        />
                      </div>
                    );
                  }

                  if (block.kind === "paragraph") {
                    return (
                      <div key={block.id} className="group relative pb-2.5">
                        {BlockActionPills}
                        <RichInlineEditable
                          value={block.text}
                          onFocus={() => setSelectedContentIdx(contentIdx)}
                          onChange={(nextText) =>
                            updateBlock(contentIdx, (b) =>
                              b.kind === "paragraph"
                                ? { ...b, text: nextText }
                                : b
                            )
                          }
                          onBlurCommit={() => setLayoutVersion((v) => v + 1)}
                          className="text-[12pt] leading-[1.45] text-justify"
                        />
                      </div>
                    );
                  }

                  // Editable GOST Table
                  return (
                    <div key={block.id} className="group relative py-2">
                      {BlockActionPills}
                      <table className="w-full border-collapse border border-black/50 text-[10pt] leading-[1.35]">
                        <thead>
                          <tr className="bg-slate-100">
                            {block.headers.map((cell, cIdx) => (
                              <th
                                key={cIdx}
                                className="border border-black/50 px-2 py-1.5 text-left font-bold align-top"
                              >
                                <RichInlineEditable
                                  value={cell}
                                  onFocus={() =>
                                    setSelectedContentIdx(contentIdx)
                                  }
                                  onChange={(nextText) =>
                                    updateBlock(contentIdx, (b) => {
                                      if (b.kind !== "table") return b;
                                      const nextHeaders = [...b.headers];
                                      nextHeaders[cIdx] = nextText;
                                      return { ...b, headers: nextHeaders };
                                    })
                                  }
                                  onBlurCommit={() =>
                                    setLayoutVersion((v) => v + 1)
                                  }
                                />
                              </th>
                            ))}
                            <th className="w-6 border border-black/50 bg-slate-50" />
                          </tr>
                        </thead>
                        <tbody>
                          {block.rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className="border border-black/50 px-2 py-1.5 align-top"
                                >
                                  <RichInlineEditable
                                    value={cell}
                                    onFocus={() =>
                                      setSelectedContentIdx(contentIdx)
                                    }
                                    onChange={(nextText) =>
                                      updateBlock(contentIdx, (b) => {
                                        if (b.kind !== "table") return b;
                                        const nextRows = b.rows.map((r, ri) =>
                                          ri === rIdx
                                            ? r.map((c, ci) =>
                                                ci === cIdx ? nextText : c
                                              )
                                            : r
                                        );
                                        return { ...b, rows: nextRows };
                                      })
                                    }
                                    onBlurCommit={() =>
                                      setLayoutVersion((v) => v + 1)
                                    }
                                  />
                                </td>
                              ))}
                              <td className="border border-black/50 text-center align-middle bg-slate-50">
                                {block.rows.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      deleteTableRow(contentIdx, rIdx)
                                    }
                                    title={tr.deleteRow}
                                    className="text-slate-400 hover:text-red-600 font-sans text-xs px-1"
                                  >
                                    ×
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      <div className="mt-1 flex items-center gap-1.5 font-sans">
                        <button
                          type="button"
                          onClick={() => addTableRow(contentIdx)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 hover:bg-sky-100 text-slate-700 hover:text-navy-900 border border-slate-200"
                        >
                          <Plus className="w-2.5 h-2.5" />
                          <span>{tr.addRow}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => addTableColumn(contentIdx)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 hover:bg-sky-100 text-slate-700 hover:text-navy-900 border border-slate-200"
                        >
                          <Plus className="w-2.5 h-2.5" />
                          <span>{tr.addCol}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Clean Page Number Footer */}
              <div
                className="absolute bottom-[9mm] left-[25mm] right-[15mm] flex items-center justify-between text-[9pt] text-slate-600 border-t border-black/15 pt-1"
                style={{ fontFamily: '"Times New Roman", Times, serif' }}
              >
                <span>aBRIGADA ЭДО РК</span>
                <span>{tr.pageLabel(pageIdx + 1, totalPages)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
