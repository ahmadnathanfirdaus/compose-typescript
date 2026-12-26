import { readFileSync } from "node:fs";
import { parseAst } from "vite";
import { describe, expect, test } from "vitest";
import api from "virtual:api";
import { FRAMEWORK } from "../plugins/api-reference.ts";
import { plainText } from "../shared/content/blocks.ts";
import { describeComponent } from "../shared/content/reference.ts";

const entryOf = (name: string) => api.find((entry) => entry.name === name)!;
const rowsOf = (name: string) => describeComponent(entryOf(name)).tables.flatMap((table) => table.rows);

interface Member {
  name: string;
  isOptional: boolean;
  comment: string;
}
/** Reads the members of an interface straight from the file, without the compiler that the tables use. */
const membersOf = (file: string, name: string): Member[] => {
  const code = readFileSync(FRAMEWORK + file, "utf8");
  const ast = parseAst(code, { lang: "ts" }) as unknown as { body: { type: string; declaration?: any }[] };
  const found = ast.body.map((node) => node.declaration ?? node).find((node) => node.type === "TSInterfaceDeclaration" && node.id.name === name);
  return found.body.body.map((member: any) => {
    const before = code.slice(0, member.start).trimEnd();
    const comment = before.endsWith("*/") ? before.slice(before.lastIndexOf("/**") + 3, -2) : "";
    return { name: member.key.name, isOptional: Boolean(member.optional), comment: comment.replace(/^\s*\* ?/gm, "").replace(/\s+/g, " ").trim() };
  });
};

describe("option tables", () => {
  test.each([
    ["Button", "src/ui/button/button.ts", "ButtonProps"],
    ["Scaffold", "src/ui/scaffold/scaffold.ts", "ScaffoldProps"],
    ["Autocomplete", "src/ui/form/autocomplete.ts", "AutocompleteProps"],
    ["DataTable", "src/ui/data-table/types.ts", "DataTableProps"],
    ["DatePickerField", "src/ui/date/field/date-picker-field.ts", "DatePickerFieldProps"],
    ["VideoPlayer", "src/ui/video/video-player.ts", "VideoPlayerProps"],
    ["ListItem", "src/ui/text/list-item.ts", "ListItemProps"],
  ])("%s has every option of its interface, with its comment", (component, file, name) => {
    const rows = rowsOf(component);
    const members = membersOf(file, name);
    expect(members.length).toBeGreaterThan(2);
    for (const member of members) {
      const row = rows.find((r) => r.name === member.name);
      expect(row, member.name).toBeDefined();
      expect(row!.required, member.name).toBe(!member.isOptional);
      expect(plainText(row!.doc), member.name).toBe(member.comment.replace(/`/g, ""));
    }
  });

  test("options of the interfaces that it extends are there too", () => {
    const names = rowsOf("LinkButton").map((row) => row.name);
    expect(names).toEqual(expect.arrayContaining(["href", "variant", "newTab", "modifier"]));
    // LinkButton makes the address required, while the type that it comes from does not.
    expect(rowsOf("LinkButton").find((row) => row.name === "href")!.required).toBe(true);
  });

  test("a name for a few values is written out, and a long list keeps its name", () => {
    const type = (component: string, option: string) => rowsOf(component).find((row) => row.name === option)!.type;
    expect(type("Button", "variant").split(" | ").sort()).toEqual(['"elevated"', '"filled"', '"outlined"', '"text"', '"tonal"']);
    expect(type("Column", "as")).toBe("TagName");
    expect(type("Text", "style")).toBe("TextStyle");
  });

  test("required options come first, and nothing is listed twice", () => {
    for (const entry of api.filter((e) => e.isComponent)) {
      for (const { rows, title } of describeComponent(entry).tables) {
        const required = rows.map((row) => row.required);
        if (title === "Options") expect(required, entry.name).toEqual(required.toSorted((a, b) => Number(b) - Number(a)));
        expect(new Set(rows.map((row) => row.name)).size, entry.name).toBe(rows.length);
      }
    }
  });

  test("arguments that are not options have a table of their own", () => {
    const text = describeComponent(entryOf("Text"));
    expect(text.call).toBe("Text(text, props?)");
    expect(text.tables.map((table) => table.title)).toEqual(["Arguments", "Options"]);
    expect(text.tables[0].rows).toEqual([{ name: "text", type: "string | number", required: true, doc: [] }]);
    expect(describeComponent(entryOf("Column")).tables.map((table) => table.title)).toEqual(["Options"]);
  });

  test("components are told apart from other names with a capital letter", () => {
    expect(entryOf("Button").isComponent).toBe(true);
    for (const name of ["LinearEasing", "PasswordVisualTransformation", "ViewModel", "Colors", "remember"]) expect(entryOf(name).isComponent, name).toBe(false);
  });
});
