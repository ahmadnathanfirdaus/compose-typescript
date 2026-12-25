import { DisposableEffect } from "../runtime/effects.ts";
import { remember } from "../runtime/remember.ts";
import { mutableStateOf } from "../runtime/state.ts";
import { LocalRouter } from "./router.ts";

interface Attempt {
  href: string;
  proceed: () => void;
}

class NavigationBlockerState {
  private readonly attempt = mutableStateOf<Attempt | null>(null);

  /** Where the person wants to go while the page is held back; null when there is nothing to ask. */
  get pending(): string | null {
    return this.attempt.value?.href ?? null;
  }
  /** Go there after all. */
  readonly proceed = (): void => {
    const attempt = this.attempt.value;
    this.attempt.value = null;
    attempt?.proceed();
  };
  /** Stay on this page. */
  readonly stay = (): void => {
    this.attempt.value = null;
  };
  /** Not public: called by the router. */
  readonly hold = (href: string, proceed: () => void): void => {
    this.attempt.value = { href, proceed };
  };
}
export type NavigationBlocker = Pick<NavigationBlockerState, "pending" | "proceed" | "stay">;

const warnBeforeClosing = (e: BeforeUnloadEvent): void => {
  e.preventDefault();
  e.returnValue = true; // for browsers that do not look at preventDefault()
};

/**
 * Holds the person on a page with unsaved changes while `enabled`: links, router.navigate(), and the back button wait
 * for an answer. Closing the tab or reloading shows the question of the browser, whose words cannot be chosen.
 * Another query on the same page, such as a tab, is let through.
 *
 *   const blocker = rememberNavigationBlocker(form.isChanged);
 *   AlertDialog({
 *     open: blocker.pending !== null, title: "Leave without saving?",
 *     confirmLabel: "Leave", dismissLabel: "Stay", onConfirm: blocker.proceed, onDismissRequest: blocker.stay,
 *   });
 *
 * Turn it off before navigating after a successful save.
 */
export const rememberNavigationBlocker = (enabled: boolean): NavigationBlocker => {
  const router = LocalRouter.current;
  const blocker = remember(() => new NavigationBlockerState());
  DisposableEffect(enabled, router, () => {
    if (!enabled) return blocker.stay();
    const release = router.addGuard(blocker.hold);
    // Pages with this listener are left out of the back/forward cache, so it is only there while it is needed.
    addEventListener("beforeunload", warnBeforeClosing);
    return () => {
      release();
      removeEventListener("beforeunload", warnBeforeClosing);
    };
  });
  return blocker;
};
