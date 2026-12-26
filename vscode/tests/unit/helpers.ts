import { globSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { applyEdits, isRefusal, type Change, type Refusal } from "../../src/code/edits.ts";
import { isSource, readSource, type Source } from "../../src/code/tree.ts";

export const FRAMEWORK = resolve(import.meta.dirname, "../../..");

export const sourceOf = (code: string): Source => {
  const source = readSource(code);
  if (!isSource(source)) throw new Error(`Line ${source.line}: ${source.message}\n${code}`);
  return source;
};
/** Reads `|` as the cursor, or `«` and `»` around a selection. */
export const at = (marked: string): { source: Source; start: number; end: number } => {
  const code = marked.replace(/[|«»]/g, "");
  const cursor = marked.indexOf("|");
  if (cursor >= 0) return { source: sourceOf(code), start: cursor, end: cursor };
  return { source: sourceOf(code), start: marked.indexOf("«"), end: marked.indexOf("»") - 1 };
};
/** The new text, with `«` and `»` around what is selected then. */
export const result = (source: Source, change: Change | Refusal): string => {
  if (isRefusal(change)) return `! ${change.problem}`;
  const code = applyEdits(source.code, change.edits);
  sourceOf(code); // it is still right
  if (!change.selection) return code;
  const { start, end } = change.selection;
  return `${code.slice(0, start)}«${code.slice(start, end)}»${code.slice(end)}`;
};

/** Code of this repository that people read as examples. */
export const realFiles = (): [string, string][] =>
  globSync(["website/src/**/*.ts", "website/ui/src/**/*.ts", "create/templates/*/src/**/*.ts"], { cwd: FRAMEWORK, exclude: (file) => /node_modules|\.d\.ts$/.test(String(file)) })
    .map((file) => [file, readFileSync(resolve(FRAMEWORK, file), "utf8")]);
