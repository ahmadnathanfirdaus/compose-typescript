import * as vscode from "vscode";

export interface Project {
  /** The folder with the package.json that lists compose-typescript. */
  root: vscode.Uri;
  /** false for 0.1, where everything is imported from "compose-typescript". */
  hasUi: boolean;
}

const NAME = "compose-typescript";
const parentOf = (uri: vscode.Uri): vscode.Uri => vscode.Uri.joinPath(uri, "..");

const readJson = async (uri: vscode.Uri): Promise<any> => {
  try {
    return JSON.parse(new TextDecoder().decode(await vscode.workspace.fs.readFile(uri)));
  } catch {
    return null; // not there, or being written right now
  }
};
const lists = (manifest: any): boolean =>
  manifest?.name === NAME || ["dependencies", "devDependencies", "peerDependencies"].some((kind) => manifest?.[kind]?.[NAME] !== undefined);

/**
 * Which files belong to a project with compose-typescript. Looks at every package.json from the file upwards, so it works in a
 * monorepo, for a folder inside of a project, and before anything is installed.
 */
export const createProjects = () => {
  const folders = new Map<string, Promise<Project | null>>();
  const changed = new vscode.EventEmitter<void>();

  const hasUi = async (from: vscode.Uri): Promise<boolean> => {
    for (let folder = from; ; folder = parentOf(folder)) {
      const manifest = await readJson(vscode.Uri.joinPath(folder, "node_modules", NAME, "package.json"));
      if (manifest) return manifest.exports?.["./ui"] !== undefined;
      if (folder.path === "/" || folder.path === parentOf(folder).path) return true; // not installed yet, so it will be a new one
    }
  };
  const find = async (folder: vscode.Uri): Promise<Project | null> => {
    const manifest = await readJson(vscode.Uri.joinPath(folder, "package.json"));
    if (lists(manifest)) return { root: folder, hasUi: manifest.name === NAME || (await hasUi(folder)) };
    const parent = parentOf(folder);
    return parent.path === folder.path ? null : ofFolder(parent);
  };
  const ofFolder = (folder: vscode.Uri): Promise<Project | null> => {
    const key = folder.toString();
    if (!folders.has(key)) folders.set(key, find(folder));
    return folders.get(key)!;
  };

  const watcher = vscode.workspace.createFileSystemWatcher("**/package.json");
  const forget = (uri: vscode.Uri): void => {
    if (uri.path.includes("/node_modules/") && !uri.path.endsWith(`/node_modules/${NAME}/package.json`)) return;
    folders.clear();
    changed.fire();
  };
  watcher.onDidChange(forget);
  watcher.onDidCreate(forget);
  watcher.onDidDelete(forget);

  return {
    of: ({ uri, isUntitled }: vscode.TextDocument): Promise<Project | null> => {
      const open = vscode.workspace.workspaceFolders?.[0];
      if (isUntitled) return open ? ofFolder(open.uri) : Promise.resolve(null);
      return ofFolder(parentOf(uri));
    },
    ofFolder,
    onDidChange: changed.event,
    dispose: () => {
      watcher.dispose();
      changed.dispose();
    },
  };
};
export type Projects = ReturnType<typeof createProjects>;
