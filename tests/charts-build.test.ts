// @vitest-environment node
import { cp, mkdir, mkdtemp, readdir, readFile, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { build } from "vite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import composeTs from "../plugin/index.js";

const FRAMEWORK = join(import.meta.dirname, "..");
const page = (names: string, draw: string, from = "charts") => `import { Element } from "compose-typescript"; import { ${names} } from "compose-typescript/${from}"; export default () => { Element("h1", { text: "Page" }); ${draw} };`;
const DATA = `data: [{ m: "Jan", n: 4 }, { m: "Feb", n: 7 }], `;
const PAGES = {
  none: `import { Element } from "compose-typescript"; export default () => Element("h1", { text: "Page" });`,
  bars: page("BasicBarChart", `BasicBarChart({ contentDescription: "Sales", ${DATA} x: (r) => r.m, series: [{ name: "Sold", value: (r) => r.n }] });`),
  pie: page("BasicPieChart", `BasicPieChart({ contentDescription: "Sales", ${DATA} label: (r) => r.m, value: (r) => r.n });`),
  ui: page("BarChart", `BarChart({ title: "Sales", ${DATA} x: (r) => r.m, series: [{ name: "Sold", value: (r) => r.n }] });`, "ui/charts"),
  material: page("BarChart", `BarChart({ title: "Sales", ${DATA} x: (r) => r.m, series: [{ name: "Sold", value: (r) => r.n }] });`, "material/charts"),
  sparkline: page("BasicSparkline", `BasicSparkline({ contentDescription: "Sales", data: [1, 2, 3] });`),
};
type Name = keyof typeof PAGES;

let folder: string;
const apps = {} as Record<Name, { code: string; html: string }>;
beforeAll(async () => {
  vi.stubEnv("NODE_ENV", "production"); // Vitest sets "test", which would build a dev bundle
  folder = await mkdtemp(join(await realpath(tmpdir()), "compose-typescript-charts-"));
  for (const name of Object.keys(PAGES) as Name[]) {
    const root = join(folder, name);
    await mkdir(join(root, "src/pages"), { recursive: true });
    await cp(join(import.meta.dirname, "fixture/index.html"), join(root, "index.html"));
    await writeFile(join(root, "src/main.ts"), `import { createApp } from "compose-typescript"; export default createApp({ pages: import.meta.glob("./pages/*.ts"), site: { name: "Test" } });`);
    await writeFile(join(root, "src/pages/index.ts"), PAGES[name]);
    await mkdir(join(root, "node_modules"), { recursive: true });
    await symlink(FRAMEWORK, join(root, "node_modules/compose-typescript"));
    await build({ root, configFile: false, logLevel: "error", plugins: [composeTs()], build: { outDir: join(root, "dist"), emptyOutDir: true } });
    const files = (await readdir(join(root, "dist/assets"))).filter((file) => file.endsWith(".js"));
    const texts = await Promise.all(files.map((file) => readFile(join(root, "dist/assets", file), "utf8")));
    apps[name] = { code: texts.join("\n"), html: await readFile(join(root, "dist/index.html"), "utf8") };
  }
}, 90_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await rm(folder, { recursive: true, force: true });
});

describe("compose-typescript/charts in a build", () => {
  it("is in the exported HTML with its styles, and nowhere else", () => {
    expect(apps.bars.html).toMatch(/<rect[^>]* data-k-chart-bar=""/);
    expect(apps.bars.html).toContain("--k-css-chart");
    expect(apps.none.html + apps.none.code).not.toMatch(/data-k-(chart|plot|bar)\b/);
  });

  it("has the look of one design system, and nothing of the other one", () => {
    for (const [own, other] of [["ui", "material"], ["material", "ui"]] as const) {
      const { html, code } = apps[own];
      expect(html).toMatch(new RegExp(`--k-css-${own}-chart-colors[^]*<rect[^>]* data-k-chart-bar=""`));
      expect(html + code).toContain(`--${own}-colors-primary`);
      expect(html + code).not.toMatch(new RegExp(`--${other}-|theme-${other}`));
      // A chart with axes does not bring the round ones.
      expect(code).not.toContain('"meter"');
    }
  });

  it("brings only the kind that is used, and stays small", () => {
    // Texts that only one of them has.
    expect(apps.bars.code).toContain("Bars, lines, and areas need");
    expect(apps.pie.code).not.toContain("Bars, lines, and areas need");
    expect(apps.sparkline.code).not.toContain("Two series of a chart");
    const size = (name: Name) => gzipSync(apps[name].code).length - gzipSync(apps.none.code).length;
    const sizes = { bars: size("bars"), pie: size("pie"), sparkline: size("sparkline"), ui: size("ui"), material: size("material") };
    if (process.env.PRINT_SIZES) console.log(sizes);
    expect(sizes.bars).toBeLessThan(26_000);
    expect(sizes.pie).toBeLessThan(18_000);
    expect(sizes.sparkline).toBeLessThan(9000);
    // With the theme, which every page of a design system has anyway.
    expect(sizes.ui).toBeLessThan(38_000);
    expect(sizes.material).toBeLessThan(39_000);
  });
});
