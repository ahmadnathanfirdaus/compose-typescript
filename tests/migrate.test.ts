// @vitest-environment node
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
// @ts-expect-error plain JS module
import { migrateText } from "../cli/migrate.js";

const run = (code: string, name = "a.ts") => migrateText(name, code) as { code: string; changes: string[]; notes: { line: number; text: string }[] };

describe("migrate, for imports", () => {
  it("splits one import by where the names are now", () => {
    expect(run('import { Button, Column, Text, remember } from "compose-typescript";\n').code)
      .toBe('import { Column, remember } from "compose-typescript";\nimport { Button, Text } from "compose-typescript/ui";\n');
    expect(run('import { DatePicker, plusDays } from "compose-typescript/date";').code)
      .toBe('import { plusDays } from "compose-typescript/date";\nimport { DatePicker } from "compose-typescript/ui/date";');
  });

  it("only changes the address when every name moved, and leaves the rest of the line alone", () => {
    expect(run("import {Button,  Text} from 'compose-typescript'\n").code).toBe("import {Button,  Text} from 'compose-typescript/ui'\n");
    const same = 'import { Column } from "compose-typescript";\nimport { Button } from "./button.ts";\n';
    expect(run(same)).toEqual({ code: same, changes: [], notes: [] });
  });

  it("keeps types, other names, quotes, and lines without a semicolon", () => {
    expect(run("import type { ButtonProps, Content } from 'compose-typescript'").code)
      .toBe("import type { Content } from 'compose-typescript'\nimport type { ButtonProps } from 'compose-typescript/ui'");
    expect(run('import { Text as Label, type ButtonProps, type Content, key as id } from "compose-typescript";').code)
      .toBe('import { type Content, key as id } from "compose-typescript";\nimport { Text as Label, type ButtonProps } from "compose-typescript/ui";');
    expect(run('export { Button, Column } from "compose-typescript";').code)
      .toBe('export { Column } from "compose-typescript";\nexport { Button } from "compose-typescript/ui";');
  });

  it("writes several lines the way they were written", () => {
    const names = ["Autocomplete", "BottomSheetScaffold", "ModalBottomSheet", "NavigationSuiteScaffold"];
    const kept = ["rememberSaveableStateHolder", "animateColorAsState", "mutableStateListOf", "LazyVerticalGrid"];
    const onePerLine = `import {\n${[...names, ...kept].map((name) => `    ${name},`).join("\n")}\n} from "compose-typescript";\n`;
    expect(run(onePerLine).code).toBe(
      `import {\n${kept.map((name) => `    ${name},`).join("\n")}\n} from "compose-typescript";\nimport {\n${names.map((name) => `    ${name},`).join("\n")}\n} from "compose-typescript/ui";\n`,
    );
    expect(run('import {\n  Button, Column, Text, key,\n  remember,\n} from "compose-typescript";\n').code)
      .toBe('import { Column, key, remember } from "compose-typescript";\nimport { Button, Text } from "compose-typescript/ui";\n');
  });

  it("keeps the comments next to a name", () => {
    expect(run('import {\n  // the button of the form\n  Button,\n  Column, /* a, b */ key,\n} from "compose-typescript";').code)
      .toBe('import {\n  Column,\n  /* a, b */ key,\n} from "compose-typescript";\nimport {\n  // the button of the form\n  Button,\n} from "compose-typescript/ui";');
  });

  it("adds to an import that is already there, so it can run again", () => {
    const once = run('import { Column, Text } from "compose-typescript";\nimport { Button } from "compose-typescript/ui";\n').code;
    expect(once).toBe('import { Column } from "compose-typescript";\nimport { Button, Text } from "compose-typescript/ui";\n');
    expect(run(once)).toEqual({ code: once, changes: [], notes: [] });
  });

  it("does not touch texts, comments, and other packages", () => {
    const code = [
      "// import { Button } from \"compose-typescript\";", "const a = `import { Button } from \"compose-typescript\";`;", "const b = /[\"']/;",
      'import { Button } from "compose-typescript-extras";', 'Text("compose-typescript");',
    ].join("\n");
    expect(run(code)).toEqual({ code, changes: [], notes: [] });
  });

  it("changes a name that a type takes from the whole, and tells about what it cannot change", () => {
    expect(run('type A = import("compose-typescript").ButtonProps;').code).toBe('type A = import("compose-typescript/ui").ButtonProps;');
    const { code, notes } = run('import * as compose from "compose-typescript";\nconst { Text } = await import("compose-typescript");\nimport { MaterialTheme, type Theme } from "compose-typescript";\ncreateApp({ theme: { light: { primary: "red" } } });');
    expect(code).toContain("import * as compose from \"compose-typescript\";");
    expect(notes.map(({ line }) => line)).toEqual([1, 2, 3, 3, 4]);
    expect(notes.at(-1)!.text).toContain("composeUiTheme");
  });
});

describe("migrate, for the rest", () => {
  it("renames the CSS variables, also in style sheets", () => {
    expect(run("a{color:var(--k-primary);background:var(--k-primary-container);width:var(--k-top-bar-height)}", "a.css").code)
      .toBe("a{color:var(--ui-colors-primary);background:var(--ui-colors-primaryContainer);width:var(--k-top-bar-height)}");
    expect(run('Modifier.css({ "border-radius": "var(--k-shape-extra-small)" })').code).toContain("var(--ui-corners-extraSmall)");
  });

  it("changes the code in a Markdown file, and not the text around it", () => {
    const text = (from: string) => `Don't write \`import { Text } from "compose-typescript"\`.\n\n\`\`\`ts\nimport { Text } from "${from}";\n\`\`\`\n`;
    expect(run(text("compose-typescript"), "a.md").code).toBe(text("compose-typescript/ui"));
  });
});

describe("npx compose-typescript migrate", () => {
  let dir = "";
  afterEach(() => rm(dir, { recursive: true, force: true }));
  const cli = (...args: string[]) => new Promise<{ code: number; out: string }>((done) => {
    execFile(process.execPath, [join(import.meta.dirname, "../cli/index.js"), ...args], (error, stdout, stderr) => done({ code: Number(error?.code ?? 0), out: stdout + stderr }));
  });

  it("only reports with --check, changes the files without it, and leaves node_modules alone", async () => {
    dir = await mkdtemp(join(tmpdir(), "compose-typescript-"));
    const before = 'import { Text } from "compose-typescript";\n';
    await mkdir(join(dir, "src"));
    await mkdir(join(dir, "node_modules/a"), { recursive: true });
    await writeFile(join(dir, "src/a.ts"), before);
    await writeFile(join(dir, "node_modules/a/a.ts"), before);

    const check = await cli("migrate", dir, "--check");
    expect(check.code).toBe(1);
    expect(check.out).toContain('Text: "compose-typescript" -> "compose-typescript/ui"');
    expect(check.out).toContain("1 file would change.");
    expect(await readFile(join(dir, "src/a.ts"), "utf8")).toBe(before);

    expect(await cli("migrate", dir)).toMatchObject({ code: 0, out: expect.stringContaining("1 file changed.") });
    expect(await readFile(join(dir, "src/a.ts"), "utf8")).toBe('import { Text } from "compose-typescript/ui";\n');
    expect(await readFile(join(dir, "node_modules/a/a.ts"), "utf8")).toBe(before);
    expect(await cli("migrate", dir, "--check")).toMatchObject({ code: 0, out: expect.stringContaining("Nothing to change.") });
  });

  it("explains itself, and fails for a folder that is not there", async () => {
    expect((await cli("--help")).out).toContain("Usage: npx compose-typescript migrate");
    expect((await cli("migrate", "/no/such/folder")).code).toBe(1);
    expect((await cli("migrate", "--nope")).out).toContain("There is no option --nope");
  });
});
