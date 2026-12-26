import * as vscode from "vscode";
import { checkComposables, type Report } from "../code/compiler.ts";
import { isCode, rangeOf, readOrNull } from "./documents.ts";
import type { Projects } from "./projects.ts";

export const HINT_SOURCE = "compose-typescript";
/** After the last key. */
const DELAY = 250;

/** Underlines mistakes with composables, with the words of the dev server. */
export const createHints = (projects: Projects) => {
  const diagnostics = vscode.languages.createDiagnosticCollection(HINT_SOURCE);
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const reports = new WeakMap<vscode.TextDocument, { version: number; found: Report[] }>();

  /** The mistakes in the text of right now, or null while its syntax is wrong. */
  const reportsOf = (document: vscode.TextDocument): Report[] | null => {
    const known = reports.get(document);
    if (known?.version === document.version) return known.found;
    const source = readOrNull(document);
    if (!source) return null;
    let found: Report[] = [];
    try {
      found = checkComposables(source.ast, source.code);
    } catch (error) {
      console.error("compose-typescript: could not look for mistakes with composables", error);
    }
    reports.set(document, { version: document.version, found });
    return found;
  };
  const check = async (document: vscode.TextDocument): Promise<void> => {
    if (!isCode(document) || !(await projects.of(document))) return diagnostics.delete(document.uri);
    // While the syntax is wrong, TypeScript says so, and what was found before stays.
    const found = document.isClosed ? null : reportsOf(document);
    if (!found) return;
    diagnostics.set(document.uri, found.map(({ rule, name, message, help }) => {
      const diagnostic = new vscode.Diagnostic(rangeOf(document, name.start, name.end), `${message}\n${help}`, vscode.DiagnosticSeverity.Warning);
      diagnostic.source = HINT_SOURCE;
      diagnostic.code = rule;
      return diagnostic;
    }));
  };
  const checkSoon = (document: vscode.TextDocument): void => {
    const key = document.uri.toString();
    clearTimeout(timers.get(key));
    timers.set(key, setTimeout(() => {
      timers.delete(key);
      void check(document);
    }, DELAY));
  };
  const checkAll = (): void => vscode.workspace.textDocuments.forEach((document) => void check(document));

  const listeners = [
    vscode.workspace.onDidOpenTextDocument(check),
    vscode.workspace.onDidChangeTextDocument(({ document, contentChanges }) => { if (contentChanges.length && isCode(document)) checkSoon(document); }),
    vscode.workspace.onDidCloseTextDocument((document) => {
      clearTimeout(timers.get(document.uri.toString()));
      diagnostics.delete(document.uri);
    }),
    projects.onDidChange(checkAll),
  ];
  checkAll();
  return {
    reportsOf,
    dispose: () => {
      timers.forEach((timer) => clearTimeout(timer));
      vscode.Disposable.from(...listeners, diagnostics).dispose();
    },
  };
};
export type Hints = ReturnType<typeof createHints>;
