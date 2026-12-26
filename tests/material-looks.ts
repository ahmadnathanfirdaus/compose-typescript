/** What every component of Compose Material has to do, whatever it looks like. A test file calls checkLook() for each of its components. */
import { afterEach, describe, expect, it } from "vitest";
import { CompositionLocalProvider, LocalRouter, Modifier, renderComposable, renderToString, type Composition, type ModifierChain } from "../src/framework.ts";
import { MaterialTheme, materialTheme, type MaterialComponentName } from "../src/material/index.ts";
import { matchRoute } from "../src/router/routes.ts";
import { Router } from "../src/router/router.ts";

type Draw = () => void;
const i18n = { locales: ["en"] };
const router = new Router({ routes: [], i18n }, matchRoute([], "/", i18n), { status: 200 });
/** For content with links. */
export const routed = (content: Draw): Draw => () => CompositionLocalProvider([LocalRouter.provides(router)], content);
export const render = (content: Draw, theme?: ReturnType<typeof materialTheme>) => renderToString(routed(content), theme);

let app: Composition | undefined;
/** In the browser. It is gone after the test. */
export const show = (content: Draw, box: HTMLElement = document.createElement("div")): HTMLElement => {
  document.body.replaceChildren(box);
  app = renderComposable(box, routed(content));
  return box;
};
export const disposeAll = (): void => { app?.dispose(); app = undefined; };

/** Every rule on its own, without those of the page and the theme. */
export const rulesOf = (content: Draw, theme?: ReturnType<typeof materialTheme>): string[] =>
  render(content, theme).css.split(/(?=@layer k\.)/).filter((rule) => rule.includes("{") && !/^@layer k\.reset\.theme|box-sizing|--k-css-theme-material/.test(rule));
/** The CSS of an element, by condition: `stylesOf(content, "button")["hover background-color"]`. The first element that fits the tag. */
export const stylesOf = (content: Draw, tag: string, theme?: ReturnType<typeof materialTheme>): Record<string, string> => {
  const { html, css } = render(content, theme);
  const rules = [...css.matchAll(/@layer k\.(\w+)\{(?:@media [^{]*\{)?\.(k[a-z0-9]+)[^{]*\{([\w-]+):([^}]*)\}/g)];
  const [, names = ""] = new RegExp(`<${tag}\\b[^>]*? class="([^"]*)"`).exec(html) ?? [];
  const own = new Set(names.split(" "));
  return Object.fromEntries(rules.filter(([, , name]) => own.has(name)).map(([, layer, , property, value]) => [`${layer === "base" ? "" : `${layer} `}${property}`, value]));
};

type Option = "shape" | "textStyle" | "contentPadding";
type Look = Record<string, unknown>;
export interface LookCase {
  /** Its name in MaterialTheme({ components }). */
  name: MaterialComponentName;
  draw: (look: Look) => void;
  colors: string[];
  parts?: string[];
  /** What it leaves out, because it has no place for it. */
  without?: Option[];
  /** It opens above the page, which changes its element as soon as the script is there. */
  opens?: boolean;
}
/** Colors that nobody else uses, so they are found again. */
const colorAt = (i: number) => `rgb(${i + 1} 2 3)`;
const CSS: Record<Option, [value: unknown, found: RegExp]> = {
  shape: [3, /border-radius:(3px|[^}]*,3px\))/], contentPadding: [5, /padding-top:5px/], textStyle: [{ fontSize: "21px" }, /font-size:21px/],
};

export const checkLook = (title: string, { name, draw, colors, parts = [], without = [], opens = false }: LookCase): void => void describe(`the look of ${title}`, () => {
  afterEach(disposeAll);
  const options = (Object.keys(CSS) as Option[]).filter((option) => !without.includes(option));
  const changes = (): Look => ({
    ...Object.fromEntries(options.map((option) => [option, CSS[option][0]])), colors: Object.fromEntries(colors.map((color, i) => [color, colorAt(i)])),
  });
  const expectChanges = (rules: string[]) => {
    const css = rules.join("");
    for (const option of options) expect(css, option).toMatch(CSS[option][1]);
    colors.forEach((color, i) => expect(css, color).toContain(colorAt(i)));
  };

  it("can be changed on the component, in a theme around it, and in the theme of the app", () => {
    expectChanges(rulesOf(() => draw(changes())));
    expectChanges(rulesOf(() => MaterialTheme({ components: { [name]: changes() } }, () => draw({}))));
    expectChanges(rulesOf(() => draw({}), materialTheme({ components: { [name]: changes() } })));
  });

  it("listens to the component first, then to the theme around it, then to that of the app", () => {
    const [color] = colors;
    if (!color) return;
    const css = (own: Look, around: Look) => rulesOf(() => MaterialTheme({ components: { [name]: around } }, () => draw(own)), materialTheme({ components: { [name]: { colors: { [color]: "rgb(10 9 9)" } } } })).join("");
    expect(css({}, {})).toContain("rgb(10 9 9)");
    expect(css({}, { colors: { [color]: "rgb(8 9 9)" } })).toMatch(/^(?![\s\S]*rgb\(10 9 9\))[\s\S]*rgb\(8 9 9\)/);
    expect(css({ colors: { [color]: "rgb(7 9 9)" } }, { colors: { [color]: "rgb(8 9 9)" } })).toMatch(/^(?![\s\S]*rgb\((8|10) 9 9\))[\s\S]*rgb\(7 9 9\)/);
  });

  it("lets people reach its parts and its outermost element, in every state", () => {
    const own = (id: string): ModifierChain => Modifier.attr("data-own", id).background("rgb(7 7 7)").color("rgb(6 6 6)").css({ "border-color": "rgb(5 5 5)" });
    const content = () => draw({ parts: Object.fromEntries(parts.map((part) => [part, own(part)])), modifier: own("outermost") });
    const rules = rulesOf(content);
    const box = show(content);
    expect(box.firstElementChild).toBe(box.querySelector("[data-own=outermost]"));
    for (const part of [...parts, "outermost"]) {
      const el = box.querySelector(`[data-own=${part}]`);
      expect(el, part).not.toBeNull();
      const mine = [...el!.classList].flatMap((c) => rules.filter((rule) => rule.includes(`.${c}:`) || rule.includes(`.${c}{`) || rule.includes(`.${c}.`)));
      // Whatever is said about these in a state would win over what was given.
      expect(mine.filter((rule) => !rule.startsWith("@layer k.base") && /[{;](background|background-color|background-image|color|border-color|border):/.test(rule)), part).toEqual([]);
      expect(mine.filter((rule) => /\{background(-\w+)?:/.test(rule)).length, part).toBe(1);
    }
  });

  it("keeps its names, roles, and elements", () => {
    const plain = (content: Draw) => render(content).html.replace(/ (class|style)="[^"]*"/g, "");
    expect(plain(() => draw({ ...changes(), parts: Object.fromEntries(parts.map((part) => [part, Modifier.padding(1)])), modifier: Modifier.margin(1) }))).toBe(plain(() => draw({})));
  });

  it("takes every color, corner, and duration from the theme", () => {
    const rules = rulesOf(() => draw({})).map((rule) => rule.replace(/^@layer k\.\w+/, "")).filter((rule) => !/^\{\[data-m-spinner|@keyframes|forced-colors/.test(rule));
    // Black and white that lets something through are part of Material: light on paper, and lines between things.
    expect(rules.filter((rule) => /#[\da-f]{3,8}\b|\b(rgba?|hsla?)\((?!(0 0 0|255 255 255)\/)|:(white|black|gr[ae]y|red|orange)\b/i.test(rule))).toEqual([]);
    expect(rules.filter((rule) => /transition[^}]*[\s:]\.?\d+m?s/.test(rule))).toEqual([]);
  });

  it.skipIf(opens)("is taken over from exported HTML as it is", () => {
    const { html } = render(() => draw(changes()));
    const box = document.createElement("div");
    box.innerHTML = html;
    // The test DOM writes a style in another way than HTML does.
    const now = () => box.innerHTML.replace(/ tabindex="-?\d"/g, "").replace(/ style="[^"]*"/g, (style) => style.replace(/;?"$/, '"').replace(/([:;]) /g, "$1"));
    const before = now();
    show(() => draw(changes()), box);
    expect(now()).toBe(before);
  });
});
