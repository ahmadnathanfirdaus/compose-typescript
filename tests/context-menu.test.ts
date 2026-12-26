import { describe, expect, it, vi } from "vitest";
import {
  BasicContextMenu, BasicMenuCheckboxItem, BasicMenuItem, BasicSubMenu, Element, contextMenuItem, flushSync, key, mutableStateOf, renderToString, type Content, type ContextMenuTarget,
} from "../src/framework.ts";
import { ContextMenuArea, DataTable, DropdownMenuItem, Text } from "../src/ui/index.ts";
import { $, all, click, focused, pointer, press, show, useScreen, wait } from "./basic-overlay-behavior.ts";

const menus = () => all("[role=menu]");
const items = () => all("[role=menuitem]").map((x) => x.textContent!.trim());
const rightClick = (el: Element, init: MouseEventInit = {}) => {
  pointer(el, "down", { button: 2 });
  const e = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: 40, clientY: 50, ...init });
  el.dispatchEvent(e);
  flushSync();
  return e;
};
type Area = typeof BasicContextMenu;
const areas: Record<string, [Area, (text: string, onClick: () => void) => void]> = {
  BasicContextMenu: [BasicContextMenu, (text, onClick) => BasicMenuItem({ onClick }, () => Element("span", { text }))],
  ContextMenuArea: [ContextMenuArea as Area, (text, onClick) => DropdownMenuItem({ onClick }, () => Text(text))],
};

describe.each(Object.entries(areas))("%s", (_, [Area, Item]) => {
  useScreen();
  const chosen = vi.fn();
  const Rows = (names: string[]) => { for (const name of names) key(name, () => Element("button", { modifier: contextMenuItem(name), attrs: { id: name }, text: name })); };
  const list = (more: object = {}, content: Content = () => Rows(["Ann", "Ben"])) => {
    chosen.mockClear();
    show(() => {
      Area<string>({ label: "Person", onlyItems: true, menu: ({ item }) => { Item(`Call ${item}`, () => chosen(item)); Item("Close", () => {}); }, ...more }, () => {
        content();
        Element("p", { attrs: { id: "empty" }, text: "No row" });
      });
      Element("p", { attrs: { id: "outside" }, text: "Outside" });
    });
  };

  it("opens with a right click for what was pressed, closes after a choice, and gives the focus back", () => {
    list();
    $("#Ann").focus();
    expect([menus().length, rightClick($("#Ben")).defaultPrevented]).toEqual([0, true]);
    expect([menus()[0].getAttribute("aria-label"), items(), focused(), $("#Ben").hasAttribute("data-k-context-open")]).toEqual(["Person", ["Call Ben", "Close"], "Call Ben", true]);
    click(all("[role=menuitem]")[0]);
    expect([chosen.mock.calls, menus().length, focused(), $("#Ben").hasAttribute("data-k-context-open")]).toEqual([[["Ben"]], 0, "Ann", false]);
  });

  it("opens again somewhere else, and closes with Escape and a press outside", () => {
    list();
    rightClick($("#Ben"));
    rightClick($("#Ann"), { clientX: 90 });
    expect([menus().length, items()[0]]).toEqual([1, "Call Ann"]);
    press(document.activeElement!, "Escape");
    expect(menus().length).toBe(0);
    rightClick($("#Ben"));
    pointer($("#outside"), "down");
    expect(menus().length).toBe(0);
  });

  it("opens with the menu key and Shift+F10 on what has the focus", () => {
    list();
    for (const [name, init] of [["ContextMenu", {}], ["F10", { shiftKey: true }]] as const) {
      $("#Ben").focus();
      expect(press($("#Ben"), name, init).defaultPrevented).toBe(true);
      // Windows sends its own event after the key is up, when the menu has the focus.
      const late = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
      document.activeElement!.dispatchEvent(late);
      flushSync();
      expect([items()[0], focused(), late.defaultPrevented]).toEqual(["Call Ben", "Call Ben", true]);
      press(document.activeElement!, "Escape");
      expect(focused()).toBe("Ben");
    }
    expect(press($("#Ben"), "F10").defaultPrevented).toBe(false);
  });

  it("opens with Ctrl+click on a Mac", () => {
    list();
    expect(rightClick($("#Ben"), { button: 0, ctrlKey: true }).defaultPrevented).toBe(true);
    expect(items()[0]).toBe("Call Ben");
  });

  it("leaves places without an item, and Shift, to the browser", () => {
    list();
    expect([rightClick($("#empty")).defaultPrevented, rightClick($("#Ben"), { shiftKey: true }).defaultPrevented, menus().length]).toEqual([false, false, 0]);
  });
  it("opens everywhere without onlyItems", () => {
    list({ onlyItems: false });
    rightClick($("#empty"));
    expect(items()[0]).toBe("Call undefined");
  });
  it("does nothing while it is off", () => {
    list({ enabled: false });
    expect([rightClick($("#Ben")).defaultPrevented, menus().length]).toEqual([false, 0]);
  });

  describe("with a finger", () => {
    const touch = { pointerType: "touch", clientX: 10, clientY: 10 };
    it("opens after holding it, and the end of the press is no click", () => {
      vi.useFakeTimers();
      const onClick = vi.fn();
      list({}, () => Element("button", { modifier: contextMenuItem("Ben"), attrs: { id: "Ben" }, on: { click: onClick } }));
      pointer($("#Ben"), "down", touch);
      wait(499);
      expect(menus().length).toBe(0);
      wait(1);
      expect(items()[0]).toBe("Call Ben");
      // Android has an event of its own for the same press.
      const same = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 10, clientY: 10 });
      $("#Ben").dispatchEvent(same);
      pointer($("#Ben"), "up", touch);
      $("#Ben").click();
      expect([same.defaultPrevented, onClick.mock.calls.length, menus().length]).toEqual([true, 0, 1]);
      wait(100);
      $("#Ben").click();
      expect(onClick).toHaveBeenCalledOnce();
    });
    it("does not open while the page scrolls or the finger moves on", () => {
      vi.useFakeTimers();
      list();
      pointer($("#Ben"), "down", touch);
      wait(200);
      pointer($("#Ben"), "cancel", touch);
      wait(600);
      pointer($("#Ben"), "down", touch);
      pointer($("#Ben"), "move", { ...touch, clientY: 40 });
      wait(600);
      expect(menus().length).toBe(0);
    });
    it("a tap stays a tap", () => {
      vi.useFakeTimers();
      list();
      pointer($("#Ben"), "down", touch);
      wait(80);
      pointer($("#Ben"), "up", touch);
      wait(600);
      expect(menus().length).toBe(0);
    });
  });

  it.each<[object, boolean[]]>([
    [{}, [false, true, true]], [{ allowNative: ["links", "images"] }, [true, false, false]], [{ allowNative: [] }, [true, true, true]],
  ])("with %o opens on a text field, a link, and a picture: %s", (more, expected) => {
    const content = () => {
      Element("input", { attrs: { id: "field" } });
      Element("a", { attrs: { id: "link", href: "/x" }, text: "Link" });
      Element("img", { attrs: { id: "image", alt: "" } });
    };
    const opened = () => ["#field", "#link", "#image"].map((id) => {
      const mine = rightClick($(id)).defaultPrevented;
      if (mine) press(document.activeElement!, "Escape");
      return mine;
    });
    list({ onlyItems: false, ...more }, content);
    expect(opened()).toEqual(expected);
  });

  describe("inside another area", () => {
    const nested = (inner: object = {}) => {
      chosen.mockClear();
      show(() => Area<string>({ label: "Outer", menu: ({ item }) => Item(`Outer ${item}`, () => chosen(item)) }, () => {
        Element("div", { modifier: contextMenuItem("folder") }, () => {
          Area<string>({ label: "Inner", onlyItems: true, menu: ({ item }) => Item(`Inner ${item}`, () => {}), ...inner }, () => {
            Rows(["file"]);
            Element("p", { attrs: { id: "gap" } });
          });
        });
      }));
    };
    it("the innermost wins", () => {
      nested();
      rightClick($("#file"));
      expect([menus().length, menus()[0].getAttribute("aria-label"), items()]).toEqual([1, "Inner", ["Inner file"]]);
    });
    it("can add the items around it, each with its own item", () => {
      nested({ includeOuter: true });
      rightClick($("#file"));
      expect([items(), all("[role=separator],hr").length]).toEqual([["Inner file", "Outer folder"], 1]);
      click(all("[role=menuitem]")[1]);
      expect([chosen.mock.calls, menus().length]).toEqual([[["folder"]], 0]);
    });
    it("goes on to the one around it where it has nothing", () => {
      nested();
      rightClick($("#gap"));
      expect(items()).toEqual(["Outer folder"]);
    });
    it("only one of them answers a finger", () => {
      vi.useFakeTimers();
      nested();
      pointer($("#file"), "down", { pointerType: "touch" });
      wait(600);
      expect(items()).toEqual(["Inner file"]);
    });
  });
});

describe("items of a context menu", () => {
  useScreen();
  it("with a check mark or a submenu leave it open", () => {
    const on = mutableStateOf(false);
    let target!: ContextMenuTarget<undefined>;
    show(() => BasicContextMenu<undefined>({
      label: "View", menu: (t) => {
        target = t;
        BasicMenuCheckboxItem({ checked: on.value, onCheckedChange: (v) => (on.value = v) }, () => Element("span", { text: "Grid" }));
        BasicSubMenu({ label: "Sort" }, () => BasicMenuItem({ onClick: () => {} }, () => Element("span", { text: "By name" })));
      },
    }, () => Element("p", { text: "Area" })));
    rightClick($("p"));
    click($("[role=menuitemcheckbox]"));
    click($("[aria-haspopup=menu]"));
    expect([on.value, menus().length]).toEqual([true, 2]);
    click(all("[role=menuitem]").find((x) => x.textContent === "By name")!);
    expect(menus().length).toBe(0);
    rightClick($("p"));
    target.close();
    flushSync();
    expect(menus().length).toBe(0);
  });
});

describe("one area around a table", () => {
  useScreen();
  it("knows the row", () => {
    const rows = [{ id: 1, name: "Ann" }, { id: 2, name: "Ben" }];
    const removed = vi.fn();
    show(() => ContextMenuArea<(typeof rows)[number]>({ label: "Person", onlyItems: true, menu: ({ item }) => DropdownMenuItem({ onClick: () => removed(item.id) }, () => Text(`Remove ${item.name}`)) }, () => {
      DataTable({ caption: "People", rows, rowKey: (r) => r.id, columns: [{ id: "name", header: "Name", value: (r) => r.name, sortable: false }], labels: { loading: "Loading" }, rowModifier: (row) => contextMenuItem(row) });
    }));
    rightClick(all("[role=rowheader]")[1]);
    expect(items()).toEqual(["Remove Ben"]);
    click($("[role=menuitem]"));
    expect(removed).toHaveBeenCalledWith(2);
  });
  it("adds no menu to exported HTML", () => {
    const { html } = renderToString(() => ContextMenuArea({ label: "Person", menu: () => Text("x") }, () => Text("Area")));
    expect(html).not.toMatch(/role="menu"|popover/);
  });
});
