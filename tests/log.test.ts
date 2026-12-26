import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addLogTarget, configureLog, consoleLogTarget, flushLog, Log, logErrors, memoryLogTarget, type LogTarget } from "../src/log/index.ts";
import { reportError } from "../src/runtime/error-report.ts";
import { derivedStateOf, mutableStateOf } from "../src/runtime/state.ts";

const STORAGE_KEY = "compose-typescript:log";
const lines = memoryLogTarget();
const texts = () => lines.entries.map((e) => `${e.level.toUpperCase()}/${e.tag}: ${e.message}`);

let clock = 0;

beforeEach(() => {
  vi.useFakeTimers({ now: (clock += 3_600_000) }); // later than in the test before, so the storage is read again
  localStorage.clear();
  lines.clear();
  configureLog({ level: "v", targets: [lines] });
});
afterEach(() => {
  Log.setLevel(null, "Cart");
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Log", () => {
  it("writes level, tag, message, time, and the details as they are", () => {
    const [item, error] = [{ id: 7 }, new Error("sold out")];
    Log.v("Cart", "one");
    Log.d("Cart", "two");
    Log.i("Cart", "three");
    Log.w("Cart", "four", item);
    Log.e("Cart", "five", error, 5);
    expect(texts()).toEqual(["V/Cart: one", "D/Cart: two", "I/Cart: three", "W/Cart: four", "E/Cart: five"]);
    expect(lines.entries[3]!.details[0]).toBe(item);
    expect(lines.entries[4]).toMatchObject({ details: [error, 5], time: Date.now() });
  });

  it("lets through what is at or above the level, and a tag can have its own", () => {
    configureLog({ level: "w", tags: { Cart: "d" } });
    for (const tag of ["Cart", "Login"]) {
      Log.v(tag, "v");
      Log.d(tag, "d");
      Log.w(tag, "w");
    }
    expect(texts()).toEqual(["D/Cart: d", "W/Cart: w", "W/Login: w"]);
    expect([Log.isLoggable("i"), Log.isLoggable("i", "Cart"), Log.isLoggable("e", "Login")]).toEqual([false, true, true]);
    Log.setLevel(null, "Cart");
    expect(Log.isLoggable("i", "Cart")).toBe(false);
    Log.setLevel("none");
    expect(Log.isLoggable("e")).toBe(false);
  });

  it("only makes a text when somebody listens, and survives one that fails", () => {
    Log.setLevel("i");
    const message = vi.fn(() => "expensive");
    Log.d("Cart", message);
    expect(message).not.toHaveBeenCalled();
    Log.i("Cart", message);
    Log.i("Cart", () => { throw new Error("no cart"); });
    expect(message).toHaveBeenCalledOnce();
    expect(texts()).toEqual(["I/Cart: expensive", "I/Cart: (the message could not be made: Error: no cart)"]);
  });

  it("does not make whoever logs depend on the state in the message", () => {
    const [count, other] = [mutableStateOf(1), mutableStateOf(1)];
    const calculate = vi.fn(() => {
      Log.d("Cart", () => `count is ${count.value}`);
      return other.value;
    });
    const derived = derivedStateOf(calculate);
    void derived.value;
    count.value = 2;
    void derived.value;
    const before = calculate.mock.calls.length;
    count.value = 3;
    expect(calculate).toHaveBeenCalledTimes(before);
    expect(texts()[0]).toBe("D/Cart: count is 1");
  });
});

describe("the choice of a visitor", () => {
  it("counts for targets on the device within a second, and never for others", () => {
    const sent: string[] = [];
    configureLog({ level: "e", targets: [lines, { write: (e) => void sent.push(e.message) }] });
    Log.i("Cart", "before");
    localStorage.setItem(STORAGE_KEY, "*:w, Cart:v");
    vi.advanceTimersByTime(1_000);
    Log.v("Cart", "shown");
    Log.i("Login", "too little");
    Log.e("Login", "always");
    localStorage.removeItem(STORAGE_KEY);
    vi.advanceTimersByTime(1_000);
    Log.i("Cart", "after");
    expect(texts()).toEqual(["V/Cart: shown", "E/Login: always"]);
    expect(sent).toEqual(["always"]);
  });

  it.each([["d", true], ["*:D", true], ["Cart:none", false], ["constructor", false], ["<img onerror=x>:q ::: ,", false], [`${"x".repeat(1_000)} *:d`, false]])("reads %s", (text, isShown) => {
    configureLog({ level: "e" });
    localStorage.setItem(STORAGE_KEY, text);
    vi.advanceTimersByTime(1_000);
    expect(Log.isLoggable("d", "Cart")).toBe(isShown);
  });

  it("does without storage", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new DOMException("blocked", "SecurityError"); });
    vi.advanceTimersByTime(1_000);
    expect(Log.isLoggable("d", "Cart")).toBe(true);
  });
});

describe("targets", () => {
  it("can be added and taken away, each with a level of its own", () => {
    const errors = memoryLogTarget({ level: "e" });
    const remove = addLogTarget(errors);
    Log.i("Cart", "one");
    Log.e("Cart", "two");
    remove();
    Log.e("Cart", "three");
    expect(errors.entries.map((e) => e.message)).toEqual(["two"]);
    expect(lines.entries).toHaveLength(3);
  });

  it("that fail or log themselves neither reach the app nor go in a circle", async () => {
    const shown = vi.spyOn(console, "error").mockImplementation(() => {});
    const noisy: LogTarget = {
      write: (e) => { Log.w("Noisy", `about ${e.message}`); throw new Error("broken"); },
      flush: () => Promise.reject(new Error("broken")),
    };
    configureLog({ targets: [noisy, lines] });
    Log.i("Cart", "one");
    expect(texts()).toEqual(["W/Noisy: about one", "I/Cart: one"]);
    expect(shown).toHaveBeenCalledOnce();
    await expect(flushLog()).resolves.toBeUndefined();
  });

  it("memory keeps the last lines", () => {
    const small = memoryLogTarget({ limit: 2 });
    configureLog({ targets: [small] });
    for (const text of ["a", "b", "c"]) Log.i("Cart", text);
    expect(small.entries.map((e) => e.message)).toEqual(["b", "c"]);
    small.clear();
    expect(small.entries).toEqual([]);
  });

  it("the console gets the objects themselves, and texts that cannot act as a format", () => {
    const [warn, log] = [vi.spyOn(console, "warn").mockImplementation(() => {}), vi.spyOn(console, "log").mockImplementation(() => {})];
    configureLog({ targets: [consoleLogTarget()] });
    const item = { password: "x" };
    Log.w("Cart", "100%s", item);
    Log.d("Cart", "added");
    expect(warn).toHaveBeenCalledWith("%c%s%c %s", "font-weight:bold", "W/Cart", "", "100%s", item);
    expect(warn.mock.calls[0]![5]).toBe(item);
    expect(log).toHaveBeenCalledOnce();
  });
});

describe("logErrors", () => {
  it("forwards every report once, with the composables around it", () => {
    logErrors({ tag: "Old" });
    const stop = logErrors({ tag: "Shop" });
    const error = new Error("no price");
    reportError({ error, during: "compose", composables: ["PriceTag", "Card"], isHandled: true });
    reportError({ error, during: "load", composables: [], isHandled: false });
    stop();
    reportError({ error, during: "event", composables: [], isHandled: false });
    expect(texts()).toEqual(["E/Shop: Error while composing, inside PriceTag < Card (something else is shown)", "E/Shop: Error in load()"]);
    expect(lines.entries[0]!.details[0]).toBe(error);
  });
});
