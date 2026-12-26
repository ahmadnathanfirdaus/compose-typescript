import { describe, expect, it } from "vitest";
import { UI_COLORS } from "../../src/catalog/catalog.ts";
import { colorOf, toHex, toOklch, toRgb } from "../../src/colors/css-color.ts";
import { findColors } from "../../src/colors/find-colors.ts";
import { createPalette, findTokens, readThemeNames, readThemes } from "../../src/colors/theme-values.ts";
import { sourceOf } from "./helpers.ts";

const hex = (text: string, mode: "light" | "dark" = "light"): string | null => {
  const color = colorOf(text, mode);
  return color && toHex(color);
};

describe("CSS colors", () => {
  it.each([
    ["#abc", "#aabbcc"], ["#abcd", "#aabbccdd"], ["RED", "#ff0000"], ["rgb(255, 0, 10)", "#ff000a"], ["rgb(100% 0% 0% / 50%)", "#ff000080"],
    ["rgba(0,0,0,.5)", "#00000080"], ["hsl(120 100% 25%)", "#008000"], ["oklch(0.7 0.15 30)", "#ed7665"], ["oklab(0.5 0 0)", "#636363"],
    ["light-dark(#fff, #000)", "#ffffff"], ["color-mix(in srgb, #fff 25%, #000)", "#404040"], ["color-mix(in oklab, #ff0000, #0000ff)", "#8c53a2"],
    ["oklch(from #808080 1 c h)", "#ffffff"], ["color(from #fff xyz calc(x * 0) 0 0 / 1)", "#000000"], ["calc(1px)", null], ["#12345", null], ["lch(50% 20 30)", null],
  ])("%s", (text, expected) => expect(hex(text)).toBe(expected));

  it("can be written in other ways", () => {
    const color = colorOf("#ff7a1a")!;
    expect([toHex(color), toRgb(color)]).toEqual(["#ff7a1a", "rgb(255 122 26)"]);
    expect(toHex(colorOf(toOklch(color))!)).toBe("#ff7a1a");
    expect(toRgb(colorOf("#00000080")!)).toBe("rgb(0 0 0 / 0.5)");
  });
});

describe("colors in the text", () => {
  const colors = (code: string) => findColors(sourceOf(code)).map(({ start, end }) => code.slice(start, end));
  it("are found inside of longer values, and not in addresses and words", () => {
    expect(colors('Modifier.border("1px solid #ccc").shadow("0 1px 2px rgb(0 0 0 / 0.2)").background("red"); Link({ href: "#add" }); Text("red"); Text("#fff");')).toEqual(["#ccc", "rgb(0 0 0 / 0.2)", "red"]);
    expect(colors("const a = `linear-gradient(#fff, ${b}, #000)`; const c = { light: \"white\" };")).toEqual(["#fff", "#000", "white"]);
  });
});

describe("colors of a theme", () => {
  it("knows every color of Compose UI", () => {
    const palette = createPalette([]);
    expect(Object.keys(UI_COLORS).filter((name) => !palette.colorOf("ui", name))).toEqual([]);
    expect(toHex(palette.colorOf("ui", "primary")!.light)).toBe("#ff7a1a");
  });
  it("follows the theme of the project, also for what is made of its colors", () => {
    const own = sourceOf('import { composeUiTheme } from "compose-typescript/ui";\nexport const theme = composeUiTheme({ colors: { primary: { light: "#1668e3", dark: "#4c9bff" } } });');
    const palette = createPalette(readThemes(own));
    expect(toHex(palette.colorOf("ui", "primary")!.dark)).toBe("#4c9bff");
    expect(palette.colorOf("ui", "primaryText")).not.toEqual(createPalette([]).colorOf("ui", "primaryText"));
  });
  it("reads defineTheme()", () => {
    const code = `import { defineTheme, mix } from "compose-typescript";
export const { theme } = defineTheme({ colors: {
  ink: { light: "#000", dark: "#fff" }, paper: "#808080", soft: (t) => mix(t.colors.ink, 50, t.colors.paper), line: (t) => \`light-dark(\${t.colors.ink}, red)\`, odd: other(),
} });
const { colors } = theme;
Text("a", { color: colors.soft, background: theme.colors.line, border: theme.colors.odd });`;
    const source = sourceOf(code);
    const palette = createPalette(readThemes(source));
    const uses = findTokens(source, readThemeNames(source));
    expect(uses.map(({ start, end }) => code.slice(start, end))).toEqual(["colors.soft", "theme.colors.line", "theme.colors.odd"]);
    expect(uses.map(({ theme, color }) => palette.colorOf(theme, color)).map((c) => c && [toHex(c.light), toHex(c.dark)])).toEqual([["#2e2e2e", "#bdbdbd"], ["#000000", "#ff0000"], null]);
  });
});
