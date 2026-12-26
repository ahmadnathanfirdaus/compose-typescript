import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Box, Element, FocusRequester, LaunchedEffect, Modifier, MutableInteractionSource, combinedClickable, flushSync, focusGroup, focusProperties,
  mutableStateOf, onFocusChanged, onKeyEvent, onPreviewKeyEvent, renderComposable, type Composition,
} from "../src/framework.ts";
import { Text, TextField } from "../src/ui/index.ts";

let app: Composition | undefined;
let box: HTMLElement;
afterEach(() => app?.dispose());
const mount = (content: () => void) => {
  box = document.createElement("div");
  document.body.replaceChildren(box);
  app = renderComposable(box, content);
  return box.firstElementChild as HTMLElement;
};
const press = (el: Element, key: string, init: KeyboardEventInit = {}) => {
  const e = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(e);
  return e;
};
const item = (id: string, modifier = Modifier) => Element("button", { modifier: modifier.id(id), text: id });
const $ = (id: string) => document.getElementById(id)!;

describe("FocusRequester", () => {
  it("focuses the element, or the field inside a widget, and lets go again", () => {
    const [field, plain] = [new FocusRequester(), new FocusRequester()];
    mount(() => {
      TextField({ label: "Name", value: "", onValueChange: () => {}, modifier: Modifier.focusRequester(field) });
      Box({ modifier: Modifier.focusRequester(plain).id("plain") }, () => Text("x"));
    });
    expect(field.requestFocus()).toBe(true);
    expect(document.activeElement!.localName).toBe("input");
    expect(plain.freeFocus()).toBe(false);
    expect(field.freeFocus()).toBe(true);
    expect(document.activeElement).toBe(document.body);
    expect(plain.requestFocus()).toBe(true);
    expect(document.activeElement).toBe($("plain"));
  });

  it("works from an effect that is declared before the element, and does nothing once it is gone", () => {
    const requester = new FocusRequester();
    const shown = mutableStateOf(true);
    mount(() => {
      LaunchedEffect(true, () => void requester.requestFocus());
      if (shown.value) item("a", Modifier.focusRequester(requester));
    });
    expect(document.activeElement).toBe($("a"));
    shown.value = false;
    flushSync();
    expect(requester.requestFocus()).toBe(false);
  });
});

describe("focusProperties and focusGroup", () => {
  it("sends Tab and arrows elsewhere, and leaves arrows in text fields alone", () => {
    const [a, c] = [new FocusRequester(), new FocusRequester()];
    mount(() => {
      item("a", Modifier.focusRequester(a).then(focusProperties({ next: c, down: "cancel" })));
      item("b", focusProperties({ canFocus: false }));
      item("c", Modifier.focusRequester(c).then(focusProperties({ previous: a })));
      Element("input", { modifier: focusProperties({ left: a }).id("input") });
    });
    $("a").focus();
    expect(press($("a"), "Tab").defaultPrevented).toBe(true);
    expect(document.activeElement).toBe($("c"));
    press($("c"), "Tab", { shiftKey: true });
    expect(document.activeElement).toBe($("a"));
    expect(press($("a"), "ArrowDown").defaultPrevented).toBe(true);
    expect($("b").tabIndex).toBe(-1);
    expect(press($("input"), "ArrowLeft").defaultPrevented).toBe(false);
  });

  it("moves with arrows, skips disabled items, follows new ones, and restores tabindex", async () => {
    const [grouped, extra] = [mutableStateOf(true), mutableStateOf(false)];
    const el = mount(() => Box({ modifier: grouped.value ? focusGroup({ orientation: "horizontal", wrap: false }) : Modifier }, () => {
      item("a");
      Element("button", { modifier: Modifier.id("off"), attrs: { disabled: true } });
      item("b");
      Box({ modifier: focusGroup() }, () => item("inner"));
      if (extra.value) item("c");
    }));
    expect([$("a").tabIndex, $("b").tabIndex, $("inner").tabIndex]).toEqual([0, -1, 0]);
    $("a").focus();
    press($("a"), "ArrowRight");
    expect(document.activeElement).toBe($("b"));
    press($("b"), "ArrowRight");
    expect(document.activeElement).toBe($("b"));
    expect(press($("b"), "ArrowDown").defaultPrevented).toBe(false);
    extra.value = true;
    flushSync();
    await new Promise((r) => setTimeout(r));
    expect($("c").tabIndex).toBe(-1);
    press($("b"), "Home");
    expect(document.activeElement).toBe($("a"));
    grouped.value = false;
    flushSync();
    expect([$("a"), $("b"), $("c")].map((x) => x.hasAttribute("tabindex"))).toEqual([false, false, false]);
    expect(el.contains($("inner"))).toBe(true);
  });
});

describe("events next to each other", () => {
  it("onFocusChanged tells itself from its children, and only when it changes", () => {
    const seen: string[] = [];
    mount(() => Box({ modifier: Modifier.focusable().id("outer").then(onFocusChanged((s) => seen.push(`${s.isFocused} ${s.hasFocus}`))) }, () => {
      item("a");
      item("b");
    }));
    $("outer").focus();
    $("a").focus();
    $("b").focus();
    $("b").blur();
    expect(seen).toEqual(["true true", "false true", "false false"]);
  });

  it("clickable keeps Enter, onKeyEvent gets the rest, onPreviewKeyEvent comes first", () => {
    const [click, key, preview] = [vi.fn(), vi.fn((e: KeyboardEvent) => e.key === "x"), vi.fn((e: KeyboardEvent) => e.key === " ")];
    const outer = vi.fn();
    mount(() => Element("div", { on: { keydown: outer } }, () =>
      Box({ modifier: Modifier.clickable(click).then(onKeyEvent((e) => key(e))).then(onPreviewKeyEvent((e) => preview(e))).id("a") })));
    press($("a"), "Enter");
    expect([click.mock.calls.length, key.mock.calls.length]).toEqual([1, 0]);
    press($("a"), " ");
    expect(click).toHaveBeenCalledOnce();
    outer.mockClear();
    expect(press($("a"), "x").defaultPrevented).toBe(true);
    expect(outer).not.toHaveBeenCalled();
    press($("a"), "y");
    expect(outer).toHaveBeenCalledOnce();
  });

  it("combinedClickable replaces clickable, with keys for every action", () => {
    vi.useFakeTimers();
    try {
      const [plain, one, long, twice] = [vi.fn(), vi.fn(), vi.fn(), vi.fn()];
      const el = mount(() => Box({
        modifier: Modifier.clickable(plain).then(combinedClickable({ onClick: one, onLongClick: long, onDoubleClick: twice, onClickLabel: "Open", onLongClickLabel: "Hold to delete" })),
      }));
      expect([el.getAttribute("aria-description"), el.getAttribute("aria-keyshortcuts")]).toEqual(["Open. Hold to delete", "Shift+Enter"]);
      press(el, "Enter");
      vi.advanceTimersByTime(400);
      expect(one).toHaveBeenCalledOnce();
      press(el, "Enter");
      press(el, "Enter");
      vi.advanceTimersByTime(400);
      press(el, "Enter", { shiftKey: true });
      expect([plain, one, long, twice].map((f) => f.mock.calls.length)).toEqual([0, 1, 1, 1]);
    } finally {
      vi.useRealTimers();
    }
  });
});

it("an interaction source follows hover, focus, and press, and resets when the element goes", () => {
  const source = new MutableInteractionSource();
  const [shown, log] = [mutableStateOf(true), [] as string[]];
  source.subscribe((i) => log.push(`${i.kind} ${i.active}`));
  const el = mount(() => {
    if (shown.value) Box({ modifier: Modifier.clickable(() => {}, { interactionSource: source }) });
    Text(source.collectIsPressedAsState().value ? "pressed" : "released");
  });
  const fire = (target: EventTarget, type: string, init: PointerEventInit = {}) => target.dispatchEvent(new PointerEvent(type, { bubbles: true, ...init }));
  fire(el, "pointerenter", { pointerType: "touch" });
  expect(source.collectIsHoveredAsState().value).toBe(false);
  fire(el, "pointerenter", { pointerType: "mouse" });
  fire(el, "pointerdown");
  flushSync();
  expect(box.textContent).toBe("pressed");
  fire(window, "pointerup");
  el.focus();
  press(el, "Enter");
  shown.value = false;
  flushSync();
  flushSync();
  expect(box.textContent).toBe("released");
  expect(log).toEqual(["hover true", "press true", "press false", "focus true", "press true", "hover false", "focus false", "press false"]);
});
