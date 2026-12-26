import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { renderToString } from "compose-typescript";
import { Colors, Typography } from "compose-typescript/material";
import { describe, expect, test } from "vitest";
import { ROOT } from "../plugins/sites.ts";
import { readColor } from "../shared/theme-lab/settings-tools.ts";
import { changesOf, codeForApp, codeForPart, DEFAULTS, queryOf, readSettings, type ThemeSettings } from "../ui/src/theme-lab/settings.ts";
import * as material from "../material/src/theme-lab/settings.ts";
import { COLOR_GROUPS } from "../ui/src/tokens/color-words.ts";
import { readContrasts, readTheme } from "../ui/src/tokens/read-theme.ts";

const read = (query: string) => { const params = new URLSearchParams(query); return readSettings((name) => params.get(name)); };
const OTHER: ThemeSettings = { accent: "008080", corners: 0, density: "compact", mode: "dark" };

describe("the page about tokens", () => {
  const theme = readTheme();
  test("has words for every color of the theme, and for no other", () => {
    expect(COLOR_GROUPS.flatMap((group) => Object.keys(group.colors)).toSorted()).toEqual(Object.keys(theme.colors).toSorted());
  });
  test("finds a value for every color, or the color that it is made from", () => {
    for (const [name, { light, dark, from }] of Object.entries(theme.colors)) expect(Boolean((light && dark) || (from && from in theme.colors)), name).toBe(true);
  });
  test("finds the text styles, corners, heights, and so on", () => {
    expect(Object.keys(theme.text)).toHaveLength(13);
    for (const group of ["corners", "space", "shadows", "motion", "sizes"] as const) expect(Object.keys(theme[group]).length, group).toBeGreaterThan(3);
    for (const [name, [normal, compact]] of Object.entries(theme.sizes)) if (name !== "row") expect(parseFloat(compact), name).toBeLessThanOrEqual(parseFloat(normal));
  });
  test("what it says about contrast is true: 4.5 everywhere", () => {
    for (const [name, pairs] of Object.entries(readContrasts())) for (const pair of pairs) expect(Math.min(...pair), name).toBeGreaterThanOrEqual(4.5);
  });
});

const MATERIAL: material.ThemeSettings = { primary: "008080", secondary: "ff7043", corners: 0, density: "compact", buttons: "written", mode: "dark" };

describe("the page to try a theme", () => {
  test("Compose Material: the address holds the settings, and nonsense is left out", () => {
    const readMaterial = (query: string) => { const params = new URLSearchParams(query); return material.readSettings((name) => params.get(name)); };
    expect(material.queryOf(material.DEFAULTS)).toBe("");
    expect(readMaterial(material.queryOf(MATERIAL))).toEqual(MATERIAL);
    expect(readMaterial("primary=red;}&corners=99&density=huge&buttons=x&mode=blue")).toEqual(material.DEFAULTS);
    expect(material.changesOf(material.DEFAULTS)).toEqual({});
  });
  test("Compose Material: the values as they come are those of the theme", () => {
    const { css } = renderToString(() => Typography("a", { color: Colors.primary }));
    expect(css).toContain(`--material-colors-primary:light-dark(#${material.DEFAULTS.primary},`);
    expect(css).toContain(`--material-colors-secondary:light-dark(#${material.DEFAULTS.secondary},`);
    expect(css).toContain(`--material-corners-borderRadius:${material.DEFAULTS.corners}px`);
  });
  test("the address holds the settings, and only what differs", () => {
    expect(queryOf(DEFAULTS)).toBe("");
    expect(queryOf({ ...DEFAULTS, accent: "1f5fd0" })).toBe("?accent=1f5fd0");
    expect(read(queryOf(OTHER))).toEqual(OTHER);
  });
  test("an address with nonsense in it shows the theme as it comes", () => {
    expect(read("accent=red;}&corners=999&density=huge&mode=blue")).toEqual(DEFAULTS);
    expect(read("corners=")).toMatchObject({ corners: DEFAULTS.corners });
  });
  test("colors can be typed in the usual ways", () => {
    expect(["#1F5", "1f5fd0", " #1f5fd0 ", "teal", "#12"].map(readColor)).toEqual(["11ff55", "1f5fd0", "1f5fd0", null, null]);
  });
  test("the corners as they come are those of the theme", () => {
    const { corners } = changesOf({ ...DEFAULTS, corners: 18 });
    const { full: _, ...real } = readTheme().corners;
    expect(Object.fromEntries(Object.entries(corners!).map(([name, value]) => [name, `${value / 2}px`]))).toEqual(real);
  });
  test("TypeScript accepts the code that it gives", async () => {
    const folder = await mkdtemp(join(ROOT, "node_modules/.theme-code-"));
    try {
      const codes = [
        ...[DEFAULTS, OTHER, { ...DEFAULTS, corners: 22 }].flatMap((settings) => [codeForApp(settings), codeForPart(settings)]),
        ...[material.DEFAULTS, MATERIAL].flatMap((settings) => [material.codeForApp(settings), material.codeForPart(settings)]),
      ];
      const files = await Promise.all(codes.map(async (code, i) => { await writeFile(join(folder, `${i}.ts`), code); return `${i}.ts`; }));
      await writeFile(join(folder, "tsconfig.json"), JSON.stringify({ extends: "../../tsconfig.json", include: [], files }));
      const errors = await promisify(execFile)(join(ROOT, "node_modules/.bin/tsc"), ["-p", folder, "--pretty", "false"], { cwd: folder }).then(() => "", (error) => error.stdout);
      expect(errors).toBe("");
    } finally {
      await rm(folder, { recursive: true, force: true });
    }
  }, 60_000);
});
