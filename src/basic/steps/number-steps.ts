export interface NumberRules {
  /** The smallest number. */
  min?: number;
  /** The largest number. */
  max?: number;
  /** How much one press changes. Default: 1 */
  step?: number;
}

/** Digits after the point, also for 1e-7. */
const digitsOf = (n: number): number => {
  const [, fraction = "", power = "0"] = /^-?\d+(?:\.(\d+))?(?:e([+-]\d+))?$/.exec(String(n)) ?? [];
  return Math.min(20, Math.max(0, fraction.length - Number(power)));
};
/** 0.1 + 0.2 is 0.3 here. */
const rounded = (n: number, digits: number): number => Number(n.toFixed(digits));

export const withinLimits = (n: number, { min = -Infinity, max = Infinity }: NumberRules): number => Math.min(max, Math.max(min, n));

/** The next number on the way up or down. From 7, steps of 5 lead to 10 and to 5, counted from `min`. */
export const stepped = (value: number, by: number, rules: NumberRules): number => {
  const { step = 1, min } = rules;
  const start = min ?? 0;
  const digits = Math.max(digitsOf(step), digitsOf(start));
  const place = rounded((value - start) / step, 9);
  const next = by > 0 ? Math.floor(place) + by : Math.ceil(place) + by;
  return withinLimits(rounded(start + next * step, digits), rules);
};

/** How a language writes numbers. The digits can be others than 0 to 9 too. */
interface Notation {
  decimal: string;
  digits: string[];
}
const notations = new Map<string, Notation>();
const notationOf = (locale: string): Notation => {
  let own = notations.get(locale);
  if (!own) {
    const format = new Intl.NumberFormat(locale, { useGrouping: false, minimumFractionDigits: 1 });
    own = {
      decimal: format.formatToParts(0.5).find((part) => part.type === "decimal")?.value ?? ".",
      digits: Array.from({ length: 10 }, (_, digit) => format.formatToParts(digit).find((part) => part.type === "integer")!.value),
    };
    notations.set(locale, own);
  }
  return own;
};

/** Without groups, because this is the text that people change. */
export const writeNumber = (n: number, locale: string): string => {
  const { decimal, digits } = notationOf(locale);
  // Not in the form 1e+21, which nobody types.
  const text = Math.abs(n) < 1e21 && digitsOf(n) <= 20 ? n.toFixed(digitsOf(n)) : String(n);
  return text.replace(/[.\d]/g, (sign) => (sign === "." ? decimal : digits[Number(sign)]));
};

/** As a locale writes thousands: "1.000" is a thousand in Indonesian, and one in English. */
const GROUPS = /^-?\d{1,3}(?:[.,]\d{3})+$/;

/** null when it is no number yet, such as "" or "-". A point and a comma both count as the decimal sign where that is clear. */
export const readNumber = (text: string, locale: string): number | null => {
  const { decimal, digits } = notationOf(locale);
  const plain = [...text.trim()].map((sign) => { const digit = digits.indexOf(sign); return digit < 0 ? sign : String(digit); }).join("")
    .replace(/[\u2212\u2013]/g, "-").replace(/[\s'\u2019\u066C\u200E\u200F\u061C]/g, "").replace(/\u066B/g, ".");
  const point = decimal === "," ? "," : ".";
  const signs = plain.match(/[.,]/g) ?? [];
  const isGrouped = signs.length > 1 || (signs[0] !== point && GROUPS.test(plain));
  const clean = isGrouped ? plain.replaceAll(point === "," ? "." : ",", "").replace(point, ".") : plain.replace(",", ".");
  return /^-?(\d+\.?\d*|\.\d+)$/.test(clean) ? Number(clean) : null;
};

/** What somebody typed, within the limits and with as many digits after the point as the steps have. */
export const accepted = (n: number, rules: NumberRules): number =>
  withinLimits(rounded(n, Math.max(digitsOf(rules.step ?? 1), digitsOf(rules.min ?? 0))), rules);
/** Whether the number can have something after the point, for the keyboard of a phone. */
export const hasFraction = ({ step = 1, min = 0 }: NumberRules): boolean => Math.max(digitsOf(step), digitsOf(min)) > 0;
