import { asUtc, plainFormat, plainSpaces } from "./intl-formats.ts";
import { datePartsOf, localDate, localDateOrNull, plusDays, type LocalDate } from "./local-date.ts";
import { toAsciiDigits } from "./native-digits.ts";

export interface ParseDateOptions {
  /**
   * Gives a date without a year the year of this day: "26 Dec". Without it such a text is not a date.
   */
  today?: LocalDate;
  /**
   * A year of two digits is the one within the hundred years that end with this year: with 2026, "26" is 2026 and
   * "27" is 1927. The default is 20 years after `today`, and without that 2049, so "49" is 2049 and "50" is 1950.
   */
  latestYear?: number;
}
export interface TypedDate {
  date: LocalDate;
  /** false while more typing could still change it, such as a year of two digits. */
  isComplete: boolean;
}

type Field = "day" | "month" | "year";
interface Name {
  text: string;
  /** null for words that say nothing new, such as the day of the week. */
  month: number | null;
}
interface DateWords {
  order: Field[];
  /** Names of one word. */
  words: Map<string, number | null>;
  /** Names with a space or a dot in the middle, and those of languages without spaces. The longest come first. */
  phrases: Name[];
}

const NO_SPACES = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}\p{sc=Thai}]/u;
const WORD = /[\p{L}\p{M}]+/gu;

/** Lower case, without accents and without the invisible marks that keep numbers in order between Arabic words. */
const fold = (text: string, locale: string): string =>
  plainSpaces(text).replace(/[\u200e\u200f\u061c]/g, "").toLocaleLowerCase(locale).normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC");

const known = new Map<string, DateWords>();
/** Everything Intl can tell about how this language writes dates. */
const wordsOf = (locale: string): DateWords => {
  let own = known.get(locale);
  if (!own) known.set(locale, (own = readWords(locale)));
  return own;
};

const readWords = (locale: string): DateWords => {
  const names: Name[] = [];
  const add = (text: string, month: number | null) => {
    const clean = fold(text, locale).replace(/^[\s.]+|[\s.,]+$/g, "");
    if (clean) names.push({ text: clean, month });
  };
  const ignore = (text: string) => { for (const [word] of fold(text, locale).matchAll(WORD)) names.push({ text: word, month: null }); };

  for (const month of ["long", "short"] as const) {
    for (let m = 1; m <= 12; m++) {
      const day = asUtc(localDate(2024, m, 1));
      const alone = plainFormat(locale, { month }).format(day);
      const parts = plainFormat(locale, { day: "numeric", month, year: "numeric" }).formatToParts(day);
      for (const name of [alone, ...parts.filter((p) => p.type === "month").map((p) => p.value)]) {
        // In Japanese and Vietnamese a month is a number with a word next to it.
        if (/\p{Nd}/u.test(name)) ignore(name);
        else add(name, m);
      }
      // Hebrew attaches the word for "in" to the month.
      const at = parts.findIndex((p) => p.type === "month");
      const attached = /\p{L}+$/u.exec(parts[at - 1]?.value ?? "")?.[0];
      if (attached && parts[at - 1].type === "literal") add(attached + parts[at].value, m);
      for (const p of parts) if (p.type === "literal") ignore(p.value);
    }
  }
  for (const weekday of ["long", "short"] as const) {
    for (let i = 0; i < 7; i++) {
      const parts = plainFormat(locale, { weekday, day: "numeric", month: "long", year: "numeric" }).formatToParts(asUtc(plusDays("2024-01-01", i)));
      for (const p of parts) {
        if (p.type === "weekday") add(p.value, null);
        if (p.type === "literal") ignore(p.value);
      }
    }
  }

  const words = new Map<string, number | null>();
  const phrases: Name[] = [];
  for (const name of names) {
    if (/[^\p{L}\p{M}]/u.test(name.text) || (NO_SPACES.test(name.text) && [...name.text].length > 1)) phrases.push(name);
    // A month goes before a word that only looks like it.
    if (!words.has(name.text) || name.month) words.set(name.text, name.month);
  }
  phrases.sort((a, b) => b.text.length - a.text.length);
  const order = plainFormat(locale, { day: "2-digit", month: "2-digit", year: "numeric" }).formatToParts(0)
    .map((p) => p.type).filter((type): type is Field => type === "day" || type === "month" || type === "year");
  return { order, words, phrases };
};

const FEWEST_LETTERS = 3;
/** The month a word stands for, also when only its beginning was typed. null for a word to skip, undefined for an unknown one. */
const monthOf = (word: string, { words }: DateWords): number | null | undefined => {
  const exact = words.get(word);
  if (exact !== undefined) return exact;
  if ([...word].length < FEWEST_LETTERS) return undefined;
  const found = new Set([...words].filter(([name, month]) => month && name.startsWith(word)).map(([, month]) => month));
  return found.size === 1 ? [...found][0] : undefined;
};

interface Typed {
  numbers: string[];
  month: number | null;
}
const readTyped = (text: string, locale: string): Typed | null => {
  const own = wordsOf(locale);
  let rest = fold(toAsciiDigits(text, locale), locale);
  const months: number[] = [];
  for (const { text: phrase, month } of own.phrases) {
    const at = rest.indexOf(phrase);
    if (at < 0) continue;
    rest = `${rest.slice(0, at)} ${rest.slice(at + phrase.length)}`;
    if (month) months.push(month);
  }
  const numbers: string[] = [];
  for (const match of rest.matchAll(/\d+|[\p{L}\p{M}]+/gu)) {
    const [token] = match;
    if (/\d/.test(token)) {
      numbers.push(token);
      continue;
    }
    const month = monthOf(token, own);
    if (month) months.push(month);
    // Endings of a number, as in 26th and 1er.
    else if (month === undefined && !(token.length <= 2 && /\d/.test(rest[match.index - 1] ?? ""))) return null;
  }
  if (months.length > 1) return null;
  return { numbers, month: months[0] ?? null };
};

/** Which number is what: a long one is the year, and the others follow the order of the language. */
const assign = (numbers: string[], order: Field[]): Partial<Record<Field, string>> | null => {
  const fields = numbers.length === order.length ? [...order] : order.filter((f) => f !== "year");
  if (fields.length !== numbers.length) return null;
  const longAt = numbers.findIndex((n) => n.length >= 3);
  if (longAt >= 0) {
    if (!fields.includes("year")) return null;
    // A year in front is how ISO 8601 writes it, with the month next, in every language.
    const others = longAt === 0 && fields.length === 3 ? (["month", "day"] satisfies Field[]) : fields.filter((f) => f !== "year");
    const all: Field[] = [...others.slice(0, longAt), "year", ...others.slice(longAt)];
    return Object.fromEntries(all.map((f, i) => [f, numbers[i]]));
  }
  return Object.fromEntries(fields.map((f, i) => [f, numbers[i]]));
};

/** "26122026" and "261226", as typed on a keyboard with only digits. */
const splitDigits = (digits: string, order: Field[]): string[] | null => {
  const yearLength = digits.length - 4;
  if (yearLength !== 4 && yearLength !== 2) return null;
  let at = 0;
  return order.map((field) => digits.slice(at, (at += field === "year" ? yearLength : 2)));
};

const fullYear = (typed: string, latestYear: number): number | null => {
  if (typed.length === 4) return Number(typed);
  if (typed.length !== 2) return null;
  const century = latestYear - (latestYear % 100);
  const year = century + Number(typed);
  return year > latestYear ? year - 100 : year;
};

/** Like parseDate(), and also tells whether the text is finished. */
export const readTypedDate = (text: string, locale: string, { today, latestYear }: ParseDateOptions = {}): TypedDate | null => {
  const typed = readTyped(text, locale);
  if (!typed) return null;
  let { numbers } = typed;
  const own = wordsOf(locale).order;
  const order = typed.month ? own.filter((f) => f !== "month") : own;
  if (numbers.length === 1 && !typed.month) numbers = splitDigits(numbers[0], order) ?? numbers;
  const found = assign(numbers, order);
  if (!found?.day || found.day.length > 2 || (found.month?.length ?? 0) > 2) return null;
  const thisYear = today && datePartsOf(today).year;
  const year = found.year ? fullYear(found.year, latestYear ?? (thisYear ? thisYear + 20 : 2049)) : thisYear;
  const month = typed.month ?? Number(found.month);
  const date = year ? localDateOrNull(year, month, Number(found.day)) : null;
  if (!date) return null;
  return { date, isComplete: found.year?.length === 4 && (found.day.length === 2 || numbers.at(-1) === found.year) };
};

/**
 * Reads a date as people write it in their language: "26/12/2026", "26 des 2026", and "12/26/2026" for "en-US".
 * Also without separators, with the names Intl knows, with a day of the week in front, and "2026-12-26" everywhere.
 *
 * It does not guess: 26/12/2026 is not a date in "en-US", because swapping it would hide other mistakes.
 */
export const parseDate = (text: string, locale: string, options?: ParseDateOptions): LocalDate | null => readTypedDate(text, locale, options)?.date ?? null;
