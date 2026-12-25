import { LocalLocale } from "../i18n/locale.ts";
import { key, type Content } from "../runtime/composer.ts";
import { CompositionLocalProvider } from "../runtime/composition-local.ts";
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

export const RouterHost = (router: Router, layout: Layout, ErrorView: ErrorScreen = DefaultErrorScreen): void => {
  CompositionLocalProvider([
    LocalRouter.provides(router),
    LocalLocale.provides(router.locale.value),
    LocalSaveableStateRegistry.provides(router.entries.saveable),
    LocalRetainedValuesStore.provides(router.entries.retained),
  ], () => {
    layout(() => {
      const page = router.match;
      // Changing pages discards the state of the previous one.
      key(`${page.locale}:${page.path}`, () => {
        if (page.error) ErrorView(page.error, () => router.retry());
        else PageContent(page);
      });
    }, router.layoutData.value);
  });
};
