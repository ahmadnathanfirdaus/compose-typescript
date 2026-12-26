import { escapeHtml } from "../host/server.ts";
import { joinLocale } from "../i18n/locale.ts";
import { downloadPageAndTexts, type ActivePage } from "../router/load-page.ts";
import { downloadPage } from "../router/page-code.ts";
import { NotFoundError, RedirectError, type PagePayload, type Params, type ServerLoadContext } from "../router/page.ts";
import { RouterHost } from "../router/router-host.ts";
import { Router } from "../router/router.ts";
import { fillPattern, isDynamic, matchRoute, renderingOf, type RouteMatch } from "../router/routes.ts";
import { withBase } from "../router/urls.ts";
import { COLOR_MODE_SCRIPT } from "../style/color-mode.ts";
import { LAYER_ORDER, STYLE_ID } from "../style/css-registry.ts";
import { addDesignSystems, buildPageCss, createRegistry } from "../style/page-css.ts";
import { barColorsOf } from "./bar-colors.ts";
import type { AppParts, ComposeApp } from "./create-app.ts";
import { buildHead, metaOf, renderHead } from "./head.ts";
import { embedPayload } from "./payload.ts";
import { renderWhenReady } from "./render.ts";
import { createRequestHandler } from "./request-handler.ts";
import { renderRobots, renderSitemap, type SitemapEntry } from "./sitemap.ts";
import { fillTemplate, patternSource, preloadFonts, preloadScript, preloadTags, type BuiltFiles, type RenderedPage } from "./template.ts";

const LOAD_TIMEOUT_MS = 30_000;

/** Extra for load() on pages made per request. */
export type RequestContext = Pick<ServerLoadContext, "request" | "cookies" | "response">;

export interface ServerPage extends RenderedPage {
  hasData: boolean;
  css: string;
  /** Data for the browser, part of `head`. A streaming page sends it at the end. */
  data: string;
}
/** What the request handler needs from the app. */
export interface ServerParts {
  resolve(path: string): RouteMatch;
  loadLayout(locale: string, signal: AbortSignal): Promise<Pick<PagePayload, "layout">>;
  /** load() of the page only. Throws what load() throws, except for notFound() and redirect(). */
  loadData(match: RouteMatch, signal: AbortSignal, context?: RequestContext): Promise<PagePayload>;
  render(match: RouteMatch, payload: PagePayload, files?: BuiltFiles, state?: Pick<ActivePage, "isWaiting">): Promise<ServerPage>;
}

const START_SCRIPT = `<script>${COLOR_MODE_SCRIPT}</script>`;
const styleTag = (css: string) => `<style id="${STYLE_ID}">${css}</style>`;

/** The part of an app that runs in the build, the dev server, and the request handler. Not in the browser bundle. */
export const createServerApp = (app: AppParts): ComposeApp => {
  const { config, i18n, layout, loadLayout, site, style, error: ErrorView } = app;
  const { routes } = config;
  const resolve = (url: string) => matchRoute(routes, url, i18n);
  const downloadAll = () => Promise.all(routes.map(downloadPage));
  const localized = (path: string) => i18n.locales.map((locale) => ({ locale, url: joinLocale(path, locale, i18n) }));

  /** The same for every page, so it is made once. */
  let made: string | undefined;
  const pageCss = () => (made ??= LAYER_ORDER + buildPageCss(style));
  /**
   * For a page that is made in the browser, so its background is there from the start. A build only runs the files of a theme that is
   * used. The dev server runs all of them, so it cannot tell.
   */
  const shellCss = () => pageCss() + (import.meta.env.COMPOSE_TS_BUILD ? addDesignSystems(createRegistry(style)).toCss() : "");

  const parts: ServerParts = {
    resolve,

    async loadLayout(locale, signal) {
      return loadLayout ? { layout: await loadLayout({ locale, signal }) } : {};
    },

    async loadData(match, signal, context) {
      if (match.status === 404 || !match.route) return { status: 404 };
      await downloadPageAndTexts(match.route, match.locale);
      const { load } = match.route.module!;
      if (typeof load !== "function") return { status: 200 };
      if (renderingOf(match.route) === "browser") {
        throw new Error(`${match.route.file} is rendered in the browser, so its load() never runs. Fetch from a ViewModel, or choose another rendering.`);
      }
      try {
        return { status: 200, data: await load({ params: match.params, locale: match.locale, signal, ...context }) };
      } catch (e) {
        if (e instanceof NotFoundError) return { status: 404 };
        if (!(e instanceof RedirectError)) throw e;
        return { status: 200, redirect: e.href.startsWith("/") ? inSite(e.href, match.locale) : e.href, redirectStatus: e.status };
      }
    },

    async render(match, payload, files, state = {}) {
      const router = new Router(config, match, payload, state);
      const page = router.match;
      const url = joinLocale(match.path, match.locale, i18n);
      await downloadPageAndTexts(page.route, page.locale);
      const hasData = Boolean(loadLayout || page.route?.module?.load);

      const isInBrowser = page.route !== null && !page.error && renderingOf(page.route) === "browser";
      const { html, css, lazy, fonts } = isInBrowser
        ? { html: "", css: shellCss(), lazy: [], fonts: [] }
        : await renderWhenReady(() => RouterHost(router, layout, ErrorView), style, pageCss());

      const texts = page.route && files?.texts[page.route.pattern];
      const needed = [...((page.route && files?.pages[page.route.pattern]) ?? []), ...(texts?.[page.locale] ?? texts?.[""] ?? []), ...lazy.flatMap((id) => files?.lazy[id] ?? [])];
      const data = embedPayload({ url, ...payload, ...(lazy.length && { lazy }) });
      const tags = state.isWaiting ? shellHead(page) : renderHead(buildHead(page, app));
      const head = tags + START_SCRIPT + preloadFonts(fonts) + preloadTags(needed, files?.template) + styleTag(css) + (state.isWaiting ? "" : data);
      return { html, css, data, hasData, head, lang: page.locale };
    },
  };

  const inSite = (href: string, locale: string): string => {
    const [, path, rest] = /^([^?#]*)(.*)$/.exec(href)!;
    return withBase(joinLocale(path, locale, i18n)) + rest;
  };
  /** A meta() that reads data has to wait; the browser fills it in when the page is there. */
  const shellHead = (page: ActivePage): string =>
    typeof page.route?.module?.meta === "object" ? renderHead(buildHead(page, app)) : `<title>${escapeHtml(site?.name ?? "")}</title>`;

  return {
    // Asked for after the pages were read, because only then every theme is known.
    get colors() { return barColorsOf(addDesignSystems(createRegistry(style))); },
    locales: i18n.locales,

    async listRoutes() {
      await downloadAll();
      return routes.map((route) => ({
        pattern: route.pattern, file: route.file, rendering: renderingOf(route), addresses: patternSource(route, i18n),
      }));
    },

    renderShell(files) {
      if (routes.every((route) => renderingOf(route) !== "browser")) return null;
      const head = `<title>${escapeHtml(site?.name ?? "")}</title>${START_SCRIPT}${files ? preloadScript(routes, i18n, files) : ""}` +
        styleTag(shellCss());
      return { html: "", head, lang: i18n.locales[0] };
    },

    async listPages() {
      await downloadAll();
      const urls: string[] = [];
      const skipped: string[] = [];
      for (const route of routes) {
        if (route.pattern === "/404" || renderingOf(route) === "server") continue;
        const staticPaths = route.module?.staticPaths;
        if (isDynamic(route) && typeof staticPaths !== "function") {
          skipped.push(route.pattern);
          continue;
        }
        for (const locale of i18n.locales) {
          const params: Params[] = typeof staticPaths === "function" && isDynamic(route)
            ? await staticPaths({ locale, signal: AbortSignal.timeout(LOAD_TIMEOUT_MS) })
            : [{}];
          for (const p of params) urls.push(joinLocale(fillPattern(route, p), locale, i18n));
        }
      }
      return { urls, skipped };
    },

    async loadPayload(url) {
      const match = resolve(url);
      const signal = AbortSignal.timeout(LOAD_TIMEOUT_MS);
      const [payload, shared] = await Promise.all([parts.loadData(match, signal), parts.loadLayout(match.locale, signal)]);
      return { ...payload, ...shared };
    },

    renderPage: (url, payload, files) => parts.render(resolve(url), payload, files),

    siteFiles(urls): Record<string, string> {
      if (!site?.url) return {};
      const onServer = routes.filter((r) => renderingOf(r) === "server" && !isDynamic(r)).flatMap((r) => localized(r.pattern).map((l) => l.url));
      const entries = [...urls, ...onServer].flatMap((url): SitemapEntry[] => {
        const match = resolve(url);
        // A meta() that depends on data is not called here, so noindex has to be a plain object.
        const meta = match.route!.module?.meta;
        if (typeof meta === "object" && metaOf({ ...match, data: undefined }).noindex) return [];
        return [{ url, alternates: localized(match.path) }];
      });
      return { "sitemap.xml": renderSitemap(site, entries), "robots.txt": renderRobots(site) };
    },

    handle: createRequestHandler(parts),
    fillTemplate,
  };
};
