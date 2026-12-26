import { describe, expect, it } from "vitest";
import { renderToString } from "../src/framework.ts";
import { classicLook, composeUiTheme } from "../src/ui/theme/index.ts";
import { Text } from "../src/ui/text/index.ts";
import { contrast, luminanceOf, variablesOf } from "./css-colors.ts";

type Changes = NonNullable<Parameters<typeof composeUiTheme>[0]>;
const cssOf = (changes?: Changes) => renderToString(() => Text("a"), composeUiTheme(changes)).css;

const SURFACES = ["background", "surface", "surfaceRaised", "surfaceVariant", "surfaceContainer", "surfaceContainerHigh", "selected", "well", "tray", "key"];
const PAIRS = [
  ["onPrimary", "primary"], ["onPrimaryContainer", "primaryContainer"], ["primaryText", "primaryContainer"], ["inversePrimary", "inverseSurface"], ["onSecondary", "secondary"],
  ["onSecondaryContainer", "secondaryContainer"], ["onInverseSurface", "inverseSurface"],
  ...["Error", "Success", "Warning"].flatMap((name) => [[`on${name}`, name.toLowerCase()], [`on${name}Container`, `${name.toLowerCase()}Container`]]),
];

/** Everything that is hard to read, with its contrast. */
const tooLow = (css: string): string[] => {
  const variables = variablesOf(css);
  return ([0, 1] as const).flatMap((side) => {
    const light = (name: string) => luminanceOf(name, variables, side);
    const found: string[] = [];
    const need = (a: string, b: string, least: number, ratio = contrast(light(a), light(b))) => {
      if (ratio < least) found.push(`${side ? "dark" : "light"}: ${a} on ${b} ${ratio.toFixed(2)}`);
    };
    for (const surface of SURFACES) {
      for (const text of ["onSurface", "muted", "primaryText", "error", "success", "warning"]) need(text, surface, 4.5);
      need("controlOutline", surface, 3);
      // The shape of a key is its face together with its side.
      need("primary or primaryEdge", surface, 3, Math.max(contrast(light("primary"), light(surface)), contrast(light("primaryEdge"), light(surface))));
    }
    for (const [text, below] of PAIRS) need(text, below, 4.5);
    need("primaryEdge", "primary", 1.25);
    return found;
  });
};

const ACCENTS = [
  "#000", "#fff", "#ffe600", "#ffff00", "red", "lime", "blue", "#00ffff", "#ff00ff", "#0a2a6b", "#1f8a4c", "#d4145a", "#7f7f7f", "#00a0ff", "#1f5fd0", "#8db5ff",
  "#0b6b4a", "#74d3a8", "teal", "gold", "crimson", "indigo", "hotpink", "chocolate", "olive", "navy", "maroon", "coral", "khaki", "lavender", "slategray",
  "#6200ee", "#03dac6", "#333", "#ccc", "#5a5a5a", "#c0ff33", "#8b5cf6", "#e11d48",
];

describe("colors that can be read", () => {
  it("without any option", () => expect(tooLow(cssOf())).toEqual([]));

  it.each(ACCENTS)("for an app that only sets the accent %s", (primary) => expect(tooLow(cssOf({ colors: { primary } }))).toEqual([]));

  it("with more contrast", () => {
    const css = cssOf();
    const more = /@media \(prefers-contrast:more\)\{(:root\{[^{}]*\})/.exec(css)![1];
    const [before, after] = [variablesOf(css), new Map([...variablesOf(css), ...variablesOf(more)])];
    for (const side of [0, 1] as const) {
      const ratio = (name: string, variables: Map<string, string>) => contrast(luminanceOf(name, variables, side), luminanceOf("surface", variables, side));
      for (const name of ["muted", "primaryText", "outline", "controlOutline"]) expect(ratio(name, after), name).toBeGreaterThan(ratio(name, before));
      for (const name of ["muted", "primaryText"]) expect(ratio(name, after), name).toBeGreaterThan(7);
      expect(ratio("outline", after)).toBeGreaterThan(4.5);
    }
  });

  it("and keeps an accent, its text, and its side when an app says all of them", () => {
    const given = { primary: "#8db5ff", onPrimary: "#0a2350", primaryEdge: "#1f5fd0", primaryText: "navy" };
    const css = cssOf({ colors: given });
    for (const [name, value] of Object.entries(given)) expect(variablesOf(css).get(`--ui-colors-${name}`)).toBe(value);
  });
});

describe("browsers that cannot make a color out of another one", () => {
  const fallbackOf = (changes?: Changes) => [...cssOf(changes).matchAll(/@supports not \(color:oklch\(from red l c h\)\)\{:root,\[data-k-mode\]\{([^{}]*)\}\}/g)].map((m) => m[1]);

  it("get every color that is made that way in another way", () => {
    const [rule] = fallbackOf();
    const made = [...variablesOf(cssOf())].filter(([, value]) => value.includes("(from ")).map(([name]) => name);
    expect(made.length).toBeGreaterThan(6);
    for (const name of made) expect(rule).toContain(`${name}:var(--k-light,`);
  });
  it("get an accent that fits white or black text, whatever the app gave", () => {
    const rule = fallbackOf({ colors: { primary: { light: "teal", dark: (t) => t.colors.secondary } } }).at(-1)!;
    expect(rule).toContain("--ui-colors-primary:var(--k-light,color-mix(in oklab, teal 55%, #000)) var(--k-dark,color-mix(in oklab, var(--ui-colors-secondary) 55%, #fff))");
    expect(rule).toContain("--ui-colors-onPrimary:var(--k-light,#fff) var(--k-dark,#000)");
  });
  it("leave alone what the app gave", () => {
    const rule = fallbackOf({ colors: { primary: "teal", onPrimary: "white", primaryEdge: "navy" } }).at(-1)!;
    expect(rule).not.toMatch(/--ui-colors-(primary|onPrimary|primaryEdge):/);
    expect(rule).toContain("--ui-colors-primaryText:");
  });
  it("get the same for the options of 0.1", () => {
    const { css } = renderToString(() => Text("a"), { light: { primary: "teal" }, dark: { primary: "aqua" } });
    expect(css).toContain("color-mix(in oklab, teal 55%, #000)");
  });
});

it("the look of 0.1 can be read as well as it could then", () => {
  // The brand color was only checked on plain surfaces in 0.1.
  expect(tooLow(cssOf(classicLook)).filter((line) => !/(tray|surfaceVariant|surfaceContainerHigh|selected|primaryContainer|key) /.test(line) && !/primaryEdge/.test(line))).toEqual([]);
});
