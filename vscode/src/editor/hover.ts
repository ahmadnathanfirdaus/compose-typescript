import * as vscode from "vscode";
import { composableOf, isUi, pageOf } from "../catalog/catalog.ts";
import { toHex } from "../colors/css-color.ts";
import { isComposableName, isValueReturning } from "../code/compiler.ts";
import { calledName } from "../code/target.ts";
import { isFramework, isFunction, meaningAt, nodeAt, type Node, type Source } from "../code/tree.ts";
import { isCode, LANGUAGES, rangeOf, readOrNull } from "./documents.ts";
import type { Projects } from "./projects.ts";
import type { Themes } from "./themes.ts";

/** What TypeScript cannot say about a composable. The types and the comment are in its own part of the hover. */
const describe = (source: Source, node: Node): string | null => {
  if (node.type !== "Identifier" || !isComposableName(node.name)) return null;
  const { name } = node;
  const parent = source.parentOf(node);
  const isCall = calledName(parent) === name && parent!.callee === node;
  const isImport = parent?.type === "ImportSpecifier";
  const isOwn = (parent?.type === "VariableDeclarator" && parent.id === node && isFunction(parent.init)) || (parent?.type === "FunctionDeclaration" && parent.id === node);
  if (!isCall && !isImport && !isOwn) return null;

  const what = isValueReturning(name) ? "Composable that returns a value" : "Composable";
  const meaning = isOwn ? "own" : isImport ? { imported: parent!.imported.name, source: source.parentOf(parent!)!.source.value } : meaningAt(source, name, node);
  if (typeof meaning !== "object" || !meaning || !isFramework(meaning.source)) return isImport ? null : `${what} of this project`;
  const known = composableOf(meaning.imported);
  if (!known) return isCall ? what : null;
  return `${what} of ${isUi(known.from) ? "Compose UI" : "compose-typescript"} · [${meaning.imported} in the documentation](${pageOf(known)})`;
};

export const createHover = (projects: Projects, themes: Themes): vscode.Disposable =>
  vscode.languages.registerHoverProvider(LANGUAGES, {
    async provideHover(document, position) {
      const project = isCode(document) ? await projects.of(document) : null;
      const source = project && readOrNull(document);
      if (!source) return null;
      const at = document.offsetAt(position);
      const node = nodeAt(source, at);
      const text = describe(source, node);
      if (text) return new vscode.Hover(new vscode.MarkdownString(text), rangeOf(document, node.start, node.end));

      const token = (await themes.tokensIn(document.uri, source)).find(({ start, end }) => start <= at && end >= at);
      const value = token && (await themes.paletteOf(project)).colorOf(token.theme, token.color);
      return value ? new vscode.Hover(`\`${toHex(value.light)}\` on light pages, \`${toHex(value.dark)}\` on dark ones`, rangeOf(document, token.start, token.end)) : null;
    },
  });
