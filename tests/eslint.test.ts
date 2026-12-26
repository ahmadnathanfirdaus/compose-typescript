import { parseAst } from "vite";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS module
import { checkComposables, RULES } from "../plugin/checks/index.js";
import compose, { type ComposeRuleName } from "../plugin/eslint.js";

const IMPORT = 'import { Column, CompositionLocalProvider, LocalRouter, mutableStateListOf, mutableStateOf, remember } from "compose-typescript"; import { Button, Text } from "compose-typescript/ui";\n';

interface Edit { range: [number, number]; text: string }
interface Finding {
  loc: Record<"start" | "end", { line: number; column: number }>;
  messageId: "found";
  data: Record<string, string>;
  suggest: { desc: string; fix(fixer: { replaceTextRange(range: [number, number], text: string): Edit }): Edit[] }[];
}

/** Stands in for ESLint, which is not installed here: the parts of the context that the rules use. */
const lint = (text: string) => {
  const getLocFromIndex = (index: number) => {
    const before = text.slice(0, index).split("\n");
    return { line: before.length, column: before.at(-1)!.length };
  };
  const sourceCode = { ast: parseAst(text, { lang: "ts" }), text, getLocFromIndex };
  return (Object.keys(compose.rules) as ComposeRuleName[]).flatMap((rule) => {
    const { create, meta } = compose.rules[rule];
    const found: Finding[] = [];
    create({ sourceCode, report: (finding: Finding) => found.push(finding) }).Program();
    return found.map(({ loc, messageId, data, suggest }) => ({
      rule, loc,
      message: meta.messages[messageId].replace(/\{\{(\w+)\}\}/g, (_, name: string) => data[name]),
      fixes: suggest.map(({ desc, fix }) => ({
        desc,
        text: fix({ replaceTextRange: (range, text) => ({ range, text }) }).toSorted((a, b) => b.range[0] - a.range[0])
          .reduce((code, { range: [start, end], text }) => code.slice(0, start) + text + code.slice(end), text),
      })),
    }));
  });
};
/** What the only fix makes of the code, or null without one. Whatever it makes has no mistake left. */
const fixed = (body: string): string | null => {
  const [{ fixes }, ...others] = lint(IMPORT + body);
  expect(others).toEqual([]);
  if (!fixes.length) return null;
  expect(fixes).toHaveLength(1);
  expect(lint(fixes[0].text)).toEqual([]);
  return fixes[0].text.replace(IMPORT, "");
};

describe("the plugin for ESLint", () => {
  it("has the rules of the Vite plugin, all switched on", () => {
    const names = RULES.map((rule: { name: string }) => rule.name);
    expect(Object.keys(compose.rules)).toEqual(names);
    expect(compose.configs.recommended.rules).toEqual(Object.fromEntries(names.map((name: string) => [`compose-typescript/${name}`, "error"])));
    expect(compose.configs.recommended.plugins["compose-typescript"]).toBe(compose);
    for (const { meta } of Object.values(compose.rules)) expect(meta.docs.description).toMatch(/^[A-Z].*\.$/);
  });

  it("says the same as the Vite plugin, and underlines the name", () => {
    const code = `${IMPORT}const Page = () => {\n  Button({ onClick: () => Text("a") }, () => {});\n};`;
    const [{ message, help }] = checkComposables(parseAst(code, { lang: "ts" }), code);
    expect(lint(code)).toEqual([{
      rule: "composable-in-callback", message: `${message} ${help}`, fixes: [],
      loc: { start: { line: 3, column: 26 }, end: { line: 3, column: 30 } },
    }]);
  });

  it("is quiet where the Vite plugin was told to be", () => {
    expect(lint(`${IMPORT}const n = remember(() => 1); // compose-ignore composable-at-top-level: a stand-in`)).toEqual([]);
  });

  it.each([
    ["the name of a call with types", "(Text as any)(\"a\");", "Text"],
    ["the state that is written", "const Page = () => { const n = remember(() => mutableStateOf(0)); n.value += 1; Text(\"a\"); };", "n.value"],
    ["the word async", "const Page = () => { Column(async () => { Text(\"a\"); }); };", "async"],
    ["a local", "const router = LocalRouter.current;", "LocalRouter.current"],
  ])("underlines %s", (_what, body, underlined) => {
    const [{ name }] = checkComposables(parseAst(IMPORT + body, { lang: "ts" }), IMPORT + body);
    expect((IMPORT + body).slice(name.start, name.end)).toBe(underlined);
  });
});

describe("fixes", () => {
  const row = 'const Row = (post: { id: string }) => { const open = remember(() => 1); Text(post.id); };\n';
  const page = (body: string) => `${row}const Page = () => {\n  const posts = remember(() => mutableStateListOf<{ id: string }>());\n  const names = remember(() => mutableStateOf(["a", "b"]));\n  ${body}\n};`;

  it.each([
    ["a loop", "for (const post of posts) Row(post);", "for (const post of posts) key(post.id, () => Row(post));"],
    ["a block", "for (const { id } of posts) { Row({ id }); }", "for (const { id } of posts) key(id, () => { Row({ id }); });"],
    ["a function", "posts.forEach((post) => Row(post));", "posts.forEach((post) => key(post.id, () => Row(post)));"],
    ["a list of texts", "for (const id of names.value.filter(Boolean)) Row({ id });", "for (const id of names.value.filter(Boolean)) key(id, () => Row({ id }));"],
  ])("give the item a key in %s, and import key", (_where, before, after) => {
    const code = IMPORT + page(before);
    const [{ text }] = lint(code)[0].fixes;
    expect(text).toBe(IMPORT.replace("remember }", "remember, key }") + page(after));
    expect(lint(text)).toEqual([]);
  });

  it.each([
    ["it leaves the loop", "for (const post of posts) { if (!post) continue; Row(post); }"],
    ["key is something else here", "const key = 1; for (const post of posts) Row(post);"],
    ["no name says what tells the items apart", "for (const { title } of posts) Row(title);"],
  ])("leave a loop alone when %s", (_why, body) => {
    expect(fixed(page(body))).toBeNull();
  });

  it("read a local above the statement, once for all places in the handler", () => {
    expect(fixed('const Page = () => {\n  if (isOn) {\n    Button({ onClick: () => { log(LocalRouter.current); LocalRouter.current.navigate("/"); } }, () => Text("a"));\n  }\n};')).toBe(
      'const Page = () => {\n  const router = LocalRouter.current;\n  if (isOn) {\n    Button({ onClick: () => { log(router); router.navigate("/"); } }, () => Text("a"));\n  }\n};');
    expect(fixed("const Page = () => { const router = 1; Button({ onClick: () => LocalRouter.current.back() }, () => {}); };")).toBeNull();
    expect(fixed("const Page = () => Button({ onClick: () => LocalRouter.current.back() }, () => {});")).toBeNull();
    expect(fixed("const Page = () => { CompositionLocalProvider([], () => Button({ onClick: () => LocalRouter.current.back() }, () => {})); };")).toBeNull();
  });

  it("drop remember() where a file is loaded", () => {
    expect(fixed("export const count = remember(() => mutableStateOf(0));")).toBe("export const count = mutableStateOf(0);");
    expect(fixed("const count = remember(() => { return 1; });")).toBeNull();
  });

  it("rename a function in all places, and only when they are all in this file", () => {
    expect(fixed("const useCount = () => remember(() => 1);\nconst Page = () => { Text(useCount()); send({ useCount }); };")).toBe(
      "const rememberCount = () => remember(() => 1);\nconst Page = () => { Text(rememberCount()); send({ useCount: rememberCount }); };");
    expect(fixed("export const useCount = () => remember(() => 1);")).toBeNull();
    expect(fixed("const useCount = () => remember(() => 1);\nconst Page = () => { Text(useCount()); };\nexport { useCount };")).toBeNull();
    expect(fixed("const useCount = () => remember(() => 1);\ntype Count = ReturnType<typeof useCount>;\nconst Page = () => { Text(useCount()); };")).toBeNull();
    expect(fixed("const rememberCount = 1;\nconst useCount = () => remember(() => 1);\nconst Page = () => { Text(useCount()); };")).toBeNull();
  });

  it("remove async when nothing waits", () => {
    expect(fixed('export const Page = async () => { Text("a"); };')).toBe('export const Page = () => { Text("a"); };');
    expect(fixed('export const Page = async () => { Text(await load()); };')).toBeNull();
    expect(fixed('export const Page = async (): Promise<void> => { Text("a"); };')).toBeNull();
  });
});
