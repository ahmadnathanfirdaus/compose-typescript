const zeros = new Map<string, string>();
/** The ten digits a language writes with, from 0 to 9. */
const digitsOf = (locale: string): string => {
  let digits = zeros.get(locale);
  if (!digits) {
    const format = new Intl.NumberFormat(locale, { useGrouping: false });
    zeros.set(locale, (digits = Array.from({ length: 10 }, (_, i) => format.format(i)).join("")));
  }
  return digits;
};

/** Turns digits of the language, and the ones on Arabic and Persian keyboards, into 0 to 9. */
export const toAsciiDigits = (text: string, locale: string): string =>
  text.replace(/\p{Nd}/gu, (digit) => {
    for (const digits of [digitsOf(locale), digitsOf("en-u-nu-arab"), digitsOf("en-u-nu-arabext")]) {
      const value = [...digits].indexOf(digit);
      if (value >= 0) return String(value);
    }
    return digit.normalize("NFKC");
  });

/** 7 as "07", in the digits of the language. */
export const twoDigits = (n: number, locale: string): string => {
  const digits = [...digitsOf(locale)];
  return digits[Math.floor(n / 10) % 10] + digits[n % 10];
};
/** A number without separators, in the digits of the language. */
export const plainNumber = (n: number, locale: string): string => {
  const digits = [...digitsOf(locale)];
  return [...String(n)].map((c) => digits[Number(c)]).join("");
};
