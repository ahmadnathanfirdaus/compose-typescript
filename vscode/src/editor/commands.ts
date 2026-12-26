import * as vscode from "vscode";
import { allComposables, composableOf, isUi, MODIFIERS, type Parameter } from "../catalog/catalog.ts";
import { addModifier, callsAt } from "../code/add-modifier.ts";
import { isComposableName, isValueReturning } from "../code/compiler.ts";
import { isRefusal, type Change, type Refusal } from "../code/edits.ts";
import { extract, planExtraction, typeFromHover, whyNotAName } from "../code/extract.ts";
import { surround, type Wrapper } from "../code/surround.ts";
import { calledName, findTarget } from "../code/target.ts";
import { declaredBy, isFramework, isSource, meaningOf, type Node, type Source } from "../code/tree.ts";
import { unwrap } from "../code/unwrap.ts";
import { rangeOf, read } from "./documents.ts";
import { findParameters } from "./modules.ts";
import type { Project, Projects } from "./projects.ts";

/** The ones that are asked for most, in the order of the menu. */
export const USUAL = ["Column", "Row", "Box", "Card", "AnimatedVisibility"];

const say = (text: string): void => void vscode.window.showInformationMessage(text);
const takesContent = (parameters: Parameter[] | undefined): boolean => parameters?.some(({ kind }) => kind === "content") ?? false;

/** Makes the edits as one step of undo, and selects what people are likely to change next. */
export const applyChange = async (editor: vscode.TextEditor, { edits, selection, note }: Change): Promise<boolean> => {
  const { document } = editor;
  const isDone = await editor.edit((builder) => {
    for (const { start, end, text } of edits) {
      if (start === end) builder.insert(document.positionAt(start), text);
      else builder.replace(rangeOf(document, start, end), text);
    }
  });
  if (isDone && selection) {
    const range = rangeOf(document, selection.start, selection.end);
    editor.selection = new vscode.Selection(range.start, range.end);
    editor.revealRange(range, vscode.TextEditorRevealType.InCenterIfOutsideViewport);
  }
  if (note) say(note);
  return isDone;
};

interface Place {
  editor: vscode.TextEditor;
  source: Source;
  project: Project;
  start: number;
  end: number;
}

/** What goes around something, with the import that this file needs for it. */
const wrapperFor = async ({ source, project, editor }: Place, name: string): Promise<Wrapper | Refusal> => {
  const meaning = meaningOf(source, name);
  const isKnown = !meaning || (typeof meaning === "object" && isFramework(meaning.source));
  const known = isKnown ? composableOf(typeof meaning === "object" && meaning ? meaning.imported : name) : undefined;
  const parameters = known?.parameters ?? (await findParameters(editor.document.uri, source, name));
  if (!meaning && !known) return { problem: `${name} is not known here. Import it first.` };
  if (parameters && !takesContent(parameters)) return { problem: `${name} takes no content.` };
  // In 0.1 everything came from one place.
  const from = known && (project.hasUi || !isUi(known.from) ? known.from : "compose-typescript");
  return { name, parameters: parameters ?? [{ kind: "content" }], ...(!meaning && from && { from }) };
};

/** Asks for any composable that takes content. One that is not in the list can be typed. */
const askForWrapper = async (place: Place): Promise<string | undefined> => {
  const { source, editor } = place;
  const own = (source.ast.body as Node[]).flatMap((s) => (s.type === "ImportDeclaration" ? (isFramework(s.source.value) || s.importKind === "type" ? [] : s.specifiers.map((e: Node) => e.local.name)) : declaredBy(s)))
    .filter((name: string) => isComposableName(name) && !isValueReturning(name));
  const ofProject = (await Promise.all(own.map(async (name) => (takesContent(await findParameters(editor.document.uri, source, name)) ? [name] : [])))).flat();
  const item = (name: string, description: string, detail?: string): vscode.QuickPickItem => ({ label: name, description, ...(detail && { detail }) });
  const known = allComposables().filter(([name, { parameters }]) => takesContent(parameters) && !USUAL.includes(name) && !ofProject.includes(name))
    .map(([name, { from, doc }]) => item(name, isUi(from) ? "Compose UI" : "framework", doc));
  const line = (label: string): vscode.QuickPickItem => ({ label, kind: vscode.QuickPickItemKind.Separator });
  const items = [
    ...USUAL.map((name) => item(name, isUi(composableOf(name)!.from) ? "Compose UI" : "framework")),
    ...(ofProject.length ? [line("This project"), ...ofProject.map((name) => item(name, "in this file"))] : []), line("More"), ...known,
  ];
  const picker = vscode.window.createQuickPick();
  picker.items = items;
  picker.placeholder = "Surround with which composable?";
  picker.matchOnDescription = true;
  picker.onDidChangeValue((value) => {
    const isNew = isComposableName(value) && /^[A-Z]\w*$/.test(value) && meaningOf(source, value) !== null && !items.some(({ label }) => label === value);
    picker.items = isNew ? [...items, item(value, "from this file")] : items;
  });
  return new Promise((resolve) => {
    picker.onDidAccept(() => {
      resolve(picker.selectedItems[0]?.label);
      picker.hide();
    });
    picker.onDidHide(() => {
      resolve(undefined);
      picker.dispose();
    });
    picker.show();
  });
};

const askForModifier = async (): Promise<{ name: string; start?: string } | undefined> => {
  const picked = await vscode.window.showQuickPick(
    MODIFIERS.map(({ name, signature, start, doc }) => ({ label: name, description: signature, detail: doc, name, start })),
    { placeHolder: "Which modifier?", matchOnDetail: true },
  );
  return picked && { name: picked.name, ...(picked.start && { start: picked.start }) };
};

export const createCommands = (projects: Projects): vscode.Disposable => {
  /** The active file, read, or a word about what is in the way. `range` comes from the menu of code actions. */
  const placeNow = async (range?: vscode.Range): Promise<Place | null> => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return null;
    const project = await projects.of(editor.document);
    if (!project) {
      say("This file is not part of a project that uses compose-typescript.");
      return null;
    }
    const source = read(editor.document);
    if (!isSource(source)) {
      say(`Line ${source.line} has a syntax error. Fix it first: ${source.message}`);
      return null;
    }
    const { start, end } = range ?? editor.selection;
    return { editor, source, project, start: editor.document.offsetAt(start), end: editor.document.offsetAt(end) };
  };
  const finish = async ({ editor, source }: Place, change: Change | Refusal): Promise<void> => {
    if (isRefusal(change)) return say(change.problem);
    // Something may have been typed while a question was open.
    if (editor.document.getText() !== source.code) return say("The file has changed in the meantime. Try again.");
    await applyChange(editor, change);
  };
  const unitOf = ({ options }: vscode.TextEditor): string => (options.insertSpaces === false ? "\t" : " ".repeat(Number(options.tabSize) || 2));

  const surroundWith = async (name?: string, range?: vscode.Range): Promise<void> => {
    const place = await placeNow(range);
    if (!place) return;
    if (!findTarget(place.source, place.start, place.end)) return say("There is no composable here. Put the cursor on one, or select some.");
    const chosen = typeof name === "string" ? name : await askForWrapper(place);
    if (!chosen) return;
    const wrapper = await wrapperFor(place, chosen);
    await finish(place, "problem" in wrapper ? wrapper : surround(place.source, place.start, place.end, wrapper, { unit: unitOf(place.editor) }));
  };

  const removeWrapper = async (range?: vscode.Range): Promise<void> => {
    const place = await placeNow(range);
    if (place) await finish(place, unwrap(place.source, place.start, place.end));
  };

  const extractComposable = async (range?: vscode.Range, given?: string): Promise<void> => {
    const place = await placeNow(range);
    if (!place) return;
    const { source, editor } = place;
    const plan = planExtraction(source, place.start, place.end);
    if ("problem" in plan) return say(plan.problem);
    const name = given ?? (await vscode.window.showInputBox({
      title: "Extract into a composable", prompt: "Name of the new composable", validateInput: (value) => (value ? whyNotAName(source, value) : null),
    }));
    if (!name) return;
    const types = new Map<string, { type: string; imports: [] }>();
    for (const { name: each, at, type } of plan.needed) {
      if (type) continue;
      const hovers = await vscode.commands.executeCommand<vscode.Hover[]>("vscode.executeHoverProvider", editor.document.uri, editor.document.positionAt(at));
      for (const content of (hovers ?? []).flatMap(({ contents }) => contents)) {
        const found = typeFromHover(source, typeof content === "string" ? content : content.value);
        if (found && !types.has(each)) types.set(each, found as never);
      }
    }
    await finish(place, extract(source, plan, name, types, { unit: unitOf(editor) }));
  };

  const addModifierTo = async (range?: vscode.Range, given?: string): Promise<void> => {
    const place = await placeNow(range);
    if (!place) return;
    const { source, editor } = place;
    const calls = callsAt(source, place.start, place.end);
    if (!calls.length) return say("There is no composable here. Put the cursor on one, or select some.");
    const method = given ? MODIFIERS.find(({ name }) => name === given) : await askForModifier();
    if (!method) return;
    const parameters = new Map<string, Parameter[] | undefined>();
    for (const name of new Set(calls.map((call) => calledName(call)!))) {
      const wrapper = await wrapperOrNull(place, name);
      parameters.set(name, wrapper ?? (await findParameters(editor.document.uri, source, name)));
    }
    await finish(place, addModifier(source, place.start, place.end, method, (name) => parameters.get(name)));
  };
  const wrapperOrNull = async ({ source }: Place, name: string): Promise<Parameter[] | undefined> => {
    const meaning = meaningOf(source, name);
    return typeof meaning === "object" && meaning && isFramework(meaning.source) ? composableOf(meaning.imported)?.parameters : undefined;
  };

  return vscode.Disposable.from(
    vscode.commands.registerCommand("composeTypescript.surroundWith", surroundWith),
    ...USUAL.map((name) => vscode.commands.registerCommand(`composeTypescript.surroundWith${name}`, () => surroundWith(name))),
    vscode.commands.registerCommand("composeTypescript.removeWrapper", removeWrapper),
    vscode.commands.registerCommand("composeTypescript.extractComposable", extractComposable),
    vscode.commands.registerCommand("composeTypescript.addModifier", addModifierTo),
  );
};
