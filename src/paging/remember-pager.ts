import { DisposableEffect } from "../runtime/effects.ts";
import { remember } from "../runtime/remember.ts";
import { Pager, type PagerOptions } from "./pager.ts";

/**
 * A Pager for a screen without a ViewModel. It starts loading once the page is shown, and starts over with a new list
 * when `key` changes, e.g. the text that is searched for.
 */
export const rememberPager = <T>(key: unknown, options: Omit<PagerOptions<T>, "scope" | "autoStart">): Pager<T> => {
  const { pager, controller } = remember(key, () => {
    const controller = new AbortController();
    return { controller, pager: new Pager({ ...options, scope: controller.signal, autoStart: false }) };
  });
  DisposableEffect(pager, () => {
    if (!pager.hasLoaded) pager.refresh();
    return () => controller.abort();
  });
  return pager;
};
