import * as vscode from "vscode";
import type { Edit } from "../code/edits.ts";
import { isSource, readSource, type Source, type SyntaxProblem } from "../code/tree.ts";

export const LANGUAGES = ["typescript", "typescriptreact"];
/** Files of people, and not the old version in a comparison or what a tool prints. */
export const isCode = ({ languageId, uri }: vscode.TextDocument): boolean =>
  LANGUAGES.includes(languageId) && !/^(git|output|vscode-local-history|search-editor)$/.test(uri.scheme) && !uri.path.includes("/node_modules/");

const cache = new WeakMap<vscode.TextDocument, { version: number; result: Source | SyntaxProblem }>();
/** Every feature asks for the same tree, so a version of a file is read once. */
export const read = (document: vscode.TextDocument): Source | SyntaxProblem => {
  const known = cache.get(document);
  if (known?.version === document.version) return known.result;
  const result = readSource(document.getText(), { jsx: document.languageId === "typescriptreact" });
  cache.set(document, { version: document.version, result });
  return result;
};
export const readOrNull = (document: vscode.TextDocument): Source | null => {
  const result = read(document);
  return isSource(result) ? result : null;
};

export const rangeOf = (document: vscode.TextDocument, start: number, end: number): vscode.Range => new vscode.Range(document.positionAt(start), document.positionAt(end));
export const toTextEdits = (document: vscode.TextDocument, edits: Edit[]): vscode.TextEdit[] =>
  edits.map(({ start, end, text }) => new vscode.TextEdit(rangeOf(document, start, end), text));
