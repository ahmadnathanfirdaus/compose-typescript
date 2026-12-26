import { readImports } from "./read-imports.js";

/** What prettier and most editors allow. */
const USUAL_WIDTH = 80;

/** Writes an import the way the old one was written: on one line, with one name per line, or with full lines. */
const write = ({ kind, isType, quote, text }, names, source) => {
  const end = text.endsWith(";") ? ";" : "";
  const [head, tail] = [`${kind}${isType ? " type" : ""} {`, `} from ${quote}${source}${quote}${end}`];
  const lines = text.split("\n");
  const inner = lines.slice(1, -1);
  const hasComments = names.some((name) => /\/[/*]/.test(name));
  const oneLine = /\{\S/.test(text) ? `${head}${names.join(", ")}${tail}` : `${head} ${names.join(", ")} ${tail}`;
  if (lines.length === 1 && !hasComments) return oneLine;
  const width = Math.max(USUAL_WIDTH, ...lines.map((line) => line.length));
  if (oneLine.length <= width && !hasComments) return oneLine;
  const indent = /^\s*/.exec(inner[0] ?? "  ")[0] || "  ";
  const isOnePerLine = hasComments || inner.every((line) => (line.match(/,/g) ?? []).length <= 1);
  const last = /,\s*\}/.test(text) || isOnePerLine && lines.length === 1 ? "," : "";
  const rows = [];
  names.forEach((name, i) => {
    const item = name + (i < names.length - 1 ? "," : last);
    if (isOnePerLine || !rows.length || rows.at(-1).length + item.length + 1 > width) rows.push(indent + item);
    else rows[rows.length - 1] += ` ${item}`;
  });
  return `${head}\n${rows.join("\n")}\n${tail}`;
};

const lineOf = (code, at) => code.slice(0, at).split("\n").length;

const BY_HAND = {
  MaterialTheme: 'MaterialTheme is now ComposeUiTheme from "compose-typescript/ui": ComposeUiTheme({ colors: { primary: { light, dark } } }, content)',
  MaterialThemeProps: 'MaterialTheme is now ComposeUiTheme from "compose-typescript/ui"',
  Theme: 'the theme of createApp() is now composeUiTheme({ colors: { primary: { light, dark } }, fonts, corners, motion }) from "compose-typescript/ui"',
  Palette: 'the colors of a theme are now in composeUiTheme({ colors: { primary: { light, dark } } }) from "compose-typescript/ui"',
};

/** Splits the imports of a file by where the names are now. Gives back the new code, what changed, and what a person has to do. */
export const rewriteImports = (code, places) => {
  const { imports, whole } = readImports(code);
  const changes = [];
  const notes = [];
  const note = (at, text) => notes.push({ line: lineOf(code, at), text });
  /** New names for every import, by import. */
  const kept = new Map();
  const added = [];
  const isSame = (a, b) => a.kind === b.kind && a.isType === b.isType;

  for (const each of imports) {
    if (each.source === "compose-typescript") for (const { name } of each.names ?? []) if (BY_HAND[name]) note(each.start, BY_HAND[name]);
    const moved = places.get(each.source);
    if (!moved) continue;
    if (!each.names) {
      note(each.start, `"${each.text}" gives everything at once. Names with a look are now in ${[...new Set(moved.values())].join(", ")}`);
      continue;
    }
    const groups = new Map();
    for (const item of each.names) {
      const to = moved.get(item.name) ?? each.source;
      groups.set(to, [...(groups.get(to) ?? []), item]);
    }
    const stays = groups.get(each.source) ?? [];
    groups.delete(each.source);
    if (!groups.size) continue;
    kept.set(each, stays);
    for (const [to, items] of groups) {
      changes.push(`${items.map(({ name }) => name).join(", ")}: "${each.source}" -> "${to}"`);
      const own = imports.find((other) => other.source === to && other.names && isSame(other, each));
      if (own) kept.set(own, [...(kept.get(own) ?? own.names), ...items]);
      else {
        const before = added.find((other) => other.source === to && isSame(other.from, each));
        if (before) before.items.push(...items);
        else added.push({ from: each, source: to, items });
      }
    }
  }
  let result = code;
  const edits = [];
  for (const { start, source, quote, name } of whole) {
    if (name && places.get(source)?.has(name)) {
      const to = places.get(source).get(name);
      changes.push(`${name}: "${source}" -> "${to}"`);
      edits.push({ start, end: start + source.length + 2, text: quote + to + quote });
    } else if (!name && places.has(source)) note(start, `"${source}" is used as a whole here. Names with a look are now in ${[...new Set(places.get(source).values())].join(", ")}`);
  }

  for (const each of imports) {
    if (!kept.has(each)) continue;
    const names = kept.get(each);
    const more = added.filter(({ from }) => from === each);
    const statements = [];
    if (names.length) statements.push(write(each, names.map(({ text }) => text), each.source));
    // Nothing stays and there is one new place: only the address changes.
    else if (more.length === 1 && more[0].items.length === each.names.length) statements.push(each.text.replace(`${each.quote}${each.source}${each.quote}`, `${each.quote}${more[0].source}${each.quote}`));
    if (names.length || !statements.length) statements.push(...more.map(({ source, items }) => write(each, items.map(({ text }) => text), source)));
    const isGone = !statements.length && code[each.end] === "\n";
    edits.push({ start: each.start, end: each.end + (isGone ? 1 : 0), text: statements.join("\n") });
  }
  for (const { start, end, text } of edits.sort((a, b) => b.start - a.start)) result = result.slice(0, start) + text + result.slice(end);
  return { code: result, changes, notes };
};
