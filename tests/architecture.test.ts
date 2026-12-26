import { describe, expect, it, vi } from "vitest";
import {
  LaunchedEffect, UiState, ViewModel, flushSync, mutableStateOf, rememberViewModel, renderComposable, renderToString,
} from "../src/framework.ts";
import { Text } from "../src/ui/index.ts";
import { HttpError, createHttpClient } from "../src/network/index.ts";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe("ViewModel", () => {
  class CounterViewModel extends ViewModel {
    readonly uiState = mutableStateOf<UiState<number>>(UiState.loading);
    signal?: AbortSignal;
    cleared = false;
    constructor(private readonly ready: Promise<number>) {
      super();
      this.viewModelScope.launch(async (signal) => {
        this.signal = signal;
        this.uiState.value = UiState.success(await this.ready);
      });
    }
    protected override onCleared() { this.cleared = true; }
  }

  it("survives recomposition, and is cleared when the screen closes", async () => {
    let vm!: CounterViewModel;
    let created = 0;
    const box = document.createElement("div");
    const app = renderComposable(box, () => {
      vm = rememberViewModel(() => { created++; return new CounterViewModel(Promise.resolve(7)); });
      const s = vm.uiState.value;
      Text(s.status === "success" ? `content ${s.data}` : s.status);
    });
    expect(box.textContent).toBe("loading");
    await new Promise((r) => setTimeout(r, 0));
    flushSync();
    expect([box.textContent, created]).toEqual(["content 7", 1]);
    app.dispose();
    expect([vm.signal!.aborted, vm.cleared]).toEqual([true, true]);
  });

  it("does not run launch() while exporting HTML", () => {
    let vm!: CounterViewModel;
    renderToString(() => {
      vm = rememberViewModel(() => new CounterViewModel(Promise.resolve(1)));
      LaunchedEffect(1, () => { throw new Error("must not run"); });
    });
    expect(vm.signal).toBeUndefined();
  });

  it("a cancelled job does not affect other jobs", async () => {
    class Empty extends ViewModel {}
    const vm = new Empty();
    const seen: string[] = [];
    vm.viewModelScope.launch(async (s) => { await null; if (!s.aborted) seen.push("a"); }).cancel();
    vm.viewModelScope.launch(async (s) => { await null; if (!s.aborted) seen.push("b"); });
    await new Promise((r) => setTimeout(r, 0));
    expect(seen).toEqual(["b"]);
  });
});

describe("HttpClient", () => {
  const client = (fetch: (url: string, init: RequestInit) => Promise<Response>, more = {}) =>
    createHttpClient({ baseUrl: "http://api.test/", retryDelayMillis: 1, fetch, ...more });

  it("builds the URL and sends JSON", async () => {
    const fetch = vi.fn(async (_url: string, _init: RequestInit) => json({ ok: true }));
    await client(fetch).get("/items", { query: { q: "a b", page: 2, empty: "", nothing: null } });
    await client(fetch).post("items", { name: "x" });
    expect(fetch.mock.calls[0][0]).toBe("http://api.test/items?q=a+b&page=2");
    expect(fetch.mock.calls[1][1]).toMatchObject({ method: "POST", body: '{"name":"x"}' });
  });

  it("retries a GET that failed temporarily, but never a POST", async () => {
    const flaky = () => {
      let n = 0;
      return vi.fn(async () => (++n < 3 ? json({}, 503) : json("done")));
    };
    const get = flaky(), post = flaky();
    expect(await client(get).get("/")).toBe("done");
    expect(get).toHaveBeenCalledTimes(3);
    await expect(client(post).post("/", {})).rejects.toMatchObject({ kind: "status", status: 503 });
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("tells kinds of failure apart", async () => {
    const hang = (_: string, init: RequestInit) =>
      new Promise<Response>((_ok, no) => init.signal!.addEventListener("abort", () => no(init.signal!.reason)));
    const none = { retries: 0 };
    await expect(client(async () => json({ field: "email" }, 422), none).get("/")).rejects.toMatchObject({ kind: "status", body: { field: "email" } });
    await expect(client(async () => new Response("<html>"), none).get("/")).rejects.toMatchObject({ kind: "parse" });
    await expect(client(async () => { throw new TypeError("x"); }, none).get("/")).rejects.toMatchObject({ kind: "network" });
    await expect(client(hang, { ...none, timeoutMillis: 5 }).get("/")).rejects.toMatchObject({ kind: "timeout" });
  });

  it("passes a cancellation by the caller on as it is, and stops retrying", async () => {
    const c = new AbortController();
    const fetch = vi.fn(async () => { c.abort(new Error("cancelled")); throw new TypeError("x"); });
    const failure = await client(fetch).get("/", { signal: c.signal }).catch((e: Error) => e) as Error;
    expect(failure).not.toBeInstanceOf(HttpError);
    expect(failure.message).toBe("cancelled");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
