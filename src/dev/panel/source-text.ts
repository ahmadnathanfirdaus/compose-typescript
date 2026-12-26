/** What the text of a function says about it. The dev server sends every call with its key, so nothing has to be kept for this. */
type Fn = (...args: any[]) => any;

export interface SourceText {
  /** Keys of the composable calls in it, such as "k3f:12". */
  calls: ReadonlySet<string>;
  /** First part of those keys: the file it is written in. Null when it calls no composable. */
  file: string | null;
  /** Names of its parameters. Null for one that is taken apart, such as `{ post, onLike }`. */
  parameters: readonly (string | null)[];
}

const CALL = /\$[cr](?:\$\d+)?\)?\("([^":]+):([^"]+)"/g;
/** The first part is the file, the second a number. Groups of the framework itself have other keys. */
const CALL_KEY = /^[^:#<]+:\d+$/;
export const isCallKey = (key: unknown): key is string => typeof key === "string" && CALL_KEY.test(key);

const CLOSING: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
/** Where the bracket at `start` closes. Strings are skipped, since a default value may have one. */
const endOf = (text: string, start: number, onComma?: (at: number) => void): number => {
  const open: string[] = [];
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (c === '"' || c === "'" || c === "`") {
      for (i++; i < text.length && text[i] !== c; i++) if (text[i] === "\\") i++;
    } else if (CLOSING[c]) open.push(CLOSING[c]);
    else if (c === open.at(-1)) {
      open.pop();
      if (!open.length) return i;
    } else if (c === "," && open.length === 1) onComma?.(i);
  }
  return text.length;
};

const readParameters = (text: string): (string | null)[] => {
  const single = /^(?:async\s+)?([\w$]+)\s*=>/.exec(text);
  if (single) return [single[1]];
  const start = text.indexOf("(");
  if (start < 0) return [];
  const cuts = [start];
  const end = endOf(text, start, (at) => cuts.push(at));
  const parts = [...cuts, end].slice(0, -1).map((at, i, all) => text.slice(at + 1, all[i + 1] ?? end).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "").trim());
  return parts.filter((part) => part).map((part) => /^(?:\.\.\.)?([\w$]+)/.exec(part)?.[1] ?? null);
};

const read = new WeakMap<Fn, SourceText>();
export const sourceText = (fn: Fn): SourceText => {
  let known = read.get(fn);
  if (!known) {
    const text = Function.prototype.toString.call(fn);
    const calls = [...text.matchAll(CALL)].map(([, file, number]) => `${file}:${number}`);
    read.set(fn, (known = { calls: new Set(calls), file: calls[0]?.split(":")[0] ?? null, parameters: readParameters(text) }));
  }
  return known;
};
