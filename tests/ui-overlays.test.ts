import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  Box, Element, Modifier, SheetState, flushSync, mutableStateOf, rememberElementRef, renderComposable, renderToString, type Composition,
  type Content,
} from "../src/framework.ts";
import {
  AlertDialog, BottomSheetScaffold, Button, Dialog, Drawer, DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuGroup, DropdownMenuItem,
  DropdownMenuRadioItem, DropdownSubMenu, FullScreenDialog, ModalBottomSheet, Popup, RichTooltip, Text, Tooltip,
} from "../src/ui/index.ts";
import { observeRuns } from "../src/runtime/composer.ts";
import { addBackEntry } from "../src/basic/overlay/back-entry.ts";
import { lockPageScroll } from "../src/basic/overlay/page-scroll.ts";
import { positionPopup, type PositionInput } from "../src/basic/overlay/popup-position.ts";

/** happy-dom has no top layer and does not run animations, so both are recorded here. */
class FakeAnimation {
  onfinish: (() => void) | null = null;
  finished: Promise<unknown>;
  private resolve!: (v: unknown) => void;
  constructor(readonly target: globalThis.Element, readonly frames: Record<string, string>[]) {
    this.finished = new Promise((resolve) => { this.resolve = resolve; });
  }
  finish() { this.resolve(this); this.onfinish?.(); }
  cancel() {}
}
let animations: FakeAnimation[] = [];
const originalAnimate = globalThis.Element.prototype.animate;
const withTopLayer = () => {
  globalThis.Element.prototype.animate = function (this: globalThis.Element, frames: any) {
    const a = new FakeAnimation(this, frames);
    animations.push(a);
    return a as unknown as Animation;
  };
  HTMLElement.prototype.showPopover = function () { this.dataset.top = ""; };
  HTMLElement.prototype.hidePopover = function () { delete this.dataset.top; };
};
const finishAnimations = async () => {
  for (const a of animations.splice(0)) a.finish();
  for (let i = 0; i < 12; i++) await Promise.resolve();
  flushSync();
};

let box: HTMLElement;
let app: Composition | undefined;
beforeEach(() => {
  animations = [];
  document.body.innerHTML = "";
  box = document.createElement("div");
  document.body.append(box);
});
afterEach(() => {
  app?.dispose();
  app = undefined;
  globalThis.Element.prototype.animate = originalAnimate;
  delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
  delete (HTMLElement.prototype as Partial<HTMLElement>).hidePopover;
  observeRuns(null);
  vi.restoreAllMocks();
  vi.useRealTimers();
});
const show = (content: Content) => (app = renderComposable(box, content));
const $ = <E extends HTMLElement = HTMLElement>(sel: string) => box.querySelector<E>(sel)!;
const button = (text: string) => [...box.querySelectorAll("button")].find((b) => b.textContent!.trim() === text)!;
const press = (el: EventTarget, key: string, init: KeyboardEventInit = {}) => {
  const e = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(e);
  flushSync();
  return e;
};
const pointer = (el: EventTarget, type: string, init: PointerEventInit = {}) => {
  el.dispatchEvent(new PointerEvent(`pointer${type}`, { bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, pointerType: "mouse", button: 0, ...init }));
  flushSync();
};
const click = (el: EventTarget) => {
  el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
  flushSync();
};

describe("modal dialogs", () => {
  const open = mutableStateOf(false);
  beforeEach(() => { open.value = false; });
  const dismiss = () => { open.value = false; };
  const dialog = () => $<HTMLDialogElement>("dialog");

  it("stays open when something inside is chosen with the keyboard and goes away right then", () => {
    const [step, closed] = [mutableStateOf(1), vi.fn()];
    show(() => Dialog({ open: true, onDismissRequest: closed, label: "Steps" }, () => {
      if (step.value === 1) Button({ onClick: () => { step.value = 2; flushSync(); } }, () => Text("next"));
      else Text("second step");
    }));
    // Enter sends a click without a pointer before it.
    button("next").click();
    expect([closed.mock.calls.length, box.textContent]).toEqual([0, "second step"]);
  });

  it("closes on a click outside, but not when selecting text ends there", () => {
    show(() => Dialog({ open: open.value, onDismissRequest: dismiss, label: "Info" }, () => Text("content")));
    open.value = true;
    flushSync();
    const text = [...dialog().querySelectorAll("span")].at(-1)!;
    pointer(text, "down");
    click(dialog());
    expect(dialog().open).toBe(true);
    pointer(dialog(), "down");
    click(dialog());
    expect(dialog().open).toBe(false);
  });

  it("dismissOnClickOutside: false ignores the click, and a canceled file picker changes nothing", () => {
    const onDismissRequest = vi.fn();
    show(() => Dialog({ open: true, onDismissRequest, label: "Info", dismissOnClickOutside: false }, () => Element("input", { attrs: { type: "file" } })));
    click(dialog());
    $("input").dispatchEvent(new Event("cancel", { bubbles: true }));
    expect(onDismissRequest).not.toHaveBeenCalled();
  });

  it("opens again when the browser closes it and the app does not agree", () => {
    const onDismissRequest = vi.fn();
    show(() => Dialog({ open: true, onDismissRequest, label: "Info" }, () => Text("x")));
    dialog().close();
    expect([onDismissRequest.mock.calls.length, dialog().open]).toEqual([1, true]);
  });

  it("frees the page at once, and shows the old content until it has faded out", async () => {
    withTopLayer();
    const name = mutableStateOf<string | null>("Ann");
    show(() => {
      const shown = name.value;
      Dialog({ open: shown !== null, onDismissRequest: () => {}, label: `About ${shown}` }, () => { if (shown) Text(shown); });
    });
    name.value = null;
    flushSync();
    expect([dialog().open, dialog().inert, dialog().dataset.top, dialog().textContent]).toEqual([false, true, "", "Ann"]);
    expect(dialog().getAttribute("aria-label")).toBe("About Ann");
    await finishAnimations();
    expect([dialog().textContent, dialog().inert, dialog().hasAttribute("popover")]).toEqual(["", false, false]);
  });

  it("can be opened again while it is leaving", async () => {
    withTopLayer();
    open.value = true;
    show(() => Dialog({ open: open.value, onDismissRequest: dismiss, label: "Info" }, () => Text("content")));
    dismiss();
    flushSync();
    open.value = true;
    flushSync();
    await finishAnimations();
    expect([dialog().open, dialog().inert, dialog().hasAttribute("popover"), dialog().textContent]).toEqual([true, false, false, "content"]);
  });

  it("focuses what asks for it", () => {
    show(() => Dialog({ open: true, onDismissRequest: dismiss, label: "Info" }, () => {
      Button({}, () => Text("first"));
      Element("input", { attrs: { autofocus: true } });
    }));
    expect(document.activeElement).toBe($("input"));
  });

  it("composes nothing extra while closed", () => {
    const runs: string[] = [];
    const tick = mutableStateOf(0);
    const App = () => {
      const label = `n${tick.value}`;
      DropdownMenu({ expanded: false, onDismissRequest: dismiss, label }, () => Text("a"));
      Popup({ expanded: false, onDismissRequest: dismiss, label }, () => Text("a"));
      ModalBottomSheet({ open: false, onDismissRequest: dismiss, label }, () => Text("a"));
    };
    show(App);
    observeRuns((fn) => runs.push(fn.name));
    tick.value++;
    flushSync();
    expect(runs.sort()).toEqual(["App", "BasicDialog", "DisposableEffect", "DropdownMenu", "ModalBottomSheet", "ModalSurface", "Popup"]);
  });

  it("AlertDialog starts on the safe choice, and waits while the action runs", () => {
    const [confirm, cancel] = [vi.fn(), vi.fn()];
    const pending = mutableStateOf(false);
    show(() => AlertDialog({
      open: true, title: "Delete this post?", text: "This cannot be undone.", confirmLabel: "Delete", dismissLabel: "Cancel", destructive: true,
      onConfirm: confirm, onDismissRequest: cancel, pending: pending.value,
    }));
    expect(dialog().getAttribute("role")).toBe("alertdialog");
    expect(document.getElementById(dialog().getAttribute("aria-labelledby")!)!.textContent).toBe("Delete this post?");
    expect(document.getElementById(dialog().getAttribute("aria-describedby")!)!.textContent).toBe("This cannot be undone.");
    expect(document.activeElement).toBe(button("Cancel"));
    pending.value = true;
    flushSync();
    button("Delete").click();
    button("Cancel").click();
    click(dialog());
    dialog().dispatchEvent(new Event("cancel", { cancelable: true }));
    expect([confirm.mock.calls.length, cancel.mock.calls.length]).toEqual([0, 0]);
    expect([button("Delete").getAttribute("aria-busy"), button("Delete").disabled]).toEqual(["true", false]);
    pending.value = false;
    flushSync();
    button("Delete").click();
    expect(confirm).toHaveBeenCalledOnce();
  });

  it("FullScreenDialog passes keys on, and can be an ordinary dialog on wide screens", () => {
    const onKeyEvent = vi.fn((e: KeyboardEvent) => e.key === "ArrowRight");
    show(() => FullScreenDialog({ open: true, onDismissRequest: dismiss, label: "Photo", onKeyEvent }, () => Text("photo")));
    expect([press(dialog(), "ArrowRight").defaultPrevented, press(dialog(), "a").defaultPrevented]).toEqual([true, false]);
    const { css } = renderToString(() => FullScreenDialog({ open: true, onlyOnPhones: true, onDismissRequest: dismiss, label: "Form" }, () => Text("x")));
    expect(css).toMatch(/min-width:40rem\)\{[^}]*width:min\(560px/);
  });

  it("exports closed dialogs as empty elements", () => {
    const { html } = renderToString(() => Drawer({ open: false, onDismissRequest: dismiss, label: "Menu" }, () => Text("content")));
    expect(html).toMatch(/^<dialog [^>]*><\/dialog>$/);
  });
});

describe("page behind an overlay", () => {
  it("stays in place until the last one lets go, and keeps the room of its scrollbar", () => {
    const root = document.documentElement;
    vi.spyOn(root, "clientWidth", "get").mockReturnValue(window.innerWidth - 15);
    const [a, b] = [lockPageScroll(), lockPageScroll()];
    expect([root.style.overflow, root.style.scrollbarGutter ?? "stable"]).toEqual(["hidden", "stable"]);
    a();
    a();
    expect(root.style.overflow).toBe("hidden");
    b();
    expect(root.style.overflow).toBe("");
  });

  it("the back button closes the overlay, and closing it another way takes the entry out again", async () => {
    vi.useFakeTimers();
    const back = vi.spyOn(history, "back").mockImplementation(() => {});
    history.replaceState({ entry: { id: "a", position: 0 } }, "");
    const before = history.state;
    const closed = vi.fn();
    const release = addBackEntry(closed);
    expect(history.state).toMatchObject({ entry: before.entry, overlays: [expect.any(String)] });
    history.replaceState(before, "");
    window.dispatchEvent(new PopStateEvent("popstate"));
    release();
    vi.runAllTimers();
    expect([closed.mock.calls.length, back.mock.calls.length]).toEqual([1, 0]);

    addBackEntry(closed)();
    vi.runAllTimers();
    expect([closed.mock.calls.length, back.mock.calls.length]).toEqual([1, 1]);

    // Going to another page closes the overlay too, and there the entry is not on top anymore.
    const leave = addBackEntry(closed);
    leave();
    history.pushState({}, "", "/elsewhere");
    vi.runAllTimers();
    expect(back).toHaveBeenCalledTimes(1);
  });

  it("the back button first closes a question that the back button itself opened", () => {
    vi.useFakeTimers();
    history.replaceState({}, "");
    const entries: unknown[] = [history.state];
    const push = history.pushState.bind(history);
    vi.spyOn(history, "pushState").mockImplementation((state, title) => {
      entries.push(state);
      push(state, title);
    });
    const goBack = () => {
      entries.pop();
      history.replaceState(entries.at(-1), "");
      window.dispatchEvent(new PopStateEvent("popstate"));
      flushSync();
      vi.runAllTimers();
    };
    vi.spyOn(history, "back").mockImplementation(goBack);
    const [form, question] = [mutableStateOf(true), mutableStateOf(false)];
    show(() => {
      Dialog({ open: form.value, onDismissRequest: () => { question.value = true; }, label: "Form", closeOnBack: true }, () => Text("form"));
      AlertDialog({
        open: question.value, onDismissRequest: () => { question.value = false; }, title: "Discard?", confirmLabel: "Discard", closeOnBack: true,
        onConfirm: () => { question.value = false; form.value = false; },
      });
    });
    expect(entries).toHaveLength(2);
    goBack();
    expect([form.value, question.value, entries.length]).toEqual([true, true, 3]);
    goBack();
    expect([form.value, question.value, entries.length]).toEqual([true, false, 2]);
    goBack();
    button("Discard").click();
    flushSync();
    vi.runAllTimers();
    expect([form.value, question.value, entries.length]).toEqual([false, false, 1]);
  });
});

describe("position of popups", () => {
  const view = { left: 0, top: 0, width: 360, height: 640 };
  const at = (p: Partial<PositionInput>) => positionPopup({
    anchor: { left: 100, top: 100, width: 40, height: 40 }, popup: { width: 180, height: 200 }, view, side: "bottom", align: "start", gap: 6, rtl: false, ...p,
  });
  it("uses the wanted side, lines up, and flips when there is no room", () => {
    expect(at({})).toMatchObject({ side: "bottom", shift: 0 });
    expect(at({ align: "center", popup: { width: 60, height: 20 } }).shift).toBe(-10);
    expect(at({ anchor: { left: 100, top: 560, width: 40, height: 40 } }).side).toBe("top");
  });
  it("moves along the anchor to stay on the screen", () => {
    expect(at({ anchor: { left: 310, top: 100, width: 40, height: 40 } }).shift).toBe(360 - 8 - 180 - 310);
    expect(at({ align: "end", anchor: { left: 10, top: 100, width: 40, height: 40 } }).shift).toBe(-2);
  });
  it("limits the height on the side with the most room", () => {
    expect(at({ popup: { width: 100, height: 2000 }, anchor: { left: 0, top: 400, width: 10, height: 40 } })).toMatchObject({ side: "top", maxHeight: 386 });
  });
  it("goes below instead of beside on phones, and follows the reading direction", () => {
    expect(at({ side: "end" }).side).toBe("right");
    expect(at({ side: "end", popup: { width: 300, height: 100 } }).side).toBe("bottom");
    expect(at({ side: "end", rtl: true, view: { ...view, width: 1000 }, anchor: { left: 500, top: 100, width: 40, height: 40 } }).side).toBe("left");
    expect(at({ rtl: true, anchor: { left: 300, top: 100, width: 40, height: 40 } }).shift).toBe(-140);
  });
});

describe("menus", () => {
  const open = mutableStateOf(false);
  beforeEach(() => { open.value = false; });
  const close = () => { open.value = false; };
  const Menu = (content: Content) => Box({}, () => {
    Button({ onClick: () => { open.value = !open.value; }, modifier: Modifier.attr("aria-haspopup", "menu") }, () => Text("Actions"));
    DropdownMenu({ expanded: open.value, onDismissRequest: close, label: "Actions" }, content);
  });
  const openMenu = () => { open.value = true; flushSync(); };
  const focused = () => document.activeElement!.textContent!.trim();

  it("finds items by typing, and skips unavailable ones", () => {
    show(() => Menu(() => { for (const t of ["Copy", "Cut", "Paste", "Share"]) DropdownMenuItem({ onClick: close, enabled: t !== "Paste" }, () => Text(t)); }));
    openMenu();
    expect(focused()).toBe("Copy");
    press(document.activeElement!, "c");
    expect(focused()).toBe("Cut");
    press(document.activeElement!, "s");
    // "cs" matches nothing yet, so a new search starts after a pause.
    expect(focused()).toBe("Cut");
    press(document.activeElement!, "ArrowDown");
    expect(focused()).toBe("Share");
  });

  it("returns the focus to its button, and fades out without blocking anything", async () => {
    withTopLayer();
    show(() => Menu(() => DropdownMenuItem({ onClick: close }, () => Text("Copy"))));
    openMenu();
    expect($("[role=menu]").dataset.top).toBe("");
    button("Copy").click();
    flushSync();
    expect(document.activeElement).toBe(button("Actions"));
    expect($("[role=menu]").inert).toBe(true);
    await finishAnimations();
    expect($("[role=menu]")).toBeNull();
  });

  it("submenus open and close with the arrow keys, one level at a time", () => {
    show(() => Menu(() => {
      DropdownMenuItem({ onClick: close }, () => Text("Copy"));
      DropdownSubMenu({ label: "Share" }, () => {
        DropdownMenuItem({ onClick: close }, () => Text("By email"));
        DropdownMenuItem({ onClick: close }, () => Text("By link"));
      });
    }));
    openMenu();
    press(document.activeElement!, "End");
    expect([focused(), document.activeElement!.getAttribute("aria-expanded")]).toEqual(["Share", "false"]);
    press(document.activeElement!, "ArrowRight");
    expect(focused()).toBe("By email");
    press(document.activeElement!, "ArrowDown");
    expect(focused()).toBe("By link");
    press(document.activeElement!, "ArrowLeft");
    expect([focused(), box.querySelectorAll("[role=menu]").length]).toEqual(["Share", 1]);
    press(document.activeElement!, "ArrowRight");
    press(document.activeElement!, "Escape");
    expect([focused(), open.value]).toEqual(["Share", true]);
    press(document.activeElement!, "Escape");
    expect(open.value).toBe(false);
  });

  it("submenus open under the mouse without taking the focus", () => {
    vi.useFakeTimers();
    show(() => Menu(() => DropdownSubMenu({ label: "Share" }, () => DropdownMenuItem({ onClick: close }, () => Text("By email")))));
    openMenu();
    const item = document.activeElement!.parentElement!;
    item.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
    vi.advanceTimersByTime(150);
    flushSync();
    expect([focused(), box.querySelectorAll("[role=menu]").length]).toEqual(["Share", 2]);
    item.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" }));
    vi.advanceTimersByTime(400);
    flushSync();
    expect(box.querySelectorAll("[role=menu]").length).toBe(1);
  });

  it("items can be checked, or one of several", () => {
    const toggle = vi.fn();
    show(() => Menu(() => {
      DropdownMenuCheckboxItem({ checked: true, onCheckedChange: toggle, shortcut: "Ctrl+B" }, () => Text("Bold"));
      DropdownMenuGroup({ label: "Size" }, () => {
        DropdownMenuRadioItem({ selected: false, onClick: close }, () => Text("Small"));
        DropdownMenuRadioItem({ selected: true, onClick: close }, () => Text("Large"));
      });
    }));
    openMenu();
    $("[role=menuitemcheckbox]").click();
    expect(toggle).toHaveBeenCalledWith(false);
    expect([...box.querySelectorAll("[role=menuitemradio]")].map((i) => i.getAttribute("aria-checked"))).toEqual(["false", "true"]);
    expect(document.getElementById($("[role=group]").getAttribute("aria-labelledby")!)!.textContent).toBe("Size");
  });

  it("Escape in a menu does not reach the dialog around it", () => {
    show(() => Dialog({ open: true, onDismissRequest: () => {}, label: "Info" }, () => Menu(() => DropdownMenuItem({ onClick: close }, () => Text("Copy")))));
    openMenu();
    expect(press(document.activeElement!, "Escape").defaultPrevented).toBe(true);
    expect(open.value).toBe(false);
    expect(press(document.activeElement!, "Escape").defaultPrevented).toBe(false);
  });

  it("Popup takes the focus and gives it back; one that only informs does not", () => {
    show(() => {
      const anchor = rememberElementRef();
      Button({ modifier: Modifier.ref(anchor) }, () => Text("Open"));
      Popup({ expanded: open.value, onDismissRequest: close, label: "Filter", anchor }, () => Element("input"));
    });
    button("Open").focus();
    openMenu();
    expect([document.activeElement, $("[role=dialog]").getAttribute("aria-label")]).toEqual([$("input"), "Filter"]);
    pointer(document.body, "down");
    expect([open.value, document.activeElement]).toEqual([false, button("Open")]);
  });
  it("Popup gives the focus back when the browser has moved it to something with autofocus", () => {
    // Browsers do this while the popover is being shown.
    HTMLElement.prototype.showPopover = function () { this.querySelector<HTMLElement>("[autofocus]")?.focus(); };
    const open = mutableStateOf(false);
    const close = () => { open.value = false; };
    show(() => Box(() => {
      Button({ onClick: () => { open.value = true; } }, () => Text("Open"));
      Popup({ expanded: open.value, onDismissRequest: close, label: "Filter" }, () => Element("input", { attrs: { autofocus: true } }));
    }));
    button("Open").focus();
    click(button("Open"));
    expect(document.activeElement).toBe($("input"));
    press($("input"), "Escape");
    expect(document.activeElement).toBe(button("Open"));
  });

  it("Popup gives the focus to its button in browsers that do not focus a button on click", () => {
    show(() => Box(() => {
      Button({ modifier: Modifier.attr("aria-haspopup", "dialog") }, () => Text("Open"));
      Popup({ expanded: open.value, onDismissRequest: close, label: "Filter" }, () => Element("input"));
    }));
    openMenu();
    expect(document.activeElement).toBe($("input"));
    close();
    flushSync();
    expect(document.activeElement).toBe(button("Open"));
  });
});

describe("tooltips", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.advanceTimersByTime(10_000);
  });
  const tip = () => box.querySelector<HTMLElement>("[role=tooltip]");
  const wait = (ms: number) => {
    vi.advanceTimersByTime(ms);
    flushSync();
  };

  it("shows after a moment, stays while the mouse is on it, and describes the element", () => {
    show(() => Tooltip({ text: "Saves a copy" }, () => Button({}, () => Text("Save"))));
    pointer(button("Save"), "over");
    wait(300);
    expect(tip()).toBeNull();
    wait(300);
    expect(tip()!.textContent).toBe("Saves a copy");
    expect(button("Save").getAttribute("aria-describedby")).toBe(tip()!.id);
    pointer(button("Save"), "out", { relatedTarget: document.body });
    wait(100);
    pointer(tip()!, "over", { relatedTarget: document.body });
    wait(1000);
    expect(tip()).not.toBeNull();
    pointer(tip()!, "out", { relatedTarget: document.body });
    wait(200);
    expect(tip()).toBeNull();
    expect(button("Save").hasAttribute("aria-describedby")).toBe(false);
  });

  it("Escape and a click hide it", () => {
    show(() => Tooltip({ text: "Saves a copy", openDelayMillis: 0 }, () => Button({}, () => Text("Save"))));
    pointer(button("Save"), "over");
    wait(1);
    expect(press(document.body, "Escape").defaultPrevented).toBe(true);
    expect(tip()).toBeNull();
    pointer(button("Save"), "over");
    wait(1);
    pointer(button("Save"), "down");
    expect(tip()).toBeNull();
  });

  it("a long press shows it and does not press the button", () => {
    const save = vi.fn();
    show(() => Tooltip({ text: "Saves a copy" }, () => Button({ onClick: save }, () => Text("Save"))));
    pointer(button("Save"), "down", { pointerType: "touch" });
    wait(600);
    expect(tip()).not.toBeNull();
    pointer(button("Save"), "up", { pointerType: "touch" });
    button("Save").click();
    expect(save).not.toHaveBeenCalled();
    wait(1600);
    expect(tip()).toBeNull();
  });

  it("does not repeat the name of the element, and a rich one can have an action", () => {
    show(() => RichTooltip({ title: "Backups", text: "Kept for 30 days.", action: () => Button({}, () => Text("Learn more")), openDelayMillis: 0 }, () =>
      Button({ modifier: Modifier.semantics("Kept for 30 days.") }, () => Text("?"))));
    pointer(button("?"), "over");
    wait(1);
    expect(button("?").hasAttribute("aria-describedby")).toBe(false);
    expect($("[role=dialog]").getAttribute("aria-label")).toBe("Backups");
    pointer(button("Learn more"), "down");
    expect($("[role=dialog]")).not.toBeNull();
  });
});

describe("bottom sheets", () => {
  /** Every element is as high as this. */
  const heights = (px: number) => vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(px);
  beforeEach(() => { vi.spyOn(window, "matchMedia").mockImplementation((q) => ({ matches: q.includes("reduce"), addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList); });

  it("opens to half the screen, expands from its handle, and closes when dragged down", async () => {
    heights(window.innerHeight);
    const [open, state] = [mutableStateOf(true), new SheetState()];
    show(() => ModalBottomSheet({ open: open.value, onDismissRequest: () => { open.value = false; }, label: "Comments", dragHandleLabel: "Resize", state }, () => Text("content")));
    expect([state.currentValue, state.offset]).toEqual(["partial", window.innerHeight / 2]);
    const handle = $("button");
    expect(handle.getAttribute("aria-expanded")).toBe("false");
    click(handle);
    expect([state.currentValue, state.offset, handle.getAttribute("aria-expanded")]).toEqual(["expanded", 0, "true"]);
    press(handle, "ArrowDown");
    expect(state.currentValue).toBe("partial");
    pointer(handle, "down", { clientY: 0 });
    pointer(window, "move", { clientY: 10 });
    pointer(window, "move", { clientY: window.innerHeight });
    pointer(window, "up", { clientY: window.innerHeight });
    flushSync();
    expect([open.value, $<HTMLDialogElement>("dialog").open]).toEqual([false, false]);
  });

  it("comes back when the app keeps it open", async () => {
    heights(window.innerHeight);
    const state = new SheetState();
    show(() => ModalBottomSheet({ open: true, onDismissRequest: () => {}, label: "Comments", state }, () => Text("content")));
    void state.hide();
    flushSync();
    for (let i = 0; i < 4; i++) await Promise.resolve();
    expect(state.currentValue).toBe("partial");
  });

  it("a short sheet has only one height", () => {
    heights(200);
    const state = new SheetState();
    show(() => ModalBottomSheet({ open: true, onDismissRequest: () => {}, label: "Share", state }, () => Text("content")));
    expect([state.currentValue, state.offset]).toEqual(["expanded", 0]);
  });

  it("the scaffold sheet is in place before scripts run, and never leaves", () => {
    const App = () => BottomSheetScaffold({ sheetLabel: "Results", dragHandleLabel: "Show more", sheetPeekHeight: 80, sheetContent: () => Text("results"), state }, () => Text("map"));
    const state = new SheetState();
    expect(renderToString(App).html).toContain("translate(0px,calc(100% - 80px))");
    heights(500);
    show(App);
    expect([state.currentValue, state.offset]).toEqual(["partial", 420]);
    void state.expand();
    expect(state.offset).toBe(0);
    void state.hide();
    expect(state.offset).toBe(420);
  });
});
