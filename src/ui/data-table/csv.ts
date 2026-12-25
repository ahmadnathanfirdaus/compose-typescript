import { textOf } from "./table-query.ts";
import type { CellValue, DataColumn } from "./types.ts";

/** Languages with a decimal comma cannot separate columns with one, and their spreadsheets expect a semicolon. */
export const numberFormatOf = (locale: string): { decimal: string; separator: string } => {
  const decimal = new Intl.NumberFormat(locale).formatToParts(1.5).find((part) => part.type === "decimal")?.value ?? ".";
  return { decimal, separator: decimal === "," ? ";" : "," };
};

/**
 * Spreadsheets run text that starts like this as a formula, also when somebody else typed it into a form. An apostrophe
 * makes it text again. Real numbers stay as they are.
 */
const RISKY = /^[\s\u00a0]*[=+\-@\t\r\uff1d\uff0b\uff0d\uff20]/;
const guarded = (text: string): string => (RISKY.test(text) ? `'${text}` : text);

const cellOf = (value: CellValue, decimal: string): string => {
  if (typeof value === "number") return Number.isFinite(value) ? String(value).replace(".", decimal) : "";
  return typeof value === "string" ? guarded(value) : textOf(value);
};

const linesOf = <T>(rows: readonly T[], columns: readonly DataColumn<T>[], decimal: string): string[][] => {
  const used = columns.filter((c) => c.value);
  return [used.map((c) => guarded(c.header)), ...rows.map((row) => used.map((c) => cellOf(c.value!(row), decimal)))];
};

/** A file for spreadsheets in this language, with the visible columns that have a `value`. */
export const toCsv = <T>(rows: readonly T[], columns: readonly DataColumn<T>[], locale: string): string => {
  const { decimal, separator } = numberFormatOf(locale);
  const quoted = (text: string) => (/["\r\n]/.test(text) || text.includes(separator) || /^\s|\s$/.test(text) ? `"${text.replaceAll('"', '""')}"` : text);
  // Excel only reads accents correctly with this mark at the start.
  return `\ufeff${linesOf(rows, columns, decimal).map((line) => line.map(quoted).join(separator)).join("\r\n")}\r\n`;
};

/** Text for the clipboard, which spreadsheets and documents paste as cells. */
export const toClipboardText = <T>(rows: readonly T[], columns: readonly DataColumn<T>[], locale: string): string =>
  linesOf(rows, columns, numberFormatOf(locale).decimal).map((line) => line.map((text) => text.replace(/[\t\r\n]+/g, " ")).join("\t")).join("\n");
