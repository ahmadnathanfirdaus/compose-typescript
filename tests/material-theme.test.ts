import { afterEach, describe, expect, it } from "vitest";
import { Element, Modifier } from "../src/framework.ts";
import {
  Button, Colors, createTransition, materialBreakpoints, MaterialTheme, materialTheme, Paper, Shadows, Shape, spacing, TextStyles, Transitions, Typography,
} from "../src/material/index.ts";
import { overlayOf, type Elevation } from "../src/material/theme/shadows.ts";
import { Button as UiButton, composeUiTheme, Text } from "../src/ui/index.ts";
import { disposeAll, render, stylesOf } from "./material-looks.ts";

afterEach(disposeAll);
const count = (css: string, part: string) => css.split(part).length - 1;
const save = () => Typography("Save");

describe("the theme of Compose Material", () => {
  it("has its names as CSS variables", () => {
    expect([Colors.primary, Shape.borderRadius, Transitions.short, Shadows[24], TextStyles.h1.fontSize, spacing(2)]).toEqual([
      "var(--material-colors-primary)", "var(--material-corners-borderRadius)", "var(--material-motion-short)", "var(--material-shadows-24)", "var(--material-text-h1-size)", "calc(var(--material-space-unit) * 2)",
    ]);
    expect(createTransition(["color", "opacity"], { duration: "short", easing: "sharp", delay: "10ms" })).toBe("color var(--material-motion-short) var(--material-motion-sharp) 10ms, opacity var(--material-motion-short) var(--material-motion-sharp) 10ms");
  });

  it("has the default values of Material UI", () => {
    const { css } = render(save);
    for (const value of [
      "colors-primary:light-dark(#1976d2,#90caf9)", "colors-backgroundDefault:light-dark(#fff,#121212)", "colors-textPrimary:light-dark(rgb(0 0 0/.87),#fff)", "space-unit:8px",
      "corners-borderRadius:4px", "fonts-body:Roboto,Helvetica,Arial,sans-serif", "text-button-spacing:0.02857em", "motion-standard:300ms", "zIndex-appBar:1100",
      "shadows-4:0 2px 4px -1px rgb(0 0 0/.2),0 4px 5px 0px rgb(0 0 0/.14),0 1px 10px 0px rgb(0 0 0/.12)",
    ]) expect(css).toContain(`--material-${value}`);
    expect(Object.keys(Shadows)).toHaveLength(25);
    // From elevation 1 to 24, as Material UI writes them into its dark theme.
    expect(Array.from({ length: 25 }, (_, n) => overlayOf(n as Elevation))).toEqual([0, 5.1, 6.9, 8.2, 9.2, 10.1, 10.8, 11.4, 11.9, 12.4, 12.8, 13.2, 13.5, 13.9, 14.2, 14.5, 14.7, 15, 15.2, 15.5, 15.7, 15.9, 16.1, 16.3, 16.5]);
  });

  it("comes along once with whatever uses it, together with the look of the page", () => {
    const { css } = render(() => { save(); Button({}, save); });
    expect(count(css, "--k-css-theme-material:1")).toBe(1);
    expect(css).toMatch(/body\{background:var\(--material-colors-backgroundDefault\);color:var\(--material-colors-textPrimary\);font-family:var\(--material-text-body1-font\)/);
  });

  it("stays away from a page that uses nothing of it", () => expect(render(() => Element("p", { text: "a" })).css).not.toContain("--material-"));

  it("lives next to Compose UI, and only one of them says what the page looks like", () => {
    const both = () => { Button({}, save); UiButton({}, () => Text("Save")); };
    for (const [theme, own, other] of [[materialTheme(), "material", "ui"], [composeUiTheme(), "ui", "material"]] as const) {
      const { css } = render(both, theme as never);
      const named = css.replace(/@layer k\.reset\.theme\{(?:[^{}]|\{[^{}]*\})*\}/g, "");
      expect(named).toContain(`body{background:var(--${own}-colors-`);
      expect(named).not.toContain(`body{background:var(--${other}-colors-`);
    }
  });

  it("stops every movement for people who asked for less motion", () => {
    expect(render(save).css).toMatch(/@media \(prefers-reduced-motion:reduce\)\{:root\{--material-motion-shortest:0ms;[^}]*--material-motion-leavingScreen:0ms\}\}/);
  });
});

describe("materialTheme() and MaterialTheme()", () => {
  it("make the tones of a color that an app changes, for the app and for a part", () => {
    const app = render(save, materialTheme({ colors: { primary: "teal" } })).css;
    const part = render(() => MaterialTheme({ colors: { primary: "teal" } }, save)).html;
    for (const css of [app, part]) {
      expect(css).toContain("--material-colors-primary:teal");
      expect(css).toContain("--material-colors-primaryLight:color-mix(in srgb, var(--material-colors-primary) 80%, #fff)");
      expect(css).toMatch(/--material-colors-primaryContrastText:color\(from var\(--material-colors-primary\) xyz/);
    }
    // Colors that nobody changed stay as they are.
    expect(part).not.toContain("--material-colors-secondary");
  });
  it("take other fonts, distances, corners, and shadows", () => {
    const { css } = render(save, materialTheme({ fonts: { body: "Inter,sans-serif" }, space: { unit: 4 }, corners: { borderRadius: 12 }, shadows: { 2: "none" }, text: { h1: { size: 40 } } }));
    for (const value of ["fonts-body:Inter,sans-serif", "space-unit:4px", "corners-borderRadius:12px", "shadows-2:none", "text-h1-size:40px"]) expect(css).toContain(`--material-${value}`);
  });
  it("have what every component of a kind does by default, and the nearest one wins", () => {
    const theme = materialTheme({ components: { button: { variant: "contained", size: "large" }, paper: { variant: "outlined" } } });
    const inside = (content: () => void) => () => MaterialTheme({ components: { button: { size: "small" } } }, content);
    const styles = stylesOf(inside(() => Button({}, save)), "button", theme);
    expect(styles).toMatchObject({ "background-color": "var(--material-colors-primary)", "font-size": "0.8125rem" });
    expect(stylesOf(inside(() => Button({ size: "large", variant: "text" }, save)), "button", theme)).toMatchObject({ "background-color": "transparent", "font-size": "0.9375rem" });
    expect(stylesOf(() => Paper({ as: "section" }), "section", theme)).toHaveProperty("border");
  });
  it("make everything lower with density, but not for fingers", () => {
    const { css } = render(save, materialTheme({ density: "compact" }));
    expect(css).toContain("--material-sizes-denseStep:min(4px, var(--material-sizes-forMouse))");
    expect(css).toContain("@media (pointer:coarse){:root{--material-sizes-forMouse:0px}}");
  });
  it("show a part in dark mode, whatever the page is", () => {
    const { html } = render(() => MaterialTheme({ mode: "dark" }, () => Element("p", { modifier: Modifier.color(Colors.primary) })));
    expect(html).toContain('data-k-mode="dark"');
  });
});

it("the breakpoints of Material UI fit createApp()", () => expect(materialBreakpoints).toEqual({ sm: 600, md: 900, lg: 1200, xl: 1536 }));
