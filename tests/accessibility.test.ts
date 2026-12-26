import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  SnackbarHostState, Box, Element, Form, Modifier, PageTitle, flushSync, keepFocusInside, key, mutableStateOf, renderComposable, renderToString, type Composition, type Content,
} from "../src/framework.ts";
import {
  Badge, Dialog, DropdownMenu, DropdownMenuItem, InputChip, LinearProgressIndicator, SnackbarHost, Switch, Text, TextField,
} from "../src/ui/index.ts";
import { applyHead } from "../src/app/head.ts";
import { scrollStop } from "../src/basic/overlay/scroll-stop.ts";

let app: Composition | undefined;
beforeEach(() => { document.body.innerHTML = ""; });
afterEach(() => {
  app?.dispose();
  app = undefined;
  vi.useRealTimers();
});
const show = (content: Content) => {
  const box = document.createElement("div");
  document.body.append(box);
  app = renderComposable(box, content);
};
const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const NamedButton = (id: string) => Element("button", { modifier: Modifier.id(id), text: id });
/** Observers of the page answer in a microtask. */
const settle = () => new Promise((done) => setTimeout(done));

describe("keepFocusInside", () => {
  const items = mutableStateOf(["a", "b", "c"]);
  const list = () => show(() => {
    NamedButton("outside");
    Element("ul", { modifier: Modifier.id("list").then(keepFocusInside()) }, () => {
      for (const id of items.value) key(id, () => Element("li", {}, () => NamedButton(id)));
    });
  });
  beforeEach(() => { items.value = ["a", "b", "c"]; });
  const remove = async (id: string) => {
    items.value = items.value.filter((x) => x !== id);
    flushSync();
    await settle();
    return document.activeElement!.id;
  };

  it("goes to the next item, then to the one before, and to the container when nothing is left", async () => {
    list();
    $("#b").focus();
    expect(await remove("b")).toBe("c");
    expect(await remove("c")).toBe("a");
    expect(await remove("a")).toBe("list");
  });

  it("goes to what took the place of the button", async () => {
    const joined = mutableStateOf(false);
    show(() => Element("div", { modifier: keepFocusInside() }, () => {
      NamedButton("before");
      if (joined.value) Element("span", {}, () => NamedButton("leave"));
      else NamedButton("join");
      NamedButton("after");
    }));
    $("#join").focus();
    joined.value = true;
    flushSync();
    await settle();
    expect(document.activeElement!.id).toBe("leave");
  });

  it("stays with an item that moves", async () => {
    list();
    $("#a").focus();
    items.value = ["b", "c", "a"];
    flushSync();
    await settle();
    expect(document.activeElement!.id).toBe("a");
    $("#c").focus();
    items.value = ["c", "b", "a"];
    flushSync();
    await settle();
    expect(document.activeElement!.id).toBe("c");
  });

  it("leaves the focus alone when it was elsewhere, or when the person had left", async () => {
    list();
    $("#outside").focus();
    expect(await remove("a")).toBe("outside");
    $("#b").focus();
    $("#b").blur();
    await settle();
    expect(await remove("b")).toBe("");
  });

  it("waits for the dialog that asked whether to delete", async () => {
    const asking = mutableStateOf(false);
    show(() => Element("div", { modifier: keepFocusInside() }, () => {
      for (const id of items.value) key(id, () => NamedButton(id));
      Dialog({ open: asking.value, onDismissRequest: () => {}, label: "Sure?" }, () => NamedButton("yes"));
    }));
    $("#a").focus();
    asking.value = true;
    flushSync();
    $("#yes").focus();
    expect(await remove("a")).toBe("yes");
    // What browsers do when the element to go back to is gone.
    $("dialog").addEventListener("close", () => (document.activeElement as HTMLElement).blur(), { once: true, capture: true });
    ($("dialog") as HTMLDialogElement).close();
    $("#yes")?.blur();
    $("dialog").dispatchEvent(new Event("close"));
    await settle();
    expect(document.activeElement!.id).toBe("b");
  });
});

describe("Form", () => {
  const send = () => $("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  const errors = mutableStateOf<string[]>([]);
  const form = (onSubmit: () => void) => show(() => Form({ onSubmit }, () => {
    for (const name of ["name", "email"]) TextField({ label: name, name, value: "", onValueChange: () => {}, error: errors.value.includes(name) ? "Required" : null });
    Element("button", { attrs: { type: "submit" }, text: "Send" });
  }));
  beforeEach(() => { errors.value = []; });
  const focused = () => (document.activeElement as HTMLInputElement).name;

  it("takes the person to the first field with an error", () => {
    form(() => { errors.value = ["email"]; });
    $("[type=submit]").focus();
    send();
    expect(focused()).toBe("email");
  });

  it("says the message when the form was sent from the field with the error", async () => {
    form(() => { errors.value = ["name"]; });
    $("[name=name]").focus();
    send();
    await new Promise((done) => setTimeout(done, 80));
    expect([focused(), [...document.querySelectorAll("[role=status]")].map((s) => s.textContent)]).toEqual(["name", ["Required"]]);
  });

  it("does the same when the server finds the error later, unless the person is typing again", async () => {
    form(() => {});
    $("[type=submit]").focus();
    send();
    errors.value = ["name"];
    flushSync();
    await settle();
    expect(focused()).toBe("name");

    errors.value = [];
    flushSync();
    send();
    $("[name=email]").focus();
    $("[name=email]").dispatchEvent(new Event("input", { bubbles: true }));
    errors.value = ["name"];
    flushSync();
    await settle();
    expect(focused()).toBe("email");
  });
});

describe("Snackbar", () => {
  const wait = async (millis: number) => {
    await vi.advanceTimersByTimeAsync(millis);
    flushSync();
  };
  const start = () => {
    vi.useFakeTimers();
    const state = new SnackbarHostState();
    show(() => {
      NamedButton("before");
      SnackbarHost(state);
    });
    return state;
  };
  const text = () => $("[role=status][aria-live=polite]").textContent;

  it("keeps a message with an action until it is used, and gives the focus back", async () => {
    const state = start();
    const onClick = vi.fn();
    $("#before").focus();
    state.show({ text: "Deleted.", action: { label: "Undo", onClick }, dismissLabel: "Close" });
    flushSync();
    await wait(60_000);
    expect(text()).toContain("Deleted.");
    const undo = $("[popover] button");
    undo.dispatchEvent(new FocusEvent("focusin", { bubbles: true, relatedTarget: $("#before") }));
    undo.focus();
    undo.click();
    flushSync();
    expect(onClick).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe($("#before"));
  });

  it("does not go away while someone is reading it", async () => {
    const state = start();
    state.show("Saved");
    flushSync();
    const layer = $("[popover]");
    layer.dispatchEvent(new Event("pointerenter"));
    await wait(20_000);
    expect(text()).toBe("Saved");
    layer.dispatchEvent(new Event("pointerleave"));
    await wait(6000);
    expect(text()).toBe("");
  });

  it("says it inside an open dialog, where the rest of the page is silent", async () => {
    vi.useFakeTimers();
    const state = new SnackbarHostState();
    show(() => {
      Dialog({ open: true, onDismissRequest: () => {}, label: "Edit" }, () => Text("x"));
      SnackbarHost(state);
    });
    state.show("Not saved");
    flushSync();
    await wait(250);
    expect($("dialog [role=status]").textContent).toBe("Not saved");
  });
});

it("removing the last chip of a field goes back to the field", () => {
  const isThere = mutableStateOf(true);
  show(() => Element("div", { attrs: { "data-k-field": "" } }, () => {
    if (isThere.value) InputChip({ label: "Ani", removeLabel: "Remove Ani", onRemove: () => { isThere.value = false; } });
    Element("input", { modifier: Modifier.id("field") });
  }));
  $("[data-k-chip-remove]").focus();
  $("[data-k-chip-remove]").click();
  expect(document.activeElement!.id).toBe("field");
});

it("the base CSS answers to the wish for more contrast", () => {
  const { css } = renderToString(() => Text("x"));
  const more = css.slice(css.indexOf("@media (prefers-contrast:more)"));
  expect(more).toContain("--ui-colors-outline:");
  expect(css).toContain("--ui-colors-controlOutline:");
});

it("PageTitle takes over from meta while the page is there", () => {
  const event = mutableStateOf<string | null>(null);
  show(() => PageTitle(event.value));
  applyHead([{ tag: "title", text: "Events" }], "en");
  expect(document.title).toBe("Events");
  event.value = "Clean-up | Events";
  flushSync();
  expect(document.title).toBe("Clean-up | Events");
  // The same page in another language, for example.
  applyHead([{ tag: "title", text: "Acara" }], "id");
  expect(document.title).toBe("Clean-up | Events");
  event.value = null;
  flushSync();
  expect(document.title).toBe("Acara");
});

it("a dialog that was opened from a menu goes back to the button of that menu", () => {
  const [menu, dialog] = [mutableStateOf(false), mutableStateOf(false)];
  show(() => {
    Box(() => {
      Element("button", { modifier: Modifier.id("more"), attrs: { "aria-haspopup": "menu" } });
      DropdownMenu({ expanded: menu.value, onDismissRequest: () => {}, label: "More" }, () =>
        DropdownMenuItem({ onClick: () => { menu.value = false; dialog.value = true; } }, () => Text("Delete")));
    });
    Dialog({ open: dialog.value, onDismissRequest: () => {}, label: "Sure?" }, () => Text("x"));
  });
  menu.value = true;
  flushSync();
  let before: Element | null = null;
  vi.spyOn(HTMLDialogElement.prototype, "showModal").mockImplementation(() => { before = document.activeElement; });
  $("[role=menuitem]").focus();
  $("[role=menuitem]").click();
  flushSync();
  expect(before).toBe($("#more"));
  vi.restoreAllMocks();
});

it("a badge grows with the text of the browser", () => {
  const { css } = renderToString(() => Badge({ count: 12 }));
  expect(css).toContain("height:1.25rem");
  expect(css).not.toContain("height:20px");
});

it("selected things and shapes without text stay visible with forced colors", () => {
  const { html, css } = renderToString(() => {
    Switch({ checked: true, onCheckedChange: () => {}, label: "Sound" });
    LinearProgressIndicator({ label: "Upload", progress: 0.5 });
  });
  expect(html).toContain('data-k-shape="knob"');
  const forced = css.slice(css.indexOf("@media (forced-colors:active)"));
  expect(forced).toContain("[aria-selected=true]");
  expect(forced).toContain("Highlight");
});

it("a text that scrolls in a sheet can be reached with Tab, one with a button in it is left alone", () => {
  let report!: () => void;
  vi.stubGlobal("ResizeObserver", class { constructor(run: () => void) { report = run; } observe() {} disconnect() {} });
  const hasButton = mutableStateOf(false);
  show(() => Element("div", { modifier: Modifier.id("body").then(scrollStop()) }, () => {
    Text("Long");
    if (hasButton.value) NamedButton("inside");
  }));
  Object.defineProperties($("#body"), { scrollHeight: { value: 500 }, clientHeight: { value: 100 } });
  report();
  expect($("#body").getAttribute("tabindex")).toBe("0");
  hasButton.value = true;
  flushSync();
  report();
  expect($("#body").hasAttribute("tabindex")).toBe(false);
  vi.unstubAllGlobals();
});

it.each([["takes the focus back", () => $("#cancel").focus()], ["loses it after Escape", () => (document.activeElement as HTMLElement).blur()]])("a dialog that fades out leaves the focus on the page, where Safari %s", (_, showPopover) => {
  const open = mutableStateOf(true);
  show(() => {
    NamedButton("opener");
    Dialog({ open: open.value, onDismissRequest: () => {}, label: "Sure?" }, () => NamedButton("cancel"));
  });
  HTMLElement.prototype.showPopover = showPopover;
  $("#opener").focus();
  open.value = false;
  flushSync();
  expect(document.activeElement!.id).toBe("opener");
  delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
});
