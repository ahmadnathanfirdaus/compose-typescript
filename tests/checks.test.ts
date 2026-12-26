import { parseAst, transformWithOxc } from "vite";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS module
import { checkComposables, RULES } from "../plugin/checks/index.js";

interface Report {
  rule: string;
  start: number;
  end: number;
  message: string;
  help: string;
}
type Tree = Record<string, any>;

/** The kind of tree ESLint works with: a range instead of start and end, and every node knows its parent. */
const likeEslint = (ast: Tree): Tree => {
  const visit = (value: any, parent: Tree | null): any => {
    if (Array.isArray(value)) return value.map((v) => visit(v, parent));
    if (typeof value !== "object" || value === null || typeof value.type !== "string") return value;
    const { start, end, ...rest } = value;
    const node: Tree = { range: [start, end], parent, loc: {} };
    for (const key in rest) node[key] = visit(rest[key], node);
    return node;
  };
  return visit(ast, null);
};

const IMPORTS = `import { Button, Column, Dialog, Text, LocalRouter, LaunchedEffect, DisposableEffect, SideEffect, OnVisible, LazyColumn, SubcomposeLayout, Image,
  remember, rememberSaveable, rememberCoroutineScope, rememberViewModel, animateFloatAsState, mutableStateOf, mutableStateListOf, key, createApp, PasswordVisualTransformation, renderToString } from "compose-typescript";
import { ConfirmDialog, Money, stringResource, rememberDraft, LocalServices } from "./own.ts";
import { Toast, Swal } from "some-package";
`;
/** Every check runs on both kinds of trees, and has to say the same. */
const check = (body: string): Report[] => {
  const code = IMPORTS + body;
  const ast = parseAst(code, { lang: "ts" });
  const reports: Report[] = checkComposables(ast, code);
  expect(checkComposables(likeEslint(ast), code)).toEqual(reports);
  return reports;
};
/** "rule: the code it points at" */
const found = (body: string): string[] => check(body).map((r) => `${r.rule}: ${(IMPORTS + body).slice(r.start, r.end)}`);
const inPage = (body: string): string => `const Page = () => {\n${body}\nText("end");\n};`;

describe("composables where nothing composes", () => {
  it.each([
    ["an event handler", 'Button({ onClick: () => Dialog({}, () => Text("a")) }, () => Text("b"));', 'Dialog({}, () => Text("a"))'],
    ["a handler with a block", 'Button({ onClick: () => { save(); Text("a"); } }, () => Text("b"));', 'Text("a")'],
    ["a handler behind a condition", 'Button({ onClick: isOn ? () => Text("a") : undefined }, () => Text("b"));', 'Text("a")'],
    ["a handler in a method", 'Button({ onClick() { Text("a"); } }, () => Text("b"));', 'Text("a")'],
    ["one of several expressions", 'Button({ onClick: () => (Text("a"), close()) }, () => Text("b"));', 'Text("a")'],
    ["a DOM event", 'Column({ on: { click: () => Text("a") } }, () => {});', 'Text("a")'],
    ["another event", 'Button({ onValueChange: (v: string) => { Text(v); } }, () => Text("b"));', "Text(v)"],
    ["an event of a modifier", 'Modifier.onClick(() => Text("a"));', 'Text("a")'],
    ["onError of the framework", 'Image({ onError: () => Text("a") });', 'Text("a")'],
    ["an effect", 'LaunchedEffect(id, () => { Text("a"); });', 'Text("a")'],
    ["an async effect", 'LaunchedEffect(id, async ({ signal }) => { await load(signal); Text("a"); });', 'Text("a")'],
    ["the end of an effect", 'DisposableEffect(id, () => { Text("a"); return stop; });', 'Text("a")'],
    ["SideEffect", 'SideEffect(() => Text("a"));', 'Text("a")'],
    ["OnVisible", 'OnVisible({}, () => Text("a"));', 'Text("a")'],
    ["a timer", 'setTimeout(() => Text("a"), 100);', 'Text("a")'],
    ["a timer of window", 'window.setTimeout(() => Text("a"), 100);', 'Text("a")'],
    ["a promise", 'load().then((name: string) => { Text(name); });', "Text(name)"],
    ["launch()", 'scope.launch(async () => { Text("a"); });', 'Text("a")'],
    ["a loop in a handler", 'Button({ onClick: () => names.forEach((n) => Text(n)) }, () => Text("b"));', "Text(n)"],
    ["an async function", 'const save = async () => { await send(); Text("a"); };', 'Text("a")'],
    ["a function given to an event", 'const save = () => { Text("a"); };\nButton({ onClick: save }, () => Text("b"));', 'Text("a")'],
    ["a function called by an event", 'const save = () => { Text("a"); };\nButton({ onClick: () => { save(); } }, () => Text("b"));', 'Text("a")'],
    ["a handler with a name", 'const onSave = () => { Text("a"); };\nForm({ onSubmit: onSave });', 'Text("a")'],
    ["a composable of the app", 'Button({ onClick: () => ConfirmDialog({ title: "a" }) }, () => Text("b"));', 'ConfirmDialog({ title: "a" })'],
    ["a value that is remembered", "Button({ onClick: () => { const n = remember(() => 1); } }, () => Text(\"b\"));", "remember(() => 1)"],
    ["a remembered value of the app", 'Button({ onClick: () => { const draft = rememberDraft(); } }, () => Text("b"));', "rememberDraft()"],
    ["a value ending in AsState", 'Button({ onClick: () => { const x = animateFloatAsState(1); } }, () => Text("b"));', "animateFloatAsState(1)"],
    ["a text resource", 'Button({ onClick: () => show(stringResource("saved")) }, () => Text("b"));', 'stringResource("saved")'],
    ["a local", 'Button({ onClick: () => LocalRouter.current.navigate("/") }, () => Text("b"));', "LocalRouter.current"],
    ["types around it", 'Button({ onClick: (() => { (Text as any)("a"); }) as () => void } satisfies object, () => Text("b"));', '(Text as any)("a")'],
  ])("in %s", (_where, body, place) => {
    expect(found(inPage(body))).toEqual([`composable-in-callback: ${place}`]);
  });

  it("in a composable of this file, at the call and not inside it", () => {
    expect(found('const Notice = () => { Text("a"); Text("b"); };\nconst Page = () => Button({ onClick: () => Notice() }, () => Text("c"));')).toEqual(["composable-in-callback: Notice()"]);
  });

  it("says once per handler what runs it and what to do", () => {
    expect(check(inPage('Button({ onClick: () => { Text("a"); Text("b"); } }, () => Text("c"));'))).toMatchObject([
      { message: "Text() is called in onClick, which runs after composing has ended.", help: expect.stringContaining("Change a state") }]);
    expect(check(inPage('const save = () => { Text("a"); };\nButton({ onClick: save }, () => {});'))[0].message).toBe("Text() is called in onClick, through save(), which runs after composing has ended.");
    expect(check(inPage("Button({ onClick: () => LaunchedEffect(1, () => save()) }, () => {});"))[0].help).toContain("launch()");
  });

  it.each([
    ["remember", "const count = remember(() => mutableStateOf(0));", "remember(() => mutableStateOf(0))"],
    ["a composable", 'Text("a");', 'Text("a")'],
    ["a composable of the app", "const App = () => { Text('a'); };\nApp();", "App()"],
    ["a composable in a loop", 'for (const name of ["a"]) Text(name);', "Text(name)"],
    ["a local", "const router = LocalRouter.current;", "LocalRouter.current"],
    ["a static field", "class A { static count = remember(() => 1); }", "remember(() => 1)"],
  ])("at the top level: %s", (_what, body, place) => {
    expect(found(body)).toEqual([`composable-at-top-level: ${place}`]);
  });
});

describe("async composables", () => {
  it("are one mistake, and not one per line", () => {
    expect(found('const Page = async () => { const posts = await load(); Text("a"); Text("b"); };')).toEqual(["async-composable: Page"]);
    expect(found('async function Page() { Text("a"); }')).toEqual(["async-composable: Page"]);
    expect(found(inPage('Column(async () => { await load(); Text("a"); });'))).toEqual(['async-composable: async () => { await load(); Text("a"); }']);
  });
  it("are fine when they compose nothing", () => {
    expect(found("export const LoadUser = async () => { await load(); };")).toEqual([]);
  });
});

describe("loops without key()", () => {
  const list = "const names = remember(() => mutableStateListOf<string>());\n";
  const row = "const Row = (name: string) => { const isOpen = remember(() => mutableStateOf(false)); Text(name); };\n";
  it.each([
    ["a state in the loop", inPage(`${list}for (const n of names) { const open = remember(() => mutableStateOf(false)); Text(n); }`), "remember(() => mutableStateOf(false))"],
    ["a first value of the item", inPage(`${list}for (const n of names) { const text = remember(() => mutableStateOf(n)); Text(n); }`), "remember(() => mutableStateOf(n))"],
    ["a state in the content of an item", inPage(`${list}names.forEach((n) => Column(() => { const open = remember(() => 1); Text(n); }));`), "remember(() => 1)"],
    ["a composable that remembers", row + inPage(`${list}for (const n of names) Row(n);`), "Row(n)"],
    ["the value of a state", row + inPage("const names = remember(() => mutableStateOf<string[]>([]));\nfor (const n of names.value.filter(Boolean)) Row(n);"), "Row(n)"],
    ["a list of a ViewModel", row + inPage("const vm = rememberViewModel(() => new Vm());\nconst { state } = vm;\nconst found = vm.found.value;\nfound.map((n) => Row(n));"), "Row(n)"],
  ])("%s", (_what, body, place) => {
    expect(found(body)).toEqual([`loop-without-key: ${place}`]);
  });

  it.each([
    ["key()", row + inPage(`${list}for (const n of names) key(n, () => Row(n));`)],
    ["key() around a part", row + inPage(`${list}for (const n of names) { Text(n); key(n, () => { Row(n); }); }`)],
    ["nothing to remember", inPage(`${list}for (const n of names) Column(() => Text(n));`)],
    ["a constant list", `const TABS = ["a", "b"];\n${row}${inPage("for (const n of TABS) Row(n); for (const n of [1, 2]) Row(n);")}`],
    ["a list nobody knows more about", `${row}const List = (p: { names: string[] }) => { for (const n of p.names) Row(n); };`],
    ["a number of rows", row + inPage("const count = remember(() => mutableStateOf(1));\nfor (let i = 0; i < count.value; i++) Row(String(i));")],
    ["the names of a record", row + inPage("const albums = remember(() => mutableStateOf({ a: 1 }));\nfor (const n of Object.keys(albums.value)) Row(n);")],
    ["remember() with the item as its key", inPage(`${list}for (const n of names) { const text = remember(n, () => mutableStateOf(n)); Text(n); }`)],
    ["an animation towards the item", inPage(`${list}for (const n of names) { const x = animateFloatAsState(n.length); Text(n); }`)],
    ["a loop in a handler", inPage(`${list}Button({ onClick: () => { for (const n of names) save(n); } }, () => Text("a"));`)],
  ])("are fine with %s", (_what, body) => {
    expect(found(body)).toEqual([]);
  });
});

describe("state written while composing", () => {
  const count = "const count = remember(() => mutableStateOf(0));\n";
  it.each([
    ["count.value++", "count.value++"],
    ["count.value += 1", "count.value += 1"],
    ["count.value = count.value + 1", "count.value = count.value + 1"],
    ["Column(() => { Text('a'); count.value--; })", "count.value--"],
    ["[1, 2].forEach(() => count.value++)", "count.value++"],
    ["const all = remember(() => mutableStateListOf<number>());\nall.push(1)", "all.push(1)"],
    ["const vm = rememberViewModel(() => new Vm());\nvm.visits.value++", "vm.visits.value++"],
  ])("%s", (body, place) => {
    expect(found(inPage(`${count}${body};`))).toEqual([`state-write-while-composing: ${place}`]);
  });

  it.each([
    ["in a handler", "Button({ onClick: () => count.value++ }, () => Text('a'))"],
    ["in a function", "const add = () => { count.value++; };\nButton({ onClick: add }, () => Text('a'))"],
    ["in an effect", "LaunchedEffect(count, () => { count.value++; })"],
    ["behind a condition", "if (count.value < 3) count.value++"],
    ["after leaving early", "if (count.value > 3) return;\ncount.value++"],
    ["with a value that settles", "count.value = props.count"],
    ["with a value that settles by itself", "count.value = Math.max(count.value, 3)"],
    ["with a first value", "count.value ??= 1"],
    ["to something that is not state", "const runs = remember(() => ({ value: 0 }));\nruns.value++"],
    ["to a list that is made here", "const rows: string[] = [];\nrows.push('a')"],
    ["to state nobody remembers", "const total = mutableStateOf(0);\ntotal.value++"],
  ])("is fine %s", (_where, body) => {
    expect(found(inPage(`${count}${body};`))).toEqual([]);
  });
});

describe("composables with a lowercase name", () => {
  it("are reported when they remember something", () => {
    expect(found("export const counter = () => { const n = remember(() => mutableStateOf(0)); Text(String(n.value)); };")).toEqual(["lowercase-composable: counter"]);
    expect(check("export function counter() { const n = remember(() => 1); Text('a'); }")[0].help).toBe("Call it Counter.");
    expect(check("const useCounter = () => remember(() => mutableStateOf(0));\nconst Page = () => { useCounter(); Text('a'); };")[0].help).toBe("Call it rememberCounter.");
  });
  it.each([
    ["puts others together", "const row = (name: string) => { Text(name); Text(name); };\nconst Page = () => { row('a'); };"],
    ["returns a text", "export const labelOf = (n: number) => stringResource('label', n);"],
    ["returns a modifier", "export const card = (m: object) => Modifier.padding(8).then(m);"],
    ["is content", "const Page = () => { const content = () => { const n = remember(() => 1); Text(String(n)); };\nColumn(content); };"],
    ["remembers once per item", "export const row = (id: string) => { const n = remember(id, () => 1); Text(id); };"],
  ])("are fine when the function %s", (_what, body) => {
    expect(found(body)).toEqual([]);
  });
});

describe("no false alarms", () => {
  it.each([
    ["content", inPage('Column(() => { Text("a"); Column({ gap: 1 }, () => Text("b")); });')],
    ["slots", inPage('ListItem({ leading: () => Icon("a"), trailing: () => Text("b"), decorationBox: (field) => Column(() => { field(); }), fallback: (e) => Text("c"), optionContent: (o) => Text(o) });')],
    ["lazy lists", inPage("LazyColumn({}, (scope) => { scope.item(() => Text('a')); scope.items(names, { key: (n) => n }, (n) => Text(n)); });")],
    ["createApp", 'export default createApp({ layout: (page) => Column(() => page()), error: (e, retry) => Text("a") });'],
    ["tests", 'it("a", async () => { const html = await renderToString(() => Text("a")); expect(html).toBe("a"); });'],
    ["a composition started by a handler", inPage('Button({ onClick: () => overlay.show(() => Text("a")) }, () => Text("b"));')],
    ["constructors and conversions", inPage('Button({ onClick: () => { const m = new Map(); save(String(1), Number("2"), Object.assign({}, m)); Boolean(1); } }, () => Text("b"));')],
    ["functions that make a value", inPage('Button({ onClick: () => { price.value = Money(12); field.value = PasswordVisualTransformation(); } }, () => Text("b"));')],
    ["functions of other packages", inPage('Button({ onClick: () => { Toast("a"); Swal({ title: "b" }); } }, () => Text("b"));')],
    ["functions of this file that emit nothing", 'const Track = (name: string) => { send(name); };\nconst Page = () => Button({ onClick: () => Track("a") }, () => Text("b"));'],
    ["names that hide an import", inPage("Button({ onClick: () => { const Text = (a: string) => a; Text('a'); } }, () => {});")],
    ["parameters", 'const Page = ({ Icon }: { Icon: () => void }) => Button({ onClick: () => Icon() }, () => Text("b"));'],
    ["methods", inPage('Button({ onClick: () => { vm.remember("a"); vm.Text("b"); } }, () => Text("b"));')],
    ["plain functions that remember", inPage("Button({ onClick: () => { rememberDraft(); } }, () => Text('b'));")],
    ["results of promises", inPage("Button({ onClick: () => load().then((n) => Money(n)).then(show) }, () => Text('b'));")],
    ["parts for a state", inPage('Remote({ onLoading: () => Text("a"), onEmpty: () => Text("b") });')],
    ["fields", "class Vm { items = rememberDraft(); names = remember(() => 1); }"],
    ["refs", inPage("const box = rememberElementRef();\nButton({ onClick: () => box.current.focus() }, () => Text('a'));")],
    ["reading a local while composing", inPage("const router = LocalRouter.current;\nButton({ onClick: () => router.navigate('/') }, () => Text('a'));")],
  ])("%s", (_what, body) => {
    expect(found(body)).toEqual([]);
  });
});

describe("without types", () => {
  it("the same is found, because some tools only see JavaScript", async () => {
    const code = `${IMPORTS}
      const start = remember<number>(() => 1 as number);
      const Page = (p: { names: string[] }): void => {
        const names = remember(() => mutableStateListOf<string>());
        const count = remember(() => mutableStateOf<number>(0));
        count!.value++;
        for (const n of names as string[]) { const open = remember(() => mutableStateOf<boolean>(false)); Text(n!); }
        Button({ onClick: ((): void => { Text("a" satisfies string); }) as () => void }, () => Text("b"));
      };
      export const Later = async (): Promise<void> => { Text("a"); };
      export const counter = (): void => { const n = remember(() => 1); Text("a"); };`;
    const js = (await transformWithOxc(code, "a.ts")).code;
    expect(js).not.toContain("satisfies");
    const rulesOf = (text: string, lang: "ts" | "js") => checkComposables(parseAst(text, { lang }), text).map((r: Report) => r.rule);
    expect(rulesOf(code, "ts")).toEqual([
      "composable-at-top-level", "state-write-while-composing", "loop-without-key", "composable-in-callback", "async-composable", "lowercase-composable"]);
    expect(rulesOf(js, "js")).toEqual(rulesOf(code, "ts"));
  });
});

describe("silencing", () => {
  const line = 'const count = remember(() => 1);';
  it("works on the same line and on the line above, for the rule it names", () => {
    expect(found(`${line} // compose-ignore composable-at-top-level: a stand-in`)).toEqual([]);
    expect(found(`// compose-ignore composable-at-top-level: a stand-in\n${line}`)).toEqual([]);
    expect(found(`// compose-ignore async-composable, composable-at-top-level: a stand-in\n${line}`)).toEqual([]);
    expect(found(`// compose-ignore async-composable: another rule\n${line}`)).toHaveLength(1);
    expect(found(`const a = 1; // compose-ignore composable-at-top-level: that line\n${line}`)).toHaveLength(1);
  });
  it("knows its rules", () => {
    expect(RULES.map((r: { name: string }) => r.name)).toEqual([
      "composable-in-callback", "composable-at-top-level", "loop-without-key", "state-write-while-composing", "lowercase-composable", "async-composable"]);
  });
});
