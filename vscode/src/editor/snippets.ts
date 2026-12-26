import * as vscode from "vscode";
import { isUi } from "../catalog/catalog.ts";
import { addImports } from "../code/imports.ts";
import { layoutOf } from "../code/layout.ts";
import { isSource, readSource } from "../code/tree.ts";
import { importsOf, SNIPPETS } from "../snippets/snippets.ts";
import { isCode, LANGUAGES, toTextEdits } from "./documents.ts";
import type { Projects } from "./projects.ts";

/** Snippets, with the imports they need. They are not contributed as a file, because then they would show up in every project. */
export const createSnippets = (projects: Projects): vscode.Disposable =>
  vscode.languages.registerCompletionItemProvider(LANGUAGES, {
    async provideCompletionItems(document, position) {
      const { text } = document.lineAt(position.line);
      const word = /^\w*$/.exec(text.slice(0, position.character));
      // Each of them is a part of a file of its own, so it starts at the beginning of a line.
      if (!word || text.slice(position.character).trim() || !isCode(document)) return [];
      const project = await projects.of(document);
      if (!project) return [];
      // Without the word that is being typed, which may be anything.
      const from = document.offsetAt(new vscode.Position(position.line, 0));
      const code = document.getText();
      const rest = code.slice(0, from) + " ".repeat(position.character) + code.slice(from + position.character);
      const source = readSource(rest);
      if (!isSource(source)) return [];
      const isFirst = !rest.slice(0, from).trim();
      const { eol } = layoutOf(source);

      return SNIPPETS.map((snippet) => {
        const imports = importsOf(snippet).map((each) => (isUi(each.from) && !project.hasUi ? { ...each, from: "compose-typescript" } : each));
        const item = new vscode.CompletionItem({ label: snippet.prefix, description: snippet.label }, vscode.CompletionItemKind.Snippet);
        item.detail = snippet.detail;
        item.range = new vscode.Range(position.line, 0, position.line, position.character);
        const edits = addImports(source, imports);
        // At the top of a file the imports are a part of the snippet, because two edits cannot be at one place.
        const isTop = isFirst || edits.some(({ start }) => start >= from);
        const head = isTop ? addImports(readTop(), imports).map(({ text: line }) => line).join("") : "";
        if (!isTop) item.additionalTextEdits = toTextEdits(document, edits);
        const body = (head ? `${head.trimEnd()}\n\n` : "") + snippet.body.trimEnd();
        item.insertText = new vscode.SnippetString(eol === "\n" ? body : body.replaceAll("\n", eol));
        item.documentation = new vscode.MarkdownString().appendCodeblock(snippet.body.replace(/\$\{\d:([^{}]*)\}/g, "$1").replace(/\$\d/g, ""), "typescript");
        return item;
      });
    },
  });

const readTop = () => {
  const empty = readSource("");
  if (!isSource(empty)) throw new Error("An empty file is always right.");
  return empty;
};
