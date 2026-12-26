import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { readNewPlaces, VARIABLES } from "./new-places.js";
import { rewriteImports } from "./rewrite-imports.js";

const SKIPPED = /^(node_modules|dist(-.*)?|build|coverage|\..*)$/;
const CODE = /\.[cm]?[jt]sx?$/;
const STYLES = /\.(css|scss|less|html)$/;
const MARKDOWN = /\.mdx?$/;

const filesIn = async (dir) => {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (SKIPPED.test(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await filesIn(path)));
    else if (CODE.test(entry.name) || STYLES.test(entry.name) || MARKDOWN.test(entry.name)) found.push(path);
  }
  return found.sort();
};

const VARIABLE = new RegExp(`(?:${[...VARIABLES.keys()].sort((a, b) => b.length - a.length).join("|")})(?![\\w-])`, "g");
const renameVariables = (code) => {
  const renamed = new Map();
  const result = code.replace(VARIABLE, (name) => {
    renamed.set(name, VARIABLES.get(name));
    return VARIABLES.get(name);
  });
  return { code: result, changes: [...renamed].map(([from, to]) => `${from} -> ${to}`) };
};

/** `theme: { light: ... }`, written right into createApp(). */
const OLD_THEME = /\btheme:\s*\{\s*(light|dark|fontFamily|headingFontFamily|shapes|motion)\s*:/g;

/** Changes the text of one file. Gives back the new text, what changed, and what a person has to do. */
export const migrateText = (name, text, places = readNewPlaces()) => {
  let code = text;
  const changes = [];
  const notes = [];
  if (MARKDOWN.test(name)) {
    code = code.replace(/(^|\n)([ \t]*)(`{3,})(ts|tsx|typescript|js|jsx|javascript)\b([^\n]*\n)([\s\S]*?)(\n[ \t]*\3)/g, (whole, start, indent, fence, language, rest, body, end) => {
      const result = rewriteImports(body, places);
      changes.push(...result.changes);
      return start + indent + fence + language + rest + result.code + end;
    });
  } else if (CODE.test(name)) {
    const result = rewriteImports(code, places);
    changes.push(...result.changes);
    notes.push(...result.notes);
    if (code.includes("compose-typescript")) {
      for (const { index } of code.matchAll(OLD_THEME)) {
        notes.push({ line: code.slice(0, index).split("\n").length, text: 'theme: composeUiTheme({ colors: { primary: { light, dark } }, fonts, corners, motion }) takes the place of { light, dark, ... }. It is in "compose-typescript/ui"' });
      }
    }
    code = result.code;
  }
  const renamed = renameVariables(code);
  return { code: renamed.code, changes: [...changes, ...renamed.changes], notes: notes.sort((a, b) => a.line - b.line) };
};

/** Every file of a folder. With `write: false` nothing is changed. */
export const migrate = async (folder, { write = true } = {}) => {
  if (!(await stat(folder).catch(() => null))?.isDirectory()) throw new Error(`There is no folder ${folder}.`);
  const places = readNewPlaces();
  const [changed, notes] = [[], []];
  for (const path of await filesIn(folder)) {
    const text = await readFile(path, "utf8");
    if (!text.includes("compose-typescript") && !text.includes("--k-")) continue;
    const file = relative(process.cwd(), path) || path;
    const result = migrateText(path, text, places);
    notes.push(...result.notes.map((note) => ({ file, ...note })));
    if (result.code === text) continue;
    changed.push({ file, changes: result.changes });
    if (write) await writeFile(path, result.code);
  }
  return { changed, notes };
};
