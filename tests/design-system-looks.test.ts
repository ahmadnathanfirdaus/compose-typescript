import { describe, expect, it } from "vitest";
import { defineLooks, lookModifier, tweenFromTheme, type Look } from "../src/building-blocks/index.ts";
import { Element, Modifier, copyTheme, defineTheme, renderToString, type Content, type WithModifier } from "../src/framework.ts";
import { Button, ComposeUiTheme, Text, composeUiTheme } from "../src/ui/index.ts";

/** A design system with one component, made with public names only, as in the guide. Its button has the name of the one in Compose UI. */
const makeSystem = (name: string) => {
  const { theme, ThemeScope, useTheme } = defineTheme({ name, colors: { key: "navy", ink: "white" }, motion: { fast: 120, standard: "linear" } });
  interface ButtonLook extends Look<"container" | "content", "icon"> {}
  interface SystemLooks { button: ButtonLook }
  const { lookFor, provideLooks, keepLooks } = defineLooks<SystemLooks>(useTheme);

  const Key = (props: WithModifier & ButtonLook = {}): void => {
    const p = { ...props, ...lookFor("button", props) };
    const { colors = {}, parts = {} } = p;
    const look = Modifier.background(colors.container ?? theme.colors.key).color(colors.content ?? theme.colors.ink).borderRadius(2).hover((m) => m.background("gray"));
    Element("button", { modifier: look.overrideWith(lookModifier(p)).overrideWith(p.modifier) }, () => Element("i", { modifier: Modifier.color("inherit").overrideWith(parts.icon) }));
  };
  const Theme = ({ components, ...changes }: Parameters<typeof ThemeScope>[0] & { components?: Partial<SystemLooks> }, content: Content): void =>
    ThemeScope(changes, () => provideLooks(components, content));
  const themeWith = ({ components, ...changes }: Parameters<typeof copyTheme<typeof theme>>[1] & { components?: Partial<SystemLooks> }) => keepLooks(copyTheme(theme, changes), components);
  return { theme, Key, Theme, themeWith };
};
const north = makeSystem("north");
const south = makeSystem("south");

/** What each element says about itself, in its order on the page. */
const stylesOf = (content: Content, theme?: object): Record<string, string>[] => {
  const { html, css } = renderToString(content, theme ? { theme } as never : undefined);
  const rules = new Map([...css.matchAll(/@layer k\.(\w+)\{(?:@media \(hover:hover\)\{)?\.(k[a-z0-9]+)[^{]*\{([^:]+):([^}]*)\}/g)].map(([, layer, name, property, value]) => [name, [`${layer === "base" ? "" : `${layer} `}${property}`, value]]));
  return [...html.matchAll(/<(?:button|i) [^>]*class="([^"]*)"/g)].map(([, names]) => Object.fromEntries(names.split(" ").flatMap((name) => (rules.has(name) ? [rules.get(name)!] : []))));
};

describe("defineLooks()", () => {
  it("leaves a component as it is until somebody says something", () => {
    expect(stylesOf(() => north.Key())[0]).toMatchObject({ background: "var(--north-colors-key)", color: "var(--north-colors-ink)", "border-radius": "2px", "hover background": "gray" });
  });

  it("the app, a theme around it, the component, and its modifier win in this order, piece by piece", () => {
    const theme = north.themeWith({ components: { button: { shape: 1, contentPadding: 1, textStyle: { fontSize: "11px", fontWeight: 700 }, colors: { container: "red", content: "pink" }, parts: { icon: Modifier.padding(1).color("red") } } } });
    const [key, icon] = stylesOf(() => {
      north.Theme({ components: { button: { contentPadding: 2, textStyle: { fontSize: "12px" }, colors: { container: "blue" }, parts: { icon: Modifier.color("blue") } } } }, () => {
        north.Key({ colors: { content: "gold" }, modifier: Modifier.background("teal") });
      });
    }, theme);
    expect(key).toMatchObject({ "border-radius": "1px", "padding-top": "2px", "font-size": "12px", "font-weight": "700", color: "gold", background: "teal" });
    // The color of the modifier counts while the mouse is over it, too.
    expect(key).not.toHaveProperty("hover background");
    expect(icon).toMatchObject({ color: "blue", "padding-top": "1px" });
  });

  it("two design systems on one page do not know each other's looks, although the names are the same", () => {
    const inside = (content: Content) => north.Theme({ components: { button: { shape: 11 } } }, () => south.Theme({ components: { button: { shape: 22 } } }, () => ComposeUiTheme({ components: { button: { shape: 33 } } }, content)));
    const corners = stylesOf(() => inside(() => {
      north.Key();
      south.Key();
      Button({}, () => Text("Save"));
    })).filter((style) => "border-radius" in style).map((style) => style["border-radius"]);
    expect(corners).toEqual(["11px", "22px", "33px"]);
  });

  it("the theme of an app is only for its own design system", () => {
    const both = () => { north.Key(); Button({}, () => Text("Save")); };
    const corners = (theme: object) => stylesOf(both, theme).filter((style) => "border-radius" in style).map((style) => style["border-radius"]);
    const plain = corners(north.theme);
    expect(corners(north.themeWith({ components: { button: { shape: 11 } } }))).toEqual(["11px", plain[1]]);
    expect(corners(composeUiTheme({ components: { button: { shape: 33 } } }))).toEqual([plain[0], "33px"]);
  });

  it("without `components` nothing changes", () => {
    expect(stylesOf(() => north.Theme({}, () => north.Key()))).toEqual(stylesOf(() => north.Key()));
    expect(north.themeWith({})).not.toBe(north.theme);
  });
});

describe("tweenFromTheme()", () => {
  it("reads the numbers of the theme around an element", () => {
    const element = document.createElement("div");
    document.body.replaceChildren(element);
    const spec = tweenFromTheme({ duration: north.theme.motion.fast, easing: north.theme.motion.standard }, { duration: "0.2s", easing: "ease-in" });
    expect(spec(element)).toMatchObject({ timing: { duration: 200, easing: "ease-in" } });
    element.style.setProperty("--north-motion-fast", "90ms");
    element.style.setProperty("--north-motion-standard", "ease-out");
    expect(spec(element)).toMatchObject({ timing: { duration: 90, easing: "ease-out" } });
  });
});
