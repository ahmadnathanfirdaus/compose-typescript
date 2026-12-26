import { afterEach, describe, expect, it } from "vitest";
import { Box, createApp, extendModifier, Modifier, renderToString, screenFrom, type GlobalStyles, type ModifierChain } from "../src/framework.ts";
import { setBreakpoints } from "../src/style/breakpoints.ts";
import { LAYER_ORDER } from "../src/style/css-registry.ts";

const rules = (modifier: ModifierChain) => renderToString(() => Box({ modifier })).css.split("@layer k.").slice(1).filter((r) => !r.startsWith("reset"));
const rule = (modifier: ModifierChain) => rules(modifier).find((r) => r.includes("color:red"))!.replace(/\.k[a-z0-9]{8,}/g, ".x");

describe("conditions", () => {
  const red = (m: ModifierChain) => m.color("red");
  it.each([
    ["disabled", Modifier.disabled(red), "disabled{.x:is(:disabled,[aria-disabled=true]){color:red}}"],
    ["checked", Modifier.checked(red), "checked{.x:is(:checked,[aria-checked=true],[aria-pressed=true]){color:red}}"],
    ["indeterminate", Modifier.indeterminate(red), "indeterminate{.x:is(:indeterminate:not([type=radio]),[aria-checked=mixed]){color:red}}"],
    ["selected", Modifier.selected(red), 'selected{.x:is([aria-selected=true],[aria-current]:not([aria-current=false],[aria-current=""])){color:red}}'],
    ["expanded", Modifier.expanded(red), "expanded{.x:is([aria-expanded=true],[open]:not([data-k-closing])){color:red}}"],
    ["invalid", Modifier.invalid(red), "invalid{.x[aria-invalid=true]{color:red}}"],
    ["focusWithin", Modifier.focusWithin(red), "focusWithin{.x:has(:focus-visible){color:red}@supports not selector(:has(a)){.x:focus-within{color:red}}}"],
    ["hover", Modifier.hover(red), "hover{@media (hover:hover){.x:hover{color:red}}}"],
  ])("%s", (_name, modifier, expected) => expect(rule(modifier)).toBe(expected));

  it("dark takes the value from below in light mode", () => {
    expect(rules(Modifier.dark((m) => m.color("red")))).toContainEqual(expect.stringContaining("{color:var(--k-light,revert-layer) var(--k-dark,red)}"));
  });
  it("go from weak to strong", () => {
    expect(LAYER_ORDER).toBe("@layer k.reset,k.base,k.sm,k.md,k.lg,k.xl,k.dark,k.hover,k.focus,k.active,k.expanded,k.checked,k.indeterminate,k.selected,k.invalid,k.focusWithin,k.disabled;");
  });
  it("something switched off does not react to the pointer, once it says how it looks then", () => {
    const [plain, both] = [Modifier.hover(red), Modifier.hover(red).active((m) => m.alpha(0.5)).disabled((m) => m.alpha(0.3))];
    expect(rule(plain)).not.toContain(":not(");
    expect(rule(both)).toContain(":hover:not(:disabled,[aria-disabled=true])");
    expect(rules(both).join("")).toContain(":active:not(:disabled,[aria-disabled=true])");
    // The same class cannot stand for both.
    expect(renderToString(() => { Box({ modifier: plain }); Box({ modifier: both }); }).css.match(/:hover[^{]*\{color:red/g)).toHaveLength(2);
  });
  it("cannot be nested", () => {
    expect(() => Modifier.dark((m) => m.checked(red))).toThrow(/cannot be nested/);
  });
});

describe("extendModifier", () => {
  const Own = extendModifier({
    card: (m, corner = 12) => m.padding(16).borderRadius(corner),
    raised: (m) => m.shadow("0 1px 2px black"),
  });
  const css = (m: ModifierChain) => rules(m).join("");

  it("chains with the methods of Modifier, both ways", () => {
    const text = css(Own.fillMaxWidth().card(4).padding(2).raised());
    for (const part of ["width:100%", "border-radius:4px", "padding-top:2px", "box-shadow"]) expect(text).toContain(part);
    expect(text).not.toContain("padding-top:16px");
    expect(css(Own.card())).toContain("border-radius:12px");
  });
  it("works in conditions", () => {
    expect(css(Own.hover((m) => m.card(8)))).toMatch(/hover\{@media \(hover:hover\)\{\.\w+:hover\{border-radius:8px/);
    expect(css(Own.md((m) => m.raised().alpha(0.5)))).toMatch(/md\{@media \(min-width:48rem\)\{\.\w+\{box-shadow/);
  });
  it("combines with then() in both directions, and is equal to the same chain", () => {
    expect(css(Own.card(3).then(Modifier.alpha(0.5)).raised())).toContain("box-shadow");
    expect(css(Modifier.alpha(0.5).then(Own.card(3)))).toContain("border-radius:3px");
    expect(Own.card(3).equals(Modifier.padding(16).borderRadius(3))).toBe(true);
  });
  it("adds to another extended Modifier, and leaves Modifier alone", () => {
    const More = extendModifier({ hero: (m) => m.height(400) }, Own);
    expect(css(More.hero().card(5).hero().fillMaxWidth().raised())).toContain("height:400px");
    expect("card" in Modifier).toBe(false);
    expect("hero" in Own).toBe(false);
  });
  it("is checked by TypeScript", () => {
    // @ts-expect-error: a number or a text
    const wrong = () => Own.padding(2).card(true);
    // @ts-expect-error: no such method
    expect(() => Own.nope()).toThrow();
    // @ts-expect-error: there already
    expect(() => extendModifier({ padding: (m) => m })).toThrow(/already/);
    expect(wrong).toBeTypeOf("function");
  });
});

describe("globalStyles", () => {
  const css = (globalStyles: GlobalStyles) => renderToString(() => {}, { globalStyles }).css.split("@layer k.reset{").at(-1)!.slice(0, -1);

  it("writes plain rules into the lowest layer", () => {
    expect(css({
      body: { fontWeight: 400, letterSpacing: 1, WebkitFontSmoothing: "antialiased" }, "a:hover, a:focus": { textDecoration: "none" },
      "::selection": { background: "navy" }, "@media (width < 40rem)": { h1: { fontSize: "2rem" } }, html: { "--gap": 4, scrollbarColor: "red transparent" },
    } as GlobalStyles)).toBe("body{font-weight:400;letter-spacing:1px;-webkit-font-smoothing:antialiased}a:hover, a:focus{text-decoration:none}" +
      "::selection{background:navy}@media (width < 40rem){h1{font-size:2rem}}html{--gap:4;scrollbar-color:red transparent}");
  });
  it("cannot end the style element, the rule, or the declaration", () => {
    expect(css({ a: { background: `url("data:image/svg+xml,<svg></style>")` } })).toBe(String.raw`a{background:url("data:image/svg+xml,\3c svg>\3c /style>")}`);
    for (const styles of [
      { a: { color: "red;} b{color:blue" } }, { a: { color: "red}" } }, { "a{}b": { color: "red" } }, { "</style>": { color: "red" } }, { "@import url(x)": {} }, { a: { b: { color: "red" } } },
      { a: { "color:red;x": "1" } },
    ]) expect(() => css(styles as unknown as GlobalStyles)).toThrow(/globalStyles|Invalid CSS value/);
  });
  it("is checked by TypeScript", () => {
    // @ts-expect-error: no such property
    const wrong: GlobalStyles = { a: { colr: "red" } };
    expect(wrong).toBeDefined();
  });
});

describe("breakpoints", () => {
  afterEach(() => {
    setBreakpoints();
    document.body.innerHTML = "";
  });
  it("change the modifiers and what code asks for", () => {
    const wide = () => rules(Modifier.md((m) => m.alpha(0.5))).join("");
    expect([wide().includes("(min-width:48rem)"), screenFrom("md")]).toEqual([true, "(min-width:48rem)"]);
    document.body.innerHTML = '<div id="app"></div>';
    createApp({ pages: {}, breakpoints: { md: 900, xl: "100em" } });
    expect([wide().includes("(min-width:56.25rem)"), screenFrom("md"), screenFrom("xl"), screenFrom("sm")]).toEqual([true, "(min-width:56.25rem)", "(min-width:100em)", "(min-width:40rem)"]);
  });
  it("have to grow", () => expect(() => setBreakpoints({ md: 500 })).toThrow(/grow/));
});
