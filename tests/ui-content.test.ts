import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CompositionLocalProvider, LocalRouter, Modifier, flushSync, key, mutableStateListOf, mutableStateOf, renderComposable, renderToString, type Composition,
  type Content,
} from "../src/framework.ts";
import {
  AssistChip, Badge, BadgedBox, BulletList, Button, Card, ChipGroup, Colors, FilterChip, HorizontalDivider, InputChip, ListItem, Shapes, SuggestionChip,
  Surface, Text, VerticalDivider, contentColorFor,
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
const router = (path = "/") => new Router({ routes: [], i18n }, matchRoute([], path, i18n), { status: 200 });
const routed = (content: Content, path?: string): Content => () => CompositionLocalProvider([LocalRouter.provides(router(path))], content);
const show = (content: Content) => (app = renderComposable(box, routed(content)));
const html = (content: Content) => renderToString(routed(content));
const $ = <E extends HTMLElement>(sel: string) => box.querySelector<E>(sel)!;
const $$ = (sel: string) => [...box.querySelectorAll<HTMLElement>(sel)];
const press = (el: Element, name: string) => el.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));

describe("Surface and Card", () => {
  it("is a plain element until it can be clicked", () => {
    expect(html(() => Surface(() => Text("a"))).html).toMatch(/^<div class="[^"]+"><span/);
    expect(html(() => Card({ as: "article", variant: "outlined" }, () => Text("a"))).html).toMatch(/^<article class="[^"]+"><span/);
  });

  it("picks the text color that belongs on a theme color", () => {
    expect(contentColorFor(Colors.primary)).toBe(Colors.onPrimary);
    expect(contentColorFor("#fff")).toBeUndefined();
    expect(html(() => Surface({ color: Colors.primary }, () => Text("a"))).css).toContain(`color:${Colors.onPrimary}`);
  });

  it("acts as a button for mouse and keyboard, but leaves clicks on inner controls alone", () => {
    const [open, like] = [vi.fn(), vi.fn()];
    show(() => Card({ onClick: open }, () => {
      Text("Post");
      Button({ onClick: like }, () => Text("Like"));
    }));
    const card = $("[role=button]");
    expect(card.tabIndex).toBe(0);
    card.querySelector("span")!.click();
    press(card, "Enter");
    expect(open).toHaveBeenCalledTimes(2);
    $("button").click();
    expect([open.mock.calls.length, like.mock.calls.length]).toEqual([2, 1]);
  });

  it("cannot be used while disabled", () => {
    const open = vi.fn();
    show(() => Surface({ onClick: open, enabled: false }, () => Text("x")));
    const el = $("[role=button]");
    el.click();
    press(el, " ");
    expect(open).not.toHaveBeenCalled();
    expect([el.getAttribute("aria-disabled"), el.hasAttribute("tabindex")]).toEqual(["true", false]);
  });

  it("says whether it is selected, in the words of its role", () => {
    const { html: out } = html(() => {
      Surface({ onClick: () => {}, selected: true }, () => Text("a"));
      Surface({ onClick: () => {}, selected: false, role: "radio" }, () => Text("b"));
    });
    expect(out).toContain('aria-pressed="true"');
    expect(out).toMatch(/role="radio"[^>]*aria-checked="false"|aria-checked="false"[^>]*role="radio"/);
  });

  it("is a real link with href, and a link without address while disabled", () => {
    const { html: out } = html(() => {
      Card({ href: "/a" }, () => Text("a"));
      Card({ href: "/b", enabled: false }, () => Text("b"));
    });
    expect(out).toMatch(/^<a [^>]*href="\/a"/);
    expect(out).toMatch(/<a [^>]*aria-disabled="true"/);
    expect(out).not.toContain('href="/b"');
  });

  it("keeps its shadow while hovering", () => {
    const { css } = html(() => Surface({ shadowElevation: 1, onClick: () => {} }, () => Text("a")));
    expect(css).toMatch(/:hover\{box-shadow:var\(--ui-shadows-level1\)[^}]*inset 0 0 0 999px/);
  });

  it("can look like the card of an app through parameters alone", () => {
    const { css } = html(() => Card({ variant: "elevated", shape: 8, shadowElevation: "0 1px 2px red", contentPadding: 0 }, () => Text("a")));
    for (const rule of ["border-radius:8px", "box-shadow:0 1px 2px red", "padding-top:0px"]) expect(css).toContain(rule);
  });
});

describe("badges and dividers", () => {
  it("shows a number, a limited number, or nothing", () => {
    const text = (count: number) => html(() => Badge({ count })).html.replace(/<[^>]+>/g, "");
    expect([text(3), text(120), text(0)]).toEqual(["3", "99+", ""]);
    expect(html(() => Badge({ count: 0 })).html).toBe("");
  });
  it("a dot is decoration unless it has a label", () => {
    expect(html(() => Badge()).html).toContain('aria-hidden="true"');
    const labeled = html(() => Badge({ label: "New" })).html;
    expect(labeled).toContain('role="img" aria-label="New"');
    expect(labeled).not.toContain("aria-hidden");
  });
  it("BadgedBox keeps the badge after its content, on the side where text ends", () => {
    const { html: out, css } = html(() => BadgedBox({ badge: () => Badge({ count: 2 }) }, () => Text("icon")));
    expect(out).toMatch(/icon.*2/);
    expect(css).toContain("inset-inline-start:calc(100% - 10px)");
  });
  it("dividers are separators with a direction", () => {
    expect(html(() => HorizontalDivider()).html).toMatch(/^<hr class="[^"]+" data-k-shape="rest">$/);
    expect(html(() => VerticalDivider()).html).toContain('aria-orientation="vertical"');
  });
});

describe("chips", () => {
  it("are buttons, or links with href", () => {
    const click = vi.fn();
    show(() => {
      AssistChip({ label: "Call", onClick: click });
      SuggestionChip({ label: "Home", href: "/" });
    });
    $("button").click();
    expect(click).toHaveBeenCalledOnce();
    expect($("a").textContent).toBe("Home");
  });

  it("have a touch area that is larger than they look", () => {
    const { css, html: out } = html(() => AssistChip({ label: "a", onClick: () => {} }));
    expect(out).toContain("data-k-touch");
    expect(css).toContain("calc(50% - 22px)");
  });

  it("a FilterChip is a switch by itself and a radio button in a group with one choice", () => {
    const choice = mutableStateOf("a");
    show(() => {
      FilterChip({ label: "alone", selected: true, onClick: () => {} });
      ChipGroup({ label: "Kind", selection: "single" }, () => {
        for (const id of ["a", "b", "c"]) key(id, () => FilterChip({ label: id, selected: choice.value === id, onClick: () => (choice.value = id) }));
      });
    });
    expect($("button").getAttribute("aria-pressed")).toBe("true");
    const group = $("[role=radiogroup]");
    const radios = $$("[role=radio]");
    expect([group.getAttribute("aria-label"), radios.map((r) => r.tabIndex)]).toEqual(["Kind", [0, -1, -1]]);
    radios[0].focus();
    press(radios[0], "ArrowRight");
    flushSync();
    expect(choice.value).toBe("b");
    expect(document.activeElement).toBe(radios[1]);
    expect(radios.map((r) => r.getAttribute("aria-checked"))).toEqual(["false", "true", "false"]);
  });

  it("shows a check mark in place of its icon while selected", () => {
    const icon = () => Text("icon");
    expect(html(() => FilterChip({ label: "a", selected: false, leadingIcon: icon })).html).toContain("icon");
    const on = html(() => FilterChip({ label: "a", selected: true, leadingIcon: icon })).html;
    expect(on).toContain("<svg");
    expect(on).not.toContain("icon</span>");
  });

  it("an InputChip is removed by button or key, and the focus moves to its neighbor", () => {
    const people = mutableStateListOf("Ani", "Budi", "Cici");
    show(() => ChipGroup({ label: "To" }, () => {
      for (const name of people) key(name, () => InputChip({ label: name, onRemove: () => void people.splice(people.indexOf(name), 1), removeLabel: `Remove ${name}` }));
    }));
    const named = (name: string) => $(`[aria-label="Remove ${name}"]`);
    named("Budi").focus();
    named("Budi").click();
    expect(box.textContent).toBe("AniCici");
    expect(document.activeElement).toBe(named("Cici"));
    press(named("Cici"), "Delete");
    expect(box.textContent).toBe("Ani");
    expect(document.activeElement).toBe(named("Ani"));
  });

  it("refuses a remove button without a name", () => {
    expect(() => show(() => InputChip({ label: "a", onRemove: () => {} }))).toThrow(/removeLabel/);
  });
});

describe("Text", () => {
  const css = (props: Parameters<typeof Text>[1]) => html(() => Text("a", props)).css.split("@layer k.base").slice(1).join("");

  it("has style, decoration, and spacing of its own, which win from the text style", () => {
    const out = css({ fontStyle: "italic", textDecoration: "line-through", letterSpacing: 2, lineHeight: 1.1, style: { lineHeight: 2, letterSpacing: "0" } });
    for (const rule of ["font-style:italic", "text-decoration:line-through", "letter-spacing:2px", "line-height:1.1}"]) expect(out).toContain(rule);
    expect(out).not.toContain("line-height:2}");
  });
  it("cuts off in three ways", () => {
    expect(css({ maxLines: 2 })).toContain("-webkit-line-clamp:2");
    expect(css({ maxLines: 2, overflow: "clip" })).toMatch(/max-height:calc\(2 \* 1lh\).*overflow:hidden/);
    expect(css({ maxLines: 2, overflow: "visible" })).toContain("overflow:visible");
    expect(css({ softWrap: false, overflow: "ellipsis" })).toMatch(/white-space:nowrap.*text-overflow:ellipsis/);
  });
  it("reserves lines and controls selection", () => {
    expect(css({ minLines: 3 })).toContain("min-height:calc(3 * 1lh)");
    expect(css({ selectable: false })).toContain("user-select:none");
    expect(css({})).not.toMatch(/user-select|min-height|white-space/);
  });
});

describe("ListItem", () => {
  it("stays a bare <li> in a list", () => {
    expect(html(() => BulletList(() => ListItem(() => Text("a")))).html).toMatch(/<ul[^>]*><li><span[^>]*>a<\/span><\/li><\/ul>/);
  });
  it("becomes a row with slots", () => {
    const { html: out } = html(() => ListItem({
      overline: "Friend", supporting: "2 mutual", leading: () => Text("[icon]"), trailing: () => Text("5m"),
    }, () => Text("Budi")));
    expect(out.replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")).toBe("|[icon]|Friend|Budi|2 mutual|5m|");
    expect(out).toMatch(/^<li/);
  });
  it("is a link or button inside the <li>, with its own control next to it", () => {
    const [open, more] = [vi.fn(), vi.fn()];
    show(() => ListItem({ onClick: open, selected: true, trailingAction: () => Button({ onClick: more, modifier: Modifier.testTag("more") }, () => Text("More")) }, () => Text("Budi")));
    const row = $("li > button");
    expect([row.textContent, row.getAttribute("aria-current")]).toEqual(["Budi", "true"]);
    expect(row.contains($("[data-testid=more]"))).toBe(false);
    $("[data-testid=more]").click();
    expect([open.mock.calls.length, more.mock.calls.length]).toEqual([0, 1]);
    expect(html(() => ListItem({ as: "div", href: "/x" }, () => Text("a"))).html).toMatch(/^<div[^>]*><a /);
  });
});

it("the exported HTML of every component is taken over without changes", () => {
  const App = routed(() => {
    Card({ variant: "elevated", href: "/a", shape: Shapes.large }, () => Text("a"));
    Card({ onClick: () => {} }, () => Text("b"));
    InputChip({ label: "x", onClick: () => {}, onRemove: () => {}, removeLabel: "Remove" });
    FilterChip({ label: "y", selected: true });
    ListItem({ as: "div", supporting: "s", href: "/b" }, () => Text("c"));
    BadgedBox({ badge: () => Badge({ count: 1 }) }, () => Text("d"));
  });
  box.innerHTML = renderToString(App).html;
  const before = box.innerHTML;
  const first = box.firstElementChild;
  app = renderComposable(box, App);
  expect(box.innerHTML).toBe(before);
  expect(box.firstElementChild).toBe(first);
});
