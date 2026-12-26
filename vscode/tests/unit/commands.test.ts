import { describe, expect, it } from "vitest";
import { composableOf } from "../../src/catalog/catalog.ts";
import { addModifier, type ParametersOf } from "../../src/code/add-modifier.ts";
import { extract, planExtraction, typeFromHover, whyNotAName } from "../../src/code/extract.ts";
import { addImports } from "../../src/code/imports.ts";
import { functionNamed, parametersOf } from "../../src/code/parameters.ts";
import type { Source } from "../../src/code/tree.ts";
import { at, result, sourceOf } from "./helpers.ts";

describe("imports", () => {
  const imported = (code: string, ...names: { name: string; from: string; isType?: boolean }[]) => {
    const source = sourceOf(code);
    return result(source, { edits: addImports(source, names) });
  };
  const ui = "compose-typescript/ui";
  const main = "compose-typescript";

  it("keep the order of a sorted list, and only add to others", () => {
    expect(imported(`import { Box, Text } from "${main}";`, { name: "Row", from: main })).toBe(`import { Box, Row, Text } from "${main}";`);
    expect(imported(`import { Text, Box } from "${main}";`, { name: "Row", from: main })).toBe(`import { Text, Box, Row } from "${main}";`);
    expect(imported(`import { Box, type Content, remember } from "${main}";`, { name: "key", from: main })).toBe(`import { Box, type Content, key, remember } from "${main}";`);
  });
  it("keep one name per line", () => {
    expect(imported(`import {\n  Box,\n  Text,\n} from "${main}";`, { name: "Row", from: main }, { name: "key", from: main })).toBe(`import {\n  Box,\n  Row,\n  Text,\n  key,\n} from "${main}";`);
  });
  it("go behind the other imports of the framework", () => {
    expect(imported(`import { Box } from '${main}'\nimport { a } from './a.ts'\n`, { name: "Card", from: ui })).toBe(`import { Box } from '${main}'\nimport { Card } from '${ui}'\nimport { a } from './a.ts'\n`);
  });
  it("go below a comment about the file when there are none yet, and leave names alone that are there", () => {
    expect(imported(`import type { A } from "${main}";`, { name: "Box", from: main })).toBe(`import type { A } from "${main}";\nimport { Box } from "${main}";`);
    expect(imported(`import { Card } from "./card.ts";`, { name: "Card", from: ui })).toBe(`import { Card } from "./card.ts";`);
    expect(imported(`import { Box } from "${main}";`, { name: "State", from: main, isType: true })).toBe(`import { Box, type State } from "${main}";`);
  });
});

describe("add a modifier", () => {
  const inFile = (source: Source): ParametersOf => (name) => {
    const fn = functionNamed(source, name);
    return fn ? parametersOf(source, fn) : composableOf(name)?.parameters;
  };
  const added = (marked: string, method = { name: "padding", start: "16" }): string => {
    const { source, start, end } = at(`import { Modifier } from "compose-typescript";\n${marked}`);
    return result(source, addModifier(source, start, end, method, inFile(source))).replace('import { Modifier } from "compose-typescript";\n', "");
  };

  it("writes the options where the composable expects them", () => {
    expect(added('const P = () => Te|xt("a");')).toBe('const P = () => Text("a", { modifier: Modifier.padding(«16») });');
    expect(added('const P = () => Co|lumn(() => Text("a"));')).toBe('const P = () => Column({ modifier: Modifier.padding(«16») }, () => Text("a"));');
    expect(added('const P = () => Animated|Visibility(a, () => Text("a"));')).toBe('const P = () => AnimatedVisibility(a, () => Text("a"), { modifier: Modifier.padding(«16») });');
  });
  it("goes on with what is there", () => {
    expect(added('const P = () => Te|xt("a", { modifier: Modifier.weight(1) });')).toBe('const P = () => Text("a", { modifier: Modifier.weight(1).padding(«16») });');
    expect(added('const P = ({ modifier }) => Te|xt("a", { modifier });')).toBe('const P = ({ modifier }) => Text("a", { modifier: modifier.padding(«16») });');
    expect(added('const P = () => Te|xt("a", { modifier: a ? b : c });')).toBe('const P = () => Text("a", { modifier: (a ? b : c).padding(«16») });');
    expect(added('const P = () => Te|xt("a", { as: "p" });')).toBe('const P = () => Text("a", { as: "p", modifier: Modifier.padding(«16») });');
    expect(added('const P = () => Te|xt("a", {\n  as: "p",\n});')).toBe('const P = () => Text("a", {\n  as: "p",\n  modifier: Modifier.padding(«16»),\n});');
  });
  it("puts the cursor into a text, and changes everything that is selected", () => {
    expect(added('const P = () => {\n  «Text("a");\n  Text("b");»\n};', { name: "background", start: '""' })).toBe(
      'const P = () => {\n  Text("a", { modifier: Modifier.background("«»") });\n  Text("b", { modifier: Modifier.background("") });\n};');
  });
  it("reads what composables of the file take", () => {
    expect(added('interface CardProps extends WithModifier { title: string }\nconst Own = (p: CardProps) => {};\nconst P = () => Ow|n({ title: "a" });')).toContain('Own({ title: "a", modifier: Modifier.padding(«16») })');
    expect(added("const Own = (title: string) => {};\nconst P = () => Ow|n(title);")).toBe("! Own does not take a modifier.");
    expect(added("const P = () => Unk|nown();")).toMatch(/^! Nothing in this file says/);
    expect(added("const P = (p) => Te|xt(a, p);")).toBe("! The options of Text are not written here, but in p.");
  });
});

describe("extract into a composable", () => {
  const extracted = (marked: string, hovers: Record<string, string> = {}, name = "Part"): string => {
    const { source, start, end } = at(marked);
    const plan = planExtraction(source, start, end);
    if ("problem" in plan) return `! ${plan.problem}`;
    const types = new Map(plan.needed.flatMap((n) => {
      const type = n.type || !hovers[n.name] ? null : typeFromHover(source, hovers[n.name]);
      return type ? [[n.name, type]] : [];
    }));
    return result(source, extract(source, plan, name, types as never));
  };

  it("hands over what the code needs, with its types", () => {
    expect(extracted(`import { Column, mutableStateOf, remember } from "compose-typescript";
import { Text } from "compose-typescript/ui";

/** The page. */
export const Page = ({ title }: PageProps, size: number) => {
  const count = remember(() => mutableStateOf(0));
  Column(() => {
    «Text(title);
    if (count.value > size) {
      Text(\`\${count.value}\`);
    }»
  });
};
`, { count: "```typescript\nconst count: MutableState<number>\n```" })).toBe(`import { Column, type MutableState, mutableStateOf, remember } from "compose-typescript";
import { Text } from "compose-typescript/ui";

const Part = (title: PageProps["title"], count: MutableState<number>, size: number) => {
  Text(title);
  if (count.value > size) {
    Text(\`\${count.value}\`);
  }
};

/** The page. */
export const Page = ({ title }: PageProps, size: number) => {
  const count = remember(() => mutableStateOf(0));
  Column(() => {
    «Part»(title, count, size);
  });
};
`);
  });

  it("works for an arrow function without a block, and needs nothing for names of the file", () => {
    expect(extracted("const A = 1;\nconst Page = () => Column(() => Te|xt(A));")).toBe("const A = 1;\nconst Part = () => {\n  Text(A);\n};\n\nconst Page = () => Column(() => «Part»());");
  });

  it("writes names in front when there are many", () => {
    expect(extracted("const Page = (a: A, b: B, c: C, d: D) => Te|xt(a, b, c, d);")).toBe(
      "const Part = ({ a, b, c, d }: { a: A; b: B; c: C; d: D }) => {\n  Text(a, b, c, d);\n};\n\nconst Page = (a: A, b: B, c: C, d: D) => «Part»({ a, b, c, d });");
  });

  it("says unknown when a type is not certain", () => {
    const { source, start, end } = at("const Page = () => {\n  const a = make();\n  Te|xt(a);\n};");
    const plan = planExtraction(source, start, end);
    if ("problem" in plan) throw new Error(plan.problem);
    const change = extract(source, plan, "Part", new Map());
    expect(result(source, change)).toContain("const Part = (a: unknown) => {");
    expect("note" in change && change.note).toContain("The type of a is not certain");
  });

  it("refuses what would not be the same", () => {
    expect(extracted("const Page = () => {\n  let a = 1;\n  a = 2;\n  Te|xt(a);\n};")).toMatch(/^! a is assigned more than once/);
    expect(extracted("const Page = () => {\n  «const a = 1;\n  Text(a);»\n  Text(a);\n};")).toMatch(/^! a is used outside/);
    expect(extracted("class A { b() { Te|xt(this.c); } }")).toMatch(/^! This is inside of a class/);
    expect(whyNotAName(sourceOf("const Part = 1;"), "Part")).toMatch(/already something else/);
    expect(whyNotAName(sourceOf(""), "part")).toMatch(/capital letter/);
  });

  it("only believes types that this file can write", () => {
    const source = sourceOf('import type { Story } from "./story.ts";');
    const typeOf = (hover: string) => typeFromHover(source, hover)?.type;
    expect(typeOf("(parameter) story: Story | null")).toBe("Story | null");
    expect(typeOf("const active: {\n    vm: Story | null;\n}")).toBe("{ vm: Story | null }");
    expect(typeOf("const open: (id: number) => void")).toBe("(id: number) => void");
    expect(typeOf("function open(id: number): void")).toBe("(id: number) => void");
    expect(typeOf("const a: Hidden")).toBeUndefined();
    expect(typeOf("const a: { b: string; ... 4 more ...; c: string; }")).toBeUndefined();
    expect(typeOf("const a: any")).toBeUndefined();
    expect(typeOf('const a: import("x").Y')).toBeUndefined();
  });
});
