import { plainSpaces } from "../../date/intl-formats.ts";

/** How numbers are written: options for Intl.NumberFormat, such as `{ style: "currency", currency: "IDR" }`, or a function. */
export type ChartNumberFormat = Intl.NumberFormatOptions | ((value: number, place: "axis" | "value") => string);

const formats = new Map<string, Intl.NumberFormat>();
const formatFor = (locale: string, options: Intl.NumberFormatOptions): Intl.NumberFormat => {
  const id = `${locale}|${JSON.stringify(options)}`;
  let format = formats.get(id);
  if (!format) formats.set(id, (format = new Intl.NumberFormat(locale, options)));
  return format;
};
const write = (value: number, locale: string, options: Intl.NumberFormatOptions) => plainSpaces(formatFor(locale, options).format(value));

/** A value in a tooltip, a table, or read aloud: all of it, and tiny numbers do not become 0. */
export const valueText = (value: number, locale: string, format: ChartNumberFormat = {}): string => {
  if (typeof format === "function") return format(value, "value");
  const size = Math.abs(value);
  const isTiny = size > 0 && size < 0.001 && !Object.keys(format).length;
  return write(value, locale, isTiny ? { maximumSignificantDigits: 3, ...(size < 1e-6 && { notation: "scientific" }) } : format);
};

const LARGE = 10_000;
/** Labels of an axis: as many digits as it takes to tell them apart, and 25K instead of 25,000. */
export const axisTexts = (values: readonly number[], locale: string, format: ChartNumberFormat = {}): string[] => {
  if (typeof format === "function") return values.map((value) => format(value, "axis"));
  const largest = Math.max(0, ...values.map(Math.abs));
  const smallest = Math.min(...values.slice(1).map((value, i) => Math.abs(value - values[i])).filter(Boolean), largest || 1);
  const isPercent = format.style === "percent";
  const digits = Math.min(20, Math.max(0, -Math.floor(Math.log10(smallest * (isPercent ? 100 : 1)) + 1e-9)));
  const given = format.maximumFractionDigits ?? format.minimumFractionDigits;
  const all = (options: Intl.NumberFormatOptions) => values.map((value) => write(value, locale, { ...options, ...format }));
  // Money has two digits by default, which an axis only needs when its steps are that small.
  const plain: Intl.NumberFormatOptions = given === undefined && !format.maximumSignificantDigits ? { minimumFractionDigits: digits, maximumFractionDigits: digits } : {};
  if (format.notation) return all({});
  if ((largest >= 1e15 || digits > 6) && !isPercent) return all({ notation: "scientific", maximumFractionDigits: 2 });
  if (largest < LARGE || isPercent) return all(plain);
  // Languages count in thousands, in ten thousands, or in lakhs, so whether the short form is enough shows only in the result.
  for (const maximumFractionDigits of [0, 1, 2]) {
    const short = all({ notation: "compact", minimumFractionDigits: 0, maximumFractionDigits });
    const isExact = values.every((value, i) => i === 0 || short[i] !== short[i - 1] || value === values[i - 1]);
    const isRound = maximumFractionDigits === 2 || all({ notation: "compact", minimumFractionDigits: 0, maximumFractionDigits: maximumFractionDigits + 1 }).every((text, i) => text === short[i]);
    if (isExact && isRound) return short;
  }
  return all(plain);
};
