import { afterEach, describe, expect, it, vi } from "vitest";
import {
  BasicText, Column, defineTheme, Element, flushSync, MaterialTheme, Modifier, mutableStateOf, renderComposable, renderToString, type Composition,
} from "../src/index.ts";
import {
  Accordion, Button, Colors, composeUiTheme, ComposeUiTheme, Divider, Elevation, Motion, NumberedList, RichText, Shapes, Spacing, Text, Typography,
} from "../src/ui/index.ts";
import { strongTintOf } from "../src/ui/theme/color-from-accent.ts";
import { currentRegistry, setRegistry, StyleRegistry } from "../src/style/css-registry.ts";
import { createRegistry } from "../src/style/page-css.ts";
import { inheritedTokens } from "../src/style/theme/inherited-tokens.ts";

let app: Composition | undefined;
afterEach(() => app?.dispose());

const PAGE_LOOK = "body{background:var(--ui-colors-background);color:var(--ui-colors-onSurface);font-family:var(--ui-text-page-font);line-height:var(--ui-text-page-line);" +
  "--k-ring:var(--ui-colors-onSurface);--k-placeholder:var(--ui-colors-muted);--k-link:var(--ui-colors-primaryText)}";
const count = (css: string, part: string) => css.split(part).length - 1;

describe("the theme of Compose UI", () => {
  it("gives every token a CSS variable", () => {
    expect([Colors.primary, Shapes.medium, Motion.fast, Spacing.large, Elevation.level2, Typography.title.fontSize]).toEqual([
      "var(--ui-colors-primary)", "var(--ui-corners-medium)", "var(--ui-motion-fast)", "var(--ui-space-large)", "var(--ui-shadows-level2)", "var(--ui-text-title-size)",
    ]);
    expect([Shapes.none, Shapes.full, Object.keys(Typography).length]).toEqual(["0", "999px", 13]);
  });

  it.each<[string, () => void]>([
    ["a plain text", () => Text("a")], ["a paragraph", () => RichText(() => BasicText("a"))], ["a list", () => NumberedList(() => {})],
    ["a button", () => Button({}, () => {})], ["a line", () => Divider()], ["a color in a modifier", () => Element("p", { modifier: Modifier.background(Colors.surface) })],
    ["a color in an inline style", () => Element("p", { modifier: Modifier.style({ color: Colors.error }) })],
    ["a color inside of a state", () => Element("p", { modifier: Modifier.hover((m) => m.color(Colors.error)) })],
  ])("comes along with %s, once, together with the look of the page", (_name, content) => {
    const { css } = renderToString(() => { content(); content(); });
    expect(count(css, "--k-css-theme-ui:1")).toBe(1);
    expect(count(css, "--ui-colors-primary:light-dark(#ff7a1a,#ff8a36)")).toBe(1);
    expect(count(css, PAGE_LOOK)).toBe(1);
  });

  it("stays away from a page that uses nothing of it, although its code is there", () => {
    const { css } = renderToString(() => Column({}, () => BasicText("a")));
    expect(css).not.toContain("--ui-");
    expect(css).not.toMatch(/body\{[^}]*(color|font)/);
  });

  it("is weaker than what the app says about the page, wherever that is written", () => {
    const { theme } = defineTheme({ name: "own", colors: { paper: "ivory" }, page: { background: "paper" } });
    const { css } = renderToString(() => Text("a"), { theme, globalStyles: { a: { color: "red" } } });
    // Rules in a layer inside of k.reset lose from those that are in k.reset itself, also when they come later.
    expect(css).toContain(`@layer k.reset.theme{${PAGE_LOOK}}`);
    expect(css).toMatch(/@layer k\.reset\{:root\{--k-css-theme-own:1\}[^@]*body\{background:var\(--own-colors-paper\)\}a\{color:red\}\}/);
  });

  it("takes other values for the whole app, and is then there once", () => {
    const { css } = renderToString(() => Button({}, () => {}), composeUiTheme({ colors: { primary: "teal" }, corners: { small: 0 }, fonts: { heading: "serif" } }));
    for (const part of ["--ui-colors-primary:teal", "--ui-corners-small:0px", "--ui-fonts-heading:serif", PAGE_LOOK, "--k-css-theme-ui:1"]) expect([part, count(css, part)]).toEqual([part, 1]);
    expect(css).not.toContain("#ff7a1a");
  });
});

describe("in the browser", () => {
  const page = () => ComposeUiTheme({ mode: "dark", colors: { primary: "gold" } }, () => Accordion({ title: "a" }, () => Text("b")));

  it("finds the theme in exported HTML and adds nothing", () => {
    const { css } = renderToString(page);
    const insertRule = vi.fn();
    const previous = setRegistry(new StyleRegistry({ cssRules: [], insertRule } as unknown as CSSStyleSheet, css));
    try {
      renderToStringInto(page);
      expect(insertRule).not.toHaveBeenCalled();
      // What is copied out of the page takes the values along, also when no class of this visit asked for them.
      expect(currentRegistry().tokens.get("--ui-colors-primary")).toBeDefined();
      expect(inheritedTokens(document.body)).toBeTypeOf("object");
    } finally {
      setRegistry(previous);
    }
  });
  /** Composes with the registry that is there. */
  const renderToStringInto = (content: () => void) => {
    const box = document.createElement("div");
    app = renderComposable(box, content);
  };

  it("adds it when the first thing that needs it shows up later", () => {
    const rules: string[] = [];
    const previous = setRegistry(new StyleRegistry({ cssRules: rules, insertRule: (rule: string) => rules.push(rule) } as unknown as CSSStyleSheet));
    try {
      const isShown = mutableStateOf(false);
      renderToStringInto(() => { BasicText("a"); if (isShown.value) Button({}, () => {}); });
      expect(rules.join("")).not.toContain("--ui-");
      isShown.value = true;
      flushSync();
      expect(rules.filter((rule) => rule.includes("body{background")).length).toBe(1);
    } finally {
      setRegistry(previous);
    }
  });
});

describe("ComposeUiTheme", () => {
  it("changes a part, with everything that is made from it, and the ring, links, and empty fields of that part when they use it", () => {
    const { html, css } = renderToString(() => ComposeUiTheme({ colors: { primary: "gold" }, text: { title: { size: 30 } } }, () => Text("a")));
    expect(html).toContain("--ui-colors-primary:gold");
    expect(html).toContain("--ui-colors-primaryContainer:light-dark(oklch(");
    expect(html).toContain("--ui-text-title-size:30px");
    expect(html).not.toContain("--ui-colors-surface:");
    const atomic = css.split("@layer k.base{").slice(1).join("");
    expect(atomic).toContain("--k-link:var(--ui-colors-primaryText)");
    expect(atomic).not.toMatch(/--k-(placeholder|ring)/);
  });
  it("with a mode it also writes the color of the text again", () => {
    const { html, css } = renderToString(() => ComposeUiTheme({ mode: "dark" }, () => Text("a")));
    expect(html).toContain('data-k-mode="dark"');
    expect(css).toMatch(/@layer k\.base\{\.\w+\{color:var\(--ui-colors-onSurface\)\}\}/);
  });
});

describe("what 0.1 took as theme", () => {
  const variables = (css: string) => new Map([...css.matchAll(/(--ui-[\w-]+):((?:[^;{}()]|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))+)/g)].map((m) => [m[1], m[2]]));
  const old = {
    light: { primary: "#0b6b4a", primaryContainer: "#dff" }, dark: { primary: "#74d3a8", surface: "#111" },
    fontFamily: "Charter, serif", headingFontFamily: "Futura", shapes: { medium: "6px" }, motion: { fast: "90ms" },
  };

  it("gives the same page as the new way, and keeps what is not there", () => {
    const now = composeUiTheme({
      colors: {
        primary: { light: "#0b6b4a", dark: "#74d3a8" }, surface: { light: "#f5f6f7", dark: "#111" },
        primaryContainer: { light: "#dff", dark: (t) => strongTintOf(t.colors.primary) },
      },
      fonts: { body: "Charter, serif", heading: "Futura" }, corners: { medium: 6 }, motion: { fast: 90 },
    });
    const [before, after] = [renderToString(() => Text("a"), old), renderToString(() => Text("a"), now)];
    expect(variables(before.css)).toEqual(variables(after.css));
    expect(before.css).toContain("--ui-colors-surface:light-dark(#f5f6f7,#111)");
    expect(before.css).toContain("--ui-fonts-heading:Futura");
    expect(before.css).toContain(PAGE_LOOK);
  });

  it("is remembered until something needs it, and does not count twice", () => {
    expect(renderToString(() => BasicText("a"), old).css).not.toContain("--ui-");
    const registry = createRegistry({ theme: old });
    registry.addThemesOf(Colors.primary);
    registry.addThemesOf(Colors.surface);
    expect(count(registry.toCss(), "--ui-colors-primary:light-dark(#0b6b4a,#74d3a8)")).toBe(1);
  });

  it("MaterialTheme uses a color that is there for one mode in both", () => {
    const { html } = renderToString(() => MaterialTheme({ light: { primary: "#a00" }, shapes: { medium: "2px" }, mode: "dark" }, () => Text("a")));
    expect(html).toContain("--ui-colors-primary:#a00");
    expect(html).toContain("--ui-corners-medium:2px");
    expect(html).toContain('data-k-mode="dark"');
  });
});
