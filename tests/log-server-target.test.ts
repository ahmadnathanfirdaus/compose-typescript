import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { configureLog, flushLog, Log, serverLogTarget, type ServerLogOptions } from "../src/log/index.ts";

interface Sent { page: string; dropped: number; entries: { n: number; level: string; tag: string; message: string; details?: any[]; path: string }[] }
let answer: () => Response | Promise<Response>;
/** Requests that got no answer yet. */
let open: ((response: Response) => void)[] = [];
const noAnswer = () => new Promise<Response>((resolve) => void open.push(resolve));
const answerAll = () => open.splice(0).forEach((resolve) => resolve(new Response()));
let isOnline = true;
const send = vi.fn((_url: string, _init: RequestInit) => Promise.resolve().then(answer));
const sent = (): Sent[] => send.mock.calls.map(([, init]) => JSON.parse(init.body as string));
const numbers = () => sent().map((s) => s.entries.map((e) => e.n));
const start = (options: Partial<ServerLogOptions> = {}) => configureLog({ level: "v", targets: [serverLogTarget({ url: "/api/log", ...options })] });
const hide = () => {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
  document.dispatchEvent(new Event("visibilitychange"));
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", send);
  vi.stubGlobal("Request", class { static { Object.assign(this.prototype, { keepalive: true }); } });
  vi.spyOn(navigator, "onLine", "get").mockImplementation(() => isOnline);
  vi.spyOn(Math, "random").mockReturnValue(0.999999);
  send.mockClear();
  answer = () => new Response(null, { status: 204 });
  isOnline = true;
});
afterEach(async () => {
  answer = () => new Response(null, { status: 204 });
  isOnline = true;
  answerAll();
  await flushLog(); // targets of earlier tests still listen to the page
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("serverLogTarget", () => {
  it("sends what was collected in one request, without v, d, and secrets", async () => {
    start({ headers: () => ({ "X-App": "1.2" }) });
    Log.d("Cart", "for me");
    Log.i("Cart", "added", { id: 7, token: "abc" });
    Log.e("Cart", "failed", new Error("sold out"));
    expect(send).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0]).toMatchObject(["/api/log", { method: "POST", keepalive: true, headers: { "X-App": "1.2", "Content-Type": "application/json" } }]);
    expect(sent()[0]).toMatchObject({
      dropped: 0, page: expect.any(String),
      entries: [
        { n: 1, level: "info", tag: "Cart", message: "added", details: [{ id: 7, token: "[hidden]" }], path: location.pathname },
        { n: 2, level: "error", message: "failed", details: [{ name: "Error", message: "sold out", stack: expect.stringContaining("at ") }] },
      ],
    });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(send).toHaveBeenCalledOnce();
  });

  it("takes a picture of the details when they are logged", async () => {
    start();
    const item = { name: "Tea" };
    Log.i("Cart", "added", item);
    item.name = "Coffee";
    await flushLog();
    expect(sent()[0]!.entries[0]!.details).toEqual([{ name: "Tea" }]);
  });

  it("sends sooner when there is much, but one request at a time", async () => {
    start();
    answer = noAnswer;
    for (let i = 0; i < 60; i++) Log.i("Cart", "x");
    await vi.advanceTimersByTimeAsync(1_000);
    for (let i = 0; i < 200; i++) Log.i("Cart", "y");
    await vi.advanceTimersByTimeAsync(20_000);
    expect(send).toHaveBeenCalledOnce();
    answerAll();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("repeats what failed, in order, with longer and longer pauses", async () => {
    start();
    answer = () => { throw new TypeError("Failed to fetch"); };
    Log.i("Cart", "one");
    await vi.advanceTimersByTimeAsync(5_000);
    Log.i("Cart", "two");
    await vi.advanceTimersByTimeAsync(9_000);
    expect(send).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(send).toHaveBeenCalledTimes(2);
    answer = () => new Response(null, { status: 503 });
    await vi.advanceTimersByTimeAsync(20_000);
    answer = () => new Response();
    await vi.advanceTimersByTimeAsync(40_000);
    expect(numbers()).toEqual([[1], [1, 2], [1, 2], [1, 2]]);
    await vi.advanceTimersByTimeAsync(3_600_000);
    expect(send).toHaveBeenCalledTimes(4);
  });

  it("does not repeat what the server refuses, but tells how much was lost", async () => {
    start();
    answer = () => new Response(null, { status: 413 });
    Log.i("Cart", "one");
    await flushLog();
    answer = () => new Response();
    Log.i("Cart", "two");
    await flushLog();
    expect(sent().map((s) => [s.dropped, s.entries.length])).toEqual([[0, 1], [1, 1]]);
  });

  it("waits while offline, keeps the newest, and sends soon after", async () => {
    start({ maxWaiting: 3 });
    isOnline = false;
    for (let i = 0; i < 10; i++) Log.i("Cart", "x");
    await vi.advanceTimersByTimeAsync(3_600_000);
    expect(send).not.toHaveBeenCalled();
    isOnline = true;
    window.dispatchEvent(new Event("online"));
    await vi.advanceTimersByTimeAsync(1_000);
    expect(numbers()).toEqual([[8, 9, 10]]);
    expect(sent()[0]!.dropped).toBe(7);
  });

  it("sends right away when the page is hidden, also next to a request on its way, but not more than browsers allow", async () => {
    start();
    answer = noAnswer;
    Log.i("Cart", "first");
    await vi.advanceTimersByTimeAsync(5_000);
    for (let i = 0; i < 40; i++) Log.i("Cart", "é".repeat(2_000));
    hide();
    expect(send.mock.calls.length).toBeGreaterThan(1);
    const bytes = send.mock.calls.map(([, init]) => new TextEncoder().encode(init.body as string).length);
    expect(bytes.reduce((sum, n) => sum + n)).toBeLessThan(65_536);
  });

  it("uses the beacon where requests cannot outlive the page", async () => {
    const beacon = vi.fn((_url: string, _body: Blob) => true);
    vi.stubGlobal("Request", class {});
    Object.defineProperty(navigator, "sendBeacon", { value: beacon, configurable: true });
    start();
    Log.i("Cart", "bye");
    hide();
    expect(beacon).toHaveBeenCalledOnce();
    expect(beacon.mock.calls[0]![1].type).toBe("application/json");
    expect(JSON.parse(await beacon.mock.calls[0]![1].text()).entries[0].message).toBe("bye");
    await vi.advanceTimersByTimeAsync(60_000);
    expect(send).not.toHaveBeenCalled();
  });

  it("never logs its own failures", async () => {
    const shown = (["log", "info", "warn", "error"] as const).map((m) => vi.spyOn(console, m));
    start({ headers: () => { throw new Error("no token"); } });
    Log.e("Cart", "x");
    await vi.advanceTimersByTimeAsync(600_000);
    expect(send).not.toHaveBeenCalled();
    for (const spy of shown) expect(spy).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(1);
  });

  it("cuts details that are too large", async () => {
    start();
    Log.i("Cart", "x", Array.from({ length: 400 }, () => "y".repeat(100)));
    await flushLog();
    expect((send.mock.calls[0]![1].body as string).length).toBeLessThan(9_000);
  });
});
