import { afterEach, describe, expect, it, vi } from "vitest";
import { flushSync, mutableStateOf, renderComposable, type Composition } from "../src/framework.ts";
import { Button, CodeBlock, EmptyState, Kbd, Rating, Text, Timeline } from "../src/ui/index.ts";

let app: Composition | undefined;
afterEach(() => app?.dispose());
const show = (content: () => void): HTMLElement => {
  const box = document.createElement("div");
  document.body.replaceChildren(box);
  app = renderComposable(box, content);
  return box;
};

describe("EmptyState", () => {
  it("is text with actions, and a heading only when asked for", () => {
    const box = show(() => EmptyState({ title: "No messages", text: "Yet", icon: () => Text("*"), actions: () => Button({}, () => Text("Write")) }));
    expect([...box.querySelectorAll("p")].map((p) => p.textContent)).toEqual(["No messages", "Yet"]);
    expect([box.querySelector("[aria-hidden=true]")!.textContent, box.querySelector("button")!.textContent]).toEqual(["*", "Write"]);
    app!.dispose();
    expect(show(() => EmptyState({ title: "Empty", titleAs: "h1" })).querySelector("h1")!.textContent).toBe("Empty");
  });
});

describe("Rating", () => {
  it("shows halves and says the exact number", () => {
    const stars = show(() => Rating({ label: "Food", value: 3.4 })).firstElementChild!;
    expect([stars.getAttribute("role"), stars.getAttribute("aria-label")]).toEqual(["img", "Food: 3.4 of 5"]);
    expect([...stars.children].map((star) => star.querySelectorAll("[data-k-star=on]").length)).toEqual([1, 1, 1, 1, 0]);
    expect(stars.children[3].querySelectorAll("path").length).toBe(2);
  });
  it("is a group of radio buttons that forms can send", () => {
    const value = mutableStateOf(0);
    const box = show(() => Rating({ label: "Food", value: value.value, onValueChange: (next) => { value.value = next; }, name: "food" }));
    const radios = [...box.querySelectorAll<HTMLInputElement>("fieldset input[type=radio]")];
    expect([box.querySelector("legend")!.textContent, radios.map((r) => r.getAttribute("aria-label")), radios.some((r) => r.checked)]).toEqual(["Food", ["1 of 5", "2 of 5", "3 of 5", "4 of 5", "5 of 5"], false]);
    radios[3].click();
    flushSync();
    expect([value.value, box.querySelectorAll("[data-k-star=on]").length, radios[3].name]).toEqual([4, 4, "food"]);
  });
});

describe("Timeline", () => {
  it("is a list with times that machines can read", () => {
    const box = show(() => Timeline({ label: "Delivery", items: [{ title: "Ordered", time: "2 May", dateTime: "2026-05-02", content: () => Text("Online") }, { title: "Sent" }] }));
    expect([box.querySelector("ol")!.getAttribute("aria-label"), box.querySelectorAll("li").length, box.querySelector("time")!.getAttribute("datetime")]).toEqual(["Delivery", 2, "2026-05-02"]);
    expect(box.querySelector("li")!.textContent).toBe("Ordered2 MayOnline");
  });
});

describe("Kbd", () => {
  const keys = (...args: Parameters<typeof Kbd>) => [...show(() => Kbd(...args)).querySelectorAll("kbd kbd")].map((el) => el.textContent);
  it("makes one key of every name", () => {
    expect([keys("Ctrl+K"), keys("+"), keys(["Ctrl", "+"])]).toEqual([["Ctrl", "K"], ["+"], ["Ctrl", "+"]]);
  });
  it("has words for signs", () => {
    const box = show(() => Kbd(["⌘", "K"], { contentDescription: "Command K" }));
    expect([...box.querySelectorAll("kbd kbd")].every((el) => el.getAttribute("aria-hidden") === "true")).toBe(true);
    expect(box.textContent).toContain("Command K");
  });
});

describe("CodeBlock", () => {
  it("copies the code, and says so for a moment", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn(async () => {});
    const clipboard = vi.spyOn(navigator, "clipboard", "get").mockReturnValue({ writeText } as unknown as Clipboard);
    const box = show(() => CodeBlock({ code: "bun test", language: "sh", copyLabel: "Copy", copiedLabel: "Copied" }));
    const button = box.querySelector("button")!;
    button.click();
    await vi.advanceTimersByTimeAsync(10);
    flushSync();
    expect([writeText.mock.calls, button.getAttribute("aria-label"), box.querySelector("[role=status]")!.textContent]).toEqual([[["bun test"]], "Copied", "Copied"]);
    await vi.advanceTimersByTimeAsync(3000);
    flushSync();
    expect(button.getAttribute("aria-label")).toBe("Copy");
    clipboard.mockRestore();
    vi.useRealTimers();
  });
  it("can be scrolled from the keyboard, and drawn by a highlighter", () => {
    const box = show(() => CodeBlock({ code: "let a", language: "ts", title: "a.ts", highlight: (code, language) => Text(`${language}: ${code}`) }));
    const pre = box.querySelector("pre")!;
    expect([pre.tabIndex, pre.getAttribute("aria-label"), pre.textContent, box.querySelector("figcaption")!.textContent]).toEqual([0, "a.ts", "ts: let a", "a.ts"]);
  });
});
