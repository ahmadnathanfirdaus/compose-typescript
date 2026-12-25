/** Helpers for testing composables of an app that uses the router. */
import { mount } from "../app/render.ts";
import { DEFAULT_I18N, LocalLocale, type I18nConfig } from "../i18n/locale.ts";
import { matchRoute } from "../router/routes.ts";
import { LocalRouter, Router } from "../router/router.ts";
import { LocalSaveableStateRegistry } from "../saveable/registry.ts";
import { LocalRetainedValuesStore } from "../saveable/retained-values.ts";
import { flushSync, observeRuns, type Composition, type Content } from "../runtime/composer.ts";
import { CompositionLocalProvider } from "../runtime/composition-local.ts";

export interface TestScreen {
  container: HTMLElement;
  router: Router;
  dispose(): void;
}
/** Renders content into the page as if it were shown at `url`. */
export const renderWithRouter = (content: Content, { url = "/", i18n = DEFAULT_I18N }: { url?: string; i18n?: I18nConfig } = {}): TestScreen => {
  // Browsers without @layer support in their test DOM reject the atomic rules.
  if (!CSSStyleSheet.prototype.insertRule.toString().includes("native")) CSSStyleSheet.prototype.insertRule = () => 0;
  const container = document.createElement("div");
  document.body.append(container);
  const router = new Router({ routes: [], i18n }, matchRoute([], url.split("?")[0], i18n), { status: 200 });
  history.replaceState(null, "", url);
  router.readQuery();
  router.entries.open(false);
  const composition: Composition = mount(container, () => {
    CompositionLocalProvider([
      LocalRouter.provides(router), LocalLocale.provides(router.locale.value),
      LocalSaveableStateRegistry.provides(router.entries.saveable), LocalRetainedValuesStore.provides(router.entries.retained),
    ], content);
  });
  return {
    container, router,
    dispose: () => {
      composition.dispose();
      container.remove();
    },
  };
};

export interface RunCount {
  total: number;
  /** Runs per composable name, most first. */
  byName: [name: string, runs: number][];
}
/** Counts which composables run because of `action`, to check that a small change stays small. */
export const countRuns = async (action: () => unknown): Promise<RunCount> => {
  const runs = new Map<string, number>();
  observeRuns((fn) => runs.set(fn.name || "(content)", (runs.get(fn.name || "(content)") ?? 0) + 1));
  try {
    await action();
    flushSync();
  } finally {
    observeRuns(null);
  }
  return { total: [...runs.values()].reduce((a, b) => a + b, 0), byName: [...runs].sort((a, b) => b[1] - a[1]) };
};
