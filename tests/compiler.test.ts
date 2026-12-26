import { parseAst } from "vite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as framework from "../src/framework.ts";
import * as ui from "../src/ui/index.ts";
import {
  Column, Element, Modifier, flushSync, key, mutableStateOf, remember, renderComposable, renderToString,
  type Composition, type Content,
} from "../src/framework.ts";
import { Button, Text } from "../src/ui/index.ts";
import { $c, $m, $r } from "../src/runtime/composer.ts";
import { applyUpdate, registerModule, setReloadPage } from "../src/runtime/hot.ts";
// @ts-expect-error plain JS module
import { analyzeModule } from "../plugin/hot-modules.js";
// @ts-expect-error plain JS module
import { createKeyTracker, createLambdaKeys } from "../plugin/stable-keys.js";
// @ts-expect-error plain JS module
import { isValueReturning, transformComposables } from "../plugin/transform-composables.js";

let box: HTMLElement;
let app: Composition | undefined;
beforeEach(() => (box = document.createElement("div")));
afterEach(() => {
  app?.dispose();
  app = undefined;
});
const show = (content: Content) => (app = renderComposable(box, content));

const transform = (code: string): string => transformComposables(code, parseAst(code), "f", { memoize: true })?.code ?? code;
/** What the plugin adds after each memoized lambda, in source order; null when nothing was memoized. */
const capturesIn = (code: string): string[] => {
  const calls: string[] = [];
  const visit = (node: any): void => {
    if (!node || typeof node !== "object") return;
    if (node.type === "CallExpression" && node.callee.name === "$m") calls.push(node.arguments.slice(2).map((a: any) => a.name).join());
    for (const k in node) visit(node[k]);
  };
  visit(parseAst(transform(code)));
  return calls;
};

describe("which lambdas are memoized", () => {
  it.each<[string, string, string[]]>([
    ["parameters and constants", `const A = (id) => { const n = id + 1; B(() => id + n); };`, ["id,n"]],
    ["nothing from module level, imports, or globals", `import { x } from "x"; let y = 0; y = 1; const A = () => B(() => console.log(x, y, C));`, [""]],
    ["lambdas in object literals, also nested and conditional", `const A = (a, b) => B({ onClick: () => a, on: { key: () => b }, ...(a && { c: () => 1 }) });`, ["a", "b", ""]],
    ["lambdas in lists and conditions", `const A = (a) => B([() => a], a ? () => 1 : null);`, ["a", ""]],
    ["lambdas in Modifier chains, but not its conditions", `const A = (a) => B({ modifier: Modifier.hover((m) => m).on("x", () => a).then(Modifier.on("y", () => 1)) });`, ["a", ""]],
    ["function expressions", `const A = (a) => B(function named() { return this ?? arguments ?? named ?? a; });`, ["a"]],
    ["async and generator functions", `const A = (a) => B(async () => { await a; }, function* () { yield a; });`, ["a", "a"]],
    ["nested content, each with its own captures", `const A = (a) => B(() => { const b = a; C(() => a + b); });`, ["a", "a,b"]],
    ["local functions other lambdas capture", `const A = (a) => { const pick = () => a; B({ onPick: pick, onClick: () => pick() }); };`, ["a", "pick"]],
    ["shadowed names", `const A = (a, b) => B((a) => { const b = a; return b; }, () => { { const a = 1; } return a; });`, ["", "a"]],
    ["destructuring with defaults and rest", `const A = ({ a, x: { y = 1 }, ...rest }, [z]) => B(() => ({ a, k: y, [z]: rest.a }));`, ["a,y,z,rest"]],
    ["defaults of parameters", `const A = (a, b = 2) => B((c = a, { d = b } = {}) => { const a = 1; return a + c + d; });`, ["a,b"]],
    ["iteration variables of for...of", `const A = (xs) => { for (const [i, x] of xs) B(() => i + x); for (let y of xs) B(() => y); };`, ["i,x", "y"]],
    ["names in places that are not reads", `const A = (a, b) => B(() => { a: for (;;) break a; return { a: 1, b() {} }.b; });`, [""]],
    ["catch parameters and class bodies", `const A = (a) => B(() => { try {} catch (a) { a; } return class { a = 1; m() { return this.a; } }; });`, [""]],
  ])("%s", (_name, code, captures) => expect(capturesIn(code)).toEqual(captures));

  it.each([
    ["a variable assigned later", `const A = () => { let n = 0; B(() => n); n = 1; };`],
    ["a variable assigned in the lambda itself", `const A = () => { let n = 0; B(() => { n++; }); };`],
    ["a variable assigned in another function", `const A = () => { let n = 0; const add = () => { n += 1; }; B(() => n); };`],
    ["a variable assigned by destructuring", `const A = (x) => { let a, b; [a, { c: b = 1 }] = x; B(() => a); B(() => b); };`],
    ["a variable assigned by a loop", `const A = (xs) => { let x; for (x of xs) B(() => x); };`],
    ["the counter of a for loop", `const A = () => { for (let i = 0; i < 3; i++) B(() => i); };`],
    ["a reassigned parameter", `const A = (a) => { a ??= 1; B(() => a); };`],
    ["var", `const A = () => { var n = 0; B(() => n); };`],
    ["var next to a parameter", `const A = (n) => { B(() => n); var n = 1; };`],
    ["a name declared further down", `const A = () => { B(() => later); const later = 1; };`],
    ["a name that is being declared", `const A = () => { const x = rememberX(() => x); };`],
    ["a name of the loop, in the list it loops over", `const A = () => { for (const x of List(() => x)) ; };`],
    ["a name of a switch", `const A = (k) => { switch (k) { case 1: const x = 1; case 2: B(() => x); } };`],
    ["a name reached from a hoisted function", `const A = () => { Inner(); const x = 1; function Inner() { B(() => x); } };`],
    ["this", `class V { Body() { B(() => this.x); } }`],
    ["super", `class V extends W { Body() { B(() => super.x()); } }`],
    ["arguments", `function A() { B(() => arguments[0]); }`],
    ["new.target", `function A() { B(() => new.target); }`],
    ["anything next to eval", `const A = (a) => { eval("a = 2"); B(() => a); };`],
  ])("not: %s", (_name, code) => expect(capturesIn(code)).toEqual([]));

  it("leaves remember(), key(), methods, and functions outside composables alone", () => {
    expect(capturesIn(`const A = (a) => { remember(() => a); key(1, () => a); B({ get x() { return a; }, y() { return a; } }); };`)).toEqual([]);
    expect(capturesIn(`const helper = (a) => { const f = () => a; return f; };`)).toEqual([]);
    expect(capturesIn(`const A = (a) => { const f = () => a; B(f); };`)).toEqual(["a"]);
  });

  it("keeps the source map pointing at the original lambda", () => {
    const code = `const A = (id) => {\n  B({\n    onClick: () => open(id),\n  });\n};`;
    const out = transformComposables(code, parseAst(code), "f", { memoize: true });
    const at = out.code.split("\n")[2].indexOf("open");
    expect(originalPosition(out.map.mappings, 2, at)).toEqual({ line: 2, column: code.split("\n")[2].indexOf("open") });
  });
});

const BASE64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const decodeSegment = (text: string): number[] => {
  const values: number[] = [];
  let [value, shift] = [0, 0];
  for (const c of text) {
    const digit = BASE64.indexOf(c);
    value |= (digit & 31) << shift;
    shift += 5;
    if (digit & 32) continue;
    values.push(value & 1 ? -(value >> 1) : value >> 1);
    [value, shift] = [0, 0];
  }
  return values;
};
/** Where a generated position comes from. Lines and columns count from 0. */
const originalPosition = (mappings: string, line: number, column: number) => {
  const original = { line: 0, column: 0 };
  let found = { ...original };
  mappings.split(";").forEach((row, i) => {
    let generated = 0;
    for (const segment of row.split(",").filter(Boolean)) {
      const [g, , l, c] = decodeSegment(segment);
      generated += g;
      original.line += l;
      original.column += c;
      if (i === line && generated <= column) found = { line: original.line, column: original.column + column - generated };
    }
  });
  return found;
};

describe("skipping with memoized lambdas", () => {
  it("skips a composable whose lambdas capture the same values, and reruns it when one changes", () => {
    const [other, id] = [mutableStateOf(0), mutableStateOf(1)];
    const opened: number[] = [];
    let runs = 0;
    const Item = (p: { onClick: () => void; modifier: typeof Modifier }) => {
      runs++;
      Button({ onClick: p.onClick, modifier: p.modifier }, () => Text("open"));
    };
    const List = (current: number, _other: number) =>
      Item({ onClick: () => opened.push(current), modifier: Modifier.padding(4).on("focus", () => opened.push(-current)) });
    show(() => List(id.value, other.value));
    other.value = 1;
    flushSync();
    expect(runs).toBe(1);
    id.value = 2;
    flushSync();
    expect(runs).toBe(2);
    box.querySelector("button")!.click();
    expect(opened).toEqual([2]);
  });

  it("recomposes the content of a skipped composable when state read there changes", () => {
    const [outer, inner] = [mutableStateOf(0), mutableStateOf("a")];
    const runs = { App: 0, Frame: 0 };
    const Frame = (content: Content) => {
      runs.Frame++;
      Column(() => content());
    };
    const App = () => {
      runs.App++;
      Text(outer.value);
      Frame(() => Text(inner.value));
    };
    show(() => App());
    outer.value = 1;
    flushSync();
    expect(runs).toEqual({ App: 2, Frame: 1 });
    inner.value = "b";
    flushSync();
    expect(box.textContent).toBe("1b");
    expect(runs).toEqual({ App: 2, Frame: 1 });
  });

  it("skips nested attributes and handlers in object literals", () => {
    const n = mutableStateOf(0);
    const runs = { content: 0 };
    const App = () => {
      Text(n.value);
      Element("button", { attrs: { type: "button" }, on: { click: () => n.value++ } }, () => {
        runs.content++;
        Text("add");
      });
    };
    show(() => App());
    box.querySelector("button")!.click();
    flushSync();
    expect([box.textContent, runs.content]).toEqual(["1add", 1]);
  });

  it("keeps an equal argument the same object, so lambdas capturing it stay the same", () => {
    const n = mutableStateOf(0);
    let leaf = 0;
    const Leaf = (_onClick: () => void) => { leaf++; };
    const Card = (p: { id: number }, count: number) => {
      Text(count);
      Leaf(() => void p.id);
    };
    show(() => Card({ id: 1 }, n.value));
    n.value = 1;
    flushSync();
    expect([box.textContent, leaf]).toEqual(["1", 1]);
  });

  it("matches lambdas of one call site in a loop by position, always with their own values", () => {
    const names = mutableStateOf(["a", "b", "c"]);
    const clicked: string[] = [];
    let runs = 0;
    const Item = (name: string, onClick: () => void) => {
      runs++;
      Button({ onClick }, () => Text(name));
    };
    const App = () => { for (const name of names.value) Item(name, () => clicked.push(name)); };
    show(() => App());
    names.value = ["a", "x", "c", "d"];
    flushSync();
    expect(runs).toBe(3 + 2);
    names.value = ["c", "a"];
    flushSync();
    box.querySelectorAll("button").forEach((b) => b.click());
    expect(clicked).toEqual(["c", "a"]);
  });

  it("never shows an old value of a variable that changes", () => {
    const n = mutableStateOf(0);
    const seen: number[] = [];
    const App = () => {
      let total = 0;
      for (let i = 0; i <= n.value; i++) total += i;
      Button({ onClick: () => seen.push(total) }, () => Text("x"));
    };
    show(() => App());
    n.value = 3;
    flushSync();
    box.querySelector("button")!.click();
    expect(seen).toEqual([6]);
  });

  it("returns the lambda itself outside composition, and forgets lambdas that were not used in a run", () => {
    const f = () => {};
    expect($m("k", f)).toBe(f);
    const visible = mutableStateOf(true);
    const made: unknown[] = [];
    show(() => { if (visible.value) made.push($m("k", () => {})); });
    visible.value = false;
    flushSync();
    visible.value = true;
    flushSync();
    expect(made[0]).not.toBe(made[1]);
  });

  it("keeps a remembered value inside skipped content and gives the same HTML on both hosts", () => {
    const n = mutableStateOf(0);
    const App = () => {
      Text(n.value);
      Column(() => { for (const id of [1, 2]) key(id, () => Button({ onClick: () => n.value++ }, () => Text(remember(() => `r${id}`)))); });
    };
    const { html } = renderToString(() => App());
    box.innerHTML = html;
    const button = box.querySelector("button")!;
    show(() => App());
    expect(box.innerHTML).toBe(html);
    button.click();
    flushSync();
    expect(box.querySelector("button")).toBe(button);
    expect(box.textContent).toBe("1r1r2");
  });
});

describe("hot reload with memoized lambdas", () => {
  let files = 0;
  /** The dev transform of the plugin, executed like a module. */
  const createDevFile = () => {
    const file = `memo${files++}`;
    const tracker = createKeyTracker();
    const run = (code: string) => {
      const ast = parseAst(code);
      const ids = tracker.assign(file, ast, code);
      const { signature, composables } = analyzeModule(ast, code);
      const out = transformComposables(code, ast, file, { memoize: true, keyOf: (n: object) => ids.get(n), lambdaKeyOf: createLambdaKeys(code, ids) });
      const names = Object.keys({ ...framework, ...ui }).filter((n) => !composables.includes(n));
      const body = `${out.code.replace(/^import .*$/gm, "")}\nreturn { ${composables.join(", ")} };`;
      const module = new Function("$c", "$r", "$m", ...names, body)($c, $r, $m, ...names.map((n) => ({ ...framework, ...ui } as any)[n]));
      registerModule(file, signature, module);
      return module as Record<string, () => void>;
    };
    return {
      open: (code: string) => {
        const { App } = run(code);
        show(() => $c("root", App));
      },
      edit: (code: string) => {
        run(code);
        applyUpdate(file);
      },
    };
  };
  const click = () => {
    box.querySelector("button")!.click();
    flushSync();
  };

  it("uses an edited lambda at once and keeps state", () => {
    const reload = vi.fn();
    setReloadPage(reload);
    const code = (step: number, label: string) => `const App = () => {
      const n = remember(() => mutableStateOf(0));
      const add = () => { n.value += ${step}; };
      Column(() => Button({ onClick: () => add() }, () => Text("${label}" + n.value)));
    };`;
    const file = createDevFile();
    file.open(code(1, "n="));
    click();
    file.edit(code(10, "n="));
    click();
    expect(box.textContent).toBe("n=11");
    file.edit(code(10, "value="));
    expect(box.textContent).toBe("value=11");
    expect(reload).not.toHaveBeenCalled();
  });

  it("runs the new version of a composable used inside a lambda that was not edited", () => {
    const code = (text: string) => `const App = () => { Column(() => { Child(); }); }; const Child = () => { Text("${text}"); };`;
    const file = createDevFile();
    file.open(code("old"));
    file.edit(code("new"));
    expect(box.textContent).toBe("new");
  });
});

describe("value-returning names", () => {
  it("covers remember*, *AsState, and the few names Compose has besides those", () => {
    for (const name of ["remember", "rememberScrollState", "retain", "produceState", "collectAsState", "animateFloatAsState", "updateTransition"]) {
      expect(isValueReturning(name), name).toBe(true);
    }
    for (const name of ["remembering", "asState", "AsState", "saveAsStateful", "Text"]) expect(isValueReturning(name), name).toBe(false);
  });
});
