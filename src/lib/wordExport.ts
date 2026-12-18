"use client";

import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  WidthType,
} from "docx";
import { AppLanguage } from "@/types/document";
import {
  A4TextAlign,
  A4TypographySettings,
  DEFAULT_A4_TYPOGRAPHY,
  getA4FontMeta,
} from "./a4Typography";
import { StudioSignatoryRow } from "@/components/ai-studio/PaginatedA4Document";

// 1 mm = 56.6929 twips
const MM_TO_TWIPS = 56.7;

function mapAlignment(
  align: A4TextAlign
): (typeof AlignmentType)[keyof typeof AlignmentType] {
  switch (align) {
    case "left":
      return AlignmentType.LEFT;
    case "center":
      return AlignmentType.CENTER;
    case "right":
      return AlignmentType.RIGHT;
    default:
      return AlignmentType.JUSTIFIED;
  }
}

function buildInlineTextRuns(
  text: string,
  fontName: string,
  sizeHalfPt: number,
  forceBold = false
): TextRun[] {
  const tokenRegex =
    /(\*\*[^*]+\*\*|\*[^*]+\*|<u>[^<]+<\/u>|~~[^~]+~~)/g;
  const parts = text.split(tokenRegex).filter((p) => p.length > 0);
  if (parts.length === 0) {
    return [
      new TextRun({
        text: "",
        font: fontName,
        size: sizeHalfPt,
        bold: forceBold,
      }),
    ];
  }

  return parts.map((part) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return new TextRun({
        text: part.slice(2, -2),
        font: fontName,
        size: sizeHalfPt,
        bold: true,
      });
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return new TextRun({
        text: part.slice(1, -1),
        font: fontName,
        size: sizeHalfPt,
        bold: forceBold,
        italics: true,
      });
    }
    if (part.startsWith("<u>") && part.endsWith("</u>")) {
      return new TextRun({
        text: part.slice(3, -4),
        font: fontName,
        size: sizeHalfPt,
        bold: forceBold,
        underline: { type: UnderlineType.SINGLE },
      });
    }
    if (part.startsWith("~~") && part.endsWith("~~")) {
      return new TextRun({
        text: part.slice(2, -2),
        font: fontName,
        size: sizeHalfPt,
        bold: forceBold,
        strike: true,
      });
    }
    return new TextRun({
      text: part,
      font: fontName,
      size: sizeHalfPt,
      bold: forceBold,
    });
  });
}

export async function exportMarkdownToWordDocx(options: {
  content: string;
  fileName: string;
  signatories?: StudioSignatoryRow[];
  language?: AppLanguage;
  typography?: A4TypographySettings;
}): Promise<void> {
  const {
    content,
    fileName,
    signatories = [],
    language = "ru",
    typography = DEFAULT_A4_TYPOGRAPHY,
  } = options;

  const fontMeta = getA4FontMeta(typography.fontFamily);
  const fontName = fontMeta.wordFontName;
  const bodySizeHalfPt = Math.round(typography.fontSizePt * 2);
  const h1SizeHalfPt = Math.round((typography.fontSizePt + 2) * 2);
  const h2SizeHalfPt = Math.round((typography.fontSizePt + 0.5) * 2);
  const tableSizeHalfPt = Math.max(18, Math.round((typography.fontSizePt - 2) * 2));
  const lineSpacing240 = Math.round(typography.lineHeight * 240);
  const bodyAlign = mapAlignment(typography.textAlign);

  const children: Array<Paragraph | Table> = [];
  const lines = content.split("\n");
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i += 1;
      continue;
    }

    if (
      signatories.length > 0 &&
      trimmed.startsWith("- ") &&
      trimmed.includes("_______")
    ) {
      i += 1;
      continue;
    }

    // Markdown table -> real Word Table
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

      const colCount = Math.max(1, headers.length);
      const colWidthPct = Math.floor(100 / colCount);
      const cellBorders = {
        top: { style: BorderStyle.SINGLE, size: 4, color: "666666" },
        bottom: { style: BorderStyle.SINGLE, size: 4, color: "666666" },
        left: { style: BorderStyle.SINGLE, size: 4, color: "666666" },
        right: { style: BorderStyle.SINGLE, size: 4, color: "666666" },
      };

      const headerRow = new TableRow({
        tableHeader: true,
        children: headers.map(
          (cellText) =>
            new TableCell({
              width: { size: colWidthPct, type: WidthType.PERCENTAGE },
              shading: {
                type: ShadingType.CLEAR,
                fill: "EEF2F6",
                color: "auto",
              },
              borders: cellBorders,
              margins: { top: 80, bottom: 80, left: 110, right: 110 },
              children: [
                new Paragraph({
                  spacing: { line: 276 },
                  children: buildInlineTextRuns(
                    cellText,
                    fontName,
                    tableSizeHalfPt,
                    true
                  ),
                }),
              ],
            })
        ),
      });

      const bodyRows = rows.map(
        (row) =>
          new TableRow({
            children: row.map(
              (cellText) =>
                new TableCell({
                  width: { size: colWidthPct, type: WidthType.PERCENTAGE },
                  borders: cellBorders,
                  margins: { top: 70, bottom: 70, left: 110, right: 110 },
                  children: [
                    new Paragraph({
                      spacing: { line: 276 },
                      children: buildInlineTextRuns(
                        cellText,
                        fontName,
                        tableSizeHalfPt,
                        false
                      ),
                    }),
                  ],
                })
            ),
          })
      );

      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [headerRow, ...bodyRows],
        })
      );
      children.push(new Paragraph({ spacing: { after: 100 } }));
      continue;
    }

    if (trimmed.startsWith("# ")) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 40, after: 180, line: lineSpacing240 },
          children: [
            new TextRun({
              text: trimmed.slice(2).trim().toUpperCase(),
              font: fontName,
              size: h1SizeHalfPt,
              bold: true,
            }),
          ],
        })
      );
    } else if (trimmed.startsWith("## ")) {
      children.push(
        new Paragraph({
          keepNext: true,
          spacing: { before: 220, after: 110, line: lineSpacing240 },
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 6, color: "999999" },
          },
          children: buildInlineTextRuns(
            trimmed.slice(3).trim(),
            fontName,
            h2SizeHalfPt,
            true
          ),
        })
      );
    } else if (trimmed === "---") {
      children.push(
        new Paragraph({
          spacing: { before: 100, after: 100 },
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 6, color: "AAAAAA" },
          },
        })
      );
    } else if (trimmed.startsWith("- ")) {
      children.push(
        new Paragraph({
          alignment: bodyAlign,
          indent: { left: 360, hanging: 180 },
          spacing: { after: 80, line: lineSpacing240 },
          children: [
            new TextRun({
              text: "•  ",
              font: fontName,
              size: bodySizeHalfPt,
              bold: true,
            }),
            ...buildInlineTextRuns(
              trimmed.slice(2).trim(),
              fontName,
              bodySizeHalfPt
            ),
          ],
        })
      );
    } else {
      const numMatch = trimmed.match(/^(\d+\.)\s+(.*)$/);
      if (numMatch) {
        children.push(
          new Paragraph({
            alignment: bodyAlign,
            indent: { left: 360, hanging: 220 },
            spacing: { after: 80, line: lineSpacing240 },
            children: [
              new TextRun({
                text: `${numMatch[1]} `,
                font: fontName,
                size: bodySizeHalfPt,
                bold: true,
              }),
              ...buildInlineTextRuns(
                numMatch[2].trim(),
                fontName,
                bodySizeHalfPt
              ),
            ],
          })
        );
      } else {
        children.push(
          new Paragraph({
            alignment: bodyAlign,
            spacing: { after: 120, line: lineSpacing240 },
            children: buildInlineTextRuns(trimmed, fontName, bodySizeHalfPt),
          })
        );
      }
    }

    i += 1;
  }

  // Append structured official signatories block
  if (signatories.length > 0) {
    const hasSigHeading = lines.some(
      (l) =>
        l.trim().startsWith("## ") &&
        /(подпис|қолдар|signature|approval)/i.test(l)
    );

    if (!hasSigHeading) {
      const sigHeading =
        language === "kz"
          ? "Келісу және жауапты тұлғалардың қолдары"
          : language === "en"
          ? "Approval & Project Signatories"
          : "Согласование и подписи руководителей проекта";

      children.push(
        new Paragraph({
          keepNext: true,
          spacing: { before: 260, after: 120 },
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 6, color: "999999" },
          },
          children: [
            new TextRun({
              text: sigHeading,
              font: fontName,
              size: h2SizeHalfPt,
              bold: true,
            }),
          ],
        })
      );
    }

    const sigCaption =
      language === "kz" ? "(қолы)" : language === "en" ? "(signature)" : "(подпись)";
    const fioFallback =
      language === "kz" ? "Аты-жөні" : language === "en" ? "Full Name" : "Ф.И.О.";
    const noBorder = {
      top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
      left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
      right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: "CCCCCC" },
    };

    const sigRows = signatories.map(
      (row) =>
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: 45, type: WidthType.PERCENTAGE },
              borders: noBorder,
              margins: { top: 100, bottom: 100, left: 40, right: 80 },
              children: [
                ...(row.approvalLabel
                  ? [
                      new Paragraph({
                        children: [
                          new TextRun({
                            text: row.approvalLabel.toUpperCase(),
                            font: fontName,
                            size: 19,
                            bold: true,
                          }),
                        ],
                      }),
                    ]
                  : []),
                new Paragraph({
                  children: [
                    new TextRun({
                      text: row.position || "______________________",
                      font: fontName,
                      size: 21,
                      bold: true,
                    }),
                  ],
                }),
                ...(row.organization
                  ? [
                      new Paragraph({
                        children: [
                          new TextRun({
                            text: row.organization,
                            font: fontName,
                            size: 19,
                            color: "444444",
                          }),
                        ],
                      }),
                    ]
                  : []),
              ],
            }),
            new TableCell({
              width: { size: 25, type: WidthType.PERCENTAGE },
              borders: noBorder,
              margins: { top: 180, bottom: 80, left: 80, right: 80 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: "__________________",
                      font: fontName,
                      size: 20,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: sigCaption,
                      font: fontName,
                      size: 16,
                      color: "666666",
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 30, type: WidthType.PERCENTAGE },
              borders: noBorder,
              margins: { top: 140, bottom: 80, left: 80, right: 40 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: [
                    new TextRun({
                      text: row.fullName || fioFallback,
                      font: fontName,
                      size: 21,
                      bold: true,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: [
                    new TextRun({
                      text: row.date || "«___» __________ 20__ г.",
                      font: fontName,
                      size: 17,
                      color: "555555",
                    }),
                  ],
                }),
              ],
            }),
          ],
        })
    );

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: sigRows,
      })
    );
  }

  const footerPagePrefix =
    language === "kz" ? "Бет " : language === "en" ? "Page " : "Стр. ";
  const footerOf =
    language === "kz" ? " / " : language === "en" ? " of " : " из ";

  const wordDoc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: Math.round(210 * MM_TO_TWIPS),
              height: Math.round(297 * MM_TO_TWIPS),
            },
            margin: {
              top: Math.round(20 * MM_TO_TWIPS),
              bottom: Math.round(20 * MM_TO_TWIPS),
              left: Math.round(25 * MM_TO_TWIPS),
              right: Math.round(15 * MM_TO_TWIPS),
            },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                border: {
                  top: { style: BorderStyle.SINGLE, size: 4, color: "CCCCCC" },
                },
                children: [
                  new TextRun({
                    text: `aBRIGADA ЭДО РК   •   ${footerPagePrefix}`,
                    font: fontName,
                    size: 18,
                    color: "666666",
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: fontName,
                    size: 18,
                    color: "666666",
                  }),
                  new TextRun({
                    text: footerOf,
                    font: fontName,
                    size: 18,
                    color: "666666",
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    font: fontName,
                    size: 18,
                    color: "666666",
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(wordDoc);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName.endsWith(".docx") ? fileName : `${fileName}.docx`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function inlineHtmlNodeToMarkdown(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent ?? "";
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return "";
  const el = node as HTMLElement;
  const tag = el.tagName.toUpperCase();
  if (tag === "BR") return " ";

  let inner = "";
  el.childNodes.forEach((c) => {
    inner += inlineHtmlNodeToMarkdown(c);
  });

  const trimmed = inner.trim();
  if (!trimmed) return inner;
  if (tag === "STRONG" || tag === "B") return `**${trimmed}**`;
  if (tag === "EM" || tag === "I") return `*${trimmed}*`;
  if (tag === "U") return `<u>${trimmed}</u>`;
  if (tag === "S" || tag === "DEL" || tag === "STRIKE") return `~~${trimmed}~~`;
  return inner;
}

/**
 * Imports a real Microsoft Word (.docx) file directly into the aBRIGADA
 * Visual A4 WYSIWYG Editor, preserving headings, paragraphs, bold/italic,
 * lists, and tables.
 */
export async function importWordDocxToMarkdown(
  file: File
): Promise<{ title: string; content: string }> {
  const mammothModule = await import("mammoth");
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammothModule.convertToHtml({ arrayBuffer });

  const parser = new DOMParser();
  const htmlDoc = parser.parseFromString(result.value, "text/html");
  const blocks: string[] = [];
  let detectedTitle = file.name.replace(/\.docx$/i, "");

  const walkBlock = (el: Element) => {
    const tag = el.tagName.toUpperCase();
    if (tag === "H1") {
      const text = inlineHtmlNodeToMarkdown(el).replace(/\*\*/g, "").trim();
      if (text) {
        if (!blocks.length) detectedTitle = text;
        blocks.push(`# ${text}`);
      }
      return;
    }
    if (tag === "H2" || tag === "H3" || tag === "H4") {
      const text = inlineHtmlNodeToMarkdown(el).replace(/\*\*/g, "").trim();
      if (text) blocks.push(`## ${text}`);
      return;
    }
    if (tag === "P") {
      const text = inlineHtmlNodeToMarkdown(el).trim();
      if (text) blocks.push(text);
      return;
    }
    if (tag === "UL") {
      const items: string[] = [];
      el.querySelectorAll(":scope > li").forEach((li) => {
        const text = inlineHtmlNodeToMarkdown(li).trim();
        if (text) items.push(`- ${text}`);
      });
      if (items.length > 0) blocks.push(items.join("\n"));
      return;
    }
    if (tag === "OL") {
      const items: string[] = [];
      let num = 1;
      el.querySelectorAll(":scope > li").forEach((li) => {
        const text = inlineHtmlNodeToMarkdown(li).trim();
        if (text) {
          items.push(`${num}. ${text}`);
          num += 1;
        }
      });
      if (items.length > 0) blocks.push(items.join("\n"));
      return;
    }
    if (tag === "TABLE") {
      const rows: string[][] = [];
      el.querySelectorAll("tr").forEach((tr) => {
        const cells: string[] = [];
        tr.querySelectorAll("th, td").forEach((cell) => {
          const text = inlineHtmlNodeToMarkdown(cell)
            .replace(/\|/g, "/")
            .replace(/\s+/g, " ")
            .trim();
          cells.push(text || "—");
        });
        if (cells.length > 0) rows.push(cells);
      });
      if (rows.length > 0) {
        const colCount = Math.max(...rows.map((r) => r.length));
        const normalized = rows.map((r) => {
          const copy = [...r];
          while (copy.length < colCount) copy.push("—");
          return copy;
        });
        const hdr = `| ${normalized[0].join(" | ")} |`;
        const sep = `| ${normalized[0].map(() => "---").join(" | ")} |`;
        const body = normalized.slice(1).map((r) => `| ${r.join(" | ")} |`);
        blocks.push([hdr, sep, ...body].join("\n"));
      }
      return;
    }
    Array.from(el.children).forEach(walkBlock);
  };

  Array.from(htmlDoc.body.children).forEach(walkBlock);

  const content =
    blocks.length > 0 ? blocks.join("\n\n") : `# ${detectedTitle}\n\n`;

  return { title: detectedTitle, content };
}
