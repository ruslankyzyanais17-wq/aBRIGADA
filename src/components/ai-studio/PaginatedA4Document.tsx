"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AppLanguage } from "@/types/document";
import {
  A4TypographySettings,
  DEFAULT_A4_TYPOGRAPHY,
  getA4FontMeta,
} from "@/lib/a4Typography";

export interface StudioSignatoryRow {
  id: string;
  approvalLabel: string;
  position: string;
  organization: string;
  fullName: string;
  date: string;
}

type DocBlock =
  | { id: string; kind: "h1"; text: string }
  | { id: string; kind: "h2"; text: string }
  | { id: string; kind: "hr" }
  | { id: string; kind: "bullet"; text: string }
  | { id: string; kind: "numbered"; num: string; text: string }
  | { id: string; kind: "paragraph"; text: string }
  | { id: string; kind: "table"; headers: string[]; rows: string[][] }
  | { id: string; kind: "signatory_row"; row: StudioSignatoryRow };

function parseMarkdownToBlocks(
  content: string,
  signatories: StudioSignatoryRow[],
  language: AppLanguage
): DocBlock[] {
  const lines = content.split("\n");
  const blocks: DocBlock[] = [];
  let i = 0;
  let seq = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Skip old placeholder bullet signature lines if structured signatories are provided
    if (
      signatories.length > 0 &&
      trimmed.startsWith("- ") &&
      trimmed.includes("_______")
    ) {
      i += 1;
      continue;
    }

    // Markdown table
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
        rows.push(
          lines[i]
            .trim()
            .split("|")
            .map((c) => c.trim())
            .filter(Boolean)
        );
        i += 1;
      }
      blocks.push({ id: `b-${seq++}`, kind: "table", headers, rows });
      continue;
    }

    if (trimmed.startsWith("# ")) {
      blocks.push({
        id: `b-${seq++}`,
        kind: "h1",
        text: trimmed.slice(2).trim(),
      });
    } else if (trimmed.startsWith("## ")) {
      blocks.push({
        id: `b-${seq++}`,
        kind: "h2",
        text: trimmed.slice(3).trim(),
      });
    } else if (trimmed === "---") {
      blocks.push({ id: `b-${seq++}`, kind: "hr" });
    } else if (trimmed.startsWith("- ")) {
      blocks.push({
        id: `b-${seq++}`,
        kind: "bullet",
        text: trimmed.slice(2).trim(),
      });
    } else {
      const numMatch = trimmed.match(/^(\d+\.)\s+(.*)$/);
      if (numMatch) {
        blocks.push({
          id: `b-${seq++}`,
          kind: "numbered",
          num: numMatch[1],
          text: numMatch[2].trim(),
        });
      } else {
        blocks.push({ id: `b-${seq++}`, kind: "paragraph", text: trimmed });
      }
    }

    i += 1;
  }

  // Append structured official signatory rows cleanly at the end of the document
  if (signatories.length > 0) {
    const hasSignatureHeading = blocks.some(
      (b) =>
        b.kind === "h2" &&
        /(подпис|қолдар|signature|approval)/i.test(b.text)
    );

    if (!hasSignatureHeading) {
      const sigHeading =
        language === "kz"
          ? "Келісу және жауапты тұлғалардың қолдары"
          : language === "en"
          ? "Approval & Project Signatories"
          : "Согласование и подписи руководителей проекта";
      blocks.push({ id: `b-${seq++}`, kind: "h2", text: sigHeading });
    }

    for (const row of signatories) {
      blocks.push({ id: `sig-${row.id}-${seq++}`, kind: "signatory_row", row });
    }
  }

  return blocks;
}

function renderInlineFormatted(text: string): React.ReactNode {
  const parts = text.split(
    /(\*\*[^*]+\*\*|\*[^*]+\*|<u>[^<]+<\/u>|~~[^~]+~~)/g
  );
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith("<u>") && part.endsWith("</u>")) {
      return (
        <u key={idx} className="underline">
          {part.slice(3, -4)}
        </u>
      );
    }
    if (part.startsWith("~~") && part.endsWith("~~")) {
      return (
        <s key={idx} className="line-through">
          {part.slice(2, -2)}
        </s>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderBlock(
  block: DocBlock,
  isFirstOnPage: boolean,
  language: AppLanguage,
  typography: A4TypographySettings
): React.ReactNode {
  const bodyStyle: React.CSSProperties = {
    fontSize: `${typography.fontSizePt}pt`,
    lineHeight: typography.lineHeight,
    textAlign: typography.textAlign,
  };
  const h1SizePt = typography.fontSizePt + 2;
  const h2SizePt = typography.fontSizePt + 0.5;
  const tableSizePt = Math.max(9, typography.fontSizePt - 2);

  switch (block.kind) {
    case "h1":
      return (
        <h1
          className="font-bold text-center uppercase tracking-wide leading-[1.3] pb-3"
          style={{ fontSize: `${h1SizePt}pt` }}
        >
          {block.text}
        </h1>
      );
    case "h2":
      return (
        <div className={`${isFirstOnPage ? "pt-0" : "pt-3.5"} pb-2`}>
          <h2
            className="font-bold leading-[1.35] text-black"
            style={{ fontSize: `${h2SizePt}pt` }}
          >
            {block.text}
          </h2>
          <div className="h-[1px] bg-black/25 mt-1.5" />
        </div>
      );
    case "hr":
      return (
        <div className="py-2">
          <div className="h-[1px] bg-black/30" />
        </div>
      );
    case "bullet":
      return (
        <div
          className="flex items-start gap-2.5 pl-3 pb-1.5"
          style={{
            fontSize: `${typography.fontSizePt}pt`,
            lineHeight: typography.lineHeight,
          }}
        >
          <span className="shrink-0 select-none font-bold">•</span>
          <span className="flex-1" style={{ textAlign: typography.textAlign }}>
            {renderInlineFormatted(block.text)}
          </span>
        </div>
      );
    case "numbered":
      return (
        <div
          className="flex items-start gap-2 pl-2 pb-1.5"
          style={{
            fontSize: `${typography.fontSizePt}pt`,
            lineHeight: typography.lineHeight,
          }}
        >
          <span className="shrink-0 font-bold">{block.num}</span>
          <span className="flex-1" style={{ textAlign: typography.textAlign }}>
            {renderInlineFormatted(block.text)}
          </span>
        </div>
      );
    case "paragraph":
      return (
        <p className="pb-2.5" style={bodyStyle}>
          {renderInlineFormatted(block.text)}
        </p>
      );
    case "table":
      return (
        <div className="py-2">
          <table
            className="w-full border-collapse border border-black/50 leading-[1.35]"
            style={{ fontSize: `${tableSizePt}pt` }}
          >
            <thead>
              <tr className="bg-slate-100">
                {block.headers.map((cell, idx) => (
                  <th
                    key={idx}
                    className="border border-black/50 px-2 py-1.5 text-left font-bold align-top"
                  >
                    {renderInlineFormatted(cell)}
                  </th>
                ))}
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
                      {renderInlineFormatted(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "signatory_row": {
      const r = block.row;
      const sigCaption =
        language === "kz"
          ? "қолы"
          : language === "en"
          ? "signature"
          : "подпись";
      const fioFallback =
        language === "kz"
          ? "Аты-жөні"
          : language === "en"
          ? "Full Name"
          : "Ф.И.О.";
      return (
        <div className="py-2.5 border-b border-black/20 last:border-b-0">
          <div className="grid grid-cols-[1.35fr_0.8fr_1fr] items-end gap-3 text-[10.5pt] leading-[1.3]">
            <div>
              {r.approvalLabel && (
                <div className="text-[9.5pt] font-bold uppercase tracking-wide text-black">
                  {r.approvalLabel}
                </div>
              )}
              <div className="font-semibold text-black mt-0.5">
                {r.position || "______________________"}
              </div>
              {r.organization && (
                <div className="text-[9.5pt] text-slate-700 mt-0.5">
                  {r.organization}
                </div>
              )}
            </div>

            <div className="text-center pb-0.5">
              <div className="border-b border-black/70 h-7" />
              <div className="text-[8pt] text-slate-500 mt-0.5">
                ({sigCaption})
              </div>
            </div>

            <div className="text-right pb-0.5">
              <div className="font-semibold text-black border-b border-black/40 pb-0.5">
                {r.fullName || fioFallback}
              </div>
              <div className="text-[8.5pt] text-slate-600 mt-0.5">
                {r.date || "«___» __________ 20__ г."}
              </div>
            </div>
          </div>
        </div>
      );
    }
  }
}

interface PaginatedA4DocumentProps {
  content: string;
  signatories?: StudioSignatoryRow[];
  language: AppLanguage;
  typography?: A4TypographySettings;
  containerRef: React.RefObject<HTMLDivElement>;
  onPageCountChange?: (count: number) => void;
}

export function PaginatedA4Document({
  content,
  signatories = [],
  language,
  typography = DEFAULT_A4_TYPOGRAPHY,
  containerRef,
  onPageCountChange,
}: PaginatedA4DocumentProps) {
  const fontMeta = getA4FontMeta(typography.fontFamily);
  const blocks = useMemo(
    () => parseMarkdownToBlocks(content, signatories, language),
    [content, signatories, language]
  );
  const measureRef = useRef<HTMLDivElement>(null);
  const rulerRef = useRef<HTMLDivElement>(null);

  const [pages, setPages] = useState<DocBlock[][]>(() =>
    blocks.length > 0 ? [blocks] : []
  );

  useEffect(() => {
    const measureEl = measureRef.current;
    const rulerEl = rulerRef.current;
    if (!measureEl || !rulerEl || blocks.length === 0) {
      setPages([]);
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

    const computedPages: DocBlock[][] = [];
    let currentPage: DocBlock[] = [];
    let currentHeight = 0;

    for (let idx = 0; idx < blocks.length; idx += 1) {
      const block = blocks[idx];
      const h = heights[idx] ?? 24;
      const nextHeight = idx + 1 < blocks.length ? heights[idx + 1] ?? 0 : 0;

      const needsKeepWithNext =
        block.kind === "h2" &&
        currentPage.length > 0 &&
        currentHeight + h + Math.min(nextHeight, 120) > maxPageContentPx;

      const overflowsPage =
        currentPage.length > 0 && currentHeight + h > maxPageContentPx;

      if (needsKeepWithNext || overflowsPage) {
        computedPages.push(currentPage);
        currentPage = [block];
        currentHeight = h;
      } else {
        currentPage.push(block);
        currentHeight += h;
      }
    }

    if (currentPage.length > 0) {
      computedPages.push(currentPage);
    }

    setPages(computedPages);
    onPageCountChange?.(computedPages.length);
  }, [
    blocks,
    onPageCountChange,
    typography.fontFamily,
    typography.fontSizePt,
    typography.lineHeight,
  ]);

  const formatFooter = (pageNum: number, total: number) => {
    if (language === "kz") return `${pageNum} / ${total} бет`;
    if (language === "en") return `Page ${pageNum} of ${total}`;
    return `Страница ${pageNum} из ${total}`;
  };

  return (
    <div className="relative">
      {/* Hidden exact-width (170mm) measurement canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-[9999px] top-0 opacity-0"
      >
        <div ref={rulerRef} style={{ height: "100mm", width: "1px" }} />
        <div
          ref={measureRef}
          className="text-black"
          style={{ width: "170mm", fontFamily: fontMeta.cssFamily }}
        >
          {blocks.map((block) => (
            <div key={`m-${block.id}`}>
              {renderBlock(block, false, language, typography)}
            </div>
          ))}
        </div>
      </div>

      {/* Rendered Discrete A4 Sheets */}
      <div ref={containerRef} className="space-y-6">
        {pages.map((pageBlocks, pageIdx) => (
          <div
            key={`page-${pageIdx}`}
            data-a4-page="true"
            className="a4-sheet relative bg-white text-black mx-auto shadow-a4 border border-graphite-200 overflow-hidden box-border print:shadow-none print:border-0 print:break-after-page"
            style={{
              width: "210mm",
              height: "297mm",
              paddingTop: "20mm",
              paddingRight: "15mm",
              paddingBottom: "22mm",
              paddingLeft: "25mm",
              fontFamily: fontMeta.cssFamily,
            }}
          >
            <div>
              {pageBlocks.map((block, bIdx) => (
                <React.Fragment key={block.id}>
                  {renderBlock(block, bIdx === 0, language, typography)}
                </React.Fragment>
              ))}
            </div>

            <div
              className="absolute left-0 right-0 text-center text-[9.5pt] text-slate-500"
              style={{ bottom: "9mm", fontFamily: fontMeta.cssFamily }}
            >
              {formatFooter(pageIdx + 1, pages.length)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
