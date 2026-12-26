// Tells TypeScript what `import inter from "./inter.woff2?font"` gives. The folder of the published types is as deep as this one.
/// <reference path="../../../plugin/font-files.d.ts" preserve="true" />
import { checkedValue, escapeCss } from "../css-value.ts";

/** Sizes from a font file, in units of the font. The Vite plugin reads them: `import inter from "./inter.woff2?font"`. */
export interface FontMetrics {
  unitsPerEm: number;
  ascent: number;
  /** Below the line, as a positive number. */
  descent: number;
  lineGap: number;
  /** Average width of a letter in ordinary text. Missing for files without Latin letters. */
  letterWidth?: number;
  /** The same in bold, for a variable font. */
  boldLetterWidth?: number;
}
export interface FontFile {
  /** Address of the file, from `import inter from "./inter.woff2"`, or everything about it, from "./inter.woff2?font". */
  src: string | FontFile;
  /** 400, or "100 900" for a variable font. Default: what the file says, or 400 */
  weight?: number | string;
  style?: "normal" | "italic";
  /** The letters in this file, for example "U+0000-00FF". Browsers only download what a page has letters for. */
  unicodeRange?: string;
  metrics?: FontMetrics;
}
export interface FontFamily {
  family: string;
  /** Leave it out for a font that devices have. */
  files?: readonly (string | FontFile)[];
  /** Used until the font is there. Its last name decides what the stand-in looks like: sans-serif, serif, or monospace. Default: "sans-serif" */
  fallback?: string;
  /** For the stand-in, when the files were not imported with "?font". */
  metrics?: FontMetrics;
}

export interface FlatFontFile extends Omit<FontFile, "src" | "weight" | "style"> {
  src: string;
  weight: string;
  style: "normal" | "italic";
}
/** What is written next to a file beats what the file itself says. */
const flat = (file: string | FontFile): FlatFontFile => {
  if (typeof file === "string") return { src: file, weight: "400", style: "normal" };
  const { src, ...own } = file;
  const given = Object.fromEntries(Object.entries(own).filter(([, v]) => v !== undefined));
  return { ...flat(src), ...given, weight: String(own.weight ?? flat(src).weight) };
};
export const filesOf = ({ files = [] }: FontFamily): FlatFontFile[] => files.map(flat);

export const quoted = (text: string): string => `"${escapeCss(text.replace(/["\\\n]/g, "\\$&"))}"`;

/**
 * Fonts that nearly every device has, with the average letter width of the normal and of the bold one, measured in the same way as in
 * plugin/font-file.js. The other names have the same widths, for Android and Linux.
 */
const STAND_INS = {
  "sans-serif": { normal: ["Arial", "Roboto", "Liberation Sans"], bold: ["Arial Bold", "Arial-BoldMT", "Roboto Bold", "Liberation Sans Bold"], widths: [0.449, 0.4852] },
  serif: { normal: ["Times New Roman", "Liberation Serif"], bold: ["Times New Roman Bold", "TimesNewRomanPS-BoldMT", "Liberation Serif Bold"], widths: [0.4067, 0.4351] },
  monospace: { normal: ["Courier New", "Liberation Mono"], bold: ["Courier New Bold", "CourierNewPS-BoldMT", "Liberation Mono Bold"], widths: [0.6001, 0.6001] },
};
const standInOf = ({ fallback = "sans-serif" }: FontFamily) => {
  const generic = fallback.split(",").at(-1)!.trim();
  return STAND_INS[generic as keyof typeof STAND_INS] ?? STAND_INS["sans-serif"];
};

const weightsOf = ({ weight }: FlatFontFile): [number, number] => {
  const [from, to = from] = weight.split(" ").map((w) => (w === "normal" ? 400 : w === "bold" ? 700 : Number(w)));
  return [from, to];
};
/** The files that tell how wide ordinary and bold text is. A variable font has one file for both. */
const measured = (font: FontFamily): [normal?: FontMetrics, bold?: FontMetrics] => {
  const files = filesOf(font).filter((f) => f.metrics?.letterWidth && f.style === "normal");
  const covering = (weight: number) => files.find((f) => weightsOf(f)[0] <= weight && weight <= weightsOf(f)[1])?.metrics;
  const normal = covering(400) ?? font.metrics ?? files[0]?.metrics;
  return [normal, covering(700) ?? normal];
};
export const fallbackName = (font: FontFamily): string | undefined => (measured(font)[0] ? `${font.family} fallback` : undefined);

const percent = (n: number) => `${Math.round(n * 1e4) / 100}%`;

/** A font of the device, stretched until it takes the same room as the real one, so nothing moves when that arrives. */
const standInFaces = (font: FontFamily): string[] => {
  const name = fallbackName(font);
  if (!name) return [];
  const { normal, bold, widths } = standInOf(font);
  const [ordinary, bolder] = measured(font);
  return [ordinary!, bolder!].map((metrics, i) => {
    const { unitsPerEm, ascent, descent, lineGap, letterWidth, boldLetterWidth } = metrics;
    // Without a width for bold text it is taken to be wider by as much as in the stand-in.
    const [width, own] = !i || metrics !== ordinary ? [letterWidth, widths[i]] : boldLetterWidth ? [boldLetterWidth, widths[1]] : [letterWidth, widths[0]];
    const scale = width ? width / unitsPerEm / own : 1;
    const part = (units: number) => percent(units / unitsPerEm / scale);
    return `@font-face{font-family:${quoted(name)};${i ? "font-weight:600 900;" : ""}src:${(i ? bold : normal).map((n) => `local(${quoted(n)})`).join(",")};` +
      `size-adjust:${percent(scale)};ascent-override:${part(ascent)};descent-override:${part(descent)};line-gap-override:${part(lineGap)}}`;
  });
};

const FORMATS: Record<string, string> = { woff2: "woff2", woff: "woff", ttf: "truetype", otf: "opentype" };

/** @font-face for every file. "swap" shows the text right away, in the stand-in. */
export const fontFaces = (families: Iterable<FontFamily>): string[] =>
  [...families].flatMap((font) => [
    ...filesOf(font).map(({ src, weight, style, unicodeRange }) => {
      const format = FORMATS[/\.(\w+)(?:[?#]|$)/.exec(src)?.[1] ?? ""];
      return `@font-face{font-family:${quoted(font.family)};src:url(${quoted(src)})${format ? ` format("${format}")` : ""};` +
        `font-weight:${checkedValue("weight", weight)};font-style:${style};font-display:swap${unicodeRange ? `;unicode-range:${checkedValue("unicodeRange", unicodeRange)}` : ""}}`;
    }),
    ...standInFaces(font),
  ]);

/** Whether a font file has this weight, and how far away it is otherwise. */
export const weightDistance = (file: FlatFontFile, weight: number): number => {
  const [from, to] = weightsOf(file);
  if (from <= weight && weight <= to) return 0;
  // Browsers look among the lighter ones first for thin text, and among the bolder ones for bold text.
  const isPreferred = weight > 500 ? from > weight : to < weight;
  return Math.min(Math.abs(from - weight), Math.abs(to - weight)) + (isPreferred ? 0 : 1000);
};
