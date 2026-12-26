import { describe, expect, test } from "vitest";
import { highlight, plainCode } from "../shared/content/highlight.ts";
import { parseInline, parsePage, slugOf } from "../shared/content/markdown.ts";
import { parseComment } from "../shared/content/reference.ts";
import type { SiteId } from "../shared/site.ts";
import type { SearchEntry } from "../shared/search/entries.ts";
import { excerptOf, find } from "../shared/search/find.ts";
import { listFiles } from "../plugins/docs.ts";
import { LIBRARIES } from "./all-sites.ts";

const kindOf = (code: string, text: string) => highlight(code, "ts").find(([, part]) => part.trim() === text)?.[0];

describe("highlight", () => {
  test("never loses or changes a character", () => {
    for (const file of listFiles("{src,ui/src,material/src}/examples/*/*.ts")) {
      const [folder, id] = file.slice(0, -".ts".length).split("src/examples/");
      const source = LIBRARIES[(folder.slice(0, -1) || "framework") as SiteId].sources.example(id)!;
      expect(plainCode(highlight(source, "ts"))).toBe(source);
    }
    for (const code of ["`a ${b(`c ${d}`)} e`", "`unfinished ${x", "'it\\'s'", "/* open", ""]) expect(plainCode(highlight(code, "ts"))).toBe(code);
  });

  test("marks what the compiler treats as a composable, and only that", () => {
    expect(kindOf('Text("a")', "Text")).toBe("composable");
    expect(kindOf("const a = remember(() => 1)", "remember")).toBe("composable");
    expect(kindOf("animateFloatAsState(1)", "animateFloatAsState")).toBe("composable");
    expect(highlight("a = mutableStateOf<UiState<string[]>>(UiState.loading)", "ts").map(([kind]) => kind)).toEqual([""]);
    expect(kindOf("Pager<Post>(x)", "Pager")).toBe("composable");
    // A class, a built-in function, a value, and a method are none.
    for (const code of ["new Animatable(0)", "Number(x)", "Colors.primary", "scope.Item()"]) {
      expect(highlight(code, "ts").some(([kind]) => kind === "composable"), code).toBe(false);
    }
  });

  test("tells keywords from names, and code in a template from its text", () => {
    expect(highlight('Button({ type: "submit" })', "ts").some(([kind]) => kind === "keyword")).toBe(false);
    expect(highlight("`Pressed ${count.value} times`", "ts").map(([kind]) => kind)).toEqual(["string", "", "string"]);
    expect(highlight('{ "a": "b" }', "json").filter(([kind]) => kind === "string").map(([, text]) => text.trim())).toEqual(['"b"']);
    expect(highlight("bun install # all", "bash").at(-1)).toEqual(["comment", "# all"]);
  });
});

describe("markdown", () => {
  test("reads the parts of a line", () => {
    expect(parseInline("Use `a` or **b**, see [c](/d) and [`e`](/f#g).")).toEqual([
      "Use ", { kind: "code", text: "a" }, " or ", { kind: "strong", text: "b" }, ", see ", { kind: "link", text: "c", href: "/d" }, " and ",
      { kind: "link", text: "e", href: "/f#g", isCode: true }, ".",
    ]);
  });

  test("reads blocks", () => {
    const { fields, blocks } = parsePage("---\ntitle: A\n---\nOne\nline\n\n## What `x` does\n- a\n  b\n- c\n\n1. d\n\n| H | I |\n|---|---|\n| `a \\| b` | c |\n\n> note\n\n```ts a.ts\nx\n```\n::example a/b");
    expect(fields).toEqual({ title: "A" });
    expect(blocks.map((block) => block.kind)).toEqual(["text", "heading", "list", "list", "table", "note", "code", "directive"]);
    expect(blocks[0]).toEqual({ kind: "text", content: ["One line"] });
    expect(blocks[1]).toMatchObject({ id: "what-x-does", text: "What x does" });
    expect(blocks[2]).toMatchObject({ isOrdered: false, items: [["a b"], ["c"]] });
    expect(blocks[4]).toMatchObject({ rows: [[[{ kind: "code", text: "a | b" }], ["c"]]] });
    expect(blocks[6]).toMatchObject({ title: "a.ts", language: "ts" });
  });

  test("refuses what would break a page", () => {
    expect(() => parsePage("## A\n\n## A")).toThrow("Two headings");
    expect(() => parsePage("```rust\n```")).toThrow("Unknown language");
    expect(slugOf("Don't, really!")).toBe("dont-really");
  });

  test("keeps the code in a comment of the framework apart from its text", () => {
    expect(parseComment("Text of\ntwo lines:\n\n  Box();\n    Row();\n\nMore.").map((block) => block.kind)).toEqual(["text", "code", "text"]);
  });
});

describe("search", () => {
  const entry = (page: string, heading: string, text: string, names?: string): SearchEntry => ({ href: `/${page}#${heading}`, page, heading, text, names });
  const entries = [
    entry("Buttons", "", "Things people press."), entry("Buttons", "ButtonGroup", "Buttons that belong together.", "connected"),
    entry("Buttons", "Button", "For a button that goes elsewhere use a link."), entry("State", "Remember", "A button may be mentioned here."), entry("Résumé", "", ""),
  ];
  const headings = (query: string) => find(entries, query).map(({ entry: { page, heading } }) => heading || page);

  test("the closest name comes first", () => {
    expect(headings("button")[0]).toBe("Button");
    expect(headings("button")).toContain("Remember");
  });
  test("every word counts, accents and capitals do not, and options are found", () => {
    expect(headings("BUTTON together")).toEqual(["ButtonGroup"]);
    expect(headings("resume")).toEqual(["Résumé"]);
    expect(headings("connected")).toEqual(["ButtonGroup"]);
    expect(headings("nothing-like-this")).toEqual([]);
    expect(headings("  ")).toEqual([]);
  });
  test("shows the part of a long text with the word", () => {
    const text = `${"many words before it ".repeat(20)}and then a harbor ${"with more after it ".repeat(20)}`;
    const excerpt = excerptOf(text, ["harbor"]);
    expect(excerpt).toContain("harbor");
    expect(excerpt.length).toBeLessThan(160);
  });
});
