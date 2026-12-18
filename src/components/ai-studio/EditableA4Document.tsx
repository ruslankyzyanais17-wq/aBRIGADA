"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  FileDown,
  FileUp,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Plus,
  Redo2,
  Replace,
  Search,
  Strikethrough,
  Table2,
  Trash2,
  Underline,
  Undo2,
  X,
} from "lucide-react";
import { AppLanguage } from "@/types/document";
import {
  A4_FONT_OPTIONS,
  A4_FONT_SIZES,
  A4_LINE_HEIGHTS,
  A4FontFamilyId,
  A4TextAlign,
  A4TypographySettings,
  getA4FontMeta,
} from "@/lib/a4Typography";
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
    undoTitle: string;
    redoTitle: string;
    boldTitle: string;
    italicTitle: string;
    underlineTitle: string;
    strikeTitle: string;
    alignLeft: string;
    alignCenter: string;
    alignRight: string;
    alignJustify: string;
    fontLabel: string;
    sizeLabel: string;
    spacingLabel: string;
    addSection: string;
    addParagraph: string;
    addBullet: string;
    addNumbered: string;
    addTable: string;
    addDivider: string;
    findBtn: string;
    findPlaceholder: string;
    replacePlaceholder: string;
    replaceAllBtn: string;
    replacedMsg: (count: number) => string;
    exportWordBtn: string;
    importWordBtn: string;
    addRow: string;
    addCol: string;
    moveUp: string;
    moveDown: string;
    deleteBlock: string;
    deleteRow: string;
    newSectionText: string;
    newParagraphText: string;
    newBulletText: string;
    newNumberedText: string;
    tableCol1: string;
    tableCol2: string;
    tableCol3: string;
    sigHeading: string;
    sigCaption: string;
    fioPlaceholder: string;
    posPlaceholder: string;
    orgPlaceholder: string;
    datePlaceholder: string;
    toolbarHint: string;
    pageLabel: (n: number, total: number) => string;
  }
> = {
  ru: {
    undoTitle: "Отменить (Ctrl+Z)",
    redoTitle: "Повторить (Ctrl+Y)",
    boldTitle: "Жирный (Ctrl+B)",
    italicTitle: "Курсив (Ctrl+I)",
    underlineTitle: "Подчёркнутый (Ctrl+U)",
    strikeTitle: "Зачёркнутый",
    alignLeft: "По левому краю",
    alignCenter: "По центру",
    alignRight: "По правому краю",
    alignJustify: "По ширине (ГОСТ)",
    fontLabel: "Шрифт",
    sizeLabel: "Размер",
    spacingLabel: "Интервал",
    addSection: "Раздел",
    addParagraph: "Абзац",
    addBullet: "Список",
    addNumbered: "Нумер.",
    addTable: "Таблица",
    addDivider: "Линия",
    findBtn: "Найти",
    findPlaceholder: "Найти текст...",
    replacePlaceholder: "Заменить на...",
    replaceAllBtn: "Заменить все",
    replacedMsg: (c) => `Заменено совпадений: ${c}`,
    exportWordBtn: "Word (.docx)",
    importWordBtn: "Открыть .docx",
    addRow: "+ Строка",
    addCol: "+ Столбец",
    moveUp: "Переместить выше",
    moveDown: "Переместить ниже",
    deleteBlock: "Удалить блок",
    deleteRow: "Удалить строку",
    newSectionText: "Новый раздел документа",
    newParagraphText: "Введите текст абзаца по нормам РК...",
    newBulletText: "Новый пункт перечня требований...",
    newNumberedText: "Новый нумерованный пункт...",
    tableCol1: "Наименование показателя",
    tableCol2: "Нормативный документ",
    tableCol3: "Требование / Допуск",
    sigHeading: "Согласование и подписи руководителей проекта",
    sigCaption: "подпись",
    fioPlaceholder: "Ф.И.О.",
    posPlaceholder: "Должность",
    orgPlaceholder: "Организация",
    datePlaceholder: "«___» __________ 20__ г.",
    toolbarHint:
      "Режим Word A4: нажмите на любой текст для правки • Ctrl+Z отмена • экспорт/импорт .docx",
    pageLabel: (n, total) => `Стр. ${n} из ${total}`,
  },
  kz: {
    undoTitle: "Болдырмау (Ctrl+Z)",
    redoTitle: "Қайталау (Ctrl+Y)",
    boldTitle: "Қалың (Ctrl+B)",
    italicTitle: "Көлбеу (Ctrl+I)",
    underlineTitle: "Асты сызылған (Ctrl+U)",
    strikeTitle: "Сызылған",
    alignLeft: "Сол жаққа",
    alignCenter: "Ортаға",
    alignRight: "Оң жаққа",
    alignJustify: "Ені бойынша (МЕМСТ)",
    fontLabel: "Қаріп",
    sizeLabel: "Өлшем",
    spacingLabel: "Аралық",
    addSection: "Бөлім",
    addParagraph: "Абзац",
    addBullet: "Тізім",
    addNumbered: "Нөмір.",
    addTable: "Кесте",
    addDivider: "Сызық",
    findBtn: "Табу",
    findPlaceholder: "Мәтінді табу...",
    replacePlaceholder: "Ауыстыру...",
    replaceAllBtn: "Барлығын ауыстыру",
    replacedMsg: (c) => `Ауыстырылды: ${c}`,
    exportWordBtn: "Word (.docx)",
    importWordBtn: ".docx ашу",
    addRow: "+ Жол",
    addCol: "+ Баған",
    moveUp: "Жоғары жылжыту",
    moveDown: "Төмен жылжыту",
    deleteBlock: "Блокты жою",
    deleteRow: "Жолды жою",
    newSectionText: "Құжаттың жаңа бөлімі",
    newParagraphText: "ҚР нормалары бойынша мәтін енгізіңіз...",
    newBulletText: "Талаптар тізімінің жаңа тармағы...",
    newNumberedText: "Жаңа нөмірленген тармақ...",
    tableCol1: "Көрсеткіш атауы",
    tableCol2: "Нормативтік құжат",
    tableCol3: "Талап / Рұқсат",
    sigHeading: "Келісу және жауапты тұлғалардың қолдары",
    sigCaption: "қолы",
    fioPlaceholder: "Аты-жөні",
    posPlaceholder: "Лауазымы",
    orgPlaceholder: "Ұйым",
    datePlaceholder: "«___» __________ 20__ ж.",
    toolbarHint:
      "Word A4 режимі: кез келген мәтінді басып өңдеңіз • Ctrl+Z болдырмау • .docx экспорт/импорт",
    pageLabel: (n, total) => `${n} / ${total} бет`,
  },
  en: {
    undoTitle: "Undo (Ctrl+Z)",
    redoTitle: "Redo (Ctrl+Y)",
    boldTitle: "Bold (Ctrl+B)",
    italicTitle: "Italic (Ctrl+I)",
    underlineTitle: "Underline (Ctrl+U)",
    strikeTitle: "Strikethrough",
    alignLeft: "Align left",
    alignCenter: "Align center",
    alignRight: "Align right",
    alignJustify: "Justify",
    fontLabel: "Font",
    sizeLabel: "Size",
    spacingLabel: "Spacing",
    addSection: "Section",
    addParagraph: "Paragraph",
    addBullet: "Bullets",
    addNumbered: "Numbered",
    addTable: "Table",
    addDivider: "Divider",
    findBtn: "Find",
    findPlaceholder: "Find text...",
    replacePlaceholder: "Replace with...",
    replaceAllBtn: "Replace All",
    replacedMsg: (c) => `Replaced ${c} occurrence(s)`,
    exportWordBtn: "Word (.docx)",
    importWordBtn: "Open .docx",
    addRow: "+ Row",
    addCol: "+ Column",
    moveUp: "Move up",
    moveDown: "Move down",
    deleteBlock: "Delete block",
    deleteRow: "Delete row",
    newSectionText: "New Document Section",
    newParagraphText: "Enter paragraph text...",
    newBulletText: "New bullet requirement...",
    newNumberedText: "New numbered item...",
    tableCol1: "Parameter",
    tableCol2: "Standard Reference",
    tableCol3: "Requirement / Tolerance",
    sigHeading: "Approval & Project Signatories",
    sigCaption: "signature",
    fioPlaceholder: "Full Name",
    posPlaceholder: "Position",
    orgPlaceholder: "Organization",
    datePlaceholder: "Date",
    toolbarHint:
      "Word A4 Mode: click any text on paper to edit • Ctrl+Z undo • .docx export & import",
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
  const withPlaceholders = md
    .replace(/<u>([^<]+)<\/u>/g, "%%U_OPEN%%$1%%U_CLOSE%%");
  const escaped = escapeHtml(withPlaceholders);
  return escaped
    .replace(/%%U_OPEN%%(.*?)%%U_CLOSE%%/g, "<u>$1</u>")
    .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*\n]+)\*/g, "<em>$1</em>")
    .replace(/~~([^~\n]+)~~/g, "<s>$1</s>");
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

  const wrap = (open: string, close: string) => {
    const trimmed = inner.trim();
    if (!trimmed) return inner;
    const leading = inner.match(/^\s*/)?.[0] ?? "";
    const trailing = inner.match(/\s*$/)?.[0] ?? "";
    return `${leading}${open}${trimmed}${close}${trailing}`;
  };

  if (tag === "STRONG" || tag === "B") return wrap("**", "**");
  if (tag === "EM" || tag === "I") return wrap("*", "*");
  if (tag === "U") return wrap("<u>", "</u>");
  if (tag === "S" || tag === "STRIKE" || tag === "DEL") return wrap("~~", "~~");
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
  style?: React.CSSProperties;
  placeholder?: string;
  onFocus?: () => void;
  onChange: (nextMd: string) => void;
  onBlurCommit?: () => void;
}

function RichInlineEditable({
  value,
  className = "",
  style,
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
      style={style}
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
  typography: A4TypographySettings;
  onTypographyChange: (next: A4TypographySettings) => void;
  previewZoom: number;
  onZoomChange: (nextZoom: number) => void;
  onContentChange: (nextContent: string) => void;
  onSignatoryChange: (id: string, patch: Partial<StudioSignatoryRow>) => void;
  onExportWord: () => void;
  onImportWord: (file: File) => void;
  exportingWord?: boolean;
  onPageCountChange?: (count: number) => void;
}

export function EditableA4Document({
  content,
  signatories,
  language,
  typography,
  onTypographyChange,
  previewZoom,
  onZoomChange,
  onContentChange,
  onSignatoryChange,
  onExportWord,
  onImportWord,
  exportingWord = false,
  onPageCountChange,
}: EditableA4DocumentProps) {
  const tr = EDITOR_COPY[language];
  const fontMeta = getA4FontMeta(typography.fontFamily);
  const measureRef = useRef<HTMLDivElement>(null);
  const rulerRef = useRef<HTMLDivElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const [selectedContentIdx, setSelectedContentIdx] = useState<number | null>(
    null
  );
  const [layoutVersion, setLayoutVersion] = useState(0);

  // Word-style multi-step Undo / Redo stack
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);
  const snapshotBeforeFocusRef = useRef<string | null>(null);

  // Find & Replace bar
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState("");
  const [replaceValue, setReplaceValue] = useState("");
  const [replaceNotice, setReplaceNotice] = useState<string | null>(null);

  const pushUndoSnapshot = useCallback((snapshot: string) => {
    setUndoStack((prev) => {
      if (prev[prev.length - 1] === snapshot) return prev;
      return [...prev.slice(-39), snapshot];
    });
    setRedoStack([]);
  }, []);

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev.slice(-39), content]);
    onContentChange(previous);
    setLayoutVersion((v) => v + 1);
  }, [content, onContentChange, undoStack]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev.slice(-39), content]);
    onContentChange(next);
    setLayoutVersion((v) => v + 1);
  }, [content, onContentChange, redoStack]);

  // Global Word keyboard shortcuts (Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z, Ctrl+F)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const key = e.key.toLowerCase();

      if (key === "z" && !e.shiftKey) {
        const activeTag = document.activeElement?.tagName.toLowerCase();
        if (activeTag !== "input" && activeTag !== "textarea") {
          if (undoStack.length > 0) {
            e.preventDefault();
            handleUndo();
          }
        }
      } else if (key === "y" || (key === "z" && e.shiftKey)) {
        const activeTag = document.activeElement?.tagName.toLowerCase();
        if (activeTag !== "input" && activeTag !== "textarea") {
          if (redoStack.length > 0) {
            e.preventDefault();
            handleRedo();
          }
        }
      } else if (key === "f") {
        e.preventDefault();
        setFindOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleRedo, handleUndo, redoStack.length, undoStack.length]);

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

  const [pageRanges, setPageRanges] = useState<Array<[number, number]>>(() =>
    pageItems.length > 0 ? [[0, pageItems.length]] : []
  );

  const itemCountKey = `${contentBlocks.length}-${signatories.length}-${layoutVersion}-${typography.fontFamily}-${typography.fontSizePt}-${typography.lineHeight}`;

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemCountKey, language]);

  const commitBlocks = useCallback(
    (
      nextBlocks: EditableBlock[],
      options?: { repaginate?: boolean; recordUndo?: boolean }
    ) => {
      if (options?.recordUndo) {
        pushUndoSnapshot(content);
      }
      onContentChange(serializeBlocksToMarkdown(nextBlocks));
      if (options?.repaginate) {
        setLayoutVersion((v) => v + 1);
      }
    },
    [content, onContentChange, pushUndoSnapshot]
  );

  const updateBlock = useCallback(
    (idx: number, updater: (b: EditableBlock) => EditableBlock) => {
      const next = contentBlocks.map((b, i) => (i === idx ? updater(b) : b));
      commitBlocks(next, { repaginate: false, recordUndo: false });
    },
    [commitBlocks, contentBlocks]
  );

  const handleBlockFocus = (idx: number) => {
    setSelectedContentIdx(idx);
    snapshotBeforeFocusRef.current = content;
  };

  const handleBlockBlurCommit = () => {
    if (
      snapshotBeforeFocusRef.current !== null &&
      snapshotBeforeFocusRef.current !== content
    ) {
      pushUndoSnapshot(snapshotBeforeFocusRef.current);
    }
    snapshotBeforeFocusRef.current = null;
    setLayoutVersion((v) => v + 1);
  };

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
    commitBlocks(next, { repaginate: true, recordUndo: true });
  };

  const moveBlock = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= contentBlocks.length) return;
    const next = [...contentBlocks];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setSelectedContentIdx(target);
    commitBlocks(next, { repaginate: true, recordUndo: true });
  };

  const deleteBlock = (idx: number) => {
    const next = contentBlocks.filter((_, i) => i !== idx);
    setSelectedContentIdx(null);
    commitBlocks(next, { repaginate: true, recordUndo: true });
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
    commitBlocks(next, { repaginate: true, recordUndo: true });
  };

  const addTableColumn = (idx: number) => {
    const blk = contentBlocks[idx];
    if (!blk || blk.kind !== "table") return;
    const next = contentBlocks.map((b, i) =>
      i === idx && b.kind === "table"
        ? {
            ...b,
            headers: [...b.headers, tr.tableCol3],
            rows: b.rows.map((r) => [...r, "—"]),
          }
        : b
    );
    commitBlocks(next, { repaginate: true, recordUndo: true });
  };

  const deleteTableRow = (idx: number, rowIdx: number) => {
    const blk = contentBlocks[idx];
    if (!blk || blk.kind !== "table" || blk.rows.length <= 1) return;
    const next = contentBlocks.map((b, i) =>
      i === idx && b.kind === "table"
        ? { ...b, rows: b.rows.filter((_, r) => r !== rowIdx) }
        : b
    );
    commitBlocks(next, { repaginate: true, recordUndo: true });
  };

  const applyFormatCommand = (
    cmd: "bold" | "italic" | "underline" | "strikeThrough"
  ) => {
    document.execCommand(cmd);
  };

  const handleReplaceAll = () => {
    const query = findQuery.trim();
    if (!query) return;
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const rx = new RegExp(escaped, "gi");
    const matches = content.match(rx);
    if (!matches || matches.length === 0) {
      setReplaceNotice(tr.replacedMsg(0));
      return;
    }
    pushUndoSnapshot(content);
    const updated = content.replace(rx, replaceValue);
    onContentChange(updated);
    setLayoutVersion((v) => v + 1);
    setReplaceNotice(tr.replacedMsg(matches.length));
  };

  const resolvedPages = useMemo(() => {
    if (pageRanges.length === 0) {
      return pageItems.length > 0 ? [pageItems] : [];
    }
    return pageRanges
      .map(([start, end]) =>
        pageItems.slice(start, Math.min(end, pageItems.length))
      )
      .filter((p) => p.length > 0);
  }, [pageItems, pageRanges]);

  const totalPages = resolvedPages.length;
  const h1SizePt = typography.fontSizePt + 2;
  const h2SizePt = typography.fontSizePt + 0.5;
  const tableSizePt = Math.max(9, typography.fontSizePt - 2);

  return (
    <div className="bg-graphite-200/75 rounded-xl border border-graphite-300 overflow-hidden">
      {/* Hidden Word (.docx) File Picker */}
      <input
        ref={importInputRef}
        type="file"
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            pushUndoSnapshot(content);
            onImportWord(file);
            e.target.value = "";
          }
        }}
      />

      {/* ROW 1: Microsoft Word Ribbon — Undo/Redo, Font, Size, Spacing, Formatting, Alignment */}
      <div className="px-3 py-2 bg-navy-950 text-white flex flex-wrap items-center justify-between gap-2 text-[11px] border-b border-white/10">
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Undo / Redo */}
          <div className="inline-flex items-center gap-0.5 bg-white/10 rounded-md p-0.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              title={tr.undoTitle}
              className="p-1 rounded hover:bg-white/20 disabled:opacity-35 transition-colors"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              title={tr.redoTitle}
              className="p-1 rounded hover:bg-white/20 disabled:opacity-35 transition-colors"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Font Family */}
          <select
            aria-label={tr.fontLabel}
            title={tr.fontLabel}
            value={typography.fontFamily}
            onChange={(e) =>
              onTypographyChange({
                ...typography,
                fontFamily: e.target.value as A4FontFamilyId,
              })
            }
            className="px-2 py-1 rounded-md bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] text-white focus:outline-none cursor-pointer"
          >
            {A4_FONT_OPTIONS.map((f) => (
              <option key={f.id} value={f.id} className="text-navy-950 bg-white">
                {f.label}
              </option>
            ))}
          </select>

          {/* Font Size */}
          <select
            aria-label={tr.sizeLabel}
            title={tr.sizeLabel}
            value={typography.fontSizePt}
            onChange={(e) =>
              onTypographyChange({
                ...typography,
                fontSizePt: Number(e.target.value),
              })
            }
            className="px-1.5 py-1 rounded-md bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-mono text-white focus:outline-none cursor-pointer"
          >
            {A4_FONT_SIZES.map((sz) => (
              <option key={sz} value={sz} className="text-navy-950 bg-white">
                {sz} pt
              </option>
            ))}
          </select>

          {/* Line Height */}
          <select
            aria-label={tr.spacingLabel}
            title={tr.spacingLabel}
            value={typography.lineHeight}
            onChange={(e) =>
              onTypographyChange({
                ...typography,
                lineHeight: Number(e.target.value),
              })
            }
            className="px-1.5 py-1 rounded-md bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-mono text-white focus:outline-none cursor-pointer"
          >
            {A4_LINE_HEIGHTS.map((lh) => (
              <option key={lh} value={lh} className="text-navy-950 bg-white">
                ↕ {lh}
              </option>
            ))}
          </select>

          {/* B / I / U / S */}
          <div className="inline-flex items-center gap-0.5 bg-white/10 rounded-md p-0.5">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyFormatCommand("bold")}
              title={tr.boldTitle}
              className="p-1 rounded hover:bg-white/20 transition-colors"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyFormatCommand("italic")}
              title={tr.italicTitle}
              className="p-1 rounded hover:bg-white/20 transition-colors"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyFormatCommand("underline")}
              title={tr.underlineTitle}
              className="p-1 rounded hover:bg-white/20 transition-colors"
            >
              <Underline className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyFormatCommand("strikeThrough")}
              title={tr.strikeTitle}
              className="p-1 rounded hover:bg-white/20 transition-colors"
            >
              <Strikethrough className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Alignment */}
          <div className="inline-flex items-center gap-0.5 bg-white/10 rounded-md p-0.5">
            {(
              [
                { id: "left", icon: AlignLeft, title: tr.alignLeft },
                { id: "center", icon: AlignCenter, title: tr.alignCenter },
                { id: "right", icon: AlignRight, title: tr.alignRight },
                { id: "justify", icon: AlignJustify, title: tr.alignJustify },
              ] as Array<{
                id: A4TextAlign;
                icon: React.ComponentType<{ className?: string }>;
                title: string;
              }>
            ).map((opt) => {
              const Icon = opt.icon;
              const active = typography.textAlign === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onTypographyChange({ ...typography, textAlign: opt.id })
                  }
                  title={opt.title}
                  className={`p-1 rounded transition-colors ${
                    active ? "bg-sky-500 text-white" : "hover:bg-white/20"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Zoom */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              onZoomChange(
                Math.max(0.55, Number((previewZoom - 0.1).toFixed(2)))
              )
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
              onZoomChange(
                Math.min(1.0, Number((previewZoom + 0.1).toFixed(2)))
              )
            }
            className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 font-mono"
          >
            +
          </button>
        </div>
      </div>

      {/* ROW 2: Insert Blocks + Find/Replace + Microsoft Word (.docx) Export & Import */}
      <div className="px-3 py-1.5 bg-navy-900 text-white flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() =>
              insertBlock({
                id: `eb-${Date.now()}`,
                kind: "h2",
                text: tr.newSectionText,
              })
            }
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/10 hover:bg-white/20 font-medium transition-colors"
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
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/10 hover:bg-white/20 font-medium transition-colors"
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
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/10 hover:bg-white/20 font-medium transition-colors"
          >
            <List className="w-3.5 h-3.5 text-sky-300" />
            <span>{tr.addBullet}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              insertBlock({
                id: `eb-${Date.now()}`,
                kind: "numbered",
                num: "1.",
                text: tr.newNumberedText,
              })
            }
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/10 hover:bg-white/20 font-medium transition-colors"
          >
            <ListOrdered className="w-3.5 h-3.5 text-sky-300" />
            <span>{tr.addNumbered}</span>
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
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/10 hover:bg-white/20 font-medium transition-colors"
          >
            <Table2 className="w-3.5 h-3.5 text-sky-300" />
            <span>{tr.addTable}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              insertBlock({
                id: `eb-${Date.now()}`,
                kind: "hr",
              })
            }
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/10 hover:bg-white/20 font-medium transition-colors"
          >
            <Minus className="w-3.5 h-3.5 text-sky-300" />
            <span>{tr.addDivider}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setFindOpen((prev) => !prev);
              setReplaceNotice(null);
            }}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded font-medium transition-colors ${
              findOpen
                ? "bg-sky-500 text-white"
                : "bg-white/10 hover:bg-white/20"
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>{tr.findBtn}</span>
          </button>
        </div>

        {/* Native Microsoft Word (.docx) Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-sky-100 font-semibold transition-colors"
          >
            <FileUp className="w-3.5 h-3.5 text-sky-300" />
            <span>{tr.importWordBtn}</span>
          </button>
          <button
            type="button"
            disabled={exportingWord}
            onClick={onExportWord}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#2B579A] hover:bg-[#1E447E] text-white font-semibold shadow-sm transition-colors disabled:opacity-50"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>{tr.exportWordBtn}</span>
          </button>
        </div>
      </div>

      {/* Find & Replace Drawer */}
      {findOpen && (
        <div className="px-3.5 py-2 bg-white border-b border-graphite-200 flex flex-wrap items-center gap-2 text-xs">
          <input
            type="text"
            value={findQuery}
            onChange={(e) => setFindQuery(e.target.value)}
            placeholder={tr.findPlaceholder}
            className="px-2.5 py-1 rounded-md border border-graphite-300 text-xs w-44 focus:outline-none focus:ring-1 focus:ring-navy-700"
          />
          <input
            type="text"
            value={replaceValue}
            onChange={(e) => setReplaceValue(e.target.value)}
            placeholder={tr.replacePlaceholder}
            className="px-2.5 py-1 rounded-md border border-graphite-300 text-xs w-44 focus:outline-none focus:ring-1 focus:ring-navy-700"
          />
          <button
            type="button"
            onClick={handleReplaceAll}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800"
          >
            <Replace className="w-3.5 h-3.5" />
            <span>{tr.replaceAllBtn}</span>
          </button>
          {replaceNotice && (
            <span className="text-[11px] font-semibold text-emerald-700">
              {replaceNotice}
            </span>
          )}
          <button
            type="button"
            onClick={() => setFindOpen(false)}
            className="ml-auto p-1 rounded text-graphite-400 hover:text-graphite-700"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Subtle status hint bar */}
      <div className="px-4 py-1.5 bg-sky-50 border-b border-sky-200 text-[11px] text-sky-900 flex flex-wrap items-center justify-between gap-2">
        <span>{tr.toolbarHint}</span>
        <span className="font-semibold text-sky-800">
          {fontMeta.wordFontName} • {typography.fontSizePt}pt • ↕{" "}
          {typography.lineHeight}
        </span>
      </div>

      {/* Hidden exact-width measurement container */}
      <div
        aria-hidden="true"
        className="fixed -left-[99999px] top-0 pointer-events-none opacity-0"
      >
        <div ref={rulerRef} style={{ height: "100mm", width: "1mm" }} />
        <div
          ref={measureRef}
          style={{
            width: "170mm",
            fontFamily: fontMeta.cssFamily,
            color: "#000000",
          }}
        >
          {pageItems.map((item, idx) => {
            if (item.kind === "sig_heading") {
              return (
                <div key={`m-sh-${idx}`} className="pt-3.5 pb-2">
                  <h2
                    className="font-bold leading-[1.35]"
                    style={{ fontSize: `${h2SizePt}pt` }}
                  >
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
                  className="font-bold text-center uppercase pb-3 leading-[1.3]"
                  style={{ fontSize: `${h1SizePt}pt` }}
                >
                  {b.text}
                </div>
              );
            }
            if (b.kind === "h2") {
              return (
                <div key={`m-${idx}`} className="pt-3.5 pb-2">
                  <div
                    className="font-bold leading-[1.35]"
                    style={{ fontSize: `${h2SizePt}pt` }}
                  >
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
                  <table
                    className="w-full border-collapse leading-[1.35]"
                    style={{ fontSize: `${tableSizePt}pt` }}
                  >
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
                className="pb-2"
                style={{
                  fontSize: `${typography.fontSizePt}pt`,
                  lineHeight: typography.lineHeight,
                }}
              >
                {b.text}
              </div>
            );
          })}
        </div>
      </div>

      {/* Scrollable Editable A4 Sheets */}
      <div className="p-4 sm:p-6 overflow-auto max-h-[calc(100vh-250px)]">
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
                fontFamily: fontMeta.cssFamily,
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
                        <h2
                          className="font-bold leading-[1.35] text-black"
                          style={{ fontSize: `${h2SizePt}pt` }}
                        >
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
                          onFocus={() => handleBlockFocus(contentIdx)}
                          onChange={(nextText) =>
                            updateBlock(contentIdx, (b) =>
                              b.kind === "h1" ? { ...b, text: nextText } : b
                            )
                          }
                          onBlurCommit={handleBlockBlurCommit}
                          style={{ fontSize: `${h1SizePt}pt` }}
                          className="font-bold text-center uppercase tracking-wide leading-[1.3] pb-3"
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
                          onFocus={() => handleBlockFocus(contentIdx)}
                          onChange={(nextText) =>
                            updateBlock(contentIdx, (b) =>
                              b.kind === "h2" ? { ...b, text: nextText } : b
                            )
                          }
                          onBlurCommit={handleBlockBlurCommit}
                          style={{ fontSize: `${h2SizePt}pt` }}
                          className="font-bold leading-[1.35] text-black"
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
                        className="group relative flex items-start gap-2.5 pl-3 pb-1.5"
                        style={{
                          fontSize: `${typography.fontSizePt}pt`,
                          lineHeight: typography.lineHeight,
                        }}
                      >
                        {BlockActionPills}
                        <span className="shrink-0 select-none font-bold">•</span>
                        <RichInlineEditable
                          value={block.text}
                          onFocus={() => handleBlockFocus(contentIdx)}
                          onChange={(nextText) =>
                            updateBlock(contentIdx, (b) =>
                              b.kind === "bullet" ? { ...b, text: nextText } : b
                            )
                          }
                          onBlurCommit={handleBlockBlurCommit}
                          style={{ textAlign: typography.textAlign }}
                          className="flex-1"
                        />
                      </div>
                    );
                  }

                  if (block.kind === "numbered") {
                    return (
                      <div
                        key={block.id}
                        className="group relative flex items-start gap-2 pl-2 pb-1.5"
                        style={{
                          fontSize: `${typography.fontSizePt}pt`,
                          lineHeight: typography.lineHeight,
                        }}
                      >
                        {BlockActionPills}
                        <span className="shrink-0 font-bold">{block.num}</span>
                        <RichInlineEditable
                          value={block.text}
                          onFocus={() => handleBlockFocus(contentIdx)}
                          onChange={(nextText) =>
                            updateBlock(contentIdx, (b) =>
                              b.kind === "numbered"
                                ? { ...b, text: nextText }
                                : b
                            )
                          }
                          onBlurCommit={handleBlockBlurCommit}
                          style={{ textAlign: typography.textAlign }}
                          className="flex-1"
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
                          onFocus={() => handleBlockFocus(contentIdx)}
                          onChange={(nextText) =>
                            updateBlock(contentIdx, (b) =>
                              b.kind === "paragraph"
                                ? { ...b, text: nextText }
                                : b
                            )
                          }
                          onBlurCommit={handleBlockBlurCommit}
                          style={{
                            fontSize: `${typography.fontSizePt}pt`,
                            lineHeight: typography.lineHeight,
                            textAlign: typography.textAlign,
                          }}
                        />
                      </div>
                    );
                  }

                  // Editable GOST Table
                  return (
                    <div key={block.id} className="group relative py-2">
                      {BlockActionPills}
                      <table
                        className="w-full border-collapse border border-black/50 leading-[1.35]"
                        style={{ fontSize: `${tableSizePt}pt` }}
                      >
                        <thead>
                          <tr className="bg-slate-100">
                            {block.headers.map((cell, cIdx) => (
                              <th
                                key={cIdx}
                                className="border border-black/50 px-2 py-1.5 text-left font-bold align-top"
                              >
                                <RichInlineEditable
                                  value={cell}
                                  onFocus={() => handleBlockFocus(contentIdx)}
                                  onChange={(nextText) =>
                                    updateBlock(contentIdx, (b) => {
                                      if (b.kind !== "table") return b;
                                      const nextHeaders = [...b.headers];
                                      nextHeaders[cIdx] = nextText;
                                      return { ...b, headers: nextHeaders };
                                    })
                                  }
                                  onBlurCommit={handleBlockBlurCommit}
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
                                    onFocus={() => handleBlockFocus(contentIdx)}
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
                                    onBlurCommit={handleBlockBlurCommit}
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
                style={{ fontFamily: fontMeta.cssFamily }}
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
