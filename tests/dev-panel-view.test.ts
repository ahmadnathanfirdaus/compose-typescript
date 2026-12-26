import { relative } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPanel, type DevPanel } from "../src/dev/panel/panel.ts";
import { keepLines, type KeptLines } from "../src/dev/panel/kept-lines.ts";
import { composableAt, nearestOfApp } from "../src/dev/panel/picker.ts";
import { readSaved } from "../src/dev/panel/saved.ts";
import { isShortcut } from "../src/dev/panel/shortcut.ts";
import type { SourcePlaces } from "../src/dev/panel/source-places.ts";
import {
  Column, CompositionLocalProvider, LaunchedEffect, compositionLocalOf, flushSync, key, mutableStateOf, remember, renderComposable, type Composition, type MutableState,
} from "../src/framework.ts";
import { Log } from "../src/log/index.ts";
import { Text } from "../src/ui/index.ts";
// @ts-expect-error plain JS module
import { hash } from "../plugin/stable-keys.js";

const ROOT = `${import.meta.dirname}/..`;
const keyOf = (file: string): string => hash(relative(ROOT, `${ROOT}/${file}`));
const OWN = keyOf("tests/dev-panel-view.test.ts");
const files = {
  [OWN]: { file: "/app/src/page.ts", name: "src/page.ts", origin: "app" },
  ...Object.fromEntries(["src/ui/text/text.ts", "src/foundation/layout.ts"].map((file) => [keyOf(file), { file, name: file, origin: "framework" }])),
};
/** The dev server, as far as the panel asks it. */
const answer = (_url: unknown, init?: RequestInit) => {
  const { calls = [], definitions = [], stacks = [], locals = [] } = JSON.parse(String(init?.body ?? "{}")) as Record<string, string[]>;
  const place = { file: "/app/src/page.ts", line: 7, column: 3, name: "src/page.ts:7:3" };
  return Promise.resolve(new Response(JSON.stringify({
    files, calls: calls.map(() => ({ place, variable: "count" })), definitions: definitions.map(() => place), stacks: stacks.map(() => place), locals: locals.map(() => "LocalUnit"),
  })));
};

const LocalUnit = compositionLocalOf(() => "px");
const Badge = ({ label }: { label: string }) => Text(label);
let count: MutableState<number>;
const HomePage = () => {
  count = remember(() => mutableStateOf(3));
  LaunchedEffect("a", () => {});
  CompositionLocalProvider([LocalUnit.provides("rem")], () => {
    Column({}, () => {
      Text(`count ${count.value}`);
      for (const id of ["x", "y"]) key(id, () => Badge({ label: `badge ${id}` }));
    });
  });
};

let app: Composition;
let panel: DevPanel;
let lines: KeptLines;
let page: HTMLElement;
const wait = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));
const all = (selector: string) => [...panel.root.querySelectorAll<HTMLElement>(selector)];
const one = (selector: string) => panel.root.querySelector<HTMLElement>(selector)!;
const rows = () => all(".row").map((row) => row.textContent);
const press = (name: string) => all("button").find((b) => (b.getAttribute("aria-label") ?? b.textContent) === name)!.click();
const type = (selector: string, value: string, event = "input") => {
  const field = one(selector) as HTMLInputElement;
  field.value = value;
  field.dispatchEvent(new Event(event));
};
const chooseRow = (text: string) => all(".row").find((row) => row.textContent!.startsWith(text))!.click();

beforeEach(async () => {
  localStorage.clear();
  sessionStorage.clear();
  vi.spyOn(globalThis, "fetch").mockImplementation(answer as typeof fetch);
  Element.prototype.scrollTo ??= () => {};
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get: () => 600 });
  page = document.body.appendChild(document.createElement("div"));
  app = renderComposable(page, () => HomePage());
  lines = keepLines();
  panel = createPanel({ lines, onOpenChange: () => {} });
  panel.toggle({ takeFocus: false });
  await wait();
});
afterEach(() => {
  panel.close();
  document.querySelector("compose-typescript-panel")?.remove();
  document.documentElement.removeAttribute("style");
  document.documentElement.removeAttribute("dir");
  app.dispose();
  page.remove();
  vi.restoreAllMocks();
  Reflect.deleteProperty(HTMLElement.prototype, "clientHeight");
});

describe("the developer panel", () => {
  it("is out of reach for the page", () => {
    const host = document.querySelector("compose-typescript-panel")!;
    expect([host.shadowRoot, host.parentElement, host.textContent]).toEqual([null, document.documentElement, ""]);
    expect(document.querySelectorAll("dialog, [role=tab]")).toHaveLength(0);
    const heard: string[] = [];
    for (const name of ["keydown", "click", "input", "focusin"]) document.addEventListener(name, () => heard.push(name));
    for (const name of ["keydown", "click", "input", "focusin"]) one("[role=tree]").dispatchEvent(new Event(name, { bubbles: true, composed: true }));
    expect(heard).toEqual([]);
  });

  it("opens with keys that no letter of a field gets, and gives the focus back", () => {
    const event = (more: KeyboardEventInit) => new KeyboardEvent("keydown", { code: "KeyC", altKey: true, shiftKey: true, ...more });
    expect([event({}), event({ ctrlKey: true }), event({ metaKey: true }), event({ altKey: false }), event({ code: "KeyX" })].map(isShortcut)).toEqual([true, false, false, false, false]);
    const button = page.appendChild(document.createElement("button"));
    button.focus();
    const host = document.querySelector("compose-typescript-panel");
    panel.toggle({ takeFocus: true }); // it is open, so the keys lead into it first
    expect(document.activeElement).toBe(host);
    one("[role=tree]").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, composed: true }));
    expect([document.activeElement, (one("dialog") as HTMLDialogElement).open]).toEqual([button, false]);
  });

  it("shows the composables of the app, and more when asked", () => {
    expect(rows()).toEqual(["HomePage", 'Badgekey=x"badge x"', 'Badgekey=y"badge y"']);
    type("select", "called", "change");
    expect(rows()).toEqual(["HomePage", "CompositionLocalProvider", "Column", 'Text"count 3"', 'Badgekey=x"badge x"', 'Text"badge x"', 'Badgekey=y"badge y"', 'Text"badge y"']);
    type("select", "all", "change");
    expect(rows()).toContain('LaunchedEffect"a"');
    type("select", "own", "change");
    type("input[type=search]", "badge Y");
    expect(rows()).toEqual(["HomePage", 'Badgekey=y"badge y"']);
    expect(all(".row.around")).toHaveLength(1);
    expect(readSaved().shows).toBe("own");
  });

  it("finds the composable behind an element", () => {
    const places = { file: (key: string) => files[key as keyof typeof files] } as unknown as SourcePlaces;
    const badge = [...page.querySelectorAll("*")].find((element) => element.textContent === "badge x" && !element.childElementCount)!;
    const innermost = composableAt(badge)!;
    expect(innermost.fn!.name).not.toBe("Badge");
    // Text is called in the test, and what it is made of is not.
    expect(nearestOfApp(innermost, places)!.fn!.name).toBe("Text");
    expect(composableAt(document.body)).toBeNull();
  });

  it("goes through the tree with the keys", () => {
    const tree = one("[role=tree]");
    const chosen = () => one(".row[aria-selected=true]")?.querySelector(".composable")?.textContent + (one(".row[aria-selected=true]")?.querySelector(".key")?.textContent ?? "");
    const keys = (...names: string[]) => names.forEach((name) => tree.dispatchEvent(new KeyboardEvent("keydown", { key: name })));
    keys("ArrowDown", "ArrowDown", "ArrowDown");
    expect([chosen(), tree.getAttribute("aria-activedescendant")]).toEqual(["Badgekey=y", "row-2"]);
    keys("ArrowLeft");
    expect(chosen()).toBe("HomePage");
    keys("ArrowLeft");
    expect(rows()).toEqual(["HomePage"]);
    keys("ArrowRight", "End");
    expect(chosen()).toBe("Badgekey=y");
  });

  it("shows arguments, state, and locals of a composable, with their places", async () => {
    chooseRow("Badge");
    expect(one(".details").textContent).toContain('label"badge x"');
    await wait();
    expect(one(".details").textContent).toContain('LocalUnit');
    press("HomePage"); // the parent
    await wait();
    const text = one(".details").textContent!;
    expect(text).toContain("LaunchedEffect");
    const field = one('input[aria-label="count"]') as HTMLInputElement;
    expect(field.value).toBe("3");
    field.value = "8";
    field.dispatchEvent(new Event("change"));
    flushSync();
    expect(page.textContent).toContain("count 8");
    press("Open src/page.ts:7:3 in the editor");
    expect(fetch).toHaveBeenLastCalledWith("/__open-in-editor?file=%2Fapp%2Fsrc%2Fpage.ts%3A7%3A3");
  });

  it("does not take a field away from somebody who is typing, and follows the page otherwise", async () => {
    chooseRow("HomePage");
    await wait();
    const now = () => one('input[aria-label="count"]') as HTMLInputElement;
    now().focus();
    count.value = 4;
    flushSync();
    await wait();
    // Nothing was typed yet, so the new value is shown, and the focus is in the field that has it.
    expect([now().value, panel.root.activeElement === now()]).toEqual(["4", true]);
    now().value = "41";
    count.value = 5;
    flushSync();
    await wait();
    expect(now().value).toBe("41");
    now().dispatchEvent(new Event("change"));
    flushSync();
    await wait();
    expect([now().value, count.value]).toEqual(["41", 41]);
  });

  it("says so when the chosen composable is gone", async () => {
    chooseRow("Badge");
    app.dispose();
    count.value++;
    app = renderComposable(page, () => HomePage());
    count.value++;
    flushSync();
    await wait();
    expect(one(".details").textContent).toContain("has left the page");
  });

  it("counts state that is read inside of a Column as a run of the app", async () => {
    press("Runs");
    count.value = 10;
    flushSync();
    await wait();
    expect(all(".runs tbody th").map((cell) => cell.textContent)).toEqual(["Columnin HomePage"]);
    press("Column");
    await wait();
    expect(one(".why").textContent).toContain("State count of HomePage changed");
    press("Clear");
    expect(one(".view:not([hidden]) .empty").hidden).toBe(false);
  });

  it("lists lines of the log from before it was opened, and errors once", async () => {
    panel.close();
    vi.spyOn(console, "error").mockImplementation(() => {});
    Log.d("Cart", "added", { id: 1 });
    const error = new Error("broken");
    Log.e("Net", "could not load", error);
    dispatchEvent(new ErrorEvent("error", { error }));
    panel.toggle({ takeFocus: false });
    press("Log");
    await wait();
    expect(all(".entry .message").map((line) => line.textContent)).toEqual(["added", "could not load"]);
    expect(all(".entry .place")).toHaveLength(2);
    const [level, tag] = all("#view-log select") as HTMLSelectElement[];
    level.value = "w";
    level.dispatchEvent(new Event("change"));
    expect(all(".entry")).toHaveLength(1);
    level.value = "v";
    level.dispatchEvent(new Event("change"));
    tag.value = "Cart";
    tag.dispatchEvent(new Event("change"));
    expect(all(".entry .tag").map((line) => line.textContent)).toEqual(["Cart"]);
    all("#view-log button").find((each) => each.textContent === "Clear")!.click();
    expect([lines.all.length, all(".entry").length]).toEqual([0, 0]);
  });

  it("changes text size and direction of the page, and puts back what was there", () => {
    const root = document.documentElement;
    root.style.fontSize = "18px";
    root.setAttribute("dir", "ltr");
    press("Page");
    const change = (id: string, value: string) => type(`[data-id="${id}"]`, value, "change");
    change("text", "200");
    change("direction", "rtl");
    expect([root.style.fontSize, root.dir, readSaved().page]).toEqual(["200%", "rtl", { text: 200, isRightToLeft: true }]);
    change("text", "");
    change("direction", "");
    expect([root.style.fontSize, root.dir, readSaved().page]).toEqual(["18px", "ltr", {}]);
  });

  it("remembers its place, its size, and for this tab that it is open", () => {
    press("Move the panel to the bottom");
    expect(one("dialog").dataset.dock).toBe("bottom");
    one(".grip").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp" }));
    expect(readSaved()).toMatchObject({ dock: "bottom", height: 384, isOpen: true });
    expect(localStorage.getItem("compose-typescript:panel")).not.toContain("isOpen");
    panel.close();
    expect(readSaved().isOpen).toBe(false);
  });
});
