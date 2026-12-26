import { LocalLocale } from "../i18n/locale.ts";
import { key, type Content } from "../runtime/composer.ts";
import { CompositionLocalProvider } from "../runtime/composition-local.ts";
import { DisposableEffect, SideEffect } from "../runtime/effects.ts";
import { AppErrorBoundary, ErrorBoundary } from "../runtime/error-boundary.ts";
import { logHandled, tell, wasReported } from "../runtime/failures.ts";
import { remember } from "../runtime/remember.ts";
import { LocalSaveableStateRegistry } from "../saveable/registry.ts";
import { LocalRetainedValuesStore } from "../saveable/retained-values.ts";
import { Button } from "../ui/button/button.ts";
import { Column } from "../ui/layout/flex.ts";
import { Text } from "../ui/text/text.ts";
import { LocalRouter, type ActivePage, type Router } from "./router.ts";

export type Layout<D = any> = (page: Content, data: D) => void;
export type ErrorScreen = (error: unknown, retry: () => void) => void;

export const DefaultErrorScreen: ErrorScreen = (_error, retry) => {
  Column({ as: "section" }, () => {
    Text("This page could not be loaded.", { as: "h1" });
    Button({ onClick: retry }, () => Text("Try again"));
  });
};

const PageContent = (page: ActivePage) => {
  const module = page.route?.module;
  const Page = page.isWaiting ? module?.Placeholder : module?.default;
  if (Page) Page({ params: page.params, locale: page.locale, data: page.data });
};

/** The code or the data of a page did not arrive. */
const LoadFailure = (error: unknown, router: Router, ErrorView: ErrorScreen): void => {
  DisposableEffect(error, () => {
    if (wasReported(error)) return;
    tell(null, error, "load", true);
    logHandled(error);
  });
  ErrorView(error, () => router.retry());
};

/** In place of a page or layout that cannot be composed. Trying again also fetches the data again. */
const ComposeFailure = (error: unknown, retry: () => void, router: Router, ErrorView: ErrorScreen): void => {
  const page = router.match;
  const failed = remember(() => page);
  // Not a key of an effect: a page that was fetched again may look the same.
  SideEffect(() => { if (page !== failed) retry(); });
  ErrorView(error, () => router.retry());
};

export const RouterHost = (router: Router, layout: Layout, ErrorView: ErrorScreen = DefaultErrorScreen): void => {
  CompositionLocalProvider([
    LocalRouter.provides(router),
    LocalLocale.provides(router.locale.value),
    LocalSaveableStateRegistry.provides(router.entries.saveable),
    LocalRetainedValuesStore.provides(router.entries.retained),
  ], () => {
    const LayoutFallback = (error: unknown, retry: () => void): void => {
      // The screen of the app may be what fails.
      ErrorBoundary({ fallback: (cause) => ComposeFailure(cause, retry, router, DefaultErrorScreen) }, () => {
        ComposeFailure(error, retry, router, ErrorView);
      });
    };
    AppErrorBoundary({ fallback: LayoutFallback }, () => {
      layout(() => {
        const page = router.match;
        // Changing pages discards the state of the previous one.
        key(`${page.locale}:${page.path}`, () => {
          if (page.error) LoadFailure(page.error, router, ErrorView);
          else AppErrorBoundary({ fallback: (error, retry) => ComposeFailure(error, retry, router, ErrorView) }, () => PageContent(page));
        });
      }, router.layoutData.value);
    });
  });
};
