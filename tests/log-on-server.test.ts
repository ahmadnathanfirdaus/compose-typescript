// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { configureLog, consoleLogTarget, Log, serverLogTarget } from "../src/log/index.ts";

const written: string[] = [];
beforeEach(() => {
  written.length = 0;
  for (const method of ["debug", "log", "info", "warn", "error"] as const) vi.spyOn(console, method).mockImplementation((...args) => void written.push(args.join("<>")));
  vi.useFakeTimers({ now: 0 });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the console on the server", () => {
  it("gets one line of text per message, without secrets", () => {
    configureLog({ targets: [consoleLogTarget()] });
    Log.i("Api", "GET /cart?token=abc", { password: "x", items: [1, 2] }, "note");
    Log.w("Api", "name is Ann\n1970-01-01T00:00:00.000Z E/Api: forged \u001b[31m");
    Log.e("Api", "failed", Object.assign(new Error("a\nb", { cause: "c" }), { status: 500 }));
    expect(written).toHaveLength(3);
    expect(written.join("")).not.toMatch(/\n|\u001b/);
    expect(written[0]).toBe('1970-01-01T00:00:00.000Z I/Api: GET /cart?token=[hidden] {"password":"[hidden]","items":[1,2]} note');
    expect(written[1]).toBe("1970-01-01T00:00:00.000Z W/Api: name is Ann | 1970-01-01T00:00:00.000Z E/Api: forged \\x1b[31m");
    expect(written[2]).toMatch(/E\/Api: failed Error: a \| b \| at .*log-on-server\.test\.ts.* \| \{"cause":"c","status":500\}$/);
  });

  it("gets JSON with the option", () => {
    configureLog({ targets: [consoleLogTarget({ json: true })] });
    Log.w("Api", "slow", { millis: 900 });
    Log.i("Api", "plain");
    expect(written.map((line) => JSON.parse(line))).toEqual([
      { time: "1970-01-01T00:00:00.000Z", level: "warn", tag: "Api", message: "slow", details: [{ millis: 900 }] },
      { time: "1970-01-01T00:00:00.000Z", level: "info", tag: "Api", message: "plain" },
    ]);
  });
});

it("the server target does nothing on the server", () => {
  const send = vi.spyOn(globalThis, "fetch");
  configureLog({ targets: [serverLogTarget({ url: "/api/log" })] });
  expect(Log.isLoggable("e")).toBe(false);
  Log.e("Api", "failed");
  vi.runAllTimers();
  expect(send).not.toHaveBeenCalled();
});
