import * as vscode from "vscode";
import { createCodeActions } from "./editor/code-actions.ts";
import { createCommands } from "./editor/commands.ts";
import { isCode } from "./editor/documents.ts";
import { createHints, type Hints } from "./editor/hints.ts";
import { createHover } from "./editor/hover.ts";
import { createProjects } from "./editor/projects.ts";
import { createComposableColors } from "./editor/semantic-tokens.ts";
import { createSnippets } from "./editor/snippets.ts";
import { createColorPicker, createSwatches } from "./editor/swatches.ts";
import { createTerminalCommands } from "./editor/terminal.ts";
import { createThemes } from "./editor/themes.ts";

const SETTINGS = "composeTypescript";

export const activate = (context: vscode.ExtensionContext): void => {
  const projects = createProjects();
  context.subscriptions.push(projects, createCommands(projects), createTerminalCommands(projects));

  /** Everything that looks at files. Nothing of it runs before the first file of a project with compose-typescript is open. */
  let features: vscode.Disposable | null = null;
  const start = (): void => {
    const isOn = (name: string): boolean => vscode.workspace.getConfiguration(SETTINGS).get(name, true);
    const themes = createThemes();
    const hints: Hints | null = isOn("hints.enabled") ? createHints(projects) : null;
    features = vscode.Disposable.from(
      themes, createCodeActions(projects, hints), createHover(projects, themes), createSnippets(projects),
      ...(hints ? [hints] : []), ...(isOn("composableColor.enabled") ? [createComposableColors(projects)] : []),
      ...(isOn("colorSwatches.enabled") ? [createSwatches(projects, themes), createColorPicker(projects)] : []),
    );
  };

  /** Commands and menus are only there for files they work on. */
  const look = async (document: vscode.TextDocument | undefined): Promise<void> => {
    const isInProject = Boolean(document && isCode(document) && (await projects.of(document)));
    if (isInProject && !features) start();
    if (document === vscode.window.activeTextEditor?.document) await vscode.commands.executeCommand("setContext", "composeTypescript.isProject", isInProject);
  };
  const lookAgain = (): void => vscode.workspace.textDocuments.forEach((document) => void look(document));

  context.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument(look),
    vscode.window.onDidChangeActiveTextEditor((editor) => look(editor?.document)),
    projects.onDidChange(lookAgain),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (!features || !e.affectsConfiguration(SETTINGS)) return;
      features.dispose();
      start();
    }),
    new vscode.Disposable(() => features?.dispose()),
  );
  lookAgain();
};
