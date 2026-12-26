import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Box, Element, Modifier, flushSync, mutableStateOf, renderComposable, type Composition, type Content, type ElementRef } from "../src/framework.ts";

/** What overlays do with the keyboard, the focus, and the pointer. Each group takes a component, with or without a look. */

let box: HTMLElement;
let app: Composition | undefined;
export const useScreen = () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    box = document.createElement("div");
    document.body.append(box);
  });
  afterEach(() => {
    app?.dispose();
    app = undefined;
    vi.useRealTimers();
    vi.restoreAllMocks();
    delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
    delete (HTMLElement.prototype as Partial<HTMLElement>).hidePopover;
  });
};
export const show = (content: Content) => (app = renderComposable(box, content));
export const $ = <E extends HTMLElement = HTMLElement>(sel: string) => box.querySelector<E>(sel)!;
export const all = (sel: string) => [...box.querySelectorAll<HTMLElement>(sel)];
export const button = (text: string) => all("button").find((b) => b.textContent!.trim() === text)!;
export const focused = () => document.activeElement?.textContent?.trim();
export const press = (el: EventTarget, key: string, init: KeyboardEventInit = {}) => {
  const e = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(e);
  flushSync();
  return e;
};
export const pointer = (el: EventTarget, type: string, init: PointerEventInit = {}) => {
  el.dispatchEvent(new PointerEvent(`pointer${type}`, { bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, pointerType: "mouse", button: 0, ...init }));
  flushSync();
};
export const click = (el: EventTarget) => {
  pointer(el, "down");
  pointer(el, "up");
  el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
  flushSync();
};
export const wait = (ms: number) => {
  vi.advanceTimersByTime(ms);
  flushSync();
};
export const Trigger = (text: string, onClick: () => void, attrs: Record<string, string> = {}) =>
  Element("button", { modifier: Modifier.attrs(attrs), text, on: { click: onClick } });

type DialogLike = (p: { open: boolean; onDismissRequest: () => void; label: string; dismissOnClickOutside?: boolean; closeOnBack?: boolean }, content: Content) => void;

export const dialogBehavior = (name: string, Dialog: DialogLike) => describe(`${name} as a dialog`, () => {
  useScreen();
  const setup = (more: { dismissOnClickOutside?: boolean; closeOnBack?: boolean } = {}, content: Content = () => Element("input")) => {
    const open = mutableStateOf(false);
    show(() => {
      Trigger("Open", () => { open.value = true; });
      Dialog({ open: open.value, onDismissRequest: () => { open.value = false; }, label: "Info", ...more }, content);
    });
    const openIt = () => { button("Open").focus(); open.value = true; flushSync(); };
    return { open, openIt };
  };
  const dialog = () => $<HTMLDialogElement>("dialog");

  it("has a name, blocks the page, and lets it go again", () => {
    const { open, openIt } = setup();
    openIt();
    expect([dialog().open, dialog().getAttribute("aria-label"), document.documentElement.style.overflow]).toEqual([true, "Info", "hidden"]);
    open.value = false;
    flushSync();
    expect([dialog().open, dialog().children.length, document.documentElement.style.overflow]).toEqual([false, 0, ""]);
  });

  it("closes when the browser asks for it, as with Escape", () => {
    const { open, openIt } = setup();
    openIt();
    dialog().dispatchEvent(new Event("cancel", { cancelable: true }));
    flushSync();
    expect(open.value).toBe(false);
  });

  it("closes on a press outside, unless told not to, and never on one inside", () => {
    const { open, openIt } = setup();
    openIt();
    click($("input"));
    expect(open.value).toBe(true);
    click(dialog());
    expect(open.value).toBe(false);
    app!.dispose();
    const other = setup({ dismissOnClickOutside: false });
    other.openIt();
    click(dialog());
    expect(other.open.value).toBe(true);
  });

  it("a press that closes a popup on top of it leaves the dialog open", () => {
    const menu = mutableStateOf(false);
    const { open, openIt } = setup({}, () => PopupInside(menu.value, () => { menu.value = false; }));
    openIt();
    menu.value = true;
    flushSync();
    click(dialog());
    expect([menu.value, open.value]).toEqual([false, true]);
    click(dialog());
    expect(open.value).toBe(false);
  });

  it("the focus goes to what asks for it, and out of a menu that opened it to the button of that menu", () => {
    const open = mutableStateOf(false);
    show(() => {
      Box(() => {
        Trigger("Actions", () => {}, { "aria-haspopup": "menu" });
        Element("div", { attrs: { role: "menu" } }, () => Element("button", { text: "Rename", attrs: { role: "menuitem" } }));
      });
      Dialog({ open: open.value, onDismissRequest: () => {}, label: "Info" }, () => {
        Element("button", { text: "first" });
        Element("input", { attrs: { autofocus: true } });
      });
    });
    button("Rename").focus();
    const before: (string | undefined)[] = [];
    vi.spyOn(HTMLDialogElement.prototype, "showModal").mockImplementation(function (this: HTMLDialogElement) {
      before.push(focused());
      this.setAttribute("open", "");
    });
    open.value = true;
    flushSync();
    expect([before, document.activeElement]).toEqual([["Actions"], $("input")]);
  });

  it("the back button closes it", () => {
    vi.useFakeTimers();
    history.replaceState({}, "");
    const { open, openIt } = setup({ closeOnBack: true });
    openIt();
    expect(history.state.overlays).toHaveLength(1);
    history.replaceState({}, "");
    window.dispatchEvent(new PopStateEvent("popstate"));
    flushSync();
    expect(open.value).toBe(false);
  });
});
/** Set by the tests, so this file does not choose one of the popups. */
let PopupInside: (expanded: boolean, close: () => void) => void = () => {};
export const usePopupInside = (popup: typeof PopupInside) => { PopupInside = popup; };

type PopupLike = (p: { expanded: boolean; onDismissRequest: () => void; label: string; focus?: "dialog" | "none"; anchor?: ElementRef }, content: Content) => void;

export const popupBehavior = (name: string, Popup: PopupLike) => describe(`${name} as a popup`, () => {
  useScreen();
  const setup = (focus?: "dialog" | "none") => {
    const open = mutableStateOf(false);
    show(() => {
      Box(() => {
        Trigger("Open", () => { open.value = !open.value; }, { "aria-haspopup": "dialog" });
        Popup({ expanded: open.value, onDismissRequest: () => { open.value = false; }, label: "Filter", focus }, () => {
          Element("input");
          Element("button", { text: "Apply" });
        });
      });
      Element("button", { text: "Elsewhere" });
    });
    const openIt = () => { button("Open").focus(); click(button("Open")); };
    return { open, openIt };
  };

  it("takes the focus, and gives it back on Escape", () => {
    const { open, openIt } = setup();
    openIt();
    expect([document.activeElement, $("[role=dialog]").getAttribute("aria-label")]).toEqual([$("input"), "Filter"]);
    expect(press($("input"), "Escape").defaultPrevented).toBe(true);
    expect([open.value, focused()]).toEqual([false, "Open"]);
    expect($("input")).toBeNull();
  });

  it("gives the focus to the stop for Tab in a list, and not to its first option", () => {
    const open = mutableStateOf(false);
    show(() => Box(() => {
      Trigger("Open", () => { open.value = true; }, { "aria-haspopup": "dialog" });
      Popup({ expanded: open.value, onDismissRequest: () => { open.value = false; }, label: "Hours" }, () => {
        for (const hour of [1, 2, 3]) Element("button", { text: String(hour), attrs: { tabindex: hour === 2 ? 0 : -1 } });
      });
    }));
    click(button("Open"));
    expect(focused()).toBe("2");
  });

  it("leaves the focus where it is when it only informs", () => {
    const { openIt } = setup("none");
    openIt();
    expect([focused(), $("[role=group]").getAttribute("aria-label")]).toEqual(["Open", "Filter"]);
  });

  it("closes on a press elsewhere, and its button opens and closes it", () => {
    const { open, openIt } = setup();
    openIt();
    click($("input"));
    expect(open.value).toBe(true);
    click(button("Open"));
    expect(open.value).toBe(false);
    openIt();
    click(button("Elsewhere"));
    expect(open.value).toBe(false);
  });

  it("closes when Tab leaves it", () => {
    const { open, openIt } = setup();
    openIt();
    button("Apply").focus();
    expect(open.value).toBe(true);
    button("Elsewhere").focus();
    flushSync();
    expect(open.value).toBe(false);
  });
});

export interface MenuParts {
  Menu: (p: { expanded: boolean; onDismissRequest: () => void; label: string }, content: Content) => void;
  Item: (p: { onClick: () => void; enabled?: boolean }, content: Content) => void;
  CheckboxItem: (p: { checked: boolean; onCheckedChange: (checked: boolean) => void }, content: Content) => void;
  RadioItem: (p: { selected: boolean; onClick: () => void }, content: Content) => void;
  Group: (p: { label: string }, content: Content) => void;
  SubMenu: (p: { label: string }, content: Content) => void;
}

export const menuBehavior = (name: string, { Menu, Item, CheckboxItem, RadioItem, Group, SubMenu }: MenuParts) => describe(`${name} as a menu`, () => {
  useScreen();
  const open = mutableStateOf(false);
  const close = () => { open.value = false; };
  const setup = (content: Content) => {
    open.value = false;
    show(() => Box(() => {
      Trigger("Actions", () => { open.value = !open.value; }, { "aria-haspopup": "menu" });
      Menu({ expanded: open.value, onDismissRequest: close, label: "Actions" }, content);
    }));
    open.value = true;
    flushSync();
  };
  const text = (t: string) => () => Element("span", { text: t });
  const items = (...texts: string[]) => () => { for (const t of texts) Item({ onClick: close, enabled: t !== "Paste" }, text(t)); };
  const key = (k: string) => press(document.activeElement!, k);

  it("goes up and down, to the ends, and past what is not available", () => {
    setup(items("Copy", "Paste", "Cut"));
    const seen = ["ArrowDown", "ArrowDown", "ArrowUp", "Home", "End"].map((k) => [key(k).defaultPrevented, focused()]);
    expect(seen).toEqual([[true, "Cut"], [true, "Copy"], [true, "Cut"], [true, "Copy"], [true, "Cut"]]);
    expect([$("[role=menu]").getAttribute("aria-label"), all("[role=menuitem]").map((i) => i.tabIndex)]).toEqual(["Actions", [-1, -1, -1]]);
  });

  it("finds items by their first letters", () => {
    setup(items("Copy", "Cut", "Share"));
    key("c");
    expect(focused()).toBe("Cut");
    key("s");
    expect(focused()).toBe("Cut");
  });

  it("gives the focus back to its button on Escape, Tab, and a choice", () => {
    for (const leave of [() => key("Escape"), () => key("Tab"), () => { (document.activeElement as HTMLElement).click(); flushSync(); }]) {
      setup(items("Copy"));
      expect(focused()).toBe("Copy");
      leave();
      expect([open.value, focused(), $("[role=menu]")]).toEqual([false, "Actions", null]);
      app!.dispose();
    }
  });

  it("says what is checked", () => {
    const toggle = vi.fn();
    setup(() => {
      CheckboxItem({ checked: true, onCheckedChange: toggle }, text("Bold"));
      Group({ label: "Size" }, () => {
        RadioItem({ selected: false, onClick: close }, text("Small"));
        RadioItem({ selected: true, onClick: close }, text("Large"));
      });
    });
    $("[role=menuitemcheckbox]").click();
    expect(toggle).toHaveBeenCalledWith(false);
    expect(all("[aria-checked]").map((i) => [i.getAttribute("role"), i.getAttribute("aria-checked")])).toEqual([
      ["menuitemcheckbox", "true"], ["menuitemradio", "false"], ["menuitemradio", "true"],
    ]);
    const group = $("[role=group]");
    expect(group.getAttribute("aria-label") ?? document.getElementById(group.getAttribute("aria-labelledby")!)!.textContent).toBe("Size");
  });

  it("opens a menu beside an item and closes it, one level at a time", () => {
    setup(() => {
      items("Copy")();
      SubMenu({ label: "Share" }, items("By email", "By link"));
    });
    key("End");
    expect([focused(), document.activeElement!.getAttribute("aria-expanded"), document.activeElement!.getAttribute("aria-haspopup")]).toEqual(["Share", "false", "menu"]);
    key("ArrowRight");
    expect([focused(), all("[role=menu]")[1].getAttribute("aria-label")]).toEqual(["By email", "Share"]);
    key("ArrowDown");
    key("ArrowLeft");
    expect([focused(), all("[role=menu]").length]).toEqual(["Share", 1]);
    key("ArrowRight");
    key("Escape");
    expect([focused(), open.value]).toEqual(["Share", true]);
    key("Escape");
    expect([focused(), open.value]).toEqual(["Actions", false]);
  });

  /** happy-dom has no layout, so the places are made up: items below each other, and the submenu to their right. */
  it("keeps a submenu open while the mouse goes there across other items", () => {
    vi.useFakeTimers();
    setup(() => {
      SubMenu({ label: "Share" }, items("By email"));
      SubMenu({ label: "Move" }, items("To archive"));
    });
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      return this.parentElement?.getAttribute("role") === "none" && this.getAttribute("role") === "menu" ? new DOMRect(100, 0, 100, 200) : new DOMRect(0, 0, 0, 0);
    });
    const [share, move] = all("[role=none]");
    const labels = () => all("[role=menu]").slice(1).map((m) => m.getAttribute("aria-label"));
    const at = (el: Element, type: string, x: number, y: number) =>
      el.dispatchEvent(new PointerEvent(type, { pointerType: "mouse", clientX: x, clientY: y, bubbles: type === "pointermove" }));
    at(share, "pointerenter", 50, 20);
    wait(150);
    expect([labels(), focused()]).toEqual([["Share"], "Share"]);
    at(share, "pointerleave", 60, 40);
    at(move, "pointerenter", 64, 44);
    for (let x = 64; x < 96; x += 8) {
      at(move, "pointermove", x, 44 + (x - 64));
      wait(200);
    }
    expect(labels()).toEqual(["Share"]);
    // Down instead of toward the submenu: the mouse wants this item after all.
    at(move, "pointermove", 20, 60);
    wait(200);
    expect(labels()).toEqual(["Move"]);
  });

  it("a submenu waits for a mouse that rests on the way to another one", () => {
    vi.useFakeTimers();
    setup(() => {
      SubMenu({ label: "Share" }, items("By email"));
      SubMenu({ label: "Move" }, items("To archive"));
    });
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(100, 0, 100, 200));
    const [share, move] = all("[role=none]");
    const enter = (el: Element, type: string, x: number, y: number) => el.dispatchEvent(new PointerEvent(type, { pointerType: "mouse", clientX: x, clientY: y }));
    enter(share, "pointerenter", 50, 20);
    wait(150);
    enter(share, "pointerleave", 60, 40);
    enter(move, "pointerenter", 64, 44);
    wait(400);
    expect(all("[role=menu]").slice(1).map((m) => m.getAttribute("aria-label"))).toEqual(["Move"]);
  });
});

let minutes = 0;
type TooltipLike = (p: { text: string; openDelayMillis?: number }, content: Content) => void;

export const tooltipBehavior = (name: string, Tooltip: TooltipLike) => describe(`${name} as a tooltip`, () => {
  useScreen();
  beforeEach(() => {
    vi.useFakeTimers();
    // Right after another tooltip this one would show at once, and each test starts a new clock.
    vi.advanceTimersByTime((minutes += 1) * 60_000);
  });
  const tip = () => box.querySelector<HTMLElement>("[role=tooltip]");
  const setup = (onClick = () => {}) => show(() => Tooltip({ text: "Saves a copy" }, () => Trigger("Save", onClick)));

  it("shows after a moment, stays while the mouse is on it, and describes the element", () => {
    setup();
    pointer(button("Save"), "over");
    wait(300);
    expect(tip()).toBeNull();
    wait(300);
    expect([tip()!.textContent, button("Save").getAttribute("aria-describedby")]).toEqual(["Saves a copy", tip()!.id]);
    pointer(button("Save"), "out", { relatedTarget: document.body });
    wait(100);
    pointer(tip()!, "over", { relatedTarget: document.body });
    wait(1000);
    expect(tip()).not.toBeNull();
    pointer(tip()!, "out", { relatedTarget: document.body });
    wait(200);
    expect([tip(), button("Save").hasAttribute("aria-describedby")]).toEqual([null, false]);
  });

  it("shows at once for the keyboard, and Escape hides it", () => {
    setup();
    const matches = HTMLElement.prototype.matches;
    vi.spyOn(HTMLElement.prototype, "matches").mockImplementation(function (this: HTMLElement, sel) { return sel === ":focus-visible" || matches.call(this, sel); });
    button("Save").focus();
    flushSync();
    expect(tip()).not.toBeNull();
    expect(press(button("Save"), "Escape").defaultPrevented).toBe(true);
    expect(tip()).toBeNull();
    button("Save").blur();
    button("Save").focus();
    flushSync();
    button("Save").blur();
    flushSync();
    expect(tip()).toBeNull();
  });

  it("shows for a long press, which does not press the button", () => {
    const save = vi.fn();
    setup(save);
    pointer(button("Save"), "down", { pointerType: "touch" });
    wait(600);
    expect(tip()).not.toBeNull();
    pointer(button("Save"), "up", { pointerType: "touch" });
    button("Save").click();
    expect(save).not.toHaveBeenCalled();
    wait(1600);
    expect(tip()).toBeNull();
  });

  it("does not repeat what the element already says", () => {
    show(() => Tooltip({ text: "Save", openDelayMillis: 0 }, () => Trigger("Save", () => {})));
    pointer(button("Save"), "over");
    wait(1);
    expect([tip()!.textContent, button("Save").hasAttribute("aria-describedby")]).toEqual(["Save", false]);
  });
});
