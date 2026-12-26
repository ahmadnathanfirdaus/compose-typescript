import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CompositionLocalProvider, Element, UiState, flushSync, mutableStateOf, rememberDelayedVisible, renderComposable, renderToString,
  type Composition, type Content,
} from "../src/framework.ts";
import {
  CircularProgressIndicator, LinearProgressIndicator, LoadingOverlay, LocalLoadingLabels, NavigationProgress, SkeletonAvatar, SkeletonCard,
  SkeletonListItem, SkeletonTable, SkeletonText, Table, Text, UiStateContent, type UiStateContentProps,
} from "../src/ui/index.ts";
import { renderWithRouter } from "../src/testing/index.ts";

let box: HTMLElement;
let app: Composition | undefined;
beforeEach(() => {
  vi.useFakeTimers();
  document.body.innerHTML = "";
  box = document.createElement("div");
  document.body.append(box);
});
afterEach(() => {
  app?.dispose();
  app = undefined;
  vi.useRealTimers();
});
const show = (content: Content) => (app = renderComposable(box, content));
const $ = <E extends HTMLElement>(sel: string) => box.querySelector<E>(sel)!;
const wait = async (millis: number) => {
  await vi.advanceTimersByTimeAsync(millis);
  flushSync();
};
const spoken = () => $("[role=status]").textContent;
/** What people see, without the words for screen readers. */
const seen = () => {
  const copy = box.cloneNode(true) as HTMLElement;
  copy.querySelectorAll("[role=status]").forEach((el) => el.remove());
  return copy.textContent;
};
const labels = { loading: "Loading", loaded: "Loaded", empty: "Nothing here", failed: "Failed", retry: "Try again" };

describe("rememberDelayedVisible", () => {
  const setup = () => {
    const active = mutableStateOf(false);
    show(() => { Text(rememberDelayedVisible(active.value).value ? "on" : "off"); });
    const set = (value: boolean) => {
      active.value = value;
      flushSync();
    };
    return set;
  };

  it("stays off for work that is done quickly", async () => {
    const set = setup();
    set(true);
    await wait(250);
    set(false);
    await wait(1000);
    expect(box.textContent).toBe("off");
  });

  it("stays on long enough to be seen, and turns off at once after that", async () => {
    const set = setup();
    set(true);
    await wait(299);
    expect(box.textContent).toBe("off");
    await wait(1);
    expect(box.textContent).toBe("on");
    set(false);
    await wait(400);
    expect(box.textContent).toBe("on");
    await wait(100);
    expect(box.textContent).toBe("off");

    set(true);
    await wait(2000);
    set(false);
    expect(box.textContent).toBe("off");
  });
});

describe("UiStateContent", () => {
  const setup = (first: UiState<string[]>, more: Partial<UiStateContentProps<string[]>> = {}) => {
    const state = mutableStateOf<UiState<string[]>>(first);
    show(() => UiStateContent({ state: state.value, labels, ...more }, (items) => Text(items.join())));
    return async (next: UiState<string[]>) => {
      state.value = next;
      flushSync();
    };
  };

  it("shows the indicator late, keeps it for a moment, and says both once", async () => {
    const set = setup(UiState.loading);
    expect([seen(), $("[role=progressbar]")]).toEqual(["", null]);
    await wait(300);
    expect($("[role=progressbar]").getAttribute("aria-label")).toBe("Loading");
    expect([spoken(), $("[aria-busy]") !== null]).toEqual(["Loading", true]);
    await set(UiState.success(["a"]));
    expect(seen()).toBe("");
    await wait(500);
    expect([seen(), spoken(), $("[aria-busy]")]).toEqual(["a", "Loaded", null]);
    await wait(5000);
    expect(spoken()).toBe("");
  });

  it("is silent about an answer that came at once", async () => {
    const set = setup(UiState.loading);
    await wait(100);
    await set(UiState.success(["a"]));
    expect([seen(), spoken()]).toEqual(["a", ""]);
  });

  it("offers a retry, and does not blink when that is quick", async () => {
    const retry = vi.fn();
    const set = setup(UiState.error(new Error("x"), retry));
    expect([seen(), spoken()]).toEqual(["FailedTry again", "Failed"]);
    $("button").click();
    expect(retry).toHaveBeenCalledOnce();
    await set(UiState.loading);
    await wait(100);
    expect(seen()).toBe("FailedTry again");
    await set(UiState.success([]));
    expect(seen()).toBe("Nothing here");
  });

  it("keeps old data while refreshing and after a failed refresh", async () => {
    const onRetry = vi.fn();
    const before = UiState.success(["a"]);
    const set = setup(before, { onRetry });
    await set(UiState.refreshing(before));
    await wait(300);
    expect([seen(), $("progress") !== null]).toEqual(["a", true]);
    await set(UiState.failed(before, new Error("x")));
    await wait(1000);
    expect([seen(), $("progress")]).toEqual(["FailedTry againa", null]);
    $("button").click();
    expect(onRetry).toHaveBeenCalledOnce();
    expect(UiState.failed(UiState.loading, "x")).toEqual({ status: "error", error: "x" });
    expect(UiState.refreshing(UiState.error("x"))).toEqual({ status: "loading" });
  });

  it("lets every part be replaced", async () => {
    const failed = vi.fn((error: unknown) => Text(`oops ${error}`));
    const set = setup(UiState.success([]), { empty: () => Text("none"), loading: () => Text("wait"), failed, isEmpty: (items) => items.length < 2 });
    expect(seen()).toBe("none");
    await set(UiState.loading);
    await wait(300);
    expect(seen()).toBe("wait");
    await set(UiState.error("x"));
    await wait(500);
    expect(seen()).toBe("oops x");
  });

  it("takes words from the app, and reports missing ones while developing", () => {
    show(() => CompositionLocalProvider([LocalLoadingLabels.provides(labels)], () => UiStateContent({ state: UiState.success([]) }, () => {})));
    expect(seen()).toBe("Nothing here");
    expect(() => renderToString(() => UiStateContent({ state: UiState.loading }, () => {}))).toThrow(/loading, failed, retry/);
  });

  it("exports the content without anything about loading", () => {
    const App = () => UiStateContent({ state: UiState.success(["a"]), labels }, (items) => Text(items.join()));
    const { html } = renderToString(App);
    expect(html).toMatch(/<div class="[^"]*" role="status" aria-live="polite"><\/div><span[^>]*>a<\/span>/);
    box.innerHTML = html;
    show(App);
    expect(box.innerHTML).toBe(html);
  });
});

describe("LoadingOverlay", () => {
  it("blocks its content right away and gives the focus back", async () => {
    const active = mutableStateOf(false);
    show(() => LoadingOverlay({ active: active.value, label: "Saving" }, () => Element("button", { text: "Save" })));
    $("button").focus();
    active.value = true;
    flushSync();
    expect([$("[inert] button") !== null, spoken(), $("[role=progressbar]")]).toEqual([true, "", null]);
    await wait(300);
    expect([spoken(), $("[role=progressbar]").closest("[inert]")]).toEqual(["Saving", null]);
    $("button").blur();
    active.value = false;
    flushSync();
    expect([$("[inert]"), document.activeElement?.textContent]).toEqual([null, "Save"]);
  });

  it("covers the whole page with a dialog that cannot be dismissed", async () => {
    const active = mutableStateOf(true);
    show(() => LoadingOverlay({ active: active.value, label: "Saving" }));
    const dialog = $<HTMLDialogElement>("dialog");
    expect(dialog.open).toBe(true);
    const cancel = new Event("cancel", { cancelable: true });
    dialog.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    dialog.close();
    expect(dialog.open).toBe(true);
    await wait(300);
    expect(spoken()).toBe("Saving");
    active.value = false;
    flushSync();
    expect(dialog.open).toBe(false);
  });
});

it("NavigationProgress follows the router", async () => {
  const screen = renderWithRouter(() => NavigationProgress({ label: "Loading page" }));
  const line = () => screen.container.querySelector("[data-k-navigation]")!;
  expect(line().getAttribute("data-k-navigation")).toBe("done");
  screen.router.isNavigating.value = true;
  await wait(300);
  expect([line().getAttribute("data-k-navigation"), line().getAttribute("aria-label")]).toEqual(["loading", "Loading page"]);
  screen.router.isNavigating.value = false;
  await wait(300);
  expect([line().getAttribute("data-k-navigation"), line().getAttribute("aria-hidden")]).toEqual(["done", "true"]);
  screen.dispose();
});

describe("shapes and progress", () => {
  it("skeletons are hidden from screen readers and the same on every run", () => {
    const App = () => {
      SkeletonText({ lines: 2 });
      SkeletonAvatar();
      SkeletonListItem({ count: 2 });
      SkeletonCard({ hasHeader: true });
      SkeletonTable({ rows: 2, columns: 3 });
    };
    const { html, css } = renderToString(App);
    // 2 lines, 1 avatar, 2 rows of 3, a card of 3 + 1 + 3, and 3 table rows of 3.
    expect(html.match(/data-k-skeleton/g)).toHaveLength(2 + 1 + 6 + 7 + 9);
    expect(html.match(/aria-hidden="true"/g)).toHaveLength(25);
    expect(css).toMatch(/prefers-reduced-motion:no-preference\)\{\[data-k-skeleton\]::after/);
    expect(renderToString(App).html).toBe(html);
  });

  it("both indicators can show how far something is", () => {
    show(() => {
      CircularProgressIndicator({ label: "a", progress: 0.256 });
      CircularProgressIndicator({ label: "b" });
      LinearProgressIndicator({ label: "c", progress: 0.5, valueText: "1 of 2" });
      LinearProgressIndicator({ label: "d" });
    });
    const [a, b, c, d] = ["a", "b", "c", "d"].map((label) => $(`[aria-label=${label}]`));
    expect([a.getAttribute("aria-valuenow"), a.querySelectorAll("circle")[1].getAttribute("stroke-dashoffset")]).toEqual(["26", "74"]);
    expect(b.hasAttribute("aria-valuenow")).toBe(false);
    expect([c.getAttribute("value"), c.getAttribute("aria-valuetext"), d.hasAttribute("value")]).toEqual(["0.5", "1 of 2", false]);
  });
});

describe("Table", () => {
  const columns = [{ header: "Name", cell: (r: { id: number }) => `row ${r.id}` }, { header: "Id", cell: (r: { id: number }) => r.id }];

  it("shows placeholder rows only when there is nothing yet, and says when it is empty", async () => {
    const rows = mutableStateOf<{ id: number }[]>([]);
    const loading = mutableStateOf(true);
    show(() => Table({ caption: "Rows", columns, rows: rows.value, rowKey: (r) => r.id, loading: loading.value, loadingRows: 3, labels, empty: "No rows" }));
    expect($("tbody").children).toHaveLength(0);
    await wait(300);
    expect([box.querySelectorAll("tbody tr[aria-hidden]").length, spoken()]).toEqual([3, "Loading"]);
    [loading.value, rows.value] = [false, [{ id: 1 }]];
    flushSync();
    await wait(500);
    expect($("tbody").textContent).toBe("row 11");
    loading.value = true;
    await wait(300);
    expect([$("tbody").textContent, $("progress") !== null, $("[aria-busy]") !== null]).toEqual(["row 11", true, true]);
    [loading.value, rows.value] = [false, []];
    await wait(1000);
    expect([$("tbody").textContent, $("tbody td").getAttribute("colspan"), spoken()]).toEqual(["No rows", "2", "No rows"]);
  });

  it("stays a single element without the newer options", () => {
    show(() => Table({ caption: "Rows", columns, rows: [], rowKey: (r) => r.id, empty: () => Text("None") }));
    expect([box.children.length, $("div").getAttribute("role"), $("tbody").textContent]).toEqual([1, "region", "None"]);
  });
});
