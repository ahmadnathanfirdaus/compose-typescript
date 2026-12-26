import { describe, expect, it, vi } from "vitest";
import { BasicSnackbarHost, BasicText, Element, SnackbarHostState, renderToString, type Content } from "../src/framework.ts";
import { $, button, focused, pointer, press, show, useScreen, wait } from "./basic-overlay-behavior.ts";

const Host = (state: SnackbarHostState): Content => () => BasicSnackbarHost(state, {}, (message, { act, dismiss }) => {
  BasicText(message.text);
  if (message.action) Element("button", { text: message.action.label, on: { click: act } });
  if (message.dismissLabel) Element("button", { text: message.dismissLabel, on: { click: dismiss } });
});
const layer = () => $("[popover]");

describe("BasicSnackbarHost", () => {
  useScreen();
  it("is an empty place for announcements in the exported HTML", () => {
    expect(renderToString(Host(new SnackbarHostState())).html).toMatch(/^<div role="status" aria-live="polite"><div [^>]*popover="manual"[^>]*><\/div><\/div>$/);
  });

  it("shows a message for five seconds, and longer while somebody is reading it", () => {
    vi.useFakeTimers();
    const state = new SnackbarHostState();
    show(Host(state));
    state.show("Saved");
    wait(0);
    expect(layer().textContent).toBe("Saved");
    layer().dispatchEvent(new PointerEvent("pointerenter"));
    wait(20_000);
    expect(state.visible.value).toBe(true);
    layer().dispatchEvent(new PointerEvent("pointerleave"));
    wait(4900);
    expect(state.visible.value).toBe(true);
    wait(200);
    expect(state.visible.value).toBe(false);
  });

  it("keeps a message with an action, does what its button says, and gives the focus back", () => {
    vi.useFakeTimers();
    const [state, undo] = [new SnackbarHostState(), vi.fn()];
    show(() => { Element("button", { text: "Delete" }); Host(state)(); });
    button("Delete").focus();
    state.show({ text: "Deleted", action: { label: "Undo", onClick: undo }, dismissLabel: "Close" });
    wait(60_000);
    expect(state.visible.value).toBe(true);
    button("Undo").focus();
    button("Undo").click();
    press(document.body, "Shift");
    expect([undo.mock.calls.length, state.visible.value, focused()]).toEqual([1, false, "Delete"]);
    state.show({ text: "Deleted", dismissLabel: "Close" });
    wait(0);
    pointer(document.body, "move");
    button("Close").click();
    expect(state.visible.value).toBe(false);
  });
});
