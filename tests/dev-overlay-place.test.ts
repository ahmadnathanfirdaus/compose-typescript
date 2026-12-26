// @vitest-environment node
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
// @ts-expect-error The plugin is plain JavaScript.
import { helpFor } from "../plugin/error-help.js";
// @ts-expect-error The plugin is plain JavaScript.
import { packageOf, readFrames, showPlace } from "../plugin/error-place.js";

describe("the place of an error", () => {
  let dir: string;
  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), "compose-typescript-"));
    await writeFile(join(dir, "page.ts"), "\n\n  const Page = () => {\n    fail();\n\n  };\n\n");
  });
  afterAll(() => rm(dir, { recursive: true, force: true }));

  it("is read from the stacks of all browsers and of Node", () => {
    const stack = [
      "Error: boom", "    at Page (http://localhost:5173/src/pages/index.ts?t=1:4:5)", "    at async http://localhost:5173/a.ts:1:2",
      "    at new Thing (file:///app/b.ts:3:4)", "    at Object.go [as run] (/app/(group)/c.ts:5:6)", "    at Promise.all (index 0)",
      "Page@http://localhost:5173/@fs/app/d.ts:7:8", "http://localhost:5173/@fs/app/e.ts:9:10", "module code@http://localhost:5173/f.ts:11:12",
    ].join("\n");
    expect(readFrames(stack).map(({ address, line, column }: { address: string; line: number; column: number }) => `${address} ${line} ${column}`)).toEqual([
      "http://localhost:5173/src/pages/index.ts?t=1 4 5", "http://localhost:5173/a.ts 1 2", "file:///app/b.ts 3 4", "/app/(group)/c.ts 5 6",
      "http://localhost:5173/@fs/app/d.ts 7 8", "http://localhost:5173/@fs/app/e.ts 9 10", "http://localhost:5173/f.ts 11 12",
    ]);
    expect(readFrames(undefined)).toEqual([]);
  });

  it("comes with the lines around it, without empty ones at the ends and without shared indentation", () => {
    expect(showPlace({ file: join(dir, "page.ts"), line: 4, column: 1 }, dir)).toEqual({
      file: join(dir, "page.ts"), line: 4, column: 5, name: "page.ts:4:5", caret: 2,
      code: [{ line: 3, text: "const Page = () => {" }, { line: 4, text: "  fail();" }, { line: 5, text: "" }, { line: 6, text: "};" }],
    });
    expect(showPlace({ file: join(dir, "page.ts"), line: 99, column: 1 }, dir)).toBeNull();
    expect(showPlace({ file: join(dir, "nowhere.ts"), line: 1, column: 1 }, dir)).toBeNull();
  });

  it("tells packages from the app", () => {
    expect(packageOf("/app/node_modules/a/node_modules/@b/c/index.js")).toBe("@b/c");
    expect(packageOf("/app/src/main.ts")).toBeNull();
  });

  it("has a sentence of help for known mistakes", () => {
    expect(helpFor("A composable can only be called inside a composable function.")).toContain("event handler");
    expect(helpFor("Recomposition does not stop. State is probably changed directly inside a composable.")).toContain("changes state");
    expect(helpFor("Modifier conditions (hover, md, ...) cannot be nested.")).toContain("next to each other");
    expect(helpFor("boom")).toBeNull();
  });
});
