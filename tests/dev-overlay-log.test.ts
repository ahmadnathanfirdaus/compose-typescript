import { describe, expect, it } from "vitest";
import { createErrorLog, type CaughtError } from "../src/dev/error-log.ts";

const caught = (error: unknown, more: Partial<CaughtError> = {}): CaughtError => ({ error, during: "event", composables: [], isHandled: false, ...more });

describe("the log of errors in the dev server", () => {
  it("takes the event of the browser and the report of the framework for one error", () => {
    const log = createErrorLog();
    const error = new TypeError("boom", { cause: new Error("the reason") });
    expect(log.add(caught(error))).toMatchObject({ name: "TypeError", message: "boom", cause: "the reason", count: 1, handledBy: null });
    expect(log.add(caught(error, { during: "other" }))).toBeNull();
    expect(log.add(caught("text"), 0)).toMatchObject({ message: "text", isError: false, stack: "" });
    expect(log.add(caught("text"), 50)).toBeNull();
  });

  it("does not repeat an error that comes back all the time, but one that comes back later", () => {
    const log = createErrorLog();
    const again = () => Object.assign(new Error("again"), { stack: "Error: again\n    at a.ts:1:1" });
    const first = log.add(caught(again()), 0);
    for (let time = 16; time < 5000; time += 16) expect(log.add(caught(again()), time)).toBeNull();
    expect(log.add(caught(again()), 9000)).toBe(first);
    log.clear();
    expect(log.add(caught(again()), 9001)).toMatchObject({ count: 1 });
  });

  it("knows whether the rest of the page still works", () => {
    const by = (more: Partial<CaughtError>) => createErrorLog().add(caught(new Error("x"), { isHandled: true, during: "compose", ...more }))!.handledBy;
    expect(by({ composables: ["Text", "ErrorBoundary", "HomePage", "AppErrorBoundary"] })).toBe("boundary");
    expect(by({ composables: ["HomePage", "AppErrorBoundary", "ErrorBoundary", "Layout", "AppErrorBoundary"] })).toBe("screen");
    expect(by({ composables: ["HomePage"], during: "effect" })).toBe("boundary");
    expect(by({ during: "load" })).toBe("screen");
  });

  it("shows what is inside a failed download, and survives values without text", () => {
    const failed = Object.assign(new Error("Could not download the page /.", { cause: new SyntaxError("bad import") }), { name: "DownloadError" });
    expect(createErrorLog().add(caught(failed))).toMatchObject({ name: "SyntaxError", message: "bad import" });
    const circular: { self?: unknown } = {};
    circular.self = circular;
    expect(createErrorLog().add(caught(circular))?.message).toContain("cannot be shown");
  });
});
