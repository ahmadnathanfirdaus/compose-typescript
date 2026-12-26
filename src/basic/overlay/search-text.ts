/** Without accents and capitals, so "cafe" finds "Café". One entry per character of the text. */
const plain = (text: string): string[] => [...text].map((c) => c.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase());
/** The same for the whole text at once, which is much faster for thousands of texts. */
export const plainText = (text: string): string => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export const wordsOf = (query: string): string[][] => query.trim().split(/\s+/).filter(Boolean).map(plain);

/** The places where any of the words of the query appear, as [start, end] in characters. They do not overlap. */
export const findMatches = (text: string, query: string): [start: number, end: number][] => {
  const letters = plain(text);
  const marked = letters.map(() => false);
  for (const word of wordsOf(query)) {
    for (let at = 0; at + word.length <= letters.length; at++) {
      if (word.every((c, i) => letters[at + i] === c)) marked.fill(true, at, at + word.length);
    }
  }
  const ranges: [number, number][] = [];
  marked.forEach((on, i) => {
    if (!on) return;
    const last = ranges.at(-1);
    if (last?.[1] === i) last[1]++;
    else ranges.push([i, i + 1]);
  });
  return ranges;
};

export const samePlainText = (a: string, b: string): boolean => plainText(a.trim()) === plainText(b.trim());

/** true when every word of the query is somewhere in the text. */
export const containsWords = (text: string, query: string): boolean => {
  const all = plainText(text);
  return wordsOf(query).every((word) => all.includes(word.join("")));
};
