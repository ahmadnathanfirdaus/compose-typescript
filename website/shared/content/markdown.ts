import type { Block, Inline } from "./blocks.ts";
import { highlight, type Language } from "./highlight.ts";

/**
 * Reads the part of Markdown that these pages use: headings, paragraphs, lists, tables, quotes as notes, and code.
 * A line `::example button/variants` puts a live example in its place, and `::components` the tables of a page.
 * Lines that begin with `do: ` and `not: ` become two lists next to each other.
 */
export interface ParsedPage {
  /** The lines between the two `---` at the top. */
  fields: Record<string, string>;
  blocks: (Block | Directive)[];
}
export interface Directive {
  kind: "directive";
  name: string;
  value: string;
}

const LANGUAGES = new Set<Language>(["ts", "js", "json", "bash", "html", "text"]);
const INLINE = /`([^`]+)`|\*\*([^*]+)\*\*|\[(`?)([^\]]+?)\3\]\(([^)\s]+)\)/g;

export const parseInline = (text: string): Inline[] => {
  const parts: Inline[] = [];
  let end = 0;
  for (const match of text.matchAll(INLINE)) {
    if (match.index > end) parts.push(text.slice(end, match.index));
    const [all, code, strong, mark, label, href] = match;
    if (code !== undefined) parts.push({ kind: "code", text: code });
    else if (strong !== undefined) parts.push({ kind: "strong", text: strong });
    else parts.push({ kind: "link", text: label, href, ...(mark && { isCode: true }) });
    end = match.index + all.length;
  }
  if (end < text.length) parts.push(text.slice(end));
  return parts;
};

/** "What `remember` keeps" becomes "what-remember-keeps". */
export const slugOf = (text: string): string =>
  text.toLowerCase().replace(/[`'’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const cellsOf = (line: string): Inline[][] =>
  line.replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((cell) => parseInline(cell.replace(/\\\|/g, "|").trim()));

const FENCE = /^```(\w+)?(?:\s+(.+))?$/;
const ITEM = /^(?:-|\d+\.)\s+(.*)$/;
const ADVICE = /^(do|not): (.*)$/;
const startsBlock = (line: string): boolean => !line.trim() || /^(?:#{2,3} |```|::|> |\|)/.test(line) || ITEM.test(line) || ADVICE.test(line);

const readFields = (lines: string[]): Record<string, string> => {
  if (lines[0] !== "---") return {};
  const end = lines.indexOf("---", 1);
  const fields = lines.splice(0, end + 1).slice(1, -1).map((line) => /^(\w+):\s*(.*)$/.exec(line));
  return Object.fromEntries(fields.flatMap((field) => (field ? [[field[1], field[2]]] : [])));
};

export const parsePage = (source: string): ParsedPage => {
  const lines = source.replace(/\r\n/g, "\n").trimEnd().split("\n");
  const fields = readFields(lines);
  const blocks: ParsedPage["blocks"] = [];
  const ids = new Set<string>();
  let at = 0;

  /** The lines of one paragraph or item, up to the next thing. */
  const takeText = (first: string): string => {
    const text = [first];
    while (at < lines.length && !startsBlock(lines[at])) text.push(lines[at++].trim());
    return text.join(" ");
  };

  while (at < lines.length) {
    const line = lines[at++];
    if (!line.trim()) continue;
    const fence = FENCE.exec(line);
    if (fence) {
      const code: string[] = [];
      while (at < lines.length && lines[at] !== "```") code.push(lines[at++]);
      at++;
      const language = (fence[1] ?? "text") as Language;
      if (!LANGUAGES.has(language)) throw new Error(`Unknown language "${language}"`);
      blocks.push({ kind: "code", language, ...(fence[2] && { title: fence[2] }), tokens: highlight(code.join("\n"), language) });
      continue;
    }
    const heading = /^(#{2,3}) (.*)$/.exec(line);
    if (heading) {
      const text = heading[2].replace(/`/g, "");
      const id = slugOf(text);
      if (ids.has(id)) throw new Error(`Two headings "${text}" on one page`);
      ids.add(id);
      blocks.push({ kind: "heading", level: heading[1].length as 2 | 3, id, text });
      continue;
    }
    const directive = /^::(\w+)\s*(.*)$/.exec(line);
    if (directive) {
      blocks.push({ kind: "directive", name: directive[1], value: directive[2].trim() });
      continue;
    }
    if (ADVICE.test(line)) {
      const advice = { kind: "advice" as const, dos: [] as Inline[][], donts: [] as Inline[][] };
      for (let next: string | undefined = line; next !== undefined && ADVICE.test(next); next = lines[at] && ADVICE.test(lines[at]) ? lines[at++] : undefined) {
        const [, side, text] = ADVICE.exec(next)!;
        (side === "do" ? advice.dos : advice.donts).push(parseInline(takeText(text)));
      }
      blocks.push(advice);
      continue;
    }
    if (line.startsWith("> ")) {
      const text = [line.slice(2)];
      while (lines[at]?.startsWith("> ")) text.push(lines[at++].slice(2));
      blocks.push({ kind: "note", content: parseInline(text.join(" ")) });
      continue;
    }
    if (line.startsWith("|")) {
      const rows = [line];
      while (lines[at]?.startsWith("|")) rows.push(lines[at++]);
      // The second line only draws the border between the head and the rows.
      blocks.push({ kind: "table", head: cellsOf(rows[0]), rows: rows.slice(2).map(cellsOf) });
      continue;
    }
    const item = ITEM.exec(line);
    if (item) {
      const isOrdered = /^\d/.test(line);
      const items = [parseInline(takeText(item[1]))];
      for (let next = ITEM.exec(lines[at] ?? ""); next; next = ITEM.exec(lines[at] ?? "")) {
        at++;
        items.push(parseInline(takeText(next[1])));
      }
      blocks.push({ kind: "list", isOrdered, items });
      continue;
    }
    blocks.push({ kind: "text", content: parseInline(takeText(line)) });
  }
  return { fields, blocks };
};
