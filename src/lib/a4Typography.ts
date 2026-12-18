export type A4FontFamilyId =
  | "times"
  | "arial"
  | "calibri"
  | "georgia"
  | "verdana";

export type A4TextAlign = "justify" | "left" | "center" | "right";

export interface A4TypographySettings {
  fontFamily: A4FontFamilyId;
  fontSizePt: number;
  lineHeight: number;
  textAlign: A4TextAlign;
}

export const DEFAULT_A4_TYPOGRAPHY: A4TypographySettings = {
  fontFamily: "times",
  fontSizePt: 12,
  lineHeight: 1.45,
  textAlign: "justify",
};

export const A4_FONT_OPTIONS: Array<{
  id: A4FontFamilyId;
  label: string;
  cssFamily: string;
  wordFontName: string;
}> = [
  {
    id: "times",
    label: "Times New Roman (ГОСТ)",
    cssFamily: '"Times New Roman", Times, Georgia, serif',
    wordFontName: "Times New Roman",
  },
  {
    id: "calibri",
    label: "Calibri (Word)",
    cssFamily: 'Calibri, "Segoe UI", Arial, sans-serif',
    wordFontName: "Calibri",
  },
  {
    id: "arial",
    label: "Arial",
    cssFamily: 'Arial, "Helvetica Neue", Helvetica, sans-serif',
    wordFontName: "Arial",
  },
  {
    id: "georgia",
    label: "Georgia",
    cssFamily: 'Georgia, "Times New Roman", serif',
    wordFontName: "Georgia",
  },
  {
    id: "verdana",
    label: "Verdana",
    cssFamily: 'Verdana, Geneva, Tahoma, sans-serif',
    wordFontName: "Verdana",
  },
];

export const A4_FONT_SIZES = [10, 11, 12, 13, 14, 16];
export const A4_LINE_HEIGHTS = [1.15, 1.3, 1.45, 1.5, 2.0];

export function getA4FontMeta(id: A4FontFamilyId) {
  return A4_FONT_OPTIONS.find((f) => f.id === id) ?? A4_FONT_OPTIONS[0];
}
