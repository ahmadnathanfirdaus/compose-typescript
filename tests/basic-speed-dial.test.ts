import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  BasicSpeedDial, BasicSpeedDialAction, BasicText, Element, mutableStateOf, renderToString, type BasicSpeedDialProps, type Content,
} from "../src/framework.ts";
import { $, all, button, click, pointer, press, show, useScreen, wait } from "./basic-overlay-behavior.ts";

const open = mutableStateOf(false);
const chosen = vi.fn();
const Dial = (more: Partial<BasicSpeedDialProps> = {}): Content => () => BasicSpeedDial({
  expanded: open.value, onExpandedChange: (next) => { open.value = next; }, label: "New", button: ({ isExpanded }) => BasicText(isExpanded ? "×" : "+"), ...more,
}, () => {
  for (const label of ["Photo", "Note", "Place"]) BasicSpeedDialAction({ label, enabled: label !== "Note", onClick: () => chosen(label) }, () => BasicText(label[0]));
});
const main = () => $("[aria-haspopup=menu]");
const root = () => main().parentElement!;
const name = () => document.activeElement?.getAttribute("aria-label");
const enter = () => { main().dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 0 })); };

describe("BasicSpeedDial", () => {
  useScreen();
  beforeEach(() => {
    open.value = false;
    chosen.mockClear();
  });

  it("has its actions in the exported HTML, where nobody can reach them", () => {
    const { html, css } = renderToString(Dial());
    expect(html).toMatch(/<button[^>]*aria-label="New" aria-haspopup="menu" aria-expanded="false" aria-controls="([^"]+)"[\s\S]*role="menu" id="\1" aria-label="New"/);
    expect(html.match(/role="menuitem" tabindex="-1" aria-label="(Photo|Note|Place)"/g)).toHaveLength(3);
    expect(css).toContain("{visibility:hidden}");
  });

  it("opens and closes with a press, a press outside, and Escape", () => {
    show(() => { Dial()(); Element("button", { text: "Elsewhere" }); });
    click(main());
    expect([open.value, main().getAttribute("aria-expanded"), main().textContent]).toEqual([true, "true", "×"]);
    click(main());
    expect(open.value).toBe(false);
    click(main());
    click(button("Elsewhere"));
    expect(open.value).toBe(false);
    click(main());
    expect(press(document.body, "Escape").defaultPrevented).toBe(true);
    expect(open.value).toBe(false);
  });

  it("opens with Enter or the arrow key toward the actions, which then move through them", () => {
    show(Dial());
    main().focus();
    enter();
    expect([open.value, name()]).toEqual([true, "Photo"]);
    press(document.activeElement!, "ArrowUp");
    expect(name()).toBe("Place");
    press(document.activeElement!, "ArrowUp");
    expect(name()).toBe("Place");
    press(document.activeElement!, "Home");
    press(document.activeElement!, "ArrowDown");
    expect(name()).toBe("New");
    press(document.activeElement!, "ArrowUp");
    press(document.activeElement!, "End");
    expect(name()).toBe("Place");
    press(document.activeElement!, "Escape");
    expect([open.value, name()]).toEqual([false, "New"]);
    press(document.activeElement!, "ArrowDown");
    expect(open.value).toBe(false);
  });

  it.each([["down", "ArrowDown", "ltr"], ["start", "ArrowLeft", "ltr"], ["end", "ArrowRight", "ltr"], ["end", "ArrowLeft", "rtl"]] as const)("goes %s with %s (%s)", (direction, key, dir) => {
    vi.spyOn(window, "getComputedStyle").mockReturnValue({ direction: dir } as CSSStyleDeclaration);
    show(Dial({ direction }));
    main().focus();
    press(main(), key);
    expect(name()).toBe("Photo");
    expect($("[role=menu]").getAttribute("aria-orientation")).toBe(direction === "down" ? null : "horizontal");
  });

  it("does what was chosen, closes, and gives the focus back", () => {
    show(Dial());
    main().focus();
    enter();
    click(all("[role=menuitem]")[2]);
    expect([chosen.mock.calls, open.value, name()]).toEqual([[["Place"]], false, "New"]);
  });

  it("follows the mouse, and a press keeps what the mouse has opened", () => {
    vi.useFakeTimers();
    show(Dial());
    const move = (type: string, pointerType = "mouse") => {
      root().dispatchEvent(new PointerEvent(`pointer${type}`, { pointerType }));
      wait(0);
    };
    move("enter", "touch");
    expect(open.value).toBe(false);
    move("enter");
    expect(open.value).toBe(true);
    move("leave");
    wait(100);
    move("enter");
    wait(1000);
    expect(open.value).toBe(true);
    move("leave");
    wait(1000);
    expect(open.value).toBe(false);
    move("enter");
    click(main());
    move("leave");
    wait(1000);
    expect(open.value).toBe(true);
  });

  it("opensOnHover: false waits for a press", () => {
    show(Dial({ opensOnHover: false }));
    root().dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
    pointer(main(), "over");
    expect(open.value).toBe(false);
  });
});
