import * as vscode from "vscode";
import { callsAt } from "../code/add-modifier.ts";
import { findTarget } from "../code/target.ts";
import { wrappingAt } from "../code/unwrap.ts";
import { fixesFor, type Fix } from "../hints/fixes.ts";
import { applyChange, USUAL } from "./commands.ts";
import { isCode, LANGUAGES, readOrNull } from "./documents.ts";
import { HINT_SOURCE, type Hints } from "./hints.ts";
import type { Projects } from "./projects.ts";

const SURROUND = vscode.CodeActionKind.Refactor.append("surround").append("compose");
const REMOVE = vscode.CodeActionKind.RefactorRewrite.append("compose").append("remove");
const MODIFY = vscode.CodeActionKind.RefactorRewrite.append("compose").append("modifier");
const EXTRACT = vscode.CodeActionKind.RefactorExtract.append("compose");
const KINDS = [vscode.CodeActionKind.QuickFix, SURROUND, REMOVE, MODIFY, EXTRACT];

const action = (title: string, kind: vscode.CodeActionKind, command: string, ...values: unknown[]): vscode.CodeAction => {
  const made = new vscode.CodeAction(title, kind);
  made.command = { title, command: `composeTypescript.${command}`, arguments: values };
  return made;
};

/** Runs the fix of a hint, for a file in the active editor. */
const applyFix = async (uri: vscode.Uri, version: number, fix: Fix): Promise<void> => {
  const editor = vscode.window.activeTextEditor;
  if (!editor || editor.document.uri.toString() !== uri.toString() || editor.document.version !== version) return;
  if (fix.change) return void (await applyChange(editor, fix.change));
  if (!fix.rename) return;
  const position = editor.document.positionAt(fix.rename.at);
  // Other files call it too, and only TypeScript knows them.
  const edit = await vscode.commands.executeCommand<vscode.WorkspaceEdit | undefined>("vscode.executeDocumentRenameProvider", uri, position, fix.rename.name);
  if (edit?.size) await vscode.workspace.applyEdit(edit);
  else void vscode.window.showInformationMessage("TypeScript is not ready to rename yet. Try again in a moment.");
};

export const createCodeActions = (projects: Projects, hints: Hints | null): vscode.Disposable => {
  const provider: vscode.CodeActionProvider = {
    async provideCodeActions(document, range, { diagnostics, only }) {
      const source = isCode(document) && (await projects.of(document)) ? readOrNull(document) : null;
      if (!source) return [];
      const wants = (kind: vscode.CodeActionKind): boolean => !only || only.contains(kind);
      const actions: vscode.CodeAction[] = [];

      for (const diagnostic of wants(vscode.CodeActionKind.QuickFix) ? diagnostics : []) {
        // The text may have moved since it was underlined. The next check comes in a moment.
        const report = diagnostic.source === HINT_SOURCE && hints?.reportsOf(document)?.find(({ rule, name }) => rule === diagnostic.code && document.positionAt(name.start).isEqual(diagnostic.range.start));
        if (!report) continue;
        for (const fix of fixesFor(source, report)) {
          const made = action(fix.title, vscode.CodeActionKind.QuickFix, "applyFix", document.uri, document.version, fix);
          made.diagnostics = [diagnostic];
          actions.push(made);
        }
      }

      const [start, end] = [document.offsetAt(range.start), document.offsetAt(range.end)];
      const target = findTarget(source, start, end);
      if (target && wants(SURROUND)) {
        actions.push(...USUAL.map((name) => action(`Surround with ${name}`, SURROUND, "surroundWith", name, range)), action("Surround with another composable...", SURROUND, "surroundWith", undefined, range));
      }
      const wrapping = wants(REMOVE) && wrappingAt(source, start, end);
      if (wrapping) actions.push(action(`Remove ${wrapping.name}, and keep what is inside`, REMOVE, "removeWrapper", range));
      if (target && wants(EXTRACT)) actions.push(action("Extract into a composable...", EXTRACT, "extractComposable", range));
      if (wants(MODIFY) && callsAt(source, start, end).length) actions.push(action("Add a modifier...", MODIFY, "addModifier", range));
      return actions;
    },
  };
  return vscode.Disposable.from(
    vscode.commands.registerCommand("composeTypescript.applyFix", applyFix),
    vscode.languages.registerCodeActionsProvider(LANGUAGES, provider, { providedCodeActionKinds: KINDS }),
  );
};
