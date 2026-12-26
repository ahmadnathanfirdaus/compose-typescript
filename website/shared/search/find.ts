import type { SearchEntry } from "./entries.ts";

export interface SearchResult {
  entry: SearchEntry;
  /** The part of the text around the first word that was found. */
  excerpt: string;
}

const MAX_RESULTS = 20;
const EXCERPT_LENGTH = 140;

/** Lower case without accents, so "Résumé" is found as "resume". */
const simplify = (text: string): string => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

/** How well one word fits a text: the whole word is better than its start, and that is better than a part in the middle. */
const scoreIn = (text: string, word: string): number => {
  let best = 0;
  for (let at = text.indexOf(word); at >= 0 && best < 3; at = text.indexOf(word, at + 1)) {
    const starts = at === 0 || !/[a-z0-9]/.test(text[at - 1]);
    const ends = at + word.length === text.length || !/[a-z0-9]/.test(text[at + word.length]);
    best = Math.max(best, starts && ends ? 3 : starts ? 2 : 1);
  }
  return best;
};

/** Cut at spaces, with the word somewhere near the start. */
export const excerptOf = (text: string, words: string[]): string => {
  if (text.length <= EXCERPT_LENGTH) return text;
  const simple = simplify(text);
  const found = words.map((word) => simple.indexOf(word)).filter((at) => at >= 0);
  const around = found.length ? Math.min(...found) : 0;
  const start = around < 60 ? 0 : text.indexOf(" ", around - 40) + 1;
  const end = text.lastIndexOf(" ", start + EXCERPT_LENGTH);
  return `${start ? "… " : ""}${text.slice(start, end > start ? end : undefined)}${end < text.length ? " …" : ""}`;
};

/** Every word has to be somewhere in the entry. Names of pages and headings count most. */
export const find = (entries: readonly SearchEntry[], query: string): SearchResult[] => {
  const words = simplify(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const scored = entries.flatMap((entry) => {
    const [page, heading, text, names] = [entry.page, entry.heading, entry.text, entry.names ?? ""].map(simplify);
    let score = 0;
    for (const word of words) {
      const own = Math.max(scoreIn(heading, word) * 20, scoreIn(page, word) * (heading ? 6 : 24), scoreIn(names, word) * 3, scoreIn(text, word) * 2);
      if (!own) return [];
      score += own;
    }
    // "Button" before "Buttons in a group": less besides the words means a closer match.
    const title = heading || page;
    // What this site says itself comes before an equal answer of the other one.
    return [{ entry, score: score * (entry.isOther ? 0.8 : 1) - Math.min(title.length, 40) / 10 }];
  });
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_RESULTS)
    .map(({ entry }) => ({ entry, excerpt: excerptOf(entry.text, words) }));
};
