import { readFileSync } from "node:fs";
import { findSourceMap, SourceMap } from "node:module";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const FRAMEWORK = fileURLToPath(new URL("..", import.meta.url)).replaceAll("\\", "/");
/** Lines shown before and after the one with the error. */
const LINES_AROUND = 3;

/** "at name (address:1:2)" in Chrome and Node, "name@address:1:2" in Safari and Firefox. */
const FRAME = /^(?:at (?:async )?(?:.*? \()?|(?!\w+:\/\/)[^@]*@)?(.+):(\d+):(\d+)\)?$/;
const toPath = (address) => (address.startsWith("file://") ? fileURLToPath(address) : address).replaceAll("\\", "/");

/** The places in a stack, the innermost first. */
export const readFrames = (stack) =>
  String(stack ?? "").split("\n").flatMap((text) => {
    const [, address, line, column] = FRAME.exec(text.trim()) ?? [];
    return address ? [{ address, line: Number(line), column: Number(column) }] : [];
  });

/** An error can wrap the one that says what is wrong. */
export const innermost = (error) => {
  while (error?.name === "DownloadError" && error.cause) error = error.cause;
  return error;
};

const readText = (file) => {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return null; // made up by a tool, so there is nothing to show
  }
};

/** What transform-composables.js writes in front of a call. No map knows it, so the name after it has to do. */
const INSERTED = /^\$[cr](?:\$\d+)?\("[^"]*", /;

/** Reading a map takes longer than a question, and there are often several about one file. */
const readMaps = new WeakMap();
const readMap = (map) => {
  if (!readMaps.has(map)) readMaps.set(map, new SourceMap(map));
  return readMaps.get(map);
};

/** Where a place in generated code comes from, or null when the map does not know. */
export const mapPlace = (map, code, { file, line, column }) => {
  const text = code?.split("\n")[line - 1]?.slice(column - 1) ?? "";
  column += INSERTED.exec(text)?.[0].length ?? 0;
  const entry = readMap(map).findEntry(line - 1, column - 1);
  if (!entry?.originalSource) return null;
  // An installed package has its version behind the name, as in "text.ts?v=d6e3f90a".
  const source = toPath(entry.originalSource).replace(/\?.*$/, "");
  return { file: toPath(resolve(dirname(file), source)), line: entry.originalLine + 1, column: entry.originalColumn + 1 };
};

/** For code that Node runs. In the dev server Vite has already corrected the stack. */
export const nodePlace = ({ address, line, column }) => {
  if (!/^(file:\/\/|\/|[a-z]:[\\/])/i.test(address)) return null;
  const place = { file: toPath(address), line, column };
  const map = findSourceMap(place.file)?.payload;
  return (map && mapPlace(map, readText(place.file), place)) ?? place;
};

export const isFrameworkFile = (file) => file.startsWith(`${FRAMEWORK}src/`) || file.startsWith(`${FRAMEWORK}plugin/`);
/** The name of the package a file was installed with, or null for the code of the app. */
export const packageOf = (file) => /^.*\/node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(file)?.[1] ?? null;

/** The place with its name and the code around it, without the indentation that all of these lines share. */
export const showPlace = ({ file, line, column }, root) => {
  const lines = readText(file)?.split(/\r?\n/);
  if (lines?.[line - 1] === undefined) return null;
  // A map may only know the space in front of the place.
  while (/\s/.test(lines[line - 1][column - 1] ?? "")) column++;
  let first = Math.max(1, line - LINES_AROUND);
  let last = Math.min(lines.length, line + LINES_AROUND);
  while (first < line && !lines[first - 1].trim()) first++;
  while (last > line && !lines[last - 1].trim()) last--;
  const around = lines.slice(first - 1, last);
  const indent = Math.min(...around.filter((text) => text.trim()).map((text) => /^\s*/.exec(text)[0].length));
  return {
    file, line, column, name: `${relative(root, file).replaceAll("\\", "/")}:${line}:${column}`, caret: column - 1 - indent,
    code: around.map((text, i) => ({ line: first + i, text: text.slice(indent) })),
  };
};

/**
 * The first line of the app's own code that led to an error, as "src/pages/about.ts:2:10" with the text of that line.
 * Null when the error did not come through the app.
 */
const findPlace = (error, root) => {
  for (const frame of readFrames(error?.stack)) {
    const place = nodePlace(frame);
    if (!place?.file.startsWith(`${root}/`) || packageOf(place.file)) continue;
    const shown = showPlace(place, root);
    if (shown) return shown;
  }
  return null;
};

/** What went wrong and where, for people who read the output of a build. */
export const describeError = (error, root) => {
  const cause = innermost(error);
  const place = findPlace(cause, root.replaceAll("\\", "/").replace(/\/$/, ""));
  return `${cause?.message ?? cause}${place ? `\n  at ${place.name}\n  ${place.line} | ${lineOf(place)}` : ""}`;
};
export const lineOf = (place) => place.code.find(({ line }) => line === place.line).text.trim();
