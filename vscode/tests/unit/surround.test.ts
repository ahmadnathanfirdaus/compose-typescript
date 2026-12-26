import { describe, expect, it } from "vitest";
import { composableOf } from "../../src/catalog/catalog.ts";
import { applyEdits, isRefusal } from "../../src/code/edits.ts";
import { surround, type Wrapper } from "../../src/code/surround.ts";
import { isEmitting, isInHandler } from "../../src/code/target.ts";
import { walk } from "../../src/code/tree.ts";
import { unwrap, wrappingAt } from "../../src/code/unwrap.ts";
import { at, realFiles, result, sourceOf } from "./helpers.ts";

const wrapper = (name: string): Wrapper => ({ name, parameters: composableOf(name)!.parameters!, from: composableOf(name)!.from });
const surrounded = (marked: string, name: string): string => {
  const { source, start, end } = at(marked);
  return result(source, surround(source, start, end, wrapper(name)));
};
const unwrapped = (marked: string): string => {
  const { source, start, end } = at(marked);
  return result(source, unwrap(source, start, end));
};

describe("surround with", () => {
  it("puts a composable around the one at the cursor, and imports it", () => {
    expect(surrounded(`import { Column } from "compose-typescript";
import { Text } from "compose-typescript/ui";

const Page = () => {
  Column(() => {
    Te|xt("a");
    Text("b");
  });
};
`, "Row")).toBe(`import { Column, Row } from "compose-typescript";
import { Text } from "compose-typescript/ui";

const Page = () => {
  Column(() => {
    «Row»(() => {
      Text("a");
    });
    Text("b");
  });
};
`);
  });

  it("takes everything that is selected, with comments, and keeps texts over several lines", () => {
    expect(surrounded(`import { Text } from "compose-typescript/ui";

const Page = () => {
    // Hello
    «Text("a"); // first
    if (isOpen) {
        Text(\`one
two\`);
    }»
    Text("c");
};
`, "Card")).toBe(`import { Card, Text } from "compose-typescript/ui";

const Page = () => {
    // Hello
    «Card»(() => {
        Text("a"); // first
        if (isOpen) {
            Text(\`one
two\`);
        }
    });
    Text("c");
};
`);
  });

  it("keeps an arrow function without a block short", () => {
    expect(surrounded('const Page = () => Text("|a");\n', "Box")).toBe('import { Box } from "compose-typescript";\n\nconst Page = () => «Box»(() => Text("a"));\n');
    expect(surrounded('const Page = () => {\n  if (isOpen) T|ext("a");\n};\n', "Box")).toBe('import { Box } from "compose-typescript";\n\nconst Page = () => {\n  if (isOpen) «Box»(() => Text("a"));\n};\n');
    expect(surrounded('const Page = () => { Text("|a"); };\n', "Box")).toBe('import { Box } from "compose-typescript";\n\nconst Page = () => { «Box»(() => { Text("a"); }); };\n');
  });

  it("selects what has to be filled in", () => {
    expect(surrounded('import { Text } from "compose-typescript/ui"\nconst Page = () => {\n\tText("|a")\n}\n', "AnimatedVisibility")).toBe(
      'import { Text } from "compose-typescript/ui"\nimport { AnimatedVisibility } from "compose-typescript"\nconst Page = () => {\n\tAnimatedVisibility(«visible», () => {\n\t\tText("a")\n\t})\n}\n');
  });

  it("works on the button and not on its handler", () => {
    expect(surrounded('const Page = () => {\n  Button({ onClick: () => { sa|ve(); } }, () => Text("a"));\n};\n', "Row")).toBe(
      'import { Row } from "compose-typescript";\n\nconst Page = () => {\n  «Row»(() => {\n    Button({ onClick: () => { save(); } }, () => Text("a"));\n  });\n};\n');
  });

  it("keeps the line ends of Windows", () => {
    expect(surrounded('const Page = () => {\r\n  Text("|a");\r\n};\r\n', "Row")).toBe('import { Row } from "compose-typescript";\r\n\r\nconst Page = () => {\r\n  «Row»(() => {\r\n    Text("a");\r\n  });\r\n};\r\n');
  });

  it("says why it cannot", () => {
    expect(surrounded('const Page = () => {\n  «const a = remember(() => 1);\n  Text("b");»\n  Text(a);\n};', "Row")).toMatch(/^! a is used outside/);
    expect(surrounded('const Page = () => {\n  «if (!a) return;\n  Text("b");»\n};', "Row")).toMatch(/^! There is a return/);
    expect(surrounded("const a| = 1;", "Row")).toMatch(/^! There is no composable here/);
  });

  it("moves a declaration that nobody else uses", () => {
    expect(surrounded("const Page = () => {\n  «const a = remember(() => 1);\n  Text(a);»\n};\n", "Row")).toContain("    const a = remember(() => 1);\n    Text(a);\n  });");
  });
});

describe("remove, and keep what is inside", () => {
  it("moves the content up, and drops the import nobody needs", () => {
    expect(unwrapped(`import { Column, Modifier, Row } from "compose-typescript";

const Page = () => {
  Column(() => {
    R|ow({ modifier: Modifier.padding(8) }, () => {
      Text("a");

      // about b
      Text("b");
    });
  });
};
`)).toBe(`import { Column } from "compose-typescript";

const Page = () => {
  Column(() => {
    Text("a");

    // about b
    Text("b");
  });
};
`);
  });

  it("works for every way to write content", () => {
    expect(unwrapped('const Page = () => Co|lumn(() => Text("a"));')).toBe('const Page = () => Text("a");');
    expect(unwrapped('const Page = () => Co|lumn(() => {\n  Text("a");\n  Text("b");\n});')).toBe('const Page = () => {\n  Text("a");\n  Text("b");\n};');
    expect(unwrapped('const Page = () => {\n  if (a) Co|lumn(() => Text("a"));\n};')).toBe('const Page = () => {\n  if (a) Text("a");\n};');
    expect(unwrapped('const Page = () => {\n  Animated|Visibility(a, () => {\n    Text("a");\n  }, { modifier });\n};')).toBe('const Page = () => {\n  Text("a");\n};');
    expect(unwrapped("const Page = () => {\n  A();\n  Co|lumn(() => {});\n  B();\n};")).toBe("const Page = () => {\n  A();\n  B();\n};");
  });

  it("goes to the composable around one that has nothing inside", () => {
    expect(unwrapped('const Page = () => {\n  Row(() => {\n    Text("|a");\n  });\n};')).toBe('const Page = () => {\n  Text("a");\n};');
  });

  it("says why it cannot", () => {
    expect(unwrapped("const Page = () => {\n  const a = 1;\n  Ro|w(() => {\n    const a = 2;\n    Text(a);\n  });\n  Text(a);\n};")).toMatch(/^! a is declared inside of Row/);
    expect(unwrapped("const Page = () => {\n  Ro|w(() => {\n    if (b) return;\n    Text(a);\n  });\n};")).toMatch(/^! There is a return/);
    expect(unwrapped("const Page = () => {\n  Constrai|ned((size) => {\n    Text(size);\n  });\n};")).toMatch(/^! There is no composable with content/);
  });
});

describe("on real code", () => {
  const files = realFiles();
  it("finds some", () => expect(files.length).toBeGreaterThan(50));

  it("gives back the same text when something is surrounded and taken out again", { timeout: 60_000 }, () => {
    let count = 0;
    for (const [file, code] of files) {
      const source = sourceOf(code);
      const calls: number[] = [];
      walk(source.ast, (node) => { if (isEmitting(node) && !isInHandler(source, node)) calls.push(node.start); });
      for (const start of calls) {
        const change = surround(source, start, start, { ...wrapper("Box"), name: "BoxForTest", from: "compose-typescript" });
        if (isRefusal(change)) continue;
        const after = sourceOf(applyEdits(code, change.edits));
        const place = after.code.indexOf("BoxForTest(");
        expect(wrappingAt(after, place)?.name, `${file}:${start}`).toBe("BoxForTest");
        const back = unwrap(after, place);
        // The import comes along and goes away, and the empty line behind a first import stays.
        expect(result(after, back).trimStart(), `${file}:${start}`).toBe(code.trimStart());
        count++;
      }
    }
    expect(count).toBeGreaterThan(300);
  });
});
