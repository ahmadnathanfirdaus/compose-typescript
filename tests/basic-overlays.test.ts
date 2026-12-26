import { describe, expect, it, vi } from "vitest";
import { fadeOut } from "../src/animation/enter-exit.ts";
import { isOnTheWay } from "../src/basic/overlay/submenu-path.ts";
import {
  Alignment, BasicCombobox, BasicDialog, BasicMenu, BasicMenuCheckboxItem, BasicMenuGroup, BasicMenuItem, BasicMenuRadioItem, BasicPopup, BasicSubMenu, BasicTooltip, Box, Element, Modifier, SheetState,
  flushSync, mutableStateOf, rememberDraggableSheet, renderToString, type BasicComboboxProps,
} from "../src/framework.ts";
import {
  Autocomplete, Dialog, Drawer, DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuGroup, DropdownMenuItem, DropdownMenuRadioItem, DropdownSubMenu, FullScreenDialog, ModalBottomSheet, Popup, Tooltip,
} from "../src/ui/index.ts";
import { comboboxBehavior } from "./basic-combobox-behavior.ts";
import {
  $, Trigger, all, button, click, dialogBehavior, focused, menuBehavior, pointer, popupBehavior, press, show, tooltipBehavior, usePopupInside, useScreen,
} from "./basic-overlay-behavior.ts";

usePopupInside((expanded, onDismissRequest) => BasicPopup({ expanded, onDismissRequest, label: "Inside" }, () => Element("button", { text: "in the popup" })));

for (const [name, component] of Object.entries({ Dialog, Drawer, BasicDialog, FullScreenDialog })) dialogBehavior(name, component);
for (const [name, component] of Object.entries({ Popup, BasicPopup })) popupBehavior(name, component);
menuBehavior("DropdownMenu", {
  Menu: DropdownMenu, Item: DropdownMenuItem, CheckboxItem: DropdownMenuCheckboxItem, RadioItem: DropdownMenuRadioItem, Group: DropdownMenuGroup, SubMenu: DropdownSubMenu,
});
menuBehavior("BasicMenu", {
  Menu: BasicMenu, Item: BasicMenuItem, CheckboxItem: BasicMenuCheckboxItem, RadioItem: BasicMenuRadioItem, Group: BasicMenuGroup, SubMenu: BasicSubMenu,
});
for (const [name, component] of Object.entries({ Tooltip, BasicTooltip })) tooltipBehavior(name, component);
comboboxBehavior("Autocomplete", Autocomplete);
comboboxBehavior("BasicCombobox", (p) => BasicCombobox(p));
comboboxBehavior("BasicCombobox with a decoration", (p) => BasicCombobox({ ...p, decorationBox: (field) => field() }));

describe("BasicDialog", () => {
  useScreen();
  const dialog = () => $<HTMLDialogElement>("dialog");

  it("reaches every element with a modifier", () => {
    show(() => BasicDialog({
      open: true, onDismissRequest: () => {}, labelledBy: "title", role: "alertdialog", modifier: Modifier.testTag("dialog"), panelModifier: Modifier.testTag("panel"),
      scrimModifier: Modifier.testTag("scrim"), contentAlignment: Alignment.CenterEnd,
    }, () => Element("h2", { attrs: { id: "title" }, text: "Sure?" })));
    expect([dialog().dataset.testid, dialog().getAttribute("role"), dialog().getAttribute("aria-labelledby")]).toEqual(["dialog", "alertdialog", "title"]);
    expect($("[data-testid=panel]").textContent).toBe("Sure?");
    expect($("[data-testid=scrim]").textContent).toBe("");
  });

  it("stays on the page until it has left, and is gone at once without a transition", async () => {
    HTMLElement.prototype.showPopover = () => {};
    HTMLElement.prototype.hidePopover = () => {};
    const open = mutableStateOf(true);
    let finish = () => {};
    const animate = vi.fn(() => ({ finished: new Promise<void>((done) => { finish = done; }), cancel() {} }) as unknown as Animation);
    const before = globalThis.Element.prototype.animate;
    globalThis.Element.prototype.animate = animate;
    try {
      show(() => BasicDialog({ open: open.value, onDismissRequest: () => {}, label: "Info", exit: fadeOut() }, () => Element("p", { text: "content" })));
      open.value = false;
      flushSync();
      expect([dialog().open, dialog().inert, dialog().textContent]).toEqual([false, true, "content"]);
      finish();
      for (let i = 0; i < 12; i++) await Promise.resolve();
      flushSync();
      expect([dialog().textContent, dialog().inert, dialog().hasAttribute("popover")]).toEqual(["", false, false]);
    } finally {
      globalThis.Element.prototype.animate = before;
    }
  });

  it("dismissible: false keeps it open whatever happens", () => {
    const onDismissRequest = vi.fn();
    show(() => BasicDialog({ open: true, onDismissRequest, label: "Saving", dismissible: false }, () => Element("input")));
    click(dialog());
    dialog().dispatchEvent(new Event("cancel", { cancelable: true }));
    expect(onDismissRequest).not.toHaveBeenCalled();
  });

  describe("without modal", () => {
    const setup = (more: { takesFocus?: boolean; dismissOnClickOutside?: boolean } = {}) => {
      HTMLElement.prototype.showPopover = function () { this.dataset.top = ""; };
      HTMLElement.prototype.hidePopover = function () { delete this.dataset.top; };
      const open = mutableStateOf(false);
      show(() => {
        Trigger("Open", () => { open.value = true; });
        Element("button", { text: "Elsewhere" });
        BasicDialog({ open: open.value, onDismissRequest: () => { open.value = false; }, label: "Help", modal: false, ...more }, () => Element("input"));
      });
      button("Open").focus();
      click(button("Open"));
      return open;
    };

    it("leaves the page usable, and Escape closes it only from inside", () => {
      const open = setup();
      expect([dialog().dataset.top, dialog().open, document.documentElement.style.overflow, document.activeElement]).toEqual(["", false, "", $("input")]);
      click(button("Elsewhere"));
      press(button("Elsewhere"), "Escape");
      expect(open.value).toBe(true);
      press($("input"), "Escape");
      expect([open.value, focused(), dialog().dataset.top]).toEqual([false, "Open", undefined]);
    });

    it("can leave the focus alone, and close on a press outside", () => {
      const open = setup({ takesFocus: false, dismissOnClickOutside: true });
      expect(focused()).toBe("Open");
      click($("input"));
      expect(open.value).toBe(true);
      click(button("Elsewhere"));
      expect(open.value).toBe(false);
    });
  });
});

describe("draggable sheets", () => {
  useScreen();
  it.each([["bottom", 0, 1], ["top", 0, -1], ["right", 1, 0], ["left", -1, 0]] as const)("are dragged off at the %s", (edge, x, y) => {
    for (const size of ["offsetHeight", "offsetWidth"] as const) vi.spyOn(HTMLElement.prototype, size, "get").mockReturnValue(300);
    vi.spyOn(window, "matchMedia").mockImplementation((q) => ({ matches: q.includes("reduce") }) as MediaQueryList);
    const [open, state] = [mutableStateOf(true), new SheetState({ edge })];
    show(() => {
      const close = () => { open.value = false; };
      const sheet = rememberDraggableSheet({ open: open.value, onDismissRequest: close, state });
      BasicDialog({ open: open.value, onDismissRequest: close, label: "Sheet", panelModifier: sheet.panel.testTag("panel"), onShown: sheet.onShown }, () => {
        Element("button", { modifier: sheet.handle, text: "drag" });
      });
    });
    const at = (distance: number) => ({ clientX: x * distance, clientY: y * distance });
    pointer(button("drag"), "down", at(0));
    pointer(window, "move", at(-20));
    expect(state.offset).toBe(0);
    pointer(window, "move", at(100));
    expect(state.offset).toBeGreaterThan(90);
    pointer(window, "move", at(400));
    pointer(window, "up", at(400));
    // The end of a drag drops the click that follows it.
    window.dispatchEvent(new MouseEvent("click"));
    flushSync();
    expect([open.value, $<HTMLDialogElement>("dialog").open]).toEqual([false, false]);
  });

  it.each(["ModalBottomSheet", "BasicDialog"])("open again after they were dragged away: %s", (name) => {
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(300);
    vi.spyOn(window, "matchMedia").mockImplementation((q) => ({ matches: q.includes("reduce") }) as MediaQueryList);
    const [open, state] = [mutableStateOf(true), new SheetState()];
    const close = () => { open.value = false; };
    show(() => {
      const shared = { open: open.value, onDismissRequest: close, label: "Sheet" };
      if (name === "ModalBottomSheet") return ModalBottomSheet({ ...shared, state }, () => {});
      const sheet = rememberDraggableSheet({ ...shared, state });
      BasicDialog({ ...shared, panelModifier: sheet.panel, onShown: sheet.onShown }, () => {});
    });
    state.snapTo("hidden");
    flushSync();
    expect(open.value).toBe(false);
    open.value = true;
    flushSync();
    flushSync();
    expect([open.value, state.currentValue]).toEqual([true, "expanded"]);
  });

  it("come back when the app keeps them open, and move with the arrow keys", async () => {
    for (const size of ["offsetHeight", "offsetWidth"] as const) vi.spyOn(HTMLElement.prototype, size, "get").mockReturnValue(window.innerHeight);
    vi.spyOn(window, "matchMedia").mockImplementation((q) => ({ matches: q.includes("reduce") }) as MediaQueryList);
    const [state, asked] = [new SheetState(), vi.fn()];
    show(() => {
      const sheet = rememberDraggableSheet({ open: true, onDismissRequest: asked, state });
      BasicDialog({ open: true, onDismissRequest: asked, label: "Sheet", panelModifier: sheet.panel, onShown: sheet.onShown }, () => {
        Element("button", { modifier: sheet.handle, text: "drag", on: { click: sheet.toggle } });
      });
    });
    expect(state.currentValue).toBe("partial");
    press(button("drag"), "ArrowUp");
    expect(state.currentValue).toBe("expanded");
    button("drag").click();
    expect(state.currentValue).toBe("partial");
    press(button("drag"), "End");
    for (let i = 0; i < 4; i++) await Promise.resolve();
    expect([asked.mock.calls.length, state.currentValue]).toEqual([1, "partial"]);
  });
});

describe("BasicPopup and BasicMenu at a point", () => {
  useScreen();
  it("lies at the point, and moves along with what is there", async () => {
    const [area, open] = [{ top: 100 }, mutableStateOf(false)];
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => new DOMRect(20, area.top, 300, 300));
    for (const size of ["clientWidth", "clientHeight"] as const) vi.spyOn(document.documentElement, size, "get").mockReturnValue(800);
    show(() => Box({ modifier: Modifier.testTag("area") }, () => {
      BasicPopup({ expanded: open.value, onDismissRequest: () => {}, label: "Here", anchor: { x: 70, y: 180 } }, () => Element("button", { text: "x" }));
    }));
    vi.spyOn(document, "elementFromPoint").mockReturnValue($("[data-testid=area]"));
    open.value = true;
    flushSync();
    const popup = $("[role=dialog]");
    /** With or without the function anchor() around the place that was measured. */
    const place = (value: string) => value.replace(/anchor\([^,]*, (.*?)\)/, "$1");
    expect([place(popup.style.left), place(popup.style.top)]).toEqual(["calc(20px + 50px)", "calc(100px + 80px)"]);
    area.top = 40;
    window.dispatchEvent(new Event("scroll"));
    await new Promise((done) => requestAnimationFrame(() => done(null)));
    expect(place(popup.style.top)).toBe("calc(40px + 80px)");
  });

  it("says on which side it is and where its anchor is, for an arrow", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => new DOMRect(20, 100, 60, 40));
    for (const size of ["clientWidth", "clientHeight"] as const) vi.spyOn(document.documentElement, size, "get").mockReturnValue(800);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(200);
    show(() => Box(() => BasicPopup({ expanded: true, onDismissRequest: () => {}, label: "Here", side: "bottom", align: "center" }, () => Element("button", { text: "x" }))));
    const popup = $("[role=dialog]");
    // In the middle it would start at -50px, which is outside of the screen, so it starts 8px from its edge.
    expect([popup.dataset.kSide, popup.style.getPropertyValue("--k-anchor-at")]).toEqual(["bottom", "42px"]);
  });

  it("a press next to it closes it, also inside the element around it, and the focus goes back to where it was", () => {
    const at = mutableStateOf<{ x: number; y: number } | null>(null);
    show(() => {
      Element("button", { text: "Row" });
      Box({ modifier: Modifier.testTag("area") }, () => {
        Trigger("Other menu", () => {}, { "aria-haspopup": "menu" });
        BasicMenu({ expanded: at.value !== null, onDismissRequest: () => { at.value = null; }, label: "Row", anchor: at.value ?? { x: 0, y: 0 } }, () =>
          BasicMenuItem({ onClick: () => {} }, () => Element("span", { text: "Copy" })));
      });
    });
    button("Row").focus();
    at.value = { x: 5, y: 5 };
    flushSync();
    expect(focused()).toBe("Copy");
    at.value = { x: 9, y: 9 };
    flushSync();
    expect(focused()).toBe("Copy");
    pointer($("[data-testid=area]"), "down");
    expect([at.value, focused()]).toEqual([null, "Row"]);
  });

  it("a menu without anything to use has the focus itself, so the keys still reach it", () => {
    const open = mutableStateOf(true);
    show(() => BasicMenu({ expanded: open.value, onDismissRequest: () => { open.value = false; }, label: "Empty" }, () => Element("p", { text: "Nothing here" })));
    expect(document.activeElement).toBe($("[role=menu]"));
    press(document.activeElement!, "Tab");
    expect(open.value).toBe(false);
  });
});

describe("the way to a submenu", () => {
  const menu = { left: 200, top: 100, right: 400, bottom: 300 };
  it("is the triangle between the item and the near edge", () => {
    const from = { x: 150, y: 110 };
    expect([[160, 112], [190, 250], [160, 200], [120, 110]].map(([x, y]) => isOnTheWay({ x, y }, from, menu))).toEqual([true, true, false, false]);
  });
  it("also leads to the left and down", () => {
    expect(isOnTheWay({ x: 430, y: 150 }, { x: 450, y: 140 }, menu)).toBe(true);
    expect(isOnTheWay({ x: 300, y: 80 }, { x: 300, y: 60 }, menu)).toBe(true);
  });
});

describe("BasicCombobox", () => {
  useScreen();
  interface City { id: number; name: string; region: string }
  const CITIES: City[] = [{ id: 1, name: "Springfield", region: "North" }, { id: 2, name: "Springfield", region: "South" }, { id: 3, name: "Bali", region: "South" }];
  const setup = (props: Partial<BasicComboboxProps<City>> = {}) => {
    const [text, id] = [mutableStateOf(""), mutableStateOf<number | null>(null)];
    show(() => BasicCombobox<City>({
      label: "City", value: text.value, onValueChange: (v) => (text.value = v), options: CITIES, optionText: (c) => c.name, optionKey: (c) => c.id,
      isSelected: (c) => c.id === id.value, onSelect: (c) => (id.value = c.id), ...props,
    }, (c, { isActive, isSelected, isEnabled, query }) => Element("span", { text: `${c.name}/${c.region} ${isActive} ${isSelected} ${isEnabled} ${query}` })));
    return { text, id };
  };
  const input = () => $<HTMLInputElement>("[role=combobox]");
  const open = () => { input().focus(); input().click(); flushSync(); };
  const texts = () => all("[role=option]").map((o) => o.textContent);

  it("tells options with the same text apart, and gives them their state", () => {
    const { text, id } = setup();
    open();
    press(input(), "ArrowDown");
    press(input(), "ArrowDown");
    expect(texts()).toEqual(["Springfield/North false false true ", "Springfield/South true false true ", "Bali/South false false true "]);
    press(input(), "Enter");
    expect([text.value, id.value]).toEqual(["Springfield", 2]);
    open();
    expect(texts()[1]).toBe("Springfield/South false true true ");
  });

  it("goes back to the text of the choice the app knows, also when the app changed it", () => {
    const chosen = mutableStateOf("Bali");
    const { text } = setup({ accepts: "listed", get chosenText() { return chosen.value; } });
    chosen.value = "Springfield";
    flushSync();
    input().focus();
    input().value = "nowhere";
    input().dispatchEvent(new Event("input", { bubbles: true }));
    flushSync();
    input().blur();
    flushSync();
    expect(text.value).toBe("Springfield");
  });

  it("shows groups, and room around the options", () => {
    setup({ optionGroup: (c) => c.region, listBox: (options) => { options(); Element("button", { text: "Add a city" }); }, listModifier: Modifier.testTag("list") });
    open();
    const groups = all("[role=listbox] > [role=group]");
    expect(groups.map((g) => [document.getElementById(g.getAttribute("aria-labelledby")!)!.textContent, g.querySelectorAll("[role=option]").length])).toEqual([["North", 1], ["South", 2]]);
    expect([$("[data-testid=list]").contains(button("Add a city")), $("[role=listbox]").contains(button("Add a city"))]).toEqual([true, false]);
  });

  it("opens from anywhere in what is drawn around the text, except from controls", () => {
    const clear = vi.fn();
    setup({
      modifier: Modifier.testTag("field"),
      decorationBox: (field, { isExpanded }) => { field(); Element("i", { text: isExpanded ? "up" : "down" }); Trigger("Clear", clear); },
    });
    expect($("[data-testid=field]").contains(input())).toBe(true);
    button("Clear").click();
    flushSync();
    expect([clear.mock.calls.length, $("i").textContent]).toEqual([1, "down"]);
    $("i").click();
    flushSync();
    expect([texts().length, $("i").textContent, document.activeElement]).toEqual([3, "up", input()]);
  });

  it("is an <input> with the modifier when nothing is drawn around it", () => {
    const { html } = renderToString(() => BasicCombobox({ label: "City", value: "", onValueChange: () => {}, options: [], onSelect: () => {}, modifier: Modifier.testTag("x") }));
    expect(html).toMatch(/^<input [^>]*data-testid="x"/);
  });
});
