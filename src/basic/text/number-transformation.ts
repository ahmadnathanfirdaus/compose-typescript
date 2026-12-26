import { transformedText, type VisualTransformation } from "./visual-transformation.ts";

export interface NumberTransformationOptions {
  /** Decides the separators: "id" gives 1.000.000,5 and "en" gives 1,000,000.5. */
  locale: string;
  /** Digits after the decimal separator. The value always uses a point there, so Number(value) works. */
  maximumFractionDigits?: number;
}

const separatorsOf = (locale: string) => {
  const parts = new Intl.NumberFormat(locale, { numberingSystem: "latn", useGrouping: true, minimumFractionDigits: 1 }).formatToParts(123456789012);
  const groups = parts.filter((p) => p.type === "integer").map((p) => p.value.length);
  return {
    group: parts.find((p) => p.type === "group")?.value ?? "",
    decimal: parts.find((p) => p.type === "decimal")?.value ?? ".",
    // India groups the last three digits, and two at a time before those.
    last: groups.at(-1)!,
    others: groups.at(-2) ?? groups.at(-1)!,
  };
};
const cache = new Map<string, VisualTransformation>();

/**
 * Groups the digits of a number while typing. The value holds plain digits, e.g. "1000000" or "12.5".
 * Put a currency in the `prefix` of the field: "Rp".
 */
export const NumberVisualTransformation = ({ locale, maximumFractionDigits = 0 }: NumberTransformationOptions): VisualTransformation => {
  const id = `${locale}|${maximumFractionDigits}`;
  let own = cache.get(id);
  if (!own) cache.set(id, (own = create(locale, maximumFractionDigits)));
  return own;
};

const create = (locale: string, maxFraction: number): VisualTransformation => {
  const { group, decimal, last, others } = separatorsOf(locale);
  const startsGroup = (digitsLeft: number) => digitsLeft === last || (digitsLeft > last && (digitsLeft - last) % others === 0);
  return {
    filter: (value) => {
      const point = value.indexOf(".");
      const whole = point < 0 ? value.length : point;
      let text = "";
      const places: number[] = [];
      for (let i = 0; i < value.length; i++) {
        if (i > 0 && i < whole && startsGroup(whole - i)) text += group;
        places.push(text.length);
        text += i === point ? decimal : value[i];
      }
      return transformedText(text, places);
    },
    clean: (typed) => {
      // One key: both signs mean the decimal separator, because keyboards of phones often offer only one of them.
      if (typed.length === 1 && maxFraction > 0 && (typed === "." || typed === ",")) return ".";
      const [whole, ...fraction] = typed.replaceAll(group || " ", "").split(decimal);
      const digits = (s: string) => s.replace(/\D/g, "");
      const after = digits(fraction.join(""));
      return digits(whole) + (after && maxFraction > 0 ? `.${after}` : "");
    },
    limit: (value) => {
      const [whole, ...fraction] = value.split(".");
      return fraction.length ? `${whole}.${fraction.join("").slice(0, maxFraction)}` : whole;
    },
  };
};
