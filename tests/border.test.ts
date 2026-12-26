// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { dirname, join, normalize } from "node:path";
import type { Plugin } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
// @ts-expect-error plain JS module
import { readNewPlaces } from "../cli/new-places.js";
import { buildFixture, fixture, type BuiltSite } from "./build-support.ts";

/**
 * The framework does not know the design systems, each of them only knows what everybody can import, and they do not know each other.
 * See src/framework.ts. A design system that has no files yet passes, so its folder can be named here before it is made.
 */
const DESIGN_SYSTEMS = ["ui", "material"];
const SRC = join(import.meta.dirname, "../src");
const files = readdirSync(SRC, { recursive: true }).map(String).filter((file) => file.endsWith(".ts")).map((file) => file.replaceAll("\\", "/"));
const read = (file: string) => readFileSync(join(SRC, file), "utf8");
/** Undefined for the framework itself. */
const systemOf = (file: string) => DESIGN_SYSTEMS.find((name) => file.startsWith(`${name}/`));

const withoutComments = (code: string) => code.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
/** Files that a file imports or forwards, also from inside a function. The public names of the package stay as they are. */
const importsOf = (file: string, code: string): string[] =>
  [...withoutComments(code).matchAll(/(?:\bfrom|\bimport|\bimport\(|\bURL\()\s*"(\.[^"]+|compose-typescript[^"]*)"/g)].map(([, path]) => {
    if (!path.startsWith(".")) return path;
    const found = normalize(join(dirname(file), path)).replaceAll("\\", "/");
    return found.endsWith(".ts") ? found : `${found}.ts`;
  });

const { exports } = JSON.parse(readFileSync(join(SRC, "../package.json"), "utf8")) as { exports: Record<string, { default: string }> };
/** The files behind the public entries, such as "date/index.ts". */
const entries = Object.values(exports).map((entry) => entry.default).filter((file) => file.startsWith("./src/")).map((file) => file.slice("./src/".length));
const open = ["framework.ts", ...entries.filter((file) => !systemOf(file) && file.endsWith("/index.ts"))];

/** Why a file may not import another one, or undefined when it may. */
const wrongAbout = (from: string, to: string): string | undefined => {
  const [own, other] = [systemOf(from), systemOf(to)];
  if (to.startsWith("compose-typescript")) return "imports the package by its name";
  if (!own) return other && "the framework knows a design system";
  if (other) return own === other ? undefined : "a design system knows another one";
  return open.includes(to) ? undefined : "a design system uses something that is not public";
};
const crossings = (sources: Iterable<readonly [file: string, code: string]>): string[] =>
  [...sources].flatMap(([file, code]) => importsOf(file, code).flatMap((to) => { const wrong = wrongAbout(file, to); return wrong ? [`${file} -> ${to}: ${wrong}`] : []; }));

describe("the border between the framework and the design systems", () => {
  it("is not crossed", () => {
    expect(crossings(files.map((file) => [file, read(file)]))).toEqual([]);
    expect(files.filter((file) => systemOf(file) === "ui").length).toBeGreaterThan(100);
  });

  it("would be noticed in every direction, also in a design system that has no files yet", () => {
    const wrong: [string, string][] = [
      ["basic/index.ts", "../ui/index.ts"], ["basic/index.ts", "../material/index.ts"], ["material/button/button.ts", "../../ui/look/customize.ts"], ["ui/button/button.ts", "../../material/index.ts"],
      ["material/button/button.ts", "../../basic/choice/button.ts"], ["material/index.ts", "compose-typescript/ui"],
    ];
    for (const [file, path] of wrong) expect(crossings([[file, `import { x } from "${path}";`]]), `${file} -> ${path}`).toHaveLength(1);
    const right = ["../../framework.ts", "../../building-blocks/index.ts", "../../date/index.ts", "../theme/theme.ts"];
    for (const path of right) expect(crossings([["material/button/button.ts", `import { x } from "${path}";`]]), path).toEqual([]);
  });

  it("the framework has no color, corner, or name of a design system in its styles", () => {
    const names = files.filter((file) => !systemOf(file)).filter((file) => /--(ui|material)-|Compose (UI|Material)'s/.test(withoutComments(read(file))));
    expect(names).toEqual([]);
  });
});

describe("the public entries", () => {
  it("give every name in one place only", async () => {
    const load = async (file: string) => Object.keys(await import(/* @vite-ignore */ `../src/${file}`));
    const [framework, ui] = [new Set(await load("framework.ts")), await load("ui/index.ts")];
    expect(ui.filter((name) => framework.has(name))).toEqual([]);
  }, 120_000);

  it("and the same for dates, videos, and the like, types included", () => {
    const namesIn = (file: string) => [...withoutComments(read(file)).matchAll(/^export (?:type )?\{([^}]*)\}/gm)].flatMap(([, names]) => names.split(",").map((name) => name.trim().replace(/^type /, "").replace(/^.* as /, "")).filter(Boolean));
    const pairs = entries.filter((file) => /^ui\/.+\/index\.ts$/.test(file)).map((file) => [file.slice("ui/".length), file]);
    expect(pairs.length).toBeGreaterThan(4);
    for (const [framework, ui] of pairs) expect(namesIn(ui).filter((name) => namesIn(framework).includes(name)), ui).toEqual([]);
  });

  it("have nothing that is on its way out", () => {
    expect(files.filter((file) => read(file).includes("@deprecated"))).toEqual([]);
  });

  it("have every name that `migrate` sends people to", async () => {
    let names = 0;
    for (const moved of (readNewPlaces() as Map<string, Map<string, string>>).values()) {
      for (const to of new Set(moved.values())) {
        const file = `${to.replace("compose-typescript/", "")}/index.ts`;
        const [given, code] = [await import(/* @vite-ignore */ `../src/${file}`), files.filter((other) => other.startsWith(dirname(file))).map(read).join("\n")];
        for (const [name] of [...moved].filter(([, place]) => place === to)) {
          expect(name in given || new RegExp(`(interface|type) ${name}\\b`).test(code), `${name} in ${to}`).toBe(true);
          names++;
        }
      }
    }
    expect(names).toBeGreaterThan(200);
    // It reads all of Compose UI, which takes a while on a busy computer.
  }, 120_000);
});

/** Builds a fixture, and keeps the files whose code ends up in the browser. Code that is left out has no length. */
const useSite = (name: string) => {
  const built = { site: undefined as unknown as BuiltSite, modules: [] as string[], chunks: new Map<string, { page: string; imports: string[]; modules: string[] }>() };
  const listModules: Plugin = {
    name: "list-modules",
    generateBundle(_options, bundle) {
      if (this.environment.config.consumer !== "client") return;
      for (const file of Object.values(bundle)) {
        if (file.type !== "chunk") continue;
        const modules = Object.entries(file.modules).filter(([, { renderedLength }]) => renderedLength).map(([id]) => id.replaceAll("\\", "/"));
        built.modules.push(...modules);
        built.chunks.set(file.fileName, { page: file.facadeModuleId?.replaceAll("\\", "/") ?? "", imports: file.imports, modules });
      }
    },
  };
  beforeAll(async () => {
    built.site = await buildFixture(fixture(name), {}, { plugins: [listModules] });
  }, 30_000);
  afterAll(() => built.site.dispose());
  return built;
};
/** All that one page of a site downloads before anybody presses something. */
const modulesOf = ({ chunks }: ReturnType<typeof useSite>, page: string): string[] => {
  const seen = new Set([...chunks].filter(([, chunk]) => chunk.page.endsWith(page)).map(([name]) => name));
  for (const name of seen) for (const other of chunks.get(name)?.imports ?? []) seen.add(other);
  return [...seen].flatMap((name) => chunks.get(name)?.modules ?? []);
};
/** The page, and everything that it downloads. */
const textsOf = async ({ dir, read: readPage }: BuiltSite): Promise<string[]> => {
  const assets = await readdir(join(dir, "dist/assets"));
  return Promise.all([readPage("index.html"), readPage("404.html"), ...assets.map((name) => readFile(join(dir, "dist/assets", name), "utf8"))]);
};

describe.each([["material", "ui"], ["ui", "material"]] as const)("a page made with %s", (own, other) => {
  const built = useSite(own === "ui" ? "only-compose-ui" : "only-material");
  it(`downloads nothing of ${other}`, async () => {
    expect(built.modules.some((id) => id.includes(`/src/${own}/`))).toBe(true);
    expect(built.modules.filter((id) => id.includes(`/src/${other}/`))).toEqual([]);
    for (const text of await textsOf(built.site)) expect(text).not.toMatch(new RegExp(`--${other}-|theme-${other}`));
  });
  it("downloads no charts, because it draws none", () => expect(built.modules.filter((id) => /\/src\/(\w+\/)?charts\//.test(id))).toEqual([]));
});

describe("two pages made with material", () => {
  const built = useSite("only-material");
  const LARGE = /\/src\/(material\/(data-grid|date|tree-view)|basic\/(data-table|tree\/basic-tree-view)|date)/;
  it("download a data grid, a tree, and calendars only where they have them", () => {
    const [with_, without] = ["/pages/data.ts", "/pages/index.ts"].map((page) => modulesOf(built, page));
    for (const part of ["material/data-grid", "basic/data-table", "material/date", "date/calendar", "material/tree-view"]) expect(with_.some((id) => id.includes(`/src/${part}/`)), part).toBe(true);
    expect(without.some((id) => id.includes("/src/material/button/"))).toBe(true);
    expect(without.filter((id) => LARGE.test(id))).toEqual([]);
  });
});

describe("a page made with the framework only", () => {
  const built = useSite("no-look");

  it("downloads no code of a design system", () => {
    expect(built.modules.some((id) => id.includes("/src/basic/"))).toBe(true);
    expect(built.modules.filter((id) => DESIGN_SYSTEMS.some((name) => id.includes(`/src/${name}/`)))).toEqual([]);
    // Charts are a part of the framework that only those download who draw one.
    expect(open).toContain("charts/index.ts");
    expect(built.modules.filter((id) => id.includes("/src/charts/"))).toEqual([]);
    // The same goes for calendars, and for tables with thousands of rows.
    expect(built.modules.filter((id) => /\/src\/(date\/(calendar|time|field)|basic\/data-table)\//.test(id))).toEqual([]);
  });

  it("has no variable, rule, or value of Compose UI in its HTML, CSS, and JS", async () => {
    const texts = await textsOf(built.site);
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
    const html = await built.site.read("index.html");
    expect(html).not.toMatch(/body\{[^}]*(background|color|font)/);
    // The color of the focus is one of the system, and a link looks like a link.
    expect(html).toContain(":focus-visible{outline:2px solid var(--k-ring,CanvasText)");
    expect(html).toContain("{color:var(--k-link,revert)}");
  });
});
