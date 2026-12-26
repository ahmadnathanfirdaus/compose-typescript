import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CompositionLocalProvider, Form, LocalRouter, Modifier, flushSync, key, mutableStateOf, renderComposable, renderToString, type Composition,
  type Content,
} from "../src/framework.ts";
import {
  Button, ButtonDefaults, ButtonGroup, DropdownMenuItem, ExtendedFloatingActionButton, FloatingActionButton, IconButton, IconToggleButton, LinkButton,
  MultiChoiceSegmentedButtonRow, SegmentedButton, SingleChoiceSegmentedButtonRow, SplitButton, Text, ToggleButton,
} from "../src/ui/index.ts";
import { matchRoute } from "../src/router/routes.ts";
import { Router } from "../src/router/router.ts";

let box: HTMLElement;
let app: Composition | undefined;
beforeEach(() => {
  document.body.innerHTML = "";
  box = document.createElement("div");
  document.body.append(box);
});
afterEach(() => {
  app?.dispose();
  app = undefined;
});
const i18n = { locales: ["id"] };
const router = new Router({ routes: [], i18n }, matchRoute([], "/", i18n), { status: 200 });
const routed = (content: Content): Content => () => CompositionLocalProvider([LocalRouter.provides(router)], content);
const show = (content: Content) => (app = renderComposable(box, routed(content)));
const html = (content: Content) => renderToString(routed(content));
const $ = <E extends HTMLElement>(sel: string) => box.querySelector<E>(sel)!;
const $$ = (sel: string) => [...box.querySelectorAll<HTMLElement>(sel)];
const press = (el: Element, name: string) => el.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
/** Only the atomic rules: what the element itself looks like. */
const atomic = (css: string) => css.split("@layer k.").filter((r) => !r.startsWith("reset")).sort();

describe("Button", () => {
  it("is a key: its side goes away when it is pressed, and its room stays the same", () => {
    const { css } = html(() => Button({}, () => {}));
    const base = [
      "--key-up:var(--ui-sizes-edge)", "min-height:var(--ui-sizes-control)", "border-radius:var(--ui-corners-small)", "background:var(--ui-colors-primary)",
      "color:var(--ui-colors-onPrimary)", "box-shadow:0 var(--key-up) 0 var(--ui-colors-primaryEdge)", "font-weight:var(--ui-text-labelLarge-weight)",
      "translate:0 calc(var(--ui-sizes-edge) / -2 + (var(--ui-sizes-edge) - var(--key-up)) * var(--ui-motion-travel))",
    ];
    const found = atomic(css).filter((r) => r.startsWith("base")).map((r) => /\{[.\w]+\{(.*)\}\}$/.exec(r)![1]);
    expect(found).toEqual(expect.arrayContaining(base));
    expect(css).toContain(":hover:not(:disabled,[aria-disabled=true]){--key-up:calc(var(--ui-sizes-edge) + min(var(--ui-sizes-edge), 1px))}");
    expect(css).toContain(":active:not(:disabled,[aria-disabled=true]){--key-up:0px}");
    // Nothing that takes room differs between the states.
    expect(atomic(css).filter((r) => !r.startsWith("base") && /[{;](margin|padding|height|width|border):/.test(r))).toEqual([]);
  });

  it("IconButton is quiet and has no side", () => {
    const { css } = html(() => IconButton({ contentDescription: "x" }, () => {}));
    for (const rule of ["width:var(--ui-sizes-control)", "height:var(--ui-sizes-control)", "padding-left:0px", "color:inherit", "background:transparent", "border:1px solid transparent"]) expect(css).toContain(`{${rule}}`);
    expect(css).not.toContain("0 var(--key-up) 0");
    expect(html(() => IconButton({ contentDescription: "x", size: 48 }, () => {})).css).not.toContain("touch-target");
  });

  it("has icons on both sides of its content", () => {
    const { html: out } = html(() => Button({ leadingIcon: () => Text("<"), trailingIcon: () => Text(">") }, () => Text("Go")));
    expect(out.replace(/<[^>]+>/g, "")).toBe("&lt;Go&gt;");
  });

  it("small buttons keep a 44px touch area", () => {
    expect(html(() => Button({ size: "small" }, () => {})).html).toContain("data-k-touch");
    expect(html(() => IconButton({ size: 32, contentDescription: "x" }, () => {})).html).toContain("data-k-touch");
    expect(html(() => Button({ size: "large" }, () => {})).html).not.toContain("data-k-touch");
  });

  it("only brings a hover color when it can be pressed", () => {
    for (const variant of ["tonal", "elevated", "outlined", "text", "filled"] as const) {
      expect(html(() => Button({ variant }, () => {})).css).toContain(":hover");
      expect(html(() => Button({ variant, enabled: false }, () => {})).css).not.toContain(":hover");
    }
  });
});

describe("a loading button", () => {
  it("keeps its name, element, and focus, and ignores presses", () => {
    const loading = mutableStateOf(false);
    const click = vi.fn(() => { loading.value = true; });
    show(() => Button({ loading: loading.value, loadingLabel: "Saving", onClick: click }, () => Text("Save")));
    const button = $("button");
    const text = button.querySelector("span span")!;
    expect($("[role=status]").textContent).toBe("");
    button.focus();
    button.click();
    flushSync();
    button.click();
    button.click();
    expect(click).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(button);
    expect(button.querySelector("span span")).toBe(text);
    expect([button.getAttribute("aria-busy"), button.getAttribute("aria-disabled"), button.hasAttribute("disabled")]).toEqual(["true", "true", false]);
    expect($("[role=status]").textContent).toBe("Saving");
    loading.value = false;
    flushSync();
    expect([button.hasAttribute("aria-busy"), $("[data-k-motion=spin]")]).toEqual([false, null]);
  });

  it("does not submit its form", () => {
    const submit = vi.fn();
    const loading = mutableStateOf(true);
    show(() => Form({ onSubmit: submit }, () => Button({ type: "submit", loading: loading.value }, () => Text("Send"))));
    $("button").click();
    expect(submit).not.toHaveBeenCalled();
    loading.value = false;
    flushSync();
    $("button").click();
    expect(submit).toHaveBeenCalledOnce();
  });

  it("works on icon buttons as well", () => {
    expect(html(() => IconButton({ loading: true, contentDescription: "Save" }, () => Text("i"))).html).toMatch(/aria-label="Save".*aria-busy="true"|aria-busy="true".*aria-label="Save"/);
  });
});

describe("buttons as links", () => {
  it("LinkButton is an <a> with the look of a button", () => {
    const link = html(() => LinkButton({ href: "/x", variant: "outlined" }, () => Text("Go")));
    expect(link.html).toMatch(/^<a [^>]*href="\/x"/);
    const look = atomic(html(() => Button({ variant: "outlined" }, () => Text("Go"))).css);
    expect(atomic(link.css)).toEqual(expect.arrayContaining(look));
  });
  it("ButtonDefaults still dresses up any other element", () => {
    expect(ButtonDefaults.modifier("text", false).toProps().classes.length).toBeGreaterThan(5);
  });
});

describe("toggles", () => {
  it("say whether they are on and ask for the opposite", () => {
    const on = mutableStateOf(false);
    show(() => {
      ToggleButton({ checked: on.value, onCheckedChange: (v) => (on.value = v) }, () => Text("Follow"));
      IconToggleButton({ checked: on.value, onCheckedChange: (v) => (on.value = v), contentDescription: "Save" }, () => Text(on.value ? "full" : "empty"));
    });
    const state = () => $$("button").map((b) => b.getAttribute("aria-pressed"));
    expect(state()).toEqual(["false", "false"]);
    $$("button")[0].click();
    flushSync();
    expect([state(), $$("button")[1].textContent]).toEqual([["true", "true"], "full"]);
    $$("button")[1].click();
    expect(on.value).toBe(false);
  });
});

describe("SegmentedButton", () => {
  it("one choice: a radio group where arrows select", () => {
    const view = mutableStateOf("day");
    show(() => SingleChoiceSegmentedButtonRow({ label: "View" }, () => {
      for (const v of ["day", "week", "month"]) key(v, () => SegmentedButton({ selected: view.value === v, onClick: () => (view.value = v) }, () => Text(v)));
    }));
    expect($("[role=radiogroup]").getAttribute("aria-label")).toBe("View");
    const [day, week] = $$("[role=radio]");
    day.focus();
    press(day, "ArrowRight");
    flushSync();
    expect([view.value, week.getAttribute("aria-checked"), document.activeElement === week]).toEqual(["week", "true", true]);
  });
  it("several choices: buttons that stay pressed, where arrows only move", () => {
    const click = vi.fn();
    show(() => MultiChoiceSegmentedButtonRow({ label: "Style" }, () => {
      SegmentedButton({ selected: true, onClick: click }, () => Text("B"));
      SegmentedButton({ selected: false, onClick: click }, () => Text("I"));
    }));
    const [b] = $$("[aria-pressed]");
    b.focus();
    press(b, "ArrowRight");
    expect(click).not.toHaveBeenCalled();
    expect($$("[aria-pressed]").map((x) => x.getAttribute("aria-pressed"))).toEqual(["true", "false"]);
  });
  it("needs a row", () => {
    expect(() => show(() => SegmentedButton({ selected: true, onClick: () => {} }, () => {}))).toThrow(/SegmentedButtonRow/);
  });
});

it("SplitButton has a main action and a menu with the others", () => {
  const open = mutableStateOf(false);
  const [send, later] = [vi.fn(), vi.fn()];
  show(() => SplitButton({
    onClick: send, menuExpanded: open.value, onMenuExpandedChange: (v) => (open.value = v), menuLabel: "More ways to send",
    menu: () => DropdownMenuItem({ onClick: later }, () => Text("Later")),
  }, () => Text("Send")));
  const [main, arrow] = $$("button");
  main.click();
  expect(send).toHaveBeenCalledOnce();
  expect([arrow.getAttribute("aria-haspopup"), arrow.getAttribute("aria-expanded"), arrow.getAttribute("aria-label")]).toEqual(["menu", "false", "More ways to send"]);
  arrow.click();
  flushSync();
  expect(arrow.getAttribute("aria-expanded")).toBe("true");
  $("[role=menuitem]").click();
  expect(later).toHaveBeenCalledOnce();
});

it("ButtonGroup names the group, and only ships joined corners when connected", () => {
  const loose = html(() => ButtonGroup({ label: "Edit" }, () => Button({}, () => {})));
  expect(loose.html).toContain('role="group" aria-label="Edit"');
  expect(loose.css).not.toContain("data-k-joined");
  expect(html(() => ButtonGroup({ connected: true }, () => {})).css).toContain("[data-k-joined]>:not(:first-child)");
});

describe("FloatingActionButton", () => {
  it("has a name and three sizes", () => {
    const out = html(() => FloatingActionButton({ contentDescription: "Write", onClick: () => {} }, () => Text("+")));
    expect(out.html).toMatch(/<button[^>]*aria-label="Write"/);
    expect(out.css).toContain("width:var(--ui-sizes-large)");
    expect(html(() => FloatingActionButton({ contentDescription: "x", size: "large" }, () => {})).css).toContain("width:96px");
    expect(html(() => FloatingActionButton({ contentDescription: "x", size: "small" }, () => {})).html).toContain("data-k-touch");
  });
  it("the extended form keeps its name and elements when it collapses", () => {
    const expanded = mutableStateOf(true);
    show(() => ExtendedFloatingActionButton({ text: "Write", icon: () => Text("+"), expanded: expanded.value, modifier: Modifier.testTag("fab") }));
    const [fab, text] = [$("[data-testid=fab]"), $("[data-k-fab-text]")];
    const before = text.className;
    expanded.value = false;
    flushSync();
    expect([fab.getAttribute("aria-label"), $("[data-k-fab-text]") === text, text.className === before]).toEqual(["Write", true, false]);
  });
});
