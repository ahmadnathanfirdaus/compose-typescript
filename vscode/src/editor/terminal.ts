import * as vscode from "vscode";
import { TEMPLATES } from "../catalog/catalog.ts";
import type { Projects } from "./projects.ts";

/** Runs a command where people can see it, and says whether it ended well. The task takes care of the quotes of each shell. */
const run = async (name: string, command: string, args: string[], cwd: vscode.Uri): Promise<boolean> => {
  const quoted = args.map((value) => ({ value, quoting: vscode.ShellQuoting.Strong }));
  const execution = new vscode.ShellExecution(command, quoted, { cwd: cwd.fsPath });
  const scope = vscode.workspace.workspaceFolders?.length ? vscode.TaskScope.Workspace : vscode.TaskScope.Global;
  const task = new vscode.Task({ type: "compose-typescript" }, scope, name, "compose-typescript", execution, []);
  task.presentationOptions = { reveal: vscode.TaskRevealKind.Always, focus: true, clear: true };
  const ended = new Promise<number | undefined>((resolve) => {
    const listener = vscode.tasks.onDidEndTaskProcess(({ execution: { task: each }, exitCode }) => {
      if (each.name !== name || each.source !== "compose-typescript") return;
      listener.dispose();
      resolve(exitCode);
    });
  });
  await vscode.tasks.executeTask(task);
  return (await ended) === 0;
};

/** The web version has no terminal, and neither do folders that are not on a disk. */
const hasTerminal = (): boolean => {
  if (vscode.env.uiKind === vscode.UIKind.Desktop || vscode.env.remoteName) return true;
  void vscode.window.showInformationMessage("This needs a terminal, which VS Code in the browser does not have.");
  return false;
};

/** What `npm` is started with. */
const createArguments = (name: string, template: string): string[] => ["create", "compose-typescript@latest", name, "--", "--template", template];

const newProject = async (): Promise<void> => {
  if (!hasTerminal()) return;
  const picked = await vscode.window.showOpenDialog({
    canSelectFolders: true, canSelectFiles: false, openLabel: "Create it here", title: "Where should the folder of the new project go?",
    defaultUri: vscode.workspace.workspaceFolders?.[0]?.uri,
  });
  const parent = picked?.[0];
  if (!parent) return;
  const name = await vscode.window.showInputBox({
    title: "New project", prompt: "Name of the folder", value: "my-app",
    validateInput: async (value) => {
      if (!/^[\w.-][\w. -]*$/.test(value) || /^\.+$/.test(value)) return "Use letters, digits, spaces, dots, and dashes.";
      const files = await vscode.workspace.fs.readDirectory(vscode.Uri.joinPath(parent, value)).then((found) => found, () => []);
      return files.length ? `There are files in ${value} already.` : null;
    },
  });
  if (!name) return;
  const template = await vscode.window.showQuickPick(Object.entries(TEMPLATES).map(([label, detail]) => ({ label, detail })), { title: "New project", placeHolder: "What should it start from?" });
  if (!template) return;

  if (!(await run("New project", "npm", createArguments(name, template.label), parent))) {
    return void vscode.window.showErrorMessage("The project was not created. The terminal says why.");
  }
  const open = "Open it";
  const chosen = await vscode.window.showInformationMessage(`${name} is ready. Next: npm install, and npm run dev.`, open, "Open in a new window");
  if (chosen) await vscode.commands.executeCommand("vscode.openFolder", vscode.Uri.joinPath(parent, name), { forceNewWindow: chosen !== open });
};

const migrate = (projects: Projects) => async (): Promise<void> => {
  if (!hasTerminal()) return;
  // It runs code of the project, and changes its files.
  if (!vscode.workspace.isTrusted) return void vscode.window.showInformationMessage("Trust this folder first. The command runs code from it.");
  const editor = vscode.window.activeTextEditor;
  const folder = vscode.workspace.workspaceFolders?.[0];
  const project = (editor && (await projects.of(editor.document))) ?? (folder && (await projects.ofFolder(folder.uri)));
  if (!project) return void vscode.window.showInformationMessage("Open a file of the project that should move, and try again.");
  // The command is a part of 0.2, so with 0.1 the terminal would only say that it is not there.
  if (!project.hasUi) return void vscode.window.showInformationMessage("This project still has compose-typescript 0.1. Install the new version first: npm install compose-typescript@latest");
  const [check, change] = ["Only show what would change", "Change the files"];
  const chosen = await vscode.window.showInformationMessage("Move from 0.1 to the imports and CSS variables of 0.2?", {
    modal: true, detail: `${project.root.fsPath}\n\nInstall compose-typescript 0.2 first, and commit your work, so you can look at the difference.`,
  }, check, change);
  if (!chosen) return;
  await vscode.workspace.saveAll(false);
  await run("Move from 0.1", "npx", ["compose-typescript", "migrate", ...(chosen === check ? ["--check"] : [])], project.root);
};

export const createTerminalCommands = (projects: Projects): vscode.Disposable => vscode.Disposable.from(
  vscode.commands.registerCommand("composeTypescript.newProject", newProject),
  vscode.commands.registerCommand("composeTypescript.migrate", migrate(projects)),
);
