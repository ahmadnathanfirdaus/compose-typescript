import { describe, expect, test } from "vitest";
import { renderToString } from "compose-typescript";
import { Text } from "compose-typescript/ui";
import { docsTheme } from "../shared/theme.ts";
import { CODE_COLORS, COLORS } from "../src/theme/theme.ts";

const luminance = (hex: string): number => {
  const full = hex.length === 4 ? hex.replace(/[\da-f]/gi, "$&$&") : hex;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(full.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string): number => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

describe.each(["light", "dark"] as const)("contrast in %s mode", (mode) => {
  const c = Object.fromEntries(Object.entries(COLORS).map(([role, color]) => [role, color[mode]])) as Record<keyof typeof COLORS, string>;
  test.each([
    ["text", c.onSurface], ["quiet text", c.muted], ["links", c.primary], ["errors", c.error],
  ])("%s can be read on every background", (_name, color) => {
    for (const background of [c.background, c.surface, c.surfaceVariant]) expect(contrast(color, background)).toBeGreaterThanOrEqual(4.5);
  });
  test("text on the accent can be read", () => {
    expect(contrast(c.onPrimary, c.primary)).toBeGreaterThanOrEqual(4.5);
  });
  test("code can be read", () => {
    const { code, ...colors } = CODE_COLORS;
    for (const [name, color] of Object.entries(colors)) expect(contrast(color[mode], code[mode]), name).toBeGreaterThanOrEqual(4.5);
  });
  test("code can be read on the site of Compose UI too", () => {
    const { css } = renderToString(() => Text("a", { color: docsTheme.colors.code }));
    const colors = Object.fromEntries([...css.matchAll(/--docs-colors-(\w+):light-dark\((#\w+),\s*(#\w+)\)/g)].map(([, name, light, dark]) => [name, { light, dark }]));
    expect(Object.keys(colors)).toEqual(["code", "codeText", "composable", "literal", "keyword", "comment"]);
    for (const [name, color] of Object.entries(colors)) if (name !== "code") expect(contrast(color[mode], colors.code[mode]), name).toBeGreaterThanOrEqual(4.5);
  });
});
