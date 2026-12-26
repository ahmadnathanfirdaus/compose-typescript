import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  BasicText, BasicTransferButton, BasicTransferList, BasicTransferOptions, BasicTriStateCheckbox, mutableStateOf, renderToString, type BasicTransferListProps, type Content, type TransferSide,
} from "../src/framework.ts";
import { $, all, click, press, show, useScreen, wait } from "./basic-overlay-behavior.ts";

interface City { id: number; label: string; enabled?: boolean }
const CITIES: City[] = ["Ambon", "Bandung", "Cirebon", "Denpasar", "Ende"].map((label, id) => ({ id, label, enabled: label !== "Cirebon" }));
const value = mutableStateOf<number[]>([]);
const List = (more: Partial<BasicTransferListProps<City, number>> = {}): Content => () => BasicTransferList<City, number>({
  options: CITIES, value: value.value, onValueChange: (next) => { value.value = next; }, labels: { available: "All cities", chosen: "Trip" }, ...more,
}, (state) => {
  for (const side of ["available", "chosen"] as const) {
    const { allChecked, checkAll, checkedCount, count } = state[side];
    BasicTriStateCheckbox({ state: allChecked, onClick: () => checkAll(allChecked !== "on"), contentDescription: `${checkedCount}/${count}` });
    BasicTransferOptions<City>({ side }, (city, { isChecked }) => BasicText(`${isChecked ? "✓ " : ""}${city.label}`));
  }
  for (const to of ["chosen", "available"] as const) for (const all of [false, true]) BasicTransferButton({ to, all }, () => BasicText(">"));
});
const box = (side: TransferSide) => all("[role=listbox]")[side === "available" ? 0 : 1];
const texts = (side: TransferSide) => [...box(side).children].map((x) => x.textContent);
const option = (text: string) => all("[role=option]").find((x) => x.textContent!.endsWith(text))!;
const to = (name: string) => $(`button[aria-label="${name}"]`);
const active = () => document.activeElement as HTMLElement;

describe("BasicTransferList", () => {
  useScreen();
  beforeEach(() => { value.value = [3]; });

  it("has two named lists in the exported HTML, and sends what was chosen with a form", () => {
    const { html } = renderToString(List({ name: "city" }));
    expect([...html.matchAll(/role="listbox" aria-label="([^"]+)" aria-multiselectable="true"/g)].map(([, name]) => name)).toEqual(["All cities", "Trip"]);
    expect(html.match(/role="option"/g)).toHaveLength(5);
    expect(html).toContain('<input type="hidden" name="city" value="3">');
    expect(html).toContain('aria-label="Move selected to Trip" aria-disabled="true"');
  });

  it("moves what is marked, in the order in which it was chosen, and says so", () => {
    vi.useFakeTimers();
    show(List());
    expect([texts("available"), texts("chosen")]).toEqual([["Ambon", "Bandung", "Cirebon", "Ende"], ["Denpasar"]]);
    const button = to("Move selected to Trip");
    expect(button.getAttribute("aria-disabled")).toBe("true");
    click(button);
    expect(value.value).toEqual([3]);
    click(option("Ende"));
    click(option("Ambon"));
    expect([option("Ende").getAttribute("aria-selected"), button.getAttribute("aria-disabled")]).toEqual(["true", null]);
    button.focus();
    click(button);
    expect([value.value, texts("available"), texts("chosen")]).toEqual([[3, 0, 4], ["Bandung", "Cirebon"], ["Denpasar", "Ambon", "Ende"]]);
    // Nothing is marked any more, and the focus is still there.
    expect([active() === button, button.getAttribute("aria-disabled")]).toEqual([true, "true"]);
    wait(100);
    expect(document.querySelector("[role=status]")!.textContent).toBe("2 moved to Trip");
    click(option("Denpasar"));
    click(to("Move selected to All cities"));
    expect(value.value).toEqual([0, 4]);
  });

  it("moves everything that can be moved", () => {
    show(List());
    click(to("Move all to Trip"));
    expect([value.value, texts("available")]).toEqual([[3, 0, 1, 4], ["Cirebon"]]);
    click(to("Move all to All cities"));
    expect(value.value).toEqual([]);
  });

  it("is used from the keyboard", () => {
    show(List());
    expect(all("[role=listbox]").map((list) => list.querySelectorAll("[tabindex='0']").length)).toEqual([1, 1]);
    option("Ambon").focus();
    press(active(), " ");
    expect(option("Ambon").getAttribute("aria-selected")).toBe("true");
    press(active(), "ArrowDown");
    expect(active().textContent).toBe("Bandung");
    press(active(), "e");
    expect(active().textContent).toBe("Ende");
    press(active(), "ArrowDown");
    expect(active().textContent).toBe("Ende");
    press(active(), "Home");
    press(active(), "ArrowDown", { shiftKey: true });
    press(active(), "ArrowDown", { shiftKey: true });
    // One that is switched off can be reached, and not marked.
    expect(texts("available")).toEqual(["✓ Ambon", "✓ Bandung", "Cirebon", "Ende"]);
    press(active(), "a", { ctrlKey: true });
    expect(texts("available")).toEqual(["✓ Ambon", "✓ Bandung", "Cirebon", "✓ Ende"]);
    press(active(), "a", { ctrlKey: true });
    expect(texts("available")).toEqual(["Ambon", "Bandung", "Cirebon", "Ende"]);
  });

  it("Shift and a press mark everything from the last one", () => {
    show(List());
    click(option("Ambon"));
    option("Ende").dispatchEvent(new MouseEvent("click", { bubbles: true, shiftKey: true }));
    press(document.body, "Shift");
    expect(texts("available")).toEqual(["✓ Ambon", "✓ Bandung", "Cirebon", "✓ Ende"]);
  });

  it("tells a heading how many there are, and marks all of them", () => {
    show(List());
    const heading = () => $<HTMLInputElement>("input[type=checkbox]");
    expect(heading().getAttribute("aria-label")).toBe("0/4");
    click(option("Ambon"));
    expect([heading().getAttribute("aria-label"), heading().indeterminate]).toEqual(["1/4", true]);
    heading().click();
    press(document.body, "Shift");
    expect([heading().getAttribute("aria-label"), heading().checked]).toEqual(["3/4", true]);
  });

  it("does nothing while it is switched off", () => {
    show(List({ enabled: false }));
    click(option("Ambon"));
    click(to("Move all to Trip"));
    expect([value.value, texts("available")[0], option("Ambon").getAttribute("aria-disabled")]).toEqual([[3], "Ambon", "true"]);
  });

  it("takes objects of the app", () => {
    const { html } = renderToString(() => BasicTransferList({
      options: [{ code: "ID", name: "Indonesia" }], value: ["ID"], onValueChange: () => {}, optionId: (c) => c.code, optionLabel: (c) => c.name, labels: { available: "All", chosen: "Mine" },
    }, () => BasicTransferOptions<{ name: string }>({ side: "chosen" }, (c) => BasicText(c.name))));
    expect(html).toContain("Indonesia");
  });
});
