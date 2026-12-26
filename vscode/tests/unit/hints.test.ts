import { parseAst } from "vite";
import { describe, expect, it } from "vitest";
import { findSpots, guessSpots } from "../../src/code/analysis.ts";
import { checkComposables } from "../../src/code/compiler.ts";
import { fixesFor } from "../../src/hints/fixes.ts";
import { realFiles, result, sourceOf } from "./helpers.ts";

const IMPORTS = 'import { Column, LocalRouter, Row, mutableStateListOf, mutableStateOf, remember } from "compose-typescript"; import { Button, Text } from "compose-typescript/ui";\n';
/** The file after the first fix of its only mistake, without the first line. */
const fixed = (body: string): string => {
  const source = sourceOf(IMPORTS + body);
  const reports = checkComposables(source.ast, source.code);
  expect(reports).toHaveLength(1);
  const [first] = fixesFor(source, reports[0]);
  if (first.rename) return `rename ${source.code.slice(first.rename.at, reports[0].name.end)} to ${first.rename.name}`;
  const code = result(source, first.change!);
  if (!first.title.startsWith("Keep")) expect(checkComposables(sourceOf(code.replace(/[«»]/g, "")).ast, code.replace(/[«»]/g, ""))).toEqual([]);
  return code.slice(code.indexOf("\n") + 1);
};

describe("fixes", () => {
  it("are those of the checks", () => {
    expect(fixed("const Page = () => {\n  const names = remember(() => mutableStateListOf<Name>());\n  for (const name of names) {\n    const open = remember(() => mutableStateOf(false));\n    Text(name.id);\n  }\n};")).toContain("  for (const name of names) key(name.id, () => {\n    const open");
    expect(fixed('const Page = () => {\n  Text("a");\n  Button({ onClick: () => LocalRouter.current.navigate("/") }, () => Text("b"));\n};')).toBe(
      'const Page = () => {\n  Text("a");\n  const router = LocalRouter.current;\n  Button({ onClick: () => router.navigate("/") }, () => Text("b"));\n};');
    expect(fixed("const open = remember(() => mutableStateOf(false));")).toBe("const open = mutableStateOf(false);");
    expect(fixed('export const Page = async () => {\n  Text("a");\n};')).toBe('export const Page = () => {\n  Text("a");\n};');
  });
  it("rename in other files too, which only an editor can", () => {
    expect(fixed("export const counter = () => {\n  const a = remember(() => 1);\n  Text(a);\n};")).toBe("rename counter to Counter");
  });
  it("keep a line, and say so", () => {
    const source = sourceOf(`${IMPORTS}const Page = () => {\n  const a = remember(() => mutableStateOf(0));\n  a.value++;\n};`);
    const [report] = checkComposables(source.ast, source.code);
    const code = result(source, fixesFor(source, report).at(-1)!.change!);
    expect(code).toContain("  // compose-ignore state-write-while-composing: «reason»\n  a.value++;");
    expect(checkComposables(sourceOf(code.replace(/[«»]/g, "")).ast, code.replace(/[«»]/g, ""))).toEqual([]);
  });
});

describe("on real code", () => {
  it("the hints are the same as in the dev server, whose parser is another one", () => {
    const broken = `${IMPORTS}const Page = () => {\n  Button({ onClick: () => Text("a") }, () => {});\n  Button({ onClick: async () => { await a; Text("b" as string); } }, () => {});\n};\nconst a = remember(() => 1);`;
    for (const [file, code] of [...realFiles(), ["broken.ts", broken]]) {
      expect(checkComposables(sourceOf(code).ast, code), file).toEqual(checkComposables(parseAst(code, { lang: "ts" }) as never, code));
    }
    expect(checkComposables(sourceOf(broken).ast, broken)).toHaveLength(3);
  });
  it("the color hardly changes while the syntax is wrong", () => {
    let missing = 0;
    let all = 0;
    for (const [, code] of realFiles()) {
      const calls = findSpots(sourceOf(code)).filter(({ isDeclaration }) => !isDeclaration).map(({ start }) => start);
      const guessed = new Set(guessSpots(code).map(({ start }) => start));
      all += calls.length;
      missing += calls.filter((start) => !guessed.has(start)).length;
    }
    expect(all).toBeGreaterThan(500);
    expect(missing / all).toBeLessThan(0.02);
  });
});

describe("composables in the text", () => {
  const names = (code: string) => findSpots(sourceOf(code)).map(({ start, length, isDeclaration }) => (isDeclaration ? "=" : "") + code.slice(start, start + length));
  it("are found inside of others, and in their arguments", () => {
    expect(names('const Page = () => Column(() => { const a = remember(() => 1); Row({ start: () => Text(String(a)) }, content); new Map(); p.Item(); });'))
      .toEqual(["=Page", "Column", "remember", "Row", "Text"]);
  });
  it("are not guessed in texts and comments", () => {
    const code = 'Column(() => { // Row()\n Text("Box()"); new Thing(); a.B(';
    expect(guessSpots(code).map(({ start, length }) => code.slice(start, start + length))).toEqual(["Column", "Text"]);
  });
});
