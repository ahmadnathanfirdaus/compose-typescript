import { vi } from "vitest";

/** happy-dom has no entries to go back to. This keeps them, and answers a moment later like a browser. */
export const fakeHistory = (url = "/") => {
  const { history } = window;
  const show = history.replaceState.bind(history);
  const entries: { state: unknown; href: string }[] = [];
  let index = 0;
  const copy = (state: unknown) => structuredClone(state) ?? null;

  show(null, "", url);
  entries.push({ state: null, href: location.href });
  const spies = [
    vi.spyOn(history, "pushState").mockImplementation((state, _title, target) => {
      show(copy(state), "", target ?? location.href);
      entries.splice(++index, Infinity, { state: copy(state), href: location.href });
    }),
    vi.spyOn(history, "replaceState").mockImplementation((state, _title, target) => {
      show(copy(state), "", target ?? location.href);
      entries[index] = { state: copy(state), href: location.href };
    }),
    vi.spyOn(history, "go").mockImplementation((steps = 0) => {
      setTimeout(() => {
        if (!entries[index + steps]) return;
        index += steps;
        show(entries[index].state, "", entries[index].href);
        dispatchEvent(new PopStateEvent("popstate"));
      });
    }),
    vi.spyOn(history, "back").mockImplementation(() => history.go(-1)),
  ];
  return {
    get index() { return index; },
    get length() { return entries.length; },
    restore: () => spies.forEach((spy) => spy.mockRestore()),
  };
};

/** Lets every timer, promise, and recomposition finish. */
export const settle = async (): Promise<void> => {
  for (let i = 0; i < 6; i++) await new Promise((resolve) => setTimeout(resolve, 0));
};

/** An app listens to the window for as long as the tab lives. Returns a function that ends that between tests. */
export const collectListeners = (): (() => void) => {
  const added: [EventTarget, string, EventListenerOrEventListenerObject, unknown][] = [];
  const spies = [window, document].map((target) => {
    const original = target.addEventListener.bind(target) as (...args: unknown[]) => void;
    return vi.spyOn(target as Window, "addEventListener").mockImplementation(((type: string, listener: EventListener, options: unknown) => {
      added.push([target, type, listener, options]);
      original(type, listener, options);
    }) as Window["addEventListener"]);
  });
  return () => {
    spies.forEach((spy) => spy.mockRestore());
    for (const [target, type, listener] of added) target.removeEventListener(type, listener);
  };
};
