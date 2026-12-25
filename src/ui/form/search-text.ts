/** Without accents and capitals, so "cafe" finds "Café". One entry per character of the text. */
const plain = (text: string): string[] => [...text].map((c) => c.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase());
const wordsOf = (query: string): string[][] => query.trim().split(/\s+/).filter(Boolean).map(plain);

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

export const samePlainText = (a: string, b: string): boolean => plain(a.trim()).join("") === plain(b.trim()).join("");

/** true when every word of the query is somewhere in the text. */
export const containsWords = (text: string, query: string): boolean => {
  const all = plain(text).join("");
  return wordsOf(query).every((word) => all.includes(word.join("")));
};
