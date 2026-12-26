import { describe, expect, it } from "vitest";
import { Element, Modifier, renderToString } from "../src/framework.ts";
import { chartColors as materialColors } from "../src/material/charts/index.ts";
import { materialTheme } from "../src/material/index.ts";
import { chartColors as uiColors } from "../src/ui/charts/index.ts";
import { composeUiTheme } from "../src/ui/index.ts";
import { colorOf, contrast, distancesBetween, hexOf, luminance, variablesOf, written, type Rgb } from "./css-colors.ts";

type Side = 0 | 1;
interface System {
  colors: readonly string[];
  /** The variables of its theme, with another accent when one is given. */
  variables: (primary?: string) => Map<string, string>;
  /** What a chart lies on: the page, cards, dialogs, and menus. */
  surfaces: readonly [light: string[], dark: string[]];
  /** What stands for good, bad, and careful. */
  meaning: string[];
}
const cssOf = (theme: object, color: string) => renderToString(() => Element("p", { modifier: Modifier.color(color) }), theme as never).css;
const SYSTEMS: Record<string, System> = {
  "Compose UI": {
    colors: uiColors, variables: (primary) => variablesOf(cssOf(composeUiTheme(primary ? { colors: { primary } } : {}), uiColors[0])),
    surfaces: Array(2).fill(["background", "surface", "surfaceRaised"].map((name) => `var(--ui-colors-${name})`)) as [string[], string[]],
    meaning: ["error", "success"].map((name) => `var(--ui-colors-${name})`),
  },
  "Compose Material": {
    colors: materialColors, variables: (primary) => variablesOf(cssOf(materialTheme(primary ? { colors: { primary } } : {}), materialColors[0]), "material"),
    // Paper gets lighter with its height. This is about 8, as below a menu.
    surfaces: [["var(--material-colors-backgroundDefault)"], ["var(--material-colors-backgroundDefault)", "#2e2e2e"]],
    meaning: ["error", "success"].map((name) => `var(--material-colors-${name})`),
  },
};
const paletteOf = ({ colors, variables }: System, side: Side, primary?: string): Rgb[] => { const all = variables(primary); return colors.map((css) => colorOf(written(css, all), side)); };
/** Pairs of numbers of colors that touch each other in stacks, groups, and pies. After the last slice comes the first. */
const NEIGHBORS = Array.from({ length: 8 }, (_, i) => [i, (i + 1) % 8] as const);
const least = (numbers: readonly number[]) => Math.min(...numbers);
const measure = (system: System, side: Side, primary?: string) => {
  const palette = paletteOf(system, side, primary);
  const all = system.variables(primary);
  const surfaces = system.surfaces[side].map((css) => luminance(colorOf(written(css, all), side)));
  const next = NEIGHBORS.map(([a, b]) => distancesBetween(palette[a], palette[b]));
  const pairs = palette.flatMap((a, i) => palette.slice(i + 1).map((b) => distancesBetween(a, b)));
  return {
    palette: palette.map(hexOf), contrast: least(palette.flatMap((color) => surfaces.map((surface) => contrast(luminance(color), surface)))),
    neighbors: [0, 1, 2, 3].map((eye) => least(next.map((d) => d[eye]))),
    // Without the last slice next to the first one, which only a pie with exactly eight has.
    inOrder: least(next.slice(0, 7).map((d) => least(d))), first: least(palette.slice(0, 4).flatMap((a, i) => palette.slice(i + 1, 4).map((b) => least(distancesBetween(a, b))))),
    any: least(pairs.map(([all]) => all)), anyBlind: least(pairs.map((d) => least(d))),
    meaning: least(palette.slice(1).flatMap((color) => system.meaning.map((css) => distancesBetween(color, colorOf(written(css, all), side))[0]))),
  };
};

const ACCENTS = [
  "#000", "#fff", "#ffe600", "red", "lime", "blue", "#00ffff", "#ff00ff", "#0a2a6b", "#1f8a4c", "#d4145a", "#7f7f7f", "#00a0ff", "#1f5fd0", "#8db5ff", "#0b6b4a", "#74d3a8", "teal", "gold", "crimson",
  "indigo", "hotpink", "chocolate", "olive", "navy", "maroon", "coral", "khaki", "lavender", "slategray", "#6200ee", "#03dac6", "#333", "#ccc", "#5a5a5a", "#c0ff33", "#8b5cf6", "#e11d48",
];

describe.each(Object.entries(SYSTEMS))("the colors of charts in %s", (name, system) => {
  it.each([["light", 0], ["dark", 1]] as const)("%s: can be seen on every surface, and told apart by everybody", (mode, side) => {
    const found = measure(system, side);
    if (process.env.PRINT_COLORS) console.log(name, mode, JSON.stringify(found, (_, v) => (typeof v === "number" ? Math.round(v * 10) / 10 : v)));
    expect(new Set(found.palette).size).toBe(8);
    expect(found.contrast).toBeGreaterThanOrEqual(3);
    // 8 is what color charts for color blind people ask of neighbors, and 15 is easy for everybody else.
    expect(found.neighbors[0]).toBeGreaterThan(15);
    for (const distance of found.neighbors.slice(1)) expect(distance).toBeGreaterThan(12);
    // Most charts have up to four series, where any two can lie next to each other.
    expect(found.first).toBeGreaterThan(8);
    expect(found.any).toBeGreaterThan(10);
  });

  it.each([0, 1] as const)("are none of those that stand for good or bad (%s)", (side) => expect(measure(system, side).meaning).toBeGreaterThan(9));

  it("follow the accent of an app, whatever it is, and keep away from it", () => {
    const found = ACCENTS.flatMap((primary) => ([0, 1] as const).map((side) => ({ at: `${primary} ${side}`, ...measure(system, side, primary) })));
    if (process.env.PRINT_COLORS) console.log(name, "worst of all accents", least(found.map((f) => f.contrast)), least(found.map((f) => f.inOrder)), least(found.map((f) => least(f.neighbors))), least(found.map((f) => f.any)));
    expect(found.filter((f) => f.contrast < 3).map((f) => [f.at, f.contrast])).toEqual([]);
    expect(found.filter((f) => f.inOrder < 8).map((f) => [f.at, f.inOrder])).toEqual([]);
    expect(found.filter((f) => f.any < 5).map((f) => [f.at, f.any])).toEqual([]);
  });

  it("begin with the accent itself where it can be seen", () => {
    const side = name === "Compose UI" ? 1 : 0;
    const [given] = [["#ff8a36", "#1976d2"][name === "Compose UI" ? 0 : 1]];
    expect(measure(system, side).palette[0]).toBe(given);
  });
});
