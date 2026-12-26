import { parseAst } from "vite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as framework from "../src/framework.ts";
import * as ui from "../src/ui/index.ts";
import { $c, $r } from "../src/runtime/composer.ts";
import { applyUpdate, registerModule, setReloadPage } from "../src/runtime/hot.ts";
// @ts-expect-error plain JS module
import { analyzeModule } from "../plugin/hot-modules.js";
// @ts-expect-error plain JS module
import { createKeyTracker } from "../plugin/stable-keys.js";
// @ts-expect-error plain JS module
import { transformComposables } from "../plugin/transform-composables.js";

let box: HTMLElement;
let app: framework.Composition | undefined;
const reload = vi.fn();
beforeEach(() => {
  box = document.createElement("div");
  reload.mockClear();
  setReloadPage(reload);
});
afterEach(() => app?.dispose());

let files = 0;
/** Goes through the real transform and runs the result, like the dev server and browser do together. */
const createDevFile = () => {
  const file = `file${files++}`;
  const keys = createKeyTracker();
  const run = (code: string) => {
    const ast = parseAst(code);
    const ids = keys.assign(file, ast, code);
    const { hot, signature, composables } = analyzeModule(ast, code);
    const transformed = transformComposables(code, ast, file, { keyOf: (n: object) => ids.get(n) }) ?? { code };
    const js: string = transformed.code.replace(/^import .*$/gm, "");
    const body = `${js}\nreturn { ${composables.join(", ")} };`;
    const names = Object.keys({ ...framework, ...ui }).filter((n) => !composables.includes(n));
    const module = new Function("$c", "$r", ...names, body)($c, $r, ...names.map((n) => ({ ...framework, ...ui } as any)[n]));
    if (hot) registerModule(file, signature, module);
    return module as Record<string, () => void>;
  };
  return {
    open: (code: string) => {
      const { App } = run(code);
      app = framework.renderComposable(box, () => $c("root", App));
    },
    edit: (code: string) => {
      run(code);
      applyUpdate(file);
    },
  };
};
const click = (label: string) => {
  [...box.querySelectorAll("button")].find((b) => b.textContent!.startsWith(label))!.click();
  framework.flushSync();
};
const buttons = () => [...box.querySelectorAll("button")].map((b) => b.textContent);
const counter = (name: string, start = 0) => `
  const ${name} = remember(() => mutableStateOf(${start}));
  Button({ onClick: () => ${name}.value++ }, () => Text("${name}=" + ${name}.value));`;

describe("hot reload keeps state", () => {
  it("shows an edited body without replacing elements or state", () => {
    const file = createDevFile();
    file.open(`const App = () => { ${counter("a")} };`);
    click("a"); click("a");
    const button = box.querySelector("button");
    file.edit(`const App = () => { Text("new"); ${counter("a").replace('"a="', '"value a="')} };`);
    expect(box.textContent).toBe("newvalue a=2");
    expect(box.querySelector("button")).toBe(button);
    expect(reload).not.toHaveBeenCalled();
  });

  it("does not mix up state when composables are added, removed, or reordered", () => {
    const file = createDevFile();
    file.open(`const App = () => { ${counter("a")} ${counter("b")} };`);
    click("a"); click("b"); click("b"); click("b");
    file.edit(`const App = () => { ${counter("fresh")} ${counter("a")} ${counter("middle")} ${counter("b")} };`);
    expect(buttons()).toEqual(["fresh=0", "a=1", "middle=0", "b=3"]);
    file.edit(`const App = () => { ${counter("b")} ${counter("a")} };`);
    expect(buttons()).toEqual(["b=3", "a=1"]);
    file.edit(`const App = () => { ${counter("a")} };`);
    expect(buttons()).toEqual(["a=1"]);
  });

  it("never gives a removed number to a new call", () => {
    const file = createDevFile();
    file.open(`const App = () => { ${counter("a")} };`);
    click("a");
    file.edit(`const App = () => { Text("empty"); };`);
    file.edit(`const App = () => { ${counter("a")} };`);
    expect(buttons()).toEqual(["a=0"]);
  });

  it("updates child composables and keeps state inside changed containers", () => {
    const file = createDevFile();
    const app = (label: string, tag: string) => `
      const App = () => { Column(() => { Child("x"); Text("${label}"); }); };
      const Child = (id) => { ${counter("n")} Text(id, { as: "${tag}" }); };`;
    file.open(app("one", "p"));
    click("n");
    file.edit(app("two", "em"));
    expect(buttons()).toEqual(["n=1"]);
    expect(box.querySelector("em")!.textContent).toBe("x");
    expect(box.textContent).toContain("two");
  });

  it("resets only the remember whose calculation was edited, and keeps renamed ones", () => {
    const file = createDevFile();
    file.open(`const App = () => { ${counter("a")} ${counter("b", 1)} };`);
    click("a"); click("b");
    file.edit(`const App = () => { ${counter("a", 50)} ${counter("c", 1)} };`);
    expect(buttons()).toEqual(["a=50", "c=2"]);
  });

  it("restarts an edited effect once and leaves the others running", () => {
    const log: string[] = ((globalThis as any).hotLog = []);
    const effect = (name: string) => `DisposableEffect(1, () => { hotLog.push("+${name}"); return () => hotLog.push("-${name}"); });`;
    const file = createDevFile();
    file.open(`const App = () => { ${effect("same")} ${effect("old")} };`);
    file.edit(`const App = () => { ${effect("same")} ${effect("new")} };`);
    expect(log).toEqual(["+same", "+old", "-old", "+new"]);
  });

  it("reruns the caller of an edited remember* composable", () => {
    const file = createDevFile();
    const code = (text: string) => `const App = () => { Text(rememberLabel()); }; const rememberLabel = () => "${text}";`;
    file.open(code("old"));
    file.edit(code("new"));
    expect(box.textContent).toBe("new");
  });
});

describe("full reload when hot reload is not safe", () => {
  const start = `const App = () => { Text(TITLE); }; const TITLE = "x";`;

  it("reloads when shared top-level code changed", () => {
    const file = createDevFile();
    file.open(start);
    file.edit(start.replace('"x"', '"y"'));
    expect(reload).toHaveBeenCalledOnce();
  });

  it("reloads after a failed update", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const file = createDevFile();
    file.open(`const App = () => { Text("a"); };`);
    file.edit(`const App = () => { throw new Error("wrong"); };`);
    expect(error).toHaveBeenCalledOnce();
    file.edit(`const App = () => { Text("b"); };`);
    expect(reload).toHaveBeenCalledOnce();
    error.mockRestore();
  });

  it.each([
    ["other exports", `export const App = () => {}; export const helper = 1;`],
    ["re-exports", `const App = () => {}; export * from "./x.ts";`],
    ["module state", `const App = () => {}; const s = mutableStateOf(0);`],
    ["variables", `const App = () => {}; let n = 0;`],
    ["statements with effects", `const App = () => {}; addEventListener("x", App);`],
    ["no composables", `export const load = 1;`],
    ["anonymous default", `export default () => {};`],
  ])("does not hot reload modules with %s", (_name, code) => {
    expect(analyzeModule(parseAst(code), code).hot).toBe(false);
  });

  it("allows pages, constants, and modifier chains", () => {
    const code = `import { Text } from "compose-typescript/ui"; export const load = true /* a1 */; export const meta = () => ({});
      const look = Modifier.padding(8).hover((m) => m); const MENU = [{ a: 1 }]; const Page = () => {}; export default Page;`;
    expect(analyzeModule(parseAst(code), code)).toMatchObject({ hot: true, composables: ["Page"] });
  });
});
