// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { dirname, join, normalize } from "node:path";
import type { Plugin } from "vite";
import { parseAst } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
// @ts-expect-error plain JS module
import { readNewPlaces } from "../cli/new-places.js";
// @ts-expect-error plain JS module
import { checkComposables } from "../plugin/checks/index.js";
import { buildFixture, fixture, type BuiltSite } from "./build-support.ts";

/**
 * The framework does not know Compose UI, and Compose UI only knows what everybody can import. See src/framework.ts.
 */
const SRC = join(import.meta.dirname, "../src");
const files = readdirSync(SRC, { recursive: true }).map(String).filter((file) => file.endsWith(".ts")).map((file) => file.replaceAll("\\", "/"));
const read = (file: string) => readFileSync(join(SRC, file), "utf8");
const isUi = (file: string) => file.startsWith("ui/");

const withoutComments = (code: string) => code.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
/** Files that a file imports or forwards, also from inside a function. */
const importsOf = (file: string): string[] =>
  [...withoutComments(read(file)).matchAll(/(?:\bfrom|\bimport|\bimport\(|\bURL\()\s*"(\.[^"]+)"/g)].map(([, path]) => {
    const found = normalize(join(dirname(file), path)).replaceAll("\\", "/");
    return found.endsWith(".ts") ? found : `${found}.ts`;
  });

const { exports } = JSON.parse(readFileSync(join(SRC, "../package.json"), "utf8")) as { exports: Record<string, { default: string }> };
/** The files behind the public entries, such as "date/index.ts". */
const entries = Object.values(exports).map((entry) => entry.default).filter((file) => file.startsWith("./src/")).map((file) => file.slice("./src/".length));
/** They still give the names that moved, until 0.3.0. */
const OLD_ENTRIES = ["index.ts", "date/index.ts", "files/index.ts", "image/index.ts", "video/index.ts", "audio/index.ts", "permissions/index.ts"];

describe("the border between the framework and Compose UI", () => {
  it("is not crossed by the framework", () => {
    const crossing = files.filter((file) => !isUi(file) && !OLD_ENTRIES.includes(file)).flatMap((file) => importsOf(file).filter(isUi).map((to) => `${file} -> ${to}`));
    expect(crossing).toEqual([]);
  });

  it("is only crossed by Compose UI through public names", () => {
    const open = ["framework.ts", ...entries.filter((file) => !isUi(file) && file !== "index.ts" && file.endsWith("/index.ts"))];
    const crossing = files.filter(isUi).flatMap((file) => importsOf(file).filter((to) => !isUi(to) && !open.includes(to)).map((to) => `${file} -> ${to}`));
    expect(crossing).toEqual([]);
  });

  it("is crossed by the old entries only with names that are marked as deprecated", () => {
    for (const file of OLD_ENTRIES) {
      const code = read(file);
      const crossing = [...code.matchAll(/export (?:type )?(\{[^}]*\}|\*) from "([^"]+)"/g)].filter(([, , path]) => /(^|\/)ui\//.test(path));
      expect(crossing.length, file).toBeGreaterThan(0);
      for (const [, names] of crossing) {
        const lines = names.slice(1, -1).trim().split("\n");
        expect(lines.filter((line) => !/^\s*\/\*\* @deprecated .+\. \*\/ (type )?\w+,$/.test(line)), file).toEqual([]);
      }
    }
  });

  it("the framework has no color, corner, or name of Compose UI in its styles", () => {
    const names = files.filter((file) => !isUi(file)).filter((file) => /--ui-|Compose UI's/.test(withoutComments(read(file))));
    expect(names).toEqual([]);
  });
});

describe("the old imports", () => {
  it("give the very same functions as the new ones", async () => {
    const places = readNewPlaces() as Map<string, Map<string, string>>;
    expect([...places.keys()].sort()).toEqual(OLD_ENTRIES.map((file) => `compose-typescript${file === "index.ts" ? "" : `/${dirname(file)}`}`).sort());
    const load = (entry: string) => import(/* @vite-ignore */ `../src/${entry.replace(/^compose-typescript\/?/, "").replace(/$/, entry === "compose-typescript" ? "index.ts" : "/index.ts")}`) as Promise<Record<string, unknown>>;
    let functions = 0;
    for (const [from, moved] of places) {
      const old = await load(from);
      for (const [name, to] of moved) {
        if (!(name in old)) continue; // a type
        expect((await load(to))[name], `${name} from ${to}`).toBe(old[name]);
        functions++;
      }
    }
    expect(functions).toBeGreaterThan(120);
    // It reads the whole library, which takes a while on a busy computer.
  }, 120_000);

  it("are known to the hints about composables under both names", () => {
    const code = (from: string) => `import { Column, mutableStateOf } from "compose-typescript";\nimport { Button, Text } from "${from}";\nconst A = () => { Button({ onClick: () => { Text("no"); } }, () => Text("yes")); };`;
    for (const from of ["compose-typescript", "compose-typescript/ui"]) {
      expect(checkComposables(parseAst(code(from), { lang: "ts" }), code(from)).map((hint: { rule: string }) => hint.rule), from).toEqual(["composable-in-callback"]);
    }
  });
});

describe("a page made with the framework only", () => {
  let site: BuiltSite;
  const modules: string[] = [];
  /** Everything that ends up in a file for the browser. Code that is left out has no length. */
  const listModules: Plugin = {
    name: "list-modules",
    generateBundle(_options, bundle) {
      if (this.environment.config.consumer !== "client") return;
      for (const file of Object.values(bundle)) if (file.type === "chunk") modules.push(...Object.entries(file.modules).filter(([, { renderedLength }]) => renderedLength).map(([id]) => id.replaceAll("\\", "/")));
    },
  };
  beforeAll(async () => {
    site = await buildFixture(fixture("no-look"), {}, { plugins: [listModules] });
  }, 30_000);
  afterAll(() => site.dispose());

  it("downloads no code of Compose UI", () => {
    expect(modules.some((id) => id.includes("/src/basic/"))).toBe(true);
    expect(modules.filter((id) => id.includes("/src/ui/"))).toEqual([]);
  });

  it("has no variable, rule, or value of Compose UI in its HTML, CSS, and JS", async () => {
    const assets = await readdir(join(site.dir, "dist/assets"));
    const texts = await Promise.all([site.read("index.html"), site.read("404.html"), ...assets.map((name) => readFile(join(site.dir, "dist/assets", name), "utf8"))]);
    const own = read("ui/theme/theme.ts");
    const colors = [...own.matchAll(/"(#[\da-f]{6})"/g)].map(([, color]) => color);
    expect(colors.length).toBeGreaterThan(15);
    for (const text of texts) {
      expect(text).not.toMatch(/--ui-|theme-ui|data-k-(chevron|progress|bar)\b/);
      expect(colors.filter((color) => text.includes(color))).toEqual([]);
    }
    expect(texts[0]).toContain('value="Ada"');
  });

  it("leaves the page as the browser draws it", async () => {
    const html = await site.read("index.html");
    expect(html).not.toMatch(/body\{[^}]*(background|color|font)/);
    // The color of the focus is one of the system, and a link looks like a link.
    expect(html).toContain(":focus-visible{outline:2px solid var(--k-ring,CanvasText)");
    expect(html).toContain("{color:var(--k-link,revert)}");
  });
});
