import * as vscode from "vscode";
import { createPalette, findTokens, readThemeNames, readThemes, type Palette, type ThemeNames, type TokenUse } from "../colors/theme-values.ts";
import { isFramework, type Node, type Source } from "../code/tree.ts";
import { isCode } from "./documents.ts";
import { followImport, readFile } from "./modules.ts";
import type { Project } from "./projects.ts";

/** Themes are in files with these names, so the rest of a project does not have to be read. */
const FILES = "**/{*theme*,*Theme*,*colors*,*Colors*,*tokens*,main,app}.{ts,tsx}";
const NOT_IN = "**/{node_modules,dist,build,.git}/**";
const MOST_FILES = 60;
const DEFINES = /\b(?:defineTheme|composeUiTheme)\s*\(/;

/** The colors of the themes in each project. */
export const createThemes = () => {
  const palettes = new Map<string, Promise<Palette>>();
  const changed = new vscode.EventEmitter<void>();

  const load = async (root: vscode.Uri): Promise<Palette> => {
    const uris = await vscode.workspace.findFiles(new vscode.RelativePattern(root, FILES), NOT_IN, MOST_FILES);
    const sources = await Promise.all(uris.sort((a, b) => (a.path < b.path ? -1 : 1)).map(readFile));
    return createPalette(sources.flatMap((source) => (source && DEFINES.test(source.code) ? readThemes(source) : [])));
  };
  const forget = (): void => {
    if (!palettes.size) return;
    palettes.clear();
    changed.fire();
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const watcher = vscode.workspace.createFileSystemWatcher(FILES);
  const listeners = [
    watcher, watcher.onDidChange(forget), watcher.onDidCreate(forget), watcher.onDidDelete(forget),
    // Colors follow while a theme is being written, and not only once it is saved.
    vscode.workspace.onDidChangeTextDocument(({ document }) => {
      if (!isCode(document) || !DEFINES.test(document.getText())) return;
      clearTimeout(timer);
      timer = setTimeout(forget, 300);
    }),
  ];

  /** The themes that a file takes from others: `import { theme } from "./theme.ts"`. */
  const importedNames = async (uri: vscode.Uri, source: Source): Promise<{ themes: ThemeNames; colors: ThemeNames }> => {
    const themes: ThemeNames = new Map();
    const colors: ThemeNames = new Map();
    for (const statement of source.ast.body as Node[]) {
      if (statement.type !== "ImportDeclaration" || isFramework(statement.source.value)) continue;
      const used = statement.specifiers.filter((s: Node) => s.type === "ImportSpecifier" && new RegExp(`\\b${s.local.name}\\.\\w`).test(source.code));
      const file = used.length ? await followImport(uri, statement.source.value) : null;
      if (!file || !/\bcolors\b/.test(file.source.code)) continue;
      const names = readThemeNames(file.source);
      for (const { local, imported } of used) {
        const [theme, set] = [names.themes.get(imported.name), names.colors.get(imported.name)];
        if (theme) themes.set(local.name, theme);
        if (set) colors.set(local.name, set);
      }
    }
    return { themes, colors };
  };

  return {
    paletteOf: ({ root }: Project): Promise<Palette> => {
      const key = root.toString();
      if (!palettes.has(key)) palettes.set(key, load(root));
      return palettes.get(key)!;
    },
    tokensIn: async (uri: vscode.Uri, source: Source): Promise<TokenUse[]> =>
      (/\bColors\.\w|\.colors\b|\bcolors\.\w/.test(source.code) ? findTokens(source, readThemeNames(source, await importedNames(uri, source))) : []),
    onDidChange: changed.event,
    dispose: () => {
      clearTimeout(timer);
      vscode.Disposable.from(...listeners, changed).dispose();
    },
  };
};
export type Themes = ReturnType<typeof createThemes>;
