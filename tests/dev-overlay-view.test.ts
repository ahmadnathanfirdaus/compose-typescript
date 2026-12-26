import { afterEach, describe, expect, it, vi } from "vitest";
import { createErrorOverlay, type ShownError } from "../src/dev/overlay.ts";

const failure = (message: string, more: Partial<ShownError> = {}): ShownError => ({
  title: "Error while composing", name: "Error", message, cause: null, stack: "", help: null, handledBy: null, during: "compose", package: null,
  composables: ["HomePage", "Column", "Card"], count: 1,
  place: {
    file: "/app/src/pages/index.ts", line: 5, column: 3, name: "src/pages/index.ts:5:3", caret: 2,
    code: [{ line: 4, text: "const HomePage = () => {" }, { line: 5, text: "  <b>boom</b>;" }, { line: 6, text: "};" }],
  },
  ...more,
});
const root = () => document.querySelector("compose-typescript-errors")?.shadowRoot ?? null;
const dialog = () => root()!.querySelector("dialog")!;
const note = () => root()!.querySelector("aside")!;
const press = (name: string) => [...root()!.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent) === name)!.click();

let overlay = createErrorOverlay();
afterEach(() => {
  overlay.clear();
  overlay = createErrorOverlay();
  document.body.replaceChildren();
});

describe("the error overlay", () => {
  it("shows the message, the place, and the composables around it, all as plain text", () => {
    overlay.show(failure("Something <i>broke</i>", { help: "Do this instead.", cause: "the reason", package: "fancy-cards" }));
    expect(dialog().open).toBe(true);
    const text = dialog().textContent!;
    for (const part of ["Something <i>broke</i>", "Do this instead.", "Caused by: the reason", "fancy-cards", "Inside HomePage > Column > Card"]) expect(text).toContain(part);
    expect(root()!.querySelector(".marked")!.textContent).toBe("Error here: 5  <b>boom</b>;");
    expect(root()!.querySelector(".caret")!.textContent).toBe("  ^");
    expect(dialog().getAttribute("aria-labelledby")).toBe("title");
  });

  it("opens the place in the editor", () => {
    const fetch = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response());
    overlay.show(failure("a"));
    press("Open src/pages/index.ts:5:3 in the editor");
    expect(fetch).toHaveBeenCalledWith("/__open-in-editor?file=%2Fapp%2Fsrc%2Fpages%2Findex.ts%3A5%3A3");
    fetch.mockRestore();
  });

  it("pages through several errors, and does not leave the first one by itself", () => {
    overlay.show(failure("first"));
    overlay.show(failure("second"));
    overlay.show(failure("second"));
    const message = () => root()!.querySelector(".message")!.textContent;
    expect([message(), root()!.querySelector("nav")!.textContent]).toEqual(["first", "‹1 of 2›"]);
    press("Next error");
    expect(message()).toBe("second");
    press("Next error");
    expect(message()).toBe("first");
  });

  it("moves the focus into the dialog, and back when it closes", () => {
    const button = document.body.appendChild(document.createElement("button"));
    button.focus();
    overlay.show(failure("a"));
    expect(root()!.activeElement).toBe(dialog());
    press("Close");
    expect(root()).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it("only leaves a note when an ErrorBoundary stepped in", () => {
    const button = document.body.appendChild(document.createElement("button"));
    button.focus();
    overlay.show(failure("quiet", { handledBy: "boundary" }));
    expect([dialog().open, note().hidden, document.activeElement === button]).toEqual([false, false, true]);
    press("Handled error: quiet");
    expect([dialog().open, note().hidden]).toEqual([true, true]);
    press("Close");
    expect([dialog().open, note().hidden]).toEqual([false, false]);
    press("Dismiss");
    expect(root()).toBeNull();
  });

  it("covers the page when the error screen of the app stepped in", () => {
    overlay.show(failure("gone", { handledBy: "screen" }));
    expect(dialog().open).toBe(true);
  });

  it("keeps its keys from the page", () => {
    const onKey = vi.fn();
    document.addEventListener("keydown", onKey);
    overlay.show(failure("a"));
    dialog().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, composed: true }));
    expect(onKey).not.toHaveBeenCalled();
    document.removeEventListener("keydown", onKey);
  });
});
