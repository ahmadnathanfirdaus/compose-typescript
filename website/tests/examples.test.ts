import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

const files = import.meta.glob<{ default: () => void }>(["../src/examples/*/*.ts", "../ui/src/examples/*/*.ts", "../material/src/examples/*/*.ts", "!**/labels.ts"]);

beforeAll(() => {
  // Two examples load a sample file. There is no server here, so their answer never comes.
  vi.stubGlobal("fetch", () => new Promise(() => {}));
  vi.spyOn(console, "error").mockImplementation((...args) => { throw new Error(args.join(" ")); });
});
// Every page starts with fresh modules in a browser too. Without this, one example would see what another one left, such as the date.
beforeEach(() => vi.resetModules());
/** Once the page runs, this calendar learns which day it is and goes to that month. */
const CHANGES_AT_ONCE = ["../ui/src/examples/date-picker/range.ts"];

let end = () => {};
afterEach(() => end());

/** Elements that the browser makes instead of taking over the ones in the HTML. */
const watchCreated = () => {
  const created: string[] = [];
  const create = document.createElement.bind(document);
  const spy = vi.spyOn(document, "createElement").mockImplementation(((tag: string) => {
    if (tag !== "style") created.push(tag);
    return create(tag);
  }) as typeof document.createElement);
  return { created, stop: () => spy.mockRestore() };
};

describe.each(Object.entries(files))("%s", (file, load) => {
  test("is in the exported HTML, and the browser takes over the same elements", async () => {
    const { CompositionLocalProvider, LocalRouter, flushSync, renderComposable, renderToString } = await import("compose-typescript");
    const { renderWithRouter } = await import("compose-typescript/testing");
    const { default: Example } = await load();
    const { router, dispose } = renderWithRouter(() => {});
    const content = () => CompositionLocalProvider([LocalRouter.provides(router)], () => Example());

    const { html } = renderToString(content);
    expect(html.length).toBeGreaterThan(20);
    // Twice the same, so nothing depends on the time or on chance.
    expect(renderToString(content).html).toBe(html);

    const container = document.createElement("div");
    document.body.append(container);
    container.innerHTML = html;
    const before = [...container.querySelectorAll("*")];
    const { created, stop } = watchCreated();
    /** The first composition is the one that has to match. What effects change afterwards is the example at work. */
    let createdAtFirst: string[] | null = null;
    const composition = renderComposable(container, () => {
      content();
      createdAtFirst ??= [...created];
    });
    stop();
    end = () => {
      composition.dispose();
      dispose();
      container.remove();
    };
    expect(createdAtFirst).toEqual([]);
    flushSync();
    if (CHANGES_AT_ONCE.includes(file)) return;
    expect(before.filter((element) => !container.contains(element)).map((element) => element.outerHTML)).toEqual([]);
  });
});
