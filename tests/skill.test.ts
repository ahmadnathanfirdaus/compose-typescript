import { execFile } from "node:child_process";
import { existsSync, globSync, readFileSync } from "node:fs";
import { copyFile, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { withImports } from "./snippet-imports.ts";

const ROOT = join(import.meta.dirname, "..");
const SKILL = join(ROOT, "skills/compose-typescript");
const run = promisify(execFile);
const readJson = (path: string) => JSON.parse(readFileSync(join(ROOT, path), "utf8"));

/** The texts that a person wrote. The files in references/api come from a script. */
const TEXTS = ["SKILL.md", ...globSync("references/*.md", { cwd: SKILL }).sort()].map((file) => ({ file, text: readFileSync(join(SKILL, file), "utf8") }));
const BLOCK = /^```(\w*)(?: (\S+))?\n([\s\S]*?)^```$/gm;

/** Every public name with its import, and what objects such as Modifier and Colors have, out of the generated files. */
const entryOf = new Map<string, string>();
const members = new Map<string, Set<string>>();
// Both design systems have a Button. A piece of code without imports means the one of Compose UI.
const generated = globSync("references/api/*.md", { cwd: SKILL }).sort((a, b) => Number(a.includes("material")) - Number(b.includes("material")) || a.localeCompare(b));
for (const file of generated) {
  const text = readFileSync(join(SKILL, file), "utf8");
  const from = /^# (\S+)/.exec(text)![1];
  const add = (name: string, member?: string) => {
    if (!entryOf.has(name)) entryOf.set(name, from);
    if (member) members.set(name, (members.get(name) ?? new Set()).add(member));
  };
  for (const line of text.split("\n")) {
    const [, name, member] = /^(?:type )?([A-Za-z]\w*)(?:\.(\w+)\()?/.exec(line) ?? [];
    if (!name || line.startsWith("Also here") || line.startsWith("Types of options")) continue;
    if (/^(type )?[A-Za-z]\w*(\.\w+)?( \w+( \(shape \d\))?)?(\(|:| =)/.test(line)) add(name, member);
    const values = /^([A-Za-z]\w*): ([\w, ]+)$/.exec(line);
    for (const value of values?.[2].split(", ") ?? []) add(values![1], value);
  }
  for (const [, list] of text.matchAll(/^Types of options that are written out above: (.*)$/gm)) list.split(", ").forEach((name) => add(name));
}

let folder = "";
// Inside node_modules, so TypeScript finds the types of vite and vitest from there.
beforeAll(async () => { folder = await mkdtemp(join(ROOT, "node_modules/.skill-")); });
afterAll(() => rm(folder, { recursive: true, force: true }));

describe("the skill for people who build apps", () => {
  test("TypeScript accepts every piece of code", async () => {
    const files: string[] = [];
    for (const { file, text } of TEXTS) {
      for (const [i, [, language, , code]] of [...text.matchAll(BLOCK)].entries()) {
        if (language !== "ts") continue;
        const path = join(folder, file.replace(/\.md$/, ""), `${i}.ts`);
        await mkdir(dirname(path), { recursive: true });
        await writeFile(path, withImports(code, entryOf));
        files.push(path);
      }
    }
    expect(files.length).toBeGreaterThan(15);

    await mkdir(join(folder, "node_modules"));
    await symlink(ROOT, join(folder, "node_modules/compose-typescript"));
    await copyFile(join(ROOT, "tests/skill/context.d.ts"), join(folder, "context.d.ts"));
    const { compilerOptions } = readJson("tsconfig.json");
    await writeFile(join(folder, "tsconfig.json"), JSON.stringify({ compilerOptions: { ...compilerOptions, noUnusedLocals: false }, files: [...files, join(folder, "context.d.ts")] }));
    const errors = await run(join(ROOT, "node_modules/.bin/tsc"), ["-p", folder, "--pretty", "false"], { cwd: folder }).then(() => "", (error) => error.stdout);
    expect(errors).toBe("");
  }, 120_000);

  test("the list of public names is what the source says", async () => {
    await expect(run(process.execPath, [join(ROOT, "scripts/make-skill-api.mjs"), "--check"])).resolves.toMatchObject({ stderr: "" });
  }, 60_000);

  test("every name in the text exists", () => {
    /** From the language, the browser, and tools, and names that stand for any other. */
    const KNOWN = new Set(["Date", "Intl", "HTMLInputElement", "T", "X", "XProps", "LocalX", "ThemeScope", "PATH", "Item", "RowState", "Header", "ArticlesViewModel", "rememberSomething"]);
    /** Called in the text, but not by an app: parts of a page, functions of the project itself, and what a scope brings. */
    const FUNCTIONS = new Set(["load", "staticPaths", "stringResource", "getString", "launch", "items", "page", "async", "useMyCss", "composeTs", "toLocaleString"]);
    const wrong: string[] = [];
    const made = new Set<string>();
    for (const { file, text } of TEXTS) {
      // The names of Material UI are on the left of that table, to say that they do not exist here.
      const own = text.replace(BLOCK, "").replace(/^## Not like Material UI$[\s\S]*?(?=^`|^## )/m, (table) => table.replace(/^\| .*? \| /gm, "| "));
      for (const [, span] of own.matchAll(/`([^`\n]+)`/g)) {
        if (/^(\w+\/|npm |grep |\/)|\.(ts|md|json|mjs)$|\.\.\.$/.test(span)) continue;
        const plain = span.replace(/"(?:\\.|[^"\\])*"/g, '""').replace(/\/\*.*?\*\//g, "");
        // Made in this very piece, such as LocalUnit, or in the one before it.
        for (const [, name] of plain.matchAll(/\bconst (\w+) =/g)) made.add(name);
        for (const [, name, member] of plain.matchAll(/(?<![.\w])([A-Za-z]\w*)(?:\.(\w+))?/g)) {
          const isCall = plain.includes(`${name}(`);
          if (!/^[A-Z]|^remember\w|AsState$/.test(name) && !isCall) continue;
          if (KNOWN.has(name) || made.has(name) || (isCall && (FUNCTIONS.has(name) || members.get("Modifier")!.has(name)))) continue;
          if (!entryOf.has(name)) wrong.push(`${file}: ${name} in \`${span}\``);
          else if (member && members.has(name) && !members.get(name)!.has(member)) wrong.push(`${file}: ${name}.${member} in \`${span}\``);
        }
      }
    }
    expect(wrong).toEqual([]);
  });

  test("every import and every file that it names exists", () => {
    const { exports } = readJson("package.json");
    for (const { file, text } of TEXTS) {
      for (const [, entry] of text.matchAll(/compose-typescript(\/[a-z][a-z/-]*[a-z])(?=["`])/g)) {
        // The folders of the package are not imports.
        if (!/^\/(src|skills)$/.test(entry)) expect(exports, `${file}: ${entry}`).toHaveProperty([`.${entry}`]);
      }
      for (const [, link] of text.matchAll(/\]\(([^)#]+)/g)) expect(existsSync(join(SKILL, dirname(file), link)), `${file}: ${link}`).toBe(true);
      for (const [, path] of text.matchAll(/(references\/api\/[\w-]+\.md)/g)) expect(existsSync(join(SKILL, path)), `${file}: ${path}`).toBe(true);
    }
  });

  test("follows the rules for skills, and says which version it is for", () => {
    const [, head, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(TEXTS[0].text)!;
    const field = (name: string) => new RegExp(`^\\s*${name}: "?(.*?)"?$`, "m").exec(head)?.[1] ?? "";
    expect(field("name")).toBe("compose-typescript");
    expect(field("description").length).toBeGreaterThan(100);
    expect(field("description").length).toBeLessThanOrEqual(1024);
    // A colon with a space would begin something new in YAML.
    expect(field("description")).not.toMatch(/: |[<>]/);
    expect(body.split("\n").length).toBeLessThan(500);
    const { version } = readJson("package.json");
    expect(field("version")).toBe(version);
    expect(body).toContain(`For version ${version.split(".").slice(0, 2).join(".")}.`);
  });

  test("is in the package, and in the marketplace of Claude Code", async () => {
    expect(readJson("package.json").files).toContain("skills");
    const { plugins } = readJson(".claude-plugin/marketplace.json");
    expect(plugins).toHaveLength(1);
    expect(await readFile(join(ROOT, plugins[0].source, "SKILL.md"), "utf8")).toBe(TEXTS[0].text);
  });
});
