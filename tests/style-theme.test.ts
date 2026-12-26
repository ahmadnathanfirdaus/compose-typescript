import { describe, expect, it } from "vitest";
import {
  BasicText, Colors, copyTheme, defineTheme, flushSync, LocalContentColor, LocalTextStyle, mix, Modifier, Box, mutableStateOf, ProvideTextStyle,
  renderComposable, renderToString, Text, type AppTheme, type TextStyle,
} from "../src/index.ts";
import { buildBaseCss } from "../src/style/base-css.ts";
import { defaultDark, defaultLight, defaultMotion, defaultShapes, DERIVED, kebab, Typography } from "../src/style/theme.ts";
import { themeDataOf, type ThemeData } from "../src/style/theme/theme-data.ts";
import { countRuns } from "../src/testing/index.ts";

const define = () => defineTheme({
  colors: {
    paper: { light: "#fff", dark: "#111" }, ink: { light: "#111", dark: "#eee" }, online: "#2fa84f",
    soft: (t) => mix(t.colors.ink, 8, t.colors.paper), softer: (t) => mix(t.colors.soft, 50, "transparent"),
    half: { light: "white", dark: (t) => t.colors.soft },
  },
  fonts: { text: "system-ui, sans-serif", title: (t) => t.fonts.text },
  text: { title: { font: "title", size: "clamp(1.5rem, 4vw, 2.5rem)", weight: 700, line: 1.2 }, body: { font: "text", size: 16 } },
  space: { s: 8, m: 16 },
  corners: { card: 12 },
  shadows: { raised: "0 1px 3px rgb(0 0 0 / 0.2)" },
  motion: { quick: 150, soft: "cubic-bezier(0.2, 0, 0, 1)" },
  groups: { widths: { page: 960, half: "50%" }, layers: { top: "10" } },
  page: { background: "paper", color: "ink", text: "body" },
  moreContrast: { colors: { ink: { light: "#000", dark: "#fff" }, soft: (t) => mix(t.colors.soft, 60, t.colors.ink) } },
});

describe("defineTheme", () => {
  it("gives every value a name that is a CSS variable", () => {
    const { theme } = define();
    expect(theme.colors.paper).toBe("var(--app-colors-paper)");
    expect(theme.text.title).toEqual({
      fontFamily: "var(--app-text-title-font)", fontSize: "var(--app-text-title-size)", fontWeight: "var(--app-text-title-weight)", lineHeight: "var(--app-text-title-line)",
    });
    expect([theme.space.m, theme.motion.quick, theme.widths.page, theme.layers.top]).toEqual([
      "var(--app-space-m)", "var(--app-motion-quick)", "var(--app-widths-page)", "var(--app-layers-top)",
    ]);
    // @ts-expect-error: no such name
    expect(theme.colors.nope).toBeUndefined();
    // @ts-expect-error: no such group
    expect(theme.heights).toBeUndefined();
    // @ts-expect-error: body has no weight
    expect(theme.text.body.fontWeight).toBeUndefined();
  });

  it("writes the values into the page, with one rule for both modes", () => {
    const { css } = renderToString(() => {}, define().theme);
    for (const part of [
      "--app-colors-paper:light-dark(#fff,#111)", "--app-colors-online:#2fa84f",
      "--app-colors-soft:color-mix(in oklab, var(--app-colors-ink) 8%, var(--app-colors-paper))",
      "--app-colors-half:light-dark(white,var(--app-colors-soft))",
      "--app-text-title-font:var(--app-fonts-title)", "--app-text-title-size:clamp(1.5rem, 4vw, 2.5rem)", "--app-text-title-weight:700", "--app-text-body-size:16px",
      "--app-space-m:16px", "--app-corners-card:12px", "--app-motion-quick:150ms", "--app-widths-half:50%", "--app-layers-top:10",
      "body{background:var(--app-colors-paper);color:var(--app-colors-ink);font-family:var(--app-text-body-font);font-size:var(--app-text-body-size)}",
    ]) expect(css).toContain(part);
  });

  it("strengthens the contrast from the values before", () => {
    const { css } = renderToString(() => {}, define().theme);
    const strong = css.slice(css.lastIndexOf("@media (prefers-contrast:more)"));
    expect(strong).toContain("--app-colors-ink:light-dark(#000,#fff)");
    // What it was made of is written out. A variable that is made from itself has no value.
    expect(strong).toContain("--app-colors-soft:light-dark(color-mix(in oklab, color-mix(in oklab, #111 8%, var(--app-colors-paper)) 60%, #111)");
    expect(strong).not.toMatch(/--app-colors-soft:[^;}]*var\(--app-colors-soft\)/);
  });

  it("is checked by TypeScript, inside functions too", () => {
    const wrong = [
      // @ts-expect-error
      () => defineTheme({ colors: { a: "red", b: (t) => t.colors.nope } }),
      // @ts-expect-error
      () => defineTheme({ colors: { a: 3 } }),
      // @ts-expect-error
      () => defineTheme({ fonts: { text: "serif" }, text: { title: { font: "nope" } } }),
      // @ts-expect-error
      () => defineTheme({ text: { title: { sise: 3 } } }),
      // @ts-expect-error
      () => defineTheme({ colors: { a: "red" }, page: { color: "nope" } }),
      // @ts-expect-error
      () => defineTheme({ colors: { a: "red" }, moreContrast: { colors: { nope: "red" } } }),
      // @ts-expect-error
      () => define().ThemeScope({ colors: { nope: "red" } }, () => {}),
      // @ts-expect-error
      () => define().ThemeScope({ text: { body: { weight: 700 } } }, () => {}),
      // @ts-expect-error
      () => define().ThemeScope({ mode: "dim" }, () => {}),
      // @ts-expect-error
      () => copyTheme(define().theme, { colors: { nope: "red" } }),
    ];
    expect(wrong).toHaveLength(10);
    const style: TextStyle = define().theme.text.title;
    const app: AppTheme<any> = define().theme;
    expect([style.fontSize, Boolean(app)]).toEqual(["var(--app-text-title-size)", true]);
  });

  it("explains what is wrong with a name or a value", () => {
    expect(() => defineTheme({ name: "k", colors: {} })).toThrow(/cannot be called "k"/);
    expect(() => defineTheme({ colors: { "a b": "red" } })).toThrow(/colors\.a b/);
    expect(() => defineTheme({ groups: { colors: { a: "red" } } })).toThrow(/groups\.colors/);
    expect(() => defineTheme({ colors: { a: "red;} body{display:none" } })).toThrow(/Invalid CSS value/);
    expect(renderToString(() => {}, defineTheme({ groups: { pictures: { a: 'url("data:image/svg+xml,</style>")' } } }).theme).css).not.toContain("</style");
  });
});

describe("several themes on one page", () => {
  const shop = () => defineTheme({ name: "shop", colors: { paper: "ivory", ink: "navy" }, page: { background: "paper" } });

  it("do not get in each other's way, and the app decides about the page", () => {
    const [app, other] = [define(), shop()];
    const { css } = renderToString(() => {}, { theme: app.theme, themes: [other.theme] });
    expect(css).toContain("--app-colors-paper:light-dark(#fff,#111)");
    expect(css).toContain("--shop-colors-paper:ivory");
    expect(css.lastIndexOf("body{background:var(--app-colors-paper)")).toBeGreaterThan(css.lastIndexOf("body{background:var(--shop-colors-paper)"));
  });
  it("need different names", () => {
    expect(() => renderToString(() => {}, { theme: define().theme, themes: [defineTheme({ colors: { other: "red" } }).theme] })).toThrow(/Two themes are called "app"/);
    expect(() => renderToString(() => {}, { theme: define().theme, themes: [define().theme] })).toThrow(/there twice/);
  });
  it("come along with a component whose app does not know them, once, and never touch the page", () => {
    const { theme, useTheme } = shop();
    const { css } = renderToString(() => { useTheme(); useTheme(); Text("a", { color: theme.colors.ink }); });
    expect(css.split("--shop-colors-ink:navy")).toHaveLength(2);
    expect(css).not.toContain("body{background:var(--shop");
  });
  it("can be copied with other values, which then count everywhere", () => {
    const { theme, useTheme } = shop();
    const own = copyTheme(theme, { colors: { ink: "teal" } });
    expect(own.colors.ink).toBe(theme.colors.ink);
    const { css } = renderToString(() => useTheme(), { themes: [own] });
    expect(css).toContain("--shop-colors-ink:teal");
    expect(css).toContain("--shop-colors-paper:ivory");
    expect(css).not.toContain("navy");
  });
});

describe("ThemeScope", () => {
  const styleOf = (html: string, index = 0) => (/style="([^"]*)"/.exec(html.split("data-k-through")[index]) ?? /style="([^"]*)"/.exec(html))?.[1] ?? "";

  it("changes values and everything made from them", () => {
    const { theme, ThemeScope } = define();
    const { html } = renderToString(() => ThemeScope({ colors: { paper: "navy" } }, () => Text("a")), theme);
    const style = styleOf(html);
    expect(style).toContain("--app-colors-paper:navy");
    for (const name of ["soft", "softer", "half"]) expect(style).toContain(`--app-colors-${name}:`);
    for (const name of ["ink", "online"]) expect(style).not.toContain(`--app-colors-${name}:`);
  });

  it("leaves alone what somebody further up set to a value of its own", () => {
    const { theme, ThemeScope } = define();
    const { html } = renderToString(() => ThemeScope({ colors: { soft: "pink" } }, () => ThemeScope({ colors: { paper: "navy" } }, () => Text("a"))), theme);
    const inner = html.slice(html.indexOf("<div", 5));
    expect(inner).toContain("--app-colors-paper:navy");
    // "half" is made from "soft", which stays.
    expect(inner).not.toMatch(/--app-colors-(soft|half):/);
    const copy = copyTheme(theme, { colors: { soft: "pink" } });
    expect(renderToString(() => ThemeScope({ colors: { paper: "navy" } }, () => Text("a")), copy).html).not.toContain("--app-colors-soft:");
  });

  it("has a mode of its own and no box", () => {
    const { theme, ThemeScope } = define();
    const { html, css } = renderToString(() => ThemeScope({ mode: "dark" }, () => Text("a")), theme);
    expect(html).toMatch(/^<div class="[^"]+" data-k-through="" data-k-mode="dark"><span/);
    expect(css).toContain("{display:contents}");
    // The color that the text inherits was worked out for the mode of the page.
    expect(css).toMatch(/\.k\w+\{color:var\(--app-colors-ink\)\}/);
    expect(css).toMatch(/\[data-k-mode=dark\]\{color-scheme:dark/);
  });

  it("only writes color and font again when they can be different", () => {
    const { theme, ThemeScope } = define();
    const atomic = (changes: Parameters<typeof ThemeScope>[0]) => renderToString(() => ThemeScope(changes, () => {}), theme).css.split("@layer k.base{").slice(1).join("");
    expect(atomic({ space: { m: 4 } })).not.toMatch(/color:|font/);
    expect(atomic({ colors: { ink: "red" } })).toContain("color:var(--app-colors-ink)");
    expect(atomic({ fonts: { text: "serif" } })).toContain("font-family:var(--app-text-body-font)");
    expect(atomic({ text: { body: { size: 20 } } })).toContain("font-size:var(--app-text-body-size)");
  });

  it("runs no composable inside when only values change", async () => {
    const { theme, ThemeScope } = define();
    const color = mutableStateOf("red");
    const box = document.createElement("div");
    const Inner = () => Text("inner");
    const app = renderComposable(box, () => {
      ThemeScope({ colors: { paper: color.value } }, () => ThemeScope({ space: { m: 2 } }, () => Inner()));
    }, theme);
    const { byName } = await countRuns(() => { color.value = "blue"; });
    expect(box.innerHTML).toContain("--app-colors-paper: blue");
    expect(byName.map(([name]) => name)).not.toContain("Inner");
    expect(byName.map(([name]) => name)).not.toContain("Text");
    app.dispose();
  });

  it("is the same in exported HTML and in the browser", () => {
    const { theme, ThemeScope } = define();
    const page = () => ThemeScope({ mode: "dark", colors: { paper: { light: "red", dark: "blue" } }, as: "section" }, () => ThemeScope({ mode: "light" }, () => BasicText("a", { style: theme.text.title })));
    const { html } = renderToString(page, theme);
    const box = document.createElement("div");
    box.innerHTML = html;
    const [outer, text] = [box.firstElementChild!, box.querySelector("span")];
    const app = renderComposable(box, page, theme);
    expect(box.firstElementChild).toBe(outer);
    expect(box.querySelector("span")).toBe(text);
    const plain = document.createElement("div");
    renderComposable(plain, page, theme);
    // Only the order of the attributes and the spaces in a style are up to the browser.
    const normal = (e: Element) => [...e.querySelectorAll("*")].map((x) => [x.localName, ...[...x.attributes].map((a) => `${a.name}=${a.value.replace(/\s|;$/g, "")}`).sort()]);
    expect(normal(box)).toEqual(normal(plain));
    app.dispose();
  });
});

describe("the theme of today, made with defineTheme", () => {
  const pairs = Object.fromEntries((Object.keys(defaultLight) as (keyof typeof defaultLight)[]).map((role) => [role, { light: defaultLight[role]!, dark: defaultDark[role]! }]));
  const own = (css: string) => css.replace(/var\(--k-([\w-]+)\)/g, (_, name: string) => `var(--ui-colors-${name.replace(/-(\w)/g, (_m, c: string) => c.toUpperCase())})`);
  const PARTS = { fontFamily: "font", fontSize: "size", fontWeight: "weight", lineHeight: "line", letterSpacing: "spacing" } as const;
  const text = Object.fromEntries(Object.entries(Typography).map(([name, style]) =>
    [name, Object.fromEntries(Object.entries(style).map(([part, v]) => [PARTS[part as keyof typeof PARTS], part === "fontFamily" ? "heading" : v]))]));
  const { theme } = defineTheme({
    name: "ui",
    colors: { ...pairs, ...Object.fromEntries(Object.entries(DERIVED).map(([role, css]) => [role, own(css)])) } as Record<string, string>,
    fonts: { body: "system-ui,sans-serif", heading: (t) => t.fonts.body },
    text: text as Record<string, { font?: "heading"; size?: string }>,
    corners: defaultShapes, motion: defaultMotion,
    page: { background: "background", color: "onSurface" },
    moreContrast: { colors: { muted: (t) => mix(t.colors.muted, 35, t.colors.onSurface), outline: (t) => t.colors.muted, outlineVariant: (t) => t.colors.muted } },
  });

  /** All variables of a block, worked out until no variable is left, for one mode. */
  const valuesOf = (css: string, mode: 0 | 1): Map<string, string> => {
    const raw = new Map([...css.matchAll(/(--[\w-]+):((?:[^;{}()]|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))+)/g)].map((m) => [m[1], m[2]]));
    const read = (value: string): string => {
      const next = value.replace(/var\((--[\w-]+)\)/g, (whole, name: string) => raw.get(name) ?? whole)
        .replace(/light-dark\(((?:[^(),]|\([^()]*\))+),((?:[^()]|\((?:[^()]|\([^()]*\))*\))+)\)/g, (_, l: string, d: string) => (mode ? d : l).trim());
      return next === value ? value : read(next);
    };
    return new Map([...raw].map(([name, value]) => [name, read(value)]));
  };
  const modern = (css: string) => css.replace(/@supports not \(color:light-dark\(#000,#fff\)\)\{:root,\[data-k-mode\]\{[^{}]*\}\}/g, "");
  const rootOf = (css: string) => modern(css).match(/:root\{[^{}]*\}/g)!.filter((rule) => /primary|colors-/.test(rule))[0];
  const contrastOf = (css: string) => /@media \(prefers-contrast:more\)\{(:root\{[^{}]*\})/.exec(modern(css))![1];
  const nameOf = (old: string) => old.replace(/^--k-(font|shape|motion)-/, (_, g: string) => `--ui-${{ font: "fonts", shape: "corners", motion: "motion" }[g]}-`).replace(/^--k-/, "--ui-colors-");

  it.each([["light", 0], ["dark", 1]] as const)("has the same values in %s mode, with and without more contrast", (_mode, side) => {
    const [before, after] = [buildBaseCss(), renderToString(() => {}, { themes: [theme] }).css.split("--k-css-theme-ui:1").at(-1)!];
    const compare = (oldCss: string, newCss: string, count: number) => {
      const [old, now] = [valuesOf(oldCss, side), new Map([...valuesOf(newCss, side)].map(([name, value]) => [kebab(name), value]))];
      expect(old.size).toBe(count);
      for (const [name, value] of old) expect([name, now.get(nameOf(name))]).toEqual([name, value]);
    };
    const root = rootOf(before);
    compare(root, rootOf(after), Object.keys(Colors).length + 2 + 5 + 5);
    compare(root.slice(0, -1) + ";" + contrastOf(before).slice(6), rootOf(after).slice(0, -1) + ";" + contrastOf(after).slice(6), Object.keys(Colors).length + 12); // the later value of a name counts
    expect(themeDataOf(theme) satisfies ThemeData | undefined).toBeDefined();
  });
});

describe("ProvideTextStyle", () => {
  it("does not run its texts again for the same style, and does for another one", async () => {
    const [tick, weight] = [mutableStateOf(0), mutableStateOf(400)];
    const box = document.createElement("div");
    let runs = 0;
    const Reader = () => { runs++; Text(`${LocalTextStyle.current.fontWeight} ${LocalContentColor.current}`); };
    const app = renderComposable(box, () => {
      void tick.value;
      ProvideTextStyle({ fontWeight: weight.value }, () => Reader());
    });
    tick.value++;
    flushSync();
    expect(runs).toBe(1);
    weight.value = 700;
    flushSync();
    expect([runs, box.textContent]).toEqual([2, "700 undefined"]);
    app.dispose();
  });
  it("merges tokens of a theme part by part", () => {
    const { theme } = define();
    const { css } = renderToString(() => ProvideTextStyle(theme.text.title, () => ProvideTextStyle({ fontWeight: 300 }, () => BasicText("a"))), theme);
    expect(css).toContain("{font-size:var(--app-text-title-size)}");
    expect(css).toContain("{font-weight:300}");
  });
});

it("Box takes a scope as a part of the stack", () => {
  const { theme, ThemeScope } = define();
  const { html } = renderToString(() => Box({ modifier: Modifier.padding(4) }, () => ThemeScope({ mode: "light" }, () => Text("a"))), theme);
  expect(html).toContain("data-k-through");
});
