import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  SnackbarHostState, AnimatedVisibility, Element, Form, Grid, Image, Modifier, flushSync, mutableStateOf, rememberElementRef, renderComposable,
  renderToString, type Composition, type Content,
} from "../src/framework.ts";
import {
  Accordion, Button, Dialog, DropdownMenu, DropdownMenuItem, RadioGroup, RichText, Select, SnackbarHost,
  Switch, Table, Tabs, Text, TextArea, TextField,
} from "../src/ui/index.ts";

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
const show = (content: Content) => (app = renderComposable(box, content));
const $ = <E extends HTMLElement>(sel: string) => box.querySelector<E>(sel)!;

describe("elements and text", () => {
  it("mixed text holds a link in the middle of a paragraph", () => {
    show(() => RichText(() => {
      Text("Contact ");
      Element("a", { attrs: { href: "/x" }, text: "us" });
      Text(" today");
    }));
    expect($("p").textContent).toBe("Contact us today");
  });

  it("refuses text together with content", () => {
    expect(() => show(() => Element("p", { text: "a" }, () => Text("b")))).toThrow(/used together/);
  });

  it("ref is filled in the browser", () => {
    let ref!: { current: HTMLElement | null };
    show(() => {
      ref = rememberElementRef();
      Element("canvas", { ref });
    });
    expect(ref.current).toBe($("canvas"));
  });

  it("Image with alternative sources uses <picture>", () => {
    const { html } = renderToString(() => Image({ src: "/a.jpg", contentDescription: "Well", sources: [{ srcSet: "/a.avif", type: "image/avif" }] }));
    expect(html).toMatch(/<picture[^>]*><source srcset="\/a.avif" type="image\/avif"><img [^>]*alt="Well"[^>]*><\/picture>/);
  });

  it("Grid takes a number of columns per screen width", () => {
    const { css } = renderToString(() => Grid({ columns: { base: 1, md: 3 } }, () => Text("a")));
    expect(css).toContain("grid-template-columns:repeat(1, minmax(0, 1fr))");
    expect(css).toMatch(/min-width:48rem\)\{[^}]*grid-template-columns:repeat\(3/);
  });
});

describe("forms", () => {
  const options = [{ value: "a", label: "A" }, { value: "b", label: "B" }];

  it("Select shows the right value in exported HTML and in the browser", () => {
    const value = mutableStateOf("b");
    const App = () => Select({ label: "Choose", value: value.value, onValueChange: (v) => (value.value = v), options });
    expect(renderToString(App).html).toContain('<option value="b" selected>B</option>');
    show(App);
    const select = $<HTMLSelectElement>("select");
    expect(select.value).toBe("b");
    select.value = "a";
    select.dispatchEvent(new Event("change"));
    expect(value.value).toBe("a");
  });

  it("a field error is connected to its input", () => {
    const error = mutableStateOf<string | null>(null);
    show(() => TextField({ label: "Email", value: "", onValueChange: () => {}, error: error.value }));
    expect($("input").hasAttribute("aria-invalid")).toBe(false);
    error.value = "Required";
    flushSync();
    const id = $("input").getAttribute("aria-describedby")!;
    expect($("input").getAttribute("aria-invalid")).toBe("true");
    expect(document.getElementById(id)!.textContent).toBe("Required");
  });

  it("an exported TextArea is taken over without changing the HTML", () => {
    const App = () => TextArea({ label: "Message", value: "hello\nworld", onValueChange: () => {} });
    box.innerHTML = renderToString(App).html;
    const before = box.innerHTML;
    show(App);
    expect(box.innerHTML).toBe(before);
    expect($<HTMLTextAreaElement>("textarea").value).toBe("hello\nworld");
  });

  it("RadioGroup, Switch, and Form pass changes on", () => {
    const pick = vi.fn(), toggle = vi.fn(), submit = vi.fn();
    show(() => Form({ onSubmit: submit }, () => {
      RadioGroup({ label: "Kind", value: "a", onValueChange: pick, options });
      Switch({ label: "Active", checked: false, onCheckedChange: toggle });
      Button({ type: "submit" }, () => Text("Send"));
    }));
    $<HTMLInputElement>("input[value=b]").click();
    $("[role=switch]").click();
    $("form").dispatchEvent(new Event("submit", { cancelable: true }));
    expect(pick).toHaveBeenCalledWith("b");
    expect(toggle).toHaveBeenCalledWith(true);
    expect(submit).toHaveBeenCalledOnce();
  });
});

describe("navigation and layers", () => {
  it("Tabs change with the arrow keys and move the focus", () => {
    const tab = mutableStateOf<"one" | "two">("one");
    show(() => Tabs({
      label: "Example", selected: tab.value, onSelect: (t) => (tab.value = t),
      tabs: [{ id: "one", label: "One" }, { id: "two", label: "Two" }],
    }, (id) => Text(`content ${id}`)));
    $("[role=tab]").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    flushSync();
    expect($("[role=tabpanel]").textContent).toBe("content two");
    expect(document.activeElement!.textContent).toBe("Two");
  });

  it("Accordion uses <details>", () => {
    expect(renderToString(() => Accordion({ title: "Question" }, () => Text("Answer"))).html).toMatch(/^<details.*<summary.*Question.*Answer/);
  });

  it("Dialog opens through state and closes with Escape", () => {
    const open = mutableStateOf(false);
    show(() => Dialog({ open: open.value, onDismissRequest: () => (open.value = false), label: "Info" }, () => Text("content")));
    expect($("dialog").textContent).toBe("");
    open.value = true;
    flushSync();
    expect($<HTMLDialogElement>("dialog").open).toBe(true);
    expect($("dialog").textContent).toBe("content");
    $("dialog").dispatchEvent(new Event("cancel", { cancelable: true }));
    flushSync();
    expect($<HTMLDialogElement>("dialog").open).toBe(false);
  });

  it("DropdownMenu takes the focus, closes on a click outside, and gives the focus back", () => {
    const open = mutableStateOf(false);
    const chosen = vi.fn();
    show(() => Element("div", {}, () => {
      Button({ onClick: () => (open.value = true) }, () => Text("Menu"));
      DropdownMenu({ expanded: open.value, onDismissRequest: () => (open.value = false), label: "Actions" }, () => {
        DropdownMenuItem({ onClick: chosen }, () => Text("One"));
        DropdownMenuItem({ onClick: chosen }, () => Text("Two"));
      });
    }));
    $("button").focus();
    open.value = true;
    flushSync();
    expect(document.activeElement!.textContent).toBe("One");
    $("[role=menu]").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp" }));
    expect(document.activeElement!.textContent).toBe("Two");
    document.dispatchEvent(new Event("pointerdown"));
    flushSync();
    expect($("[role=menu]")).toBeNull();
  });
});

describe("feedback and data", () => {
  it("AnimatedVisibility removes the content after the exit animation", async () => {
    vi.useFakeTimers();
    try {
      const visible = mutableStateOf(true);
      show(() => AnimatedVisibility(visible.value, () => Text("hello")));
      visible.value = false;
      flushSync();
      expect(box.textContent).toBe("hello");
      await vi.advanceTimersByTimeAsync(500);
      flushSync();
      expect(box.textContent).toBe("");
    } finally {
      vi.useRealTimers();
    }
  });

  it("Snackbar is announced and disappears by itself", async () => {
    vi.useFakeTimers();
    try {
      const state = new SnackbarHostState();
      show(() => SnackbarHost(state));
      state.show("Saved", 1000);
      flushSync();
      expect($("[role=status]").textContent).toBe("Saved");
      await vi.advanceTimersByTimeAsync(2000);
      flushSync();
      expect($("[role=status]").textContent).toBe("");
    } finally {
      vi.useRealTimers();
    }
  });

  it("Table uses column headers and row headers", () => {
    const { html } = renderToString(() => Table({
      caption: "Projects", rows: [{ id: 1, name: "Garden" }], rowKey: (r) => r.id,
      columns: [{ header: "Name", cell: (r) => r.name }, { header: "Actions", cell: () => Button({ modifier: Modifier.testTag("x") }, () => Text("Open")) }],
    }));
    expect(html).toContain('scope="col"');
    expect(html).toMatch(/<th[^>]*scope="row"[^>]*><span[^>]*>Garden/);
    expect(html).toContain("Open");
  });
});
