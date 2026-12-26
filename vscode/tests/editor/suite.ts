import * as assert from "node:assert/strict";
import * as vscode from "vscode";
import { startTypeScript7 } from "./typescript-7.ts";

/** A small runner, so no test library has to be loaded into the editor. */
const tests: [string, () => Promise<void>][] = [];
const test = (name: string, run: () => Promise<void>): void => void tests.push([name, run]);

const site = (): vscode.Uri => vscode.Uri.joinPath(vscode.workspace.workspaceFolders![0].uri, "apps/site/src");
const open = async (path: string): Promise<vscode.TextEditor> => vscode.window.showTextDocument(vscode.Uri.joinPath(site(), path));
/** A new file with this text, which is never saved. `|` is the cursor, and `«»` a selection. */
let count = 0;
const write = async (marked: string): Promise<vscode.TextEditor> => {
  const uri = vscode.Uri.joinPath(site(), `scratch-${count++}.ts`);
  await vscode.workspace.fs.writeFile(uri, Buffer.from(marked.replace(/[|«»]/g, "")));
  const editor = await vscode.window.showTextDocument(uri);
  const place = (sign: string, less = 0): vscode.Position => editor.document.positionAt(marked.indexOf(sign) - less);
  editor.selection = marked.includes("|") ? new vscode.Selection(place("|"), place("|")) : marked.includes("«") ? new vscode.Selection(place("«"), place("»", 1)) : editor.selection;
  return editor;
};
const waitFor = async <T>(ask: () => T | Promise<T>, what: string, time = 30_000): Promise<NonNullable<T>> => {
  const end = Date.now() + time;
  for (;;) {
    const value = await ask();
    if (value) return value as NonNullable<T>;
    if (Date.now() > end) throw new Error(`Waited for ${what}.`);
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
};
const run = <T>(command: string, ...values: unknown[]): Thenable<T> => vscode.commands.executeCommand<T>(command, ...values);
const hints = (uri: vscode.Uri): vscode.Diagnostic[] => vscode.languages.getDiagnostics(uri).filter(({ source }) => source === "compose-typescript");

/** The editor gives up on a question when the file changes meanwhile, and asks again. */
const fixAt = (uri: vscode.Uri, range: vscode.Range, title: string): Promise<vscode.CodeAction> => waitFor(
  () => run<vscode.CodeAction[]>("vscode.executeCodeActionProvider", uri, range, vscode.CodeActionKind.QuickFix.value).then((found) => found.find((each) => each.title === title), () => null), title);

const NONE = new vscode.SemanticTokens(new Uint32Array());
/** Every colored word as "word: type", as the editor itself gets it. */
const colorsOf = async ({ document }: vscode.TextEditor): Promise<string[]> => {
  const legend = await run<vscode.SemanticTokensLegend>("vscode.provideDocumentSemanticTokensLegend", document.uri);
  // Like the editor itself: somebody who is busy is asked again.
  const tokens = await waitFor(() => run<vscode.SemanticTokens>("vscode.provideDocumentSemanticTokens", document.uri).then((found) => found ?? NONE, () => null), "colors");
  const found: string[] = [];
  let [line, character] = [0, 0];
  for (let i = 0; tokens && i < tokens.data.length; i += 5) {
    const [down, right, length, type] = tokens.data.slice(i, i + 5);
    character = down ? right : character + right;
    line += down;
    found.push(`${document.getText(new vscode.Range(line, character, line, character + length))}: ${legend.tokenTypes[type]}`);
  }
  return found;
};

test("starts with a file of a project in a monorepo, and not before", async () => {
  const extension = vscode.extensions.all.find(({ id }) => id.endsWith(".compose-typescript"))!;
  assert.equal(extension.isActive, false);
  const editor = await vscode.window.showTextDocument(vscode.Uri.joinPath(site(), "../../../tools/index.ts"));
  await waitFor(() => extension.isActive, "the extension");
  await new Promise((resolve) => setTimeout(resolve, 300));
  const list = await run<vscode.CompletionList>("vscode.executeCompletionItemProvider", editor.document.uri, new vscode.Position(1, 0));
  assert.ok(!list.items.some(({ label }) => typeof label === "object" && label.label === "cpage"));
  assert.ok(!(await colorsOf(editor)).some((each) => each.endsWith("composable")));
});

test("composables have a color of their own, and everything else keeps the one of TypeScript", async () => {
  const editor = await open("pages/index.ts");
  const colors = await waitFor(async () => {
    const found = await colorsOf(editor);
    return found.includes("product: parameter") && found.includes("Column: composable") && found;
  }, "both kinds of colors");
  for (const each of ["ProductPage: composable", "remember: composable", "PriceTag: composable", "Button: composable", "Text: composable", "amount: variable", "name: property", "Product: interface"]) assert.ok(colors.includes(each), `${each}\n${colors.join("\n")}`);
  assert.equal(colors.filter((each) => each === "Text: composable").length, 3);
});

test("stays in front of a language server that starts later, as the one of TypeScript 7 does", async () => {
  const editor = await open("pages/index.ts");
  const legend = new vscode.SemanticTokensLegend(["function"], []);
  const other = {
    provideDocumentSemanticTokens: () => new vscode.SemanticTokens(new Uint32Array([10, 8, 6, 0, 0])),
    provideDocumentRangeSemanticTokens: () => new vscode.SemanticTokens(new Uint32Array([10, 8, 6, 0, 0])),
  };
  const added = vscode.Disposable.from(
    vscode.languages.registerDocumentSemanticTokensProvider("typescript", other, legend), vscode.languages.registerDocumentRangeSemanticTokensProvider("typescript", other, legend));
  const colors = await waitFor(async () => {
    const found = await colorsOf(editor);
    return found.includes("Column: composable") && found.includes("amount: function") && found;
  }, "both kinds of colors");
  assert.ok(colors.includes("Text: composable"));
  added.dispose();
});

test("underlines a mistake while typing, and fixes it", async () => {
  const editor = await write(`import { LocalRouter } from "compose-typescript";
import { Button, Text } from "compose-typescript/ui";

export const Back = () => {
  Button({ onClick: () => {} }, () => Text("Back"));
};
`);
  await editor.edit((builder) => builder.insert(new vscode.Position(4, 27), 'LocalRouter.current.navigate("/")'));
  const { uri } = editor.document;
  const [hint] = await waitFor(() => (hints(uri).length ? hints(uri) : null), "the hint");
  assert.match(hint.message, /LocalRouter\.current is called in onClick/);
  assert.equal(hint.code, "composable-in-callback");
  assert.equal(editor.document.getText(hint.range), "LocalRouter.current");
  const fix = await fixAt(uri, hint.range, "Read LocalRouter.current before, while composing");
  await run(fix.command!.command, ...fix.command!.arguments!);
  assert.match(editor.document.getText(), /\n {2}const router = LocalRouter\.current;\n {2}Button\(\{ onClick: \(\) => \{router\.navigate/);
  await waitFor(() => !hints(uri).length, "the hint to go away");
});

test("renames in every file", async () => {
  const editor = await open("counter.ts");
  const { uri } = editor.document;
  const [hint] = await waitFor(() => (hints(uri).length ? hints(uri) : null), "the hint");
  const fix = await fixAt(uri, hint.range, "Rename it to Counter in every file");
  await run(fix.command!.command, ...fix.command!.arguments!);
  assert.match(editor.document.getText(), /export const Counter = /);
  const other = await vscode.workspace.openTextDocument(vscode.Uri.joinPath(site(), "uses-counter.ts"));
  assert.equal(other.getText().match(/\bCounter\b/g)?.length, 3);
});

test("surrounds what is selected, in one step of undo, with the indentation of the file", async () => {
  const before = 'import { Column } from "compose-typescript";\nimport { Text } from "compose-typescript/ui";\n\nexport const A = () => {\n    Column(() => {\n        «Text("a");\n        Text("b");»\n    });\n};\n';
  const editor = await write(before);
  await run("composeTypescript.surroundWithCard");
  assert.equal(editor.document.getText(), 'import { Column } from "compose-typescript";\nimport { Card, Text } from "compose-typescript/ui";\n\nexport const A = () => {\n    Column(() => {\n        Card(() => {\n            Text("a");\n            Text("b");\n        });\n    });\n};\n');
  assert.equal(editor.document.getText(editor.selection), "Card");
  await run("undo");
  assert.equal(editor.document.getText(), before.replace(/[«»]/g, ""));
});

test("asks which composable, and which modifier", async () => {
  const editor = await write('import { Text } from "compose-typescript/ui";\n\nexport const Frame = (content: () => void) => content();\nexport const A = () => Te|xt("a");\n');
  const accept = async (command: string): Promise<void> => {
    const done = run(command);
    // The list needs a moment, and says nothing when it is there.
    await waitFor(async () => {
      await new Promise((resolve) => setTimeout(resolve, 400));
      await run("workbench.action.acceptSelectedQuickOpenItem");
      return Promise.race([done.then(() => true), new Promise((resolve) => setTimeout(() => resolve(false), 200))]);
    }, "an answer");
  };
  await accept("composeTypescript.surroundWith");
  assert.match(editor.document.getText(), /export const A = \(\) => Column\(\(\) => Text\("a"\)\);/);
  await run("composeTypescript.surroundWith", "Frame");
  assert.match(editor.document.getText(), /export const A = \(\) => Frame\(\(\) => Column\(\(\) => Text\("a"\)\)\);/);
  const at = editor.document.positionAt(editor.document.getText().lastIndexOf("Text") + 1);
  editor.selection = new vscode.Selection(at, at);
  await accept("composeTypescript.addModifier");
  assert.match(editor.document.getText(), /Text\("a", \{ modifier: Modifier\.clickable\(\) \}\)/);
});

test("offers its commands in the menu for refactoring", async () => {
  const editor = await write('import { Column } from "compose-typescript";\nimport { Text } from "compose-typescript/ui";\n\nexport const A = () => {\n  Column(() => {\n    Te|xt("a");\n  });\n};\n');
  const actions = await run<vscode.CodeAction[]>("vscode.executeCodeActionProvider", editor.document.uri, editor.selection, "refactor");
  const titles = actions.map(({ title }) => title);
  for (const title of ["Surround with Row", "Surround with another composable...", "Remove Column, and keep what is inside", "Extract into a composable...", "Add a modifier..."]) assert.ok(titles.includes(title), titles.join("\n"));
  const remove = actions.find(({ title }) => title.startsWith("Remove Column"))!;
  await run(remove.command!.command, ...remove.command!.arguments!);
  assert.equal(editor.document.getText(), 'import { Text } from "compose-typescript/ui";\n\nexport const A = () => {\n  Text("a");\n};\n');
});

test("adds a modifier to a composable of another file", async () => {
  const editor = await write('import { PriceTag } from "./price-tag.ts";\n\nexport const A = () => Price|Tag({ amount: 1 });\n');
  await run("composeTypescript.addModifier", undefined, "padding");
  assert.equal(editor.document.getText(), 'import { Modifier } from "compose-typescript";\nimport { PriceTag } from "./price-tag.ts";\n\nexport const A = () => PriceTag({ amount: 1, modifier: Modifier.padding(16) });\n');
  assert.equal(editor.document.getText(editor.selection), "16");
});

test("extracts a composable with the types that TypeScript knows", async () => {
  const editor = await write(`import { Column, mutableStateOf, remember } from "compose-typescript";
import { Text } from "compose-typescript/ui";

export const Cart = ({ title }: { title: string }) => {
  const count = remember(() => mutableStateOf(0));
  const add = (many: number) => { count.value += many; };
  Column(() => {
    «Text(title, { modifier: undefined });
    if (count.value > 1) Text(\`\${add.name}\`);»
  });
};
`);
  // TypeScript has to know the file first.
  await waitFor(async () => {
    const [hover] = await run<vscode.Hover[]>("vscode.executeHoverProvider", editor.document.uri, new vscode.Position(4, 9));
    return hover?.contents.some((c) => typeof c === "object" && c.value.includes("MutableState<number>"));
  }, "TypeScript");
  await run("composeTypescript.extractComposable", undefined, "CartText");
  assert.match(editor.document.getText(), /import \{ Column, type MutableState, mutableStateOf, remember \}/);
  assert.match(editor.document.getText(), /\nconst CartText = \(title: string, count: MutableState<number>, add: \(many: number\) => void\) => \{\n {2}Text\(title/);
  assert.match(editor.document.getText(), /\n {4}CartText\(title, count, add\);\n/);
});

test("snippets bring their imports along", async () => {
  const take = async (editor: vscode.TextEditor, name: string): Promise<string> => {
    const list = await run<vscode.CompletionList>("vscode.executeCompletionItemProvider", editor.document.uri, editor.selection.active);
    const item = list.items.find(({ label }) => typeof label === "object" && label.label === name)!;
    if (item.additionalTextEdits?.length) {
      const edit = new vscode.WorkspaceEdit();
      edit.set(editor.document.uri, item.additionalTextEdits);
      await vscode.workspace.applyEdit(edit);
    }
    await editor.insertSnippet(item.insertText as vscode.SnippetString, editor.document.lineAt(editor.selection.active.line).range);
    return editor.document.getText();
  };
  const page = await take(await write("cpage|"), "cpage");
  assert.ok(page.startsWith('import type { PageMeta } from "compose-typescript";\nimport { Text } from "compose-typescript/ui";\n\nexport const meta: PageMeta = { title: "About"'), page);
  const component = await take(await write('import { Column } from "compose-typescript";\n\nccomp|\n'), "ccomp");
  assert.ok(component.startsWith('import { Column } from "compose-typescript";\nimport { Text } from "compose-typescript/ui";\n\nexport const Greeting = (name: string) => {\n  Text(name);\n};\n'), component);
});

test("tells about a composable, and links to its page", async () => {
  const editor = await open("pages/index.ts");
  const at = editor.document.positionAt(editor.document.getText().indexOf("Button({") + 2);
  const texts = async (place: vscode.Position): Promise<string> =>
    (await run<vscode.Hover[]>("vscode.executeHoverProvider", editor.document.uri, place)).flatMap(({ contents }) => contents.map((c) => (typeof c === "string" ? c : c.value))).join("\n");
  assert.match(await texts(at), /Composable of Compose UI · \[Button in the documentation\]\(https:\/\/ahmadnathanfirdaus\.github\.io\/compose-typescript\/.+\)/);
  assert.match(await texts(editor.document.positionAt(editor.document.getText().indexOf("PriceTag({") + 2)), /Composable of this project/);
  // The theme of the project changes the accent, and this color is made of it.
  assert.match(await texts(editor.document.positionAt(editor.document.getText().indexOf("primaryText") + 2)), /`#[\da-f]{6}` on light pages, `#[\da-f]{6}` on dark ones/);
});

test("shows colors, and writes them the way they are written", async () => {
  const editor = await open("theme.ts");
  const colors = await run<vscode.ColorInformation[]>("vscode.executeDocumentColorProvider", editor.document.uri);
  assert.equal(colors.length, 6);
  const shown = await run<vscode.ColorPresentation[]>("vscode.executeColorPresentationProvider", colors[0].color, { uri: editor.document.uri, range: colors[0].range });
  assert.deepEqual(shown.map(({ label }) => label), ["#16211d", "rgb(22 33 29)", "oklch(0.236 0.017 170.4)"]);
});

test("can be switched off", async () => {
  const settings = vscode.workspace.getConfiguration("composeTypescript");
  const editor = await open("pages/index.ts");
  await settings.update("composableColor.enabled", false, vscode.ConfigurationTarget.Global);
  await waitFor(async () => !(await colorsOf(editor)).some((each) => each.endsWith("composable")), "the color to go away");
  await settings.update("composableColor.enabled", undefined, vscode.ConfigurationTarget.Global);
  await waitFor(async () => (await colorsOf(editor)).includes("Column: composable"), "the color to come back");
});

test("stays quick in a file of 1,500 lines", async () => {
  const part = (i: number): string => `const Part${i} = ({ title, count }: { title: string; count: number }) => {
  const open = remember(() => mutableStateOf(false));
  Column({ modifier: Modifier.padding(16).background("#f0f2f5") }, () => {
    Text(title, { color: Colors.muted });
    if (open.value) {
      Row(() => {
        Text(\`\${count} of ${i}\`);
        Button({ onClick: () => { open.value = false; } }, () => Text("Close"));
      });
    }
    for (const each of [1, 2, 3]) Text(String(each * count));
  });
};\n`;
  const code = `import { Column, Modifier, Row, mutableStateOf, remember } from "compose-typescript";\nimport { Button, Colors, Text } from "compose-typescript/ui";\n${Array.from({ length: 116 }, (_, i) => part(i)).join("")}`;
  const editor = await write(code);
  await waitFor(async () => (await colorsOf(editor)).includes("title: parameter"), "TypeScript");
  const times: number[] = [];
  const line = 10;
  for (let i = 0; i < 10; i++) {
    await editor.edit((builder) => builder.insert(new vscode.Position(line, 0), "\n"));
    const start = performance.now();
    await colorsOf(editor);
    times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  console.log(`      ${editor.document.lineCount} lines: all colors, ours and those of TypeScript, in ${times[5].toFixed(0)} ms (slowest ${times[9].toFixed(0)} ms).`);
  assert.ok(times[5] < 1000);
});

const runAll = async (): Promise<void> => {
  let failed = 0;
  const tsc = process.env.COMPOSE_TSC;
  const native = tsc ? startTypeScript7(tsc) : null;
  for (const [name, each] of tests) {
    try {
      await each();
      console.log(`  ok  ${name}`);
    } catch (error) {
      failed++;
      console.log(`FAIL  ${name}\n${(error as Error).stack}`);
    }
    await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
  }
  console.log(`${tests.length - failed} of ${tests.length} passed in VS Code ${vscode.version}${native ? " with TypeScript 7" : ""}.`);
  (await native)?.dispose();
  if (failed) throw new Error(`${failed} failed.`);
};
export { runAll as run };
