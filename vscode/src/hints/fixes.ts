import type { Report } from "../code/compiler.ts";
import type { Change } from "../code/edits.ts";
import { indentAt, layoutOf, lineStart } from "../code/layout.ts";
import type { Source } from "../code/tree.ts";

export interface Fix {
  title: string;
  change?: Change;
  /** Renames in every file, which only the language service of TypeScript can do. */
  rename?: { at: number; name: string };
}

/** A function that other files import cannot be renamed by the check itself, because it reads one file. The editor can. */
const renameEverywhere = (report: Report): Fix[] => {
  const name = report.rule === "lowercase-composable" && !report.fixes.length && /\bCall it (\w+)\./.exec(report.help)?.[1];
  return name ? [{ title: `Rename it to ${name} in every file`, rename: { at: report.name.start, name } }] : [];
};

/** Leaves the line as it is, and says so in the code. */
const keep = (source: Source, { rule, start: place }: Report): Fix => {
  const start = lineStart(source.code, place);
  const { eol } = layoutOf(source);
  const text = `${indentAt(source.code, start)}// compose-ignore ${rule}: reason${eol}`;
  const end = start + text.length - eol.length;
  return { title: `Keep it: ignore ${rule} here`, change: { edits: [{ start, end: start, text }], selection: { start: end - "reason".length, end } } };
};

/** The fixes come from plugin/checks/, so the editor, ESLint, and the dev server never disagree. Two more are only possible in an editor. */
export const fixesFor = (source: Source, report: Report): Fix[] =>
  [...report.fixes.map(({ title, edits }) => ({ title, change: { edits } })), ...renameEverywhere(report), keep(source, report)];
