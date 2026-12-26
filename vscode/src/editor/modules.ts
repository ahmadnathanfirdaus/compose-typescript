import * as vscode from "vscode";
import type { Parameter } from "../catalog/catalog.ts";
import { functionNamed, parametersOf } from "../code/parameters.ts";
import { isSource, meaningOf, readSource, type Node, type Source } from "../code/tree.ts";
import { read } from "./documents.ts";

const files = new Map<string, { changed: number; source: Source | null }>();

/** Reads another file of the project, as it is in the editor when it is open there. */
export const readFile = async (uri: vscode.Uri): Promise<Source | null> => {
  const open = vscode.workspace.textDocuments.find((d) => d.uri.toString() === uri.toString());
  if (open) {
    const result = read(open);
    return isSource(result) ? result : null;
  }
  try {
    const { mtime } = await vscode.workspace.fs.stat(uri);
    const known = files.get(uri.toString());
    if (known?.changed === mtime) return known.source;
    const result = readSource(new TextDecoder().decode(await vscode.workspace.fs.readFile(uri)), { jsx: uri.path.endsWith("x") });
    const source = isSource(result) ? result : null;
    files.set(uri.toString(), { changed: mtime, source });
    return source;
  } catch {
    return null;
  }
};

/** The file behind `import ... from "./card.ts"`, with or without its ending. Packages and aliases are left alone. */
export const followImport = async (from: vscode.Uri, specifier: string): Promise<{ uri: vscode.Uri; source: Source } | null> => {
  if (!specifier.startsWith(".")) return null;
  const base = vscode.Uri.joinPath(from, "..", specifier);
  const endings = /\.tsx?$/.test(specifier) ? [""] : [".ts", ".tsx", "/index.ts"];
  for (const ending of endings) {
    const uri = base.with({ path: base.path.replace(/\.js$/, "") + ending });
    const source = await readFile(uri);
    if (source) return { uri, source };
  }
  return null;
};

/** How a composable of the project is called, wherever it is written. Undefined when its file cannot be found. */
export const findParameters = async (uri: vscode.Uri, source: Source, name: string, depth = 0): Promise<Parameter[] | undefined> => {
  const own = functionNamed(source, name);
  if (own) return parametersOf(source, own);
  if (depth > 3) return undefined;
  const meaning = meaningOf(source, name);
  const again = (source.ast.body as Node[]).flatMap((s) => (s.type === "ExportNamedDeclaration" && s.source ? s.specifiers.map((e: Node) => ({ from: s.source.value, name: e.exported.name, imported: e.local.name })) : []));
  const next = typeof meaning === "object" && meaning ? { from: meaning.source, imported: meaning.imported } : again.find((e) => e.name === name);
  if (next) {
    const file = await followImport(uri, next.from);
    return file ? findParameters(file.uri, file.source, next.imported, depth + 1) : undefined;
  }
  for (const s of source.ast.body as Node[]) {
    if (s.type !== "ExportAllDeclaration") continue;
    const file = await followImport(uri, s.source.value);
    const found = file && (await findParameters(file.uri, file.source, name, depth + 1));
    if (found) return found;
  }
  return undefined;
};
