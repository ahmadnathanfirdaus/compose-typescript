import { joinLocale, splitLocale } from "../i18n/locale.ts";
import { connectServiceWorker } from "../pwa/connect.ts";
import { loadPage, needsPayload, readyPage, redirectTarget, type ActivePage, type RouterConfig } from "../router/load-page.ts";
import { DownloadError, reloadForNewCode } from "../router/page-code.ts";
import type { PagePayload } from "../router/page.ts";
import { RouterHost } from "../router/router-host.ts";
import { Router } from "../router/router.ts";
import { matchRoute, notFoundMatch } from "../router/routes.ts";
import { stripBase } from "../router/urls.ts";
import { flushSync } from "../runtime/composer.ts";
import { tell } from "../runtime/failures.ts";
import { showSavedColorMode } from "../style/color-mode.ts";
import { buildPageCss, installPageStyles, type PageStyle } from "../style/page-css.ts";
import type { AppParts } from "./create-app.ts";
import { applyHead, buildHead } from "./head.ts";
import { preloadLazy } from "./lazy-composable.ts";
import { createPayloadFetcher, readEmbeddedPayload } from "./payload.ts";
import { mount } from "./render.ts";

/** Every page of a finished build brings its styles along, so the code that makes them is left out of the download. */
const pageCss: (style: PageStyle) => () => string = import.meta.env.COMPOSE_TS_PAGES_HAVE_CSS ? () => () => "" : (style) => () => buildPageCss(style);

export const startInBrowser = async (container: Element, app: AppParts): Promise<void> => {
  if (import.meta.env.DEV) showSavedColorMode();
  const { i18n, layout, error: ErrorView, style } = app;
  const { routes } = app.config;
  const onPageShown = (page: ActivePage) => applyHead(buildHead(page, app), page.locale);
  const config: RouterConfig = { ...app.config, fetchPayload: createPayloadFetcher(i18n), onPageShown };

  let match = matchRoute(routes, stripBase(location.pathname), i18n);
  const embedded = readEmbeddedPayload();
  const isOwn = embedded && (embedded.status === 404 || embedded.url === joinLocale(match.path, match.locale, i18n));
  let payload: PagePayload = { status: match.status };
  let failure: Pick<ActivePage, "error"> = {};
  const isHydrating = container.childElementCount > 0;

  const needsLayout = Boolean(config.hasLayoutData) && !embedded?.layout;
  const needsData = !isOwn && (needsLayout || needsPayload(config, match, match.locale));
  if (isOwn) payload = embedded;
  if (isOwn && payload.status === 404) match = notFoundMatch(routes, match);

  if (needsData !== false || !readyPage(config, match, payload) || (isHydrating && embedded?.lazy?.length)) {
    try {
      const known = payload;
      const fetchData = () => (isOwn ? Promise.resolve(known) : config.fetchPayload!({ ...match, search: location.search }, new AbortController().signal));
      ({ payload } = await loadPage(config, match, isOwn || needsData, fetchData));
      if (payload.redirect) return location.replace(redirectTarget(payload.redirect, match));
      if (isHydrating && embedded?.lazy) await preloadLazy(embedded.lazy);
    } catch (error) {
      if (error instanceof DownloadError && (await reloadForNewCode())) return;
      // Finished HTML without its code is still better to have than an error: it can be read, and its links work.
      if (isHydrating) {
        tell(null, error, "load", false);
        throw error;
      }
      failure = { error };
    }
  }
  // Many hosts have one page for all addresses that they do not know, and that is in the default language.
  if (config.hasLayoutData && embedded?.status === 404 && splitLocale(embedded.url, i18n).locale !== match.locale) {
    const own = await config.fetchPayload!({ ...match, path: "/404", search: "" }, new AbortController().signal).catch(() => null);
    payload = { ...payload, layout: own?.layout ?? payload.layout };
  }
  // Missing pages come without layout data; the page that was served instead has it.
  payload.layout ??= embedded?.layout;
  const router = new Router(config, match, payload, failure);

  installPageStyles(style, pageCss(style));
  router.entries.open(isHydrating);
  router.readPosition();
  mount(container, () => RouterHost(router, layout, ErrorView));
  onPageShown(router.match);
  router.readQuery();
  router.entries.finishHydration();
  flushSync(); // the page needs its final height before the scroll position is restored

  history.scrollRestoration = "manual";
  addEventListener("popstate", () => router.handlePopState());
  addEventListener("pagehide", () => {
    router.saveScroll();
    router.entries.save();
  });
  // Phones may discard a page in the background without ever sending pagehide.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") router.entries.save();
  });
  if (history.state?.scroll != null || location.hash) router.restoreScroll();
  if (import.meta.env.COMPOSE_TS_PWA) connectServiceWorker(router);
};
