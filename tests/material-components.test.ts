import { afterEach, describe, expect, it, vi } from "vitest";
import { BasicText, flushSync, Modifier, mutableStateOf } from "../src/framework.ts";
import {
  Box, Button, ButtonGroup, Container, createSvgIcon, CssBaseline, Fab, Grid, IconButton, Link, MaterialTheme, materialTheme, Paper, Stack, SvgIcon, Typography, type Elevation,
} from "../src/material/index.ts";
import { checkLook, disposeAll, render, rulesOf, show, stylesOf } from "./material-looks.ts";

afterEach(disposeAll);
const none = () => {};
const save = () => Typography("Save");
const icon = () => SvgIcon("M4 12h16");
const NO_BOX = ["shape", "contentPadding"] as const;
const BOX = ["container", "content", "border"];

for (const variant of ["text", "outlined", "contained"] as const) {
  checkLook(`Button, ${variant}`, { name: "button", draw: (p) => Button({ variant, startIcon: icon, endIcon: icon, ...p }, save), colors: BOX, parts: ["startIcon", "endIcon"] });
}
checkLook("Button that is loading", { name: "button", draw: (p) => Button({ loading: true, ...p }, save), colors: BOX, parts: ["loadingIndicator"] });
checkLook("Button that is off", { name: "button", draw: (p) => Button({ enabled: false, variant: "contained", ...p }, save), colors: BOX });
checkLook("Button that is a link", { name: "button", draw: (p) => Button({ href: "/x", ...p }, save), colors: BOX });
checkLook("IconButton", { name: "iconButton", draw: (p) => IconButton({ contentDescription: "Delete", ...p }, icon), colors: BOX });
checkLook("Fab", { name: "fab", draw: (p) => Fab({ contentDescription: "Write", ...p }, icon), colors: BOX });
checkLook("Paper", { name: "paper", draw: (p) => Paper({ elevation: 3, ...p }, save), colors: BOX });
checkLook("Typography", { name: "typography", draw: (p) => Typography("Save", p), colors: ["content"] });
checkLook("Link", { name: "link", draw: (p) => Link({ href: "/x", ...p }, save), colors: ["content"] });
checkLook("SvgIcon", { name: "svgIcon", draw: (p) => SvgIcon("M4 12h16", p), colors: ["content"], without: [...NO_BOX, "textStyle"] });
checkLook("Container", { name: "container", draw: (p) => Container(p, save), colors: [] });

describe("Button", () => {
  it("is a real button that submits only when it is told to", () => {
    const html = render(() => { Button({}, save); Button({ type: "submit" }, save); }).html;
    expect([...html.matchAll(/<button[^>]* type="(\w+)"/g)].map(([, type]) => type)).toEqual(["button", "submit"]);
  });
  it("is a link with an address, and one without while it is off", () => {
    const { html } = render(() => { Button({ href: "/x", newTab: true }, save); Button({ href: "/x", enabled: false }, save); });
    expect(html).toMatch(/<a [^>]*href="\/x"[^>]*target="_blank"[^>]*rel="noopener"/);
    expect(html).toMatch(/<a (?![^>]*href)[^>]*role="link"[^>]*aria-disabled="true"/);
  });
  it("has one color for each state", () => {
    const styles = (p: Parameters<typeof Button>[0]) => stylesOf(() => Button(p, save), "button");
    expect(styles({ variant: "contained", color: "error" })).toMatchObject({
      "background-color": "var(--material-colors-error)", color: "var(--material-colors-errorContrastText)", "hover background-color": "var(--material-colors-errorDark)",
      "box-shadow": "var(--material-shadows-2)", "hover box-shadow": "var(--material-shadows-4)", "active box-shadow": "var(--material-shadows-8)",
      "disabled color": "var(--material-colors-actionDisabled)", "disabled background-color": "var(--material-colors-actionDisabledBackground)",
    });
    expect(styles({ variant: "contained", disableElevation: true })).not.toHaveProperty("box-shadow");
    expect(styles({ variant: "outlined" })["border"]).toContain("50%");
    expect(styles({ color: "inherit" })).toMatchObject({ color: "inherit", "hover background-color": "var(--material-colors-actionHover)" });
  });
  it("gets readable text and a darker tone for a color of one's own", () => {
    const styles = stylesOf(() => Button({ variant: "contained", colors: { container: "gold" } }, save), "button");
    expect(styles.color).toContain("from gold");
    expect(styles["hover background-color"]).toContain("from gold");
  });
  it("is as high with a line as without", () => {
    const [text, outlined] = (["text", "outlined"] as const).map((variant) => stylesOf(() => Button({ variant }, save), "button")["padding-top"]);
    expect([text, outlined]).toEqual(["calc(6px - var(--material-sizes-denseStep) * 0.5)", "calc(5px - var(--material-sizes-denseStep) * 0.5)"]);
  });
  it("ignores presses while it is loading, and keeps its name", () => {
    const onClick = vi.fn();
    const loading = mutableStateOf(false);
    const button = show(() => Button({ onClick, loading: loading.value, loadingLabel: "Saving" }, save)).querySelector("button")!;
    button.click();
    loading.value = true;
    flushSync();
    button.click();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect([button.getAttribute("aria-busy"), button.disabled, button.textContent]).toEqual(["true", false, "SaveSaving"]);
    expect(button.querySelector("[data-m-spinner]")?.getAttribute("aria-hidden")).toBe("true");
  });
  it("shows the spinner in the place of an icon", () => {
    const { html } = render(() => Button({ loading: true, loadingPosition: "start", startIcon: icon }, save));
    expect(html.match(/<svg/g)).toHaveLength(1);
    expect(html.indexOf("data-m-spinner")).toBeLessThan(html.indexOf("Save"));
  });
  it("takes the options that a theme has for all buttons", () => {
    const theme = materialTheme({ components: { button: { variant: "contained", disableRipple: true } } });
    expect(stylesOf(() => Button({ variant: undefined }, save), "button", theme)["background-color"]).toBe("var(--material-colors-primary)");
    expect(stylesOf(() => Button({ variant: "text" }, save), "button", theme)["background-color"]).toBe("transparent");
    expect(render(() => Button({}, save), theme).html).not.toContain("data-m-ripple");
  });
});

describe("IconButton and Fab", () => {
  it("have a name", () => {
    const { html } = render(() => { IconButton({ contentDescription: "Delete" }, icon); Fab({ contentDescription: "Write" }, icon); Fab({ variant: "extended" }, () => Typography("New")); });
    expect(html.match(/aria-label="\w+"/g)).toEqual(['aria-label="Delete"', 'aria-label="Write"']);
  });
  it("have a ripple from the middle, or from the pointer", () => {
    expect(render(() => IconButton({ contentDescription: "Delete" }, icon)).html).toContain('data-m-ripple="center"');
    expect(render(() => Fab({ contentDescription: "Write" }, icon)).html).toContain('data-m-ripple=""');
  });
  it.each([["small", "34px", "17px"], ["medium", "40px", "20px"], ["large", "48px", "24px"]] as const)("an extended %s one is %s high", (size, height, corner) => {
    const styles = stylesOf(() => Fab({ variant: "extended", size }, save), "button");
    expect(styles.height).toContain(height);
    expect(styles["border-radius"]).toBe(corner);
  });
});

describe("ButtonGroup", () => {
  const buttons = () => { Button({}, save); Button({ color: "error" }, save); };
  it("is a group with a name, and says for all of them what they look like", () => {
    const { html } = render(() => ButtonGroup({ variant: "contained", contentDescription: "Order", modifier: Modifier.margin(1) }, buttons));
    expect(html).toMatch(/^<div[^>]*role="group"[^>]*aria-label="Order"/);
    const css = rulesOf(() => ButtonGroup({ variant: "contained" }, buttons)).join("");
    expect(css).toContain("background-color:var(--material-colors-primary)");
    expect(css).toContain("background-color:var(--material-colors-error)");
    // The shadow is that of the group.
    expect(css.match(/box-shadow:/g)).toHaveLength(1);
  });
  it("a modifier of one of its buttons still wins", () => {
    const styles = stylesOf(() => ButtonGroup({}, () => Button({ modifier: Modifier.borderRadius(9) }, save)), "button");
    expect(styles["border-radius"]).toBe("9px");
  });
  it("switches off its corners by its direction", () => {
    const css = rulesOf(() => ButtonGroup({ orientation: "vertical" }, buttons)).join("");
    expect(css).toContain("[data-m-group=vertical]>:not(:first-child){--m-tl:0px;--m-tr:0px}");
    expect(css).toMatch(/margin-top:var\(--m-pull,0px\)/);
  });
});

describe("Typography", () => {
  it("is the element that fits its style", () => {
    const tag = (content: () => void) => /^<(\w+)/.exec(render(content).html)![1];
    expect([tag(() => Typography("a")), tag(() => Typography("a", { variant: "h3" })), tag(() => Typography("a", { variant: "subtitle1" })), tag(() => Typography("a", { variant: "caption" })), tag(() => Typography("a", { variant: "h4", as: "h1" }))])
      .toEqual(["p", "h3", "h6", "span", "h1"]);
  });
  it("inside of a button or another text it is a span that takes over the style", () => {
    const { html } = render(() => { Button({}, save); Typography({ variant: "h4" }, () => Typography("a")); });
    expect(html).toMatch(/<button[^>]*><span>Save<\/span><\/button><h4[^>]*><span>a<\/span><\/h4>/);
  });
  it("knows the colors by name, and any other", () => {
    const color = (value: string) => stylesOf(() => Typography("a", { color: value }), "p").color;
    expect([color("error"), color("textSecondary"), color("teal")]).toEqual(["var(--material-colors-errorText)", "var(--material-colors-textSecondary)", "teal"]);
  });
  it("cuts off a line, also in a button", () => {
    expect(stylesOf(() => Typography("a", { noWrap: true, align: "center", gutterBottom: true }), "p")).toMatchObject({ "text-overflow": "ellipsis", "white-space": "nowrap", "text-align": "center", "margin-bottom": "0.35em" });
    expect(stylesOf(() => Button({}, () => Typography("a", { noWrap: true })), "span").display).toBe("block");
  });
  it("writes capital letters with CSS, which a theme can switch off", () => {
    expect(render(() => Typography("New", { variant: "overline" })).html).toContain("New");
    expect(render(save, materialTheme({ groups: { textTransform: { button: "none" } } })).css).toContain("--material-textTransform-button:none");
  });
});

describe("Link", () => {
  it("is a link with an address, and a button without", () => {
    expect(render(() => Link({ href: "/x" }, save)).html).toMatch(/^<a [^>]*href="\/x"/);
    const onClick = vi.fn();
    show(() => Link({ onClick }, save)).querySelector("button")!.click();
    expect(onClick).toHaveBeenCalledOnce();
  });
  it("has a line below it always, below the pointer, or never", () => {
    const line = (underline: "always" | "hover" | "none") => { const s = stylesOf(() => Link({ href: "/x", underline }, save), "a"); return [s["text-decoration-line"], s["hover text-decoration-line"]]; };
    expect([line("always"), line("hover"), line("none")]).toEqual([["underline", undefined], ["none", "underline"], ["none", undefined]]);
  });
});

describe("Paper", () => {
  it("has the shadow of its height, and gets lighter in dark mode", () => {
    const styles = (elevation: Elevation) => stylesOf(() => Paper({ elevation }), "div");
    expect(styles(0)["box-shadow"]).toBe("var(--material-shadows-0)");
    expect(styles(0)).not.toHaveProperty("background-image");
    const overlays = ([1, 4, 8, 24] as const).map((n) => /255\/([\d.]+%)/.exec(styles(n)["background-image"])![1]);
    expect(overlays).toEqual(["5.1%", "9.2%", "11.9%", "16.5%"]);
  });
  it("is outlined without a shadow, and square without corners", () => {
    expect(stylesOf(() => Paper({ variant: "outlined", elevation: 8 }), "div")).toMatchObject({ border: "1px solid var(--material-colors-divider)", "box-shadow": "var(--material-shadows-0)" });
    expect(stylesOf(() => Paper({ square: true }), "div")).not.toHaveProperty("border-radius");
  });
});

describe("SvgIcon", () => {
  it("is left out by screen readers, unless it has a name", () => {
    const HomeIcon = createSvgIcon("M1 1z");
    const { html } = render(() => { HomeIcon(); HomeIcon({ titleAccess: "Home" }); });
    expect(html).toMatch(/<svg[^>]*aria-hidden="true"[^>]*><path d="M1 1z"><\/path><\/svg><svg[^>]*role="img"[^>]*><title>Home<\/title>/);
  });
  it("takes the size of the place it is in, unless it says one", () => {
    expect(stylesOf(icon, "svg")["font-size"]).toBe("var(--m-icon-size,1.5rem)");
    expect(stylesOf(() => SvgIcon("M1 1z", { fontSize: "large" }), "svg")["font-size"]).toBe("2.1875rem");
    expect(stylesOf(() => Button({ size: "small", startIcon: icon }, save), "span")["--m-icon-size"]).toBe("18px");
  });
});

describe("layout", () => {
  it("Stack changes with the screen", () => {
    expect(stylesOf(() => Stack({ direction: { xs: "column", sm: "row" }, spacing: { xs: 1, md: 2.5 }, alignItems: "center" }, none), "div")).toMatchObject({
      "flex-direction": "column", "sm flex-direction": "row", gap: "calc(var(--material-space-unit) * 1)", "md gap": "calc(var(--material-space-unit) * 2.5)", "align-items": "center",
    });
  });
  it("Grid counts the columns of the container around it, also when it is one itself", () => {
    const outer = (content: () => void) => stylesOf(() => Grid({ container: true, spacing: 2 }, content), "i");
    expect(outer(() => Grid({ as: "i", size: { xs: 12, md: "grow" }, offset: 3 }, none))).toMatchObject({
      width: "calc(100% * 12 / var(--m-grid-1-columns) - (var(--m-grid-1-columns) - 12) * var(--m-grid-1-gap) / var(--m-grid-1-columns))", "md flex": "1 1 0", "md width": "auto",
      "margin-inline-start": "calc(100% * 3 / var(--m-grid-1-columns) + var(--m-grid-1-gap) * 3 / var(--m-grid-1-columns))",
    });
    const both = outer(() => Grid({ as: "i", size: 6, container: true, columns: 2 }, none));
    expect(both.width).toContain("var(--m-grid-1-columns)");
    expect(both["--m-grid-2-columns"]).toBe("2");
  });
  it("Container has a largest width, or the last breakpoint", () => {
    expect(stylesOf(() => Container(none), "div")).toMatchObject({ "max-width": "var(--material-widths-lg)", "padding-left": "calc(var(--material-space-unit) * 2)", "sm padding-left": "calc(var(--material-space-unit) * 3)" });
    expect(stylesOf(() => Container({ maxWidth: false, disableGutters: true }, none), "div")).not.toHaveProperty("max-width");
    expect(stylesOf(() => Container({ fixed: true }, none), "div")["md max-width"]).toBe("min(var(--material-widths-md), var(--material-widths-lg))");
  });
  it("Box is a plain element", () => expect(render(() => Box({ as: "section" }, () => BasicText("a"))).html).toBe("<section><span>a</span></section>"));
});

it("what is told apart by its color or shadow has a line in contrast themes", () => {
  const { html, css } = render(() => { Button({ variant: "contained" }, save); Fab({ contentDescription: "Write" }, icon); Paper(save); Button({}, save); });
  expect(html.match(/data-m-edge/g)).toHaveLength(3);
  expect(css).toContain("@media (forced-colors:active){[data-m-edge]:not(:focus-visible){outline:1px solid CanvasText");
});

describe("CssBaseline", () => {
  it("adds no element, and is stronger than what another theme says about the page", () => {
    const { html, css } = render(CssBaseline);
    expect(html).toBe("");
    expect(css).toMatch(/@layer k\.reset\{body\{background:var\(--material-colors-backgroundDefault\)/);
    expect(css).toContain("-webkit-font-smoothing:antialiased");
  });
});

it("every component comes from a server as well, in a theme for a part of a page", () => {
  const { html } = render(() => MaterialTheme({ mode: "dark", density: "compact" }, () => { Button({}, save); Paper(save); }));
  expect(html).toContain('data-k-mode="dark"');
  expect(html).toContain("--material-sizes-denseStep:min(4px, var(--material-sizes-forMouse))");
});
