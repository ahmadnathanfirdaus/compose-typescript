import { splitLocale, type I18nConfig } from "../i18n/locale.ts";
import type { PageModule, PageRendering, Params } from "./page.ts";

/** One entry of import.meta.glob() without `eager`. In builds the plugin adds what has to be known before the download. */
export interface PageLoader {
  (): Promise<unknown>;
  hasLoad?: boolean;
  rendering?: PageRendering;
}
export interface Route {
  pattern: string;
  segments: string[];
  /** Name in `pages`, e.g. "./pages/blog/[slug].ts". */
  file: string;
  /** null while the code of a lazy page is not there yet. */
  module: PageModule | null;
  loader: PageLoader | null;
  downloading: Promise<PageModule> | null;
  /** For pages that do not say it themselves. */
  defaultRendering: PageRendering;
}
export interface RouteMatch {
  /** Path without base and language prefix. */
  path: string;
  locale: string;
  params: Params;
  route: Route | null;
  status: 200 | 404;
}

/** "./pages/blog/[slug].ts" becomes "/blog/[slug]" */
export const buildRoutes = (pages: Record<string, unknown>, defaultRendering: PageRendering = "export"): Route[] => {
  const routes = Object.entries(pages).map(([file, page]): Route => {
    const segments = file.replace(/^.*?\/pages\//, "").replace(/\.tsx?$/, "").split("/");
    if (segments.at(-1) === "index") segments.pop();
    const isLazy = typeof page === "function";
    return {
      pattern: `/${segments.join("/")}`, segments, file, downloading: null, defaultRendering,
      module: isLazy ? null : (page as PageModule), loader: isLazy ? (page as PageLoader) : null,
    };
  });
  // Static routes come before dynamic ones.
  const rank = (r: Route) => r.segments.map((s) => (s.startsWith("[") ? "1" : "0")).join("");
  return routes.sort((a, b) => rank(a).localeCompare(rank(b)));
};

export const renderingOf = (route: Route): PageRendering =>
  route.module?.rendering ?? route.loader?.rendering ?? route.defaultRendering;

export const isDynamic = (route: Route): boolean => route.pattern.includes("[");

export const fillPattern = (route: Route, params: Params): string =>
  route.pattern.replace(/\[(\w+)\]/g, (_, name) => encodeURIComponent(params[name]));

/** Several slashes in a row count as one. As the start of a link, "//name" would lead to another site. */
export const normalizePath = (path: string): string =>
  path.replace(/\/{2,}/g, "/").replace(/\/index\.html$/, "/").replace(/\/$/, "") || "/";

const matchSegments = (route: Route, parts: string[]): Params | null => {
  if (route.segments.length !== parts.length) return null;
  const params: Params = {};
  for (const [i, segment] of route.segments.entries()) {
    if (!segment.startsWith("[")) {
      if (segment !== parts[i]) return null;
      continue;
    }
    try {
      params[segment.slice(1, -1)] = decodeURIComponent(parts[i]);
    } catch {
      return null; // malformed percent-encoding
    }
  }
  return params;
};

export const notFoundMatch = (routes: Route[], match: Pick<RouteMatch, "path" | "locale">): RouteMatch => ({
  path: match.path,
  locale: match.locale,
  params: {},
  route: routes.find((r) => r.pattern === "/404") ?? null,
  status: 404,
});

export const matchRoute = (routes: Route[], url: string, i18n: I18nConfig): RouteMatch => {
  const { locale, path: rest } = splitLocale(normalizePath(url), i18n);
  const path = normalizePath(rest);
  const parts = path.split("/").filter(Boolean);
  for (const route of routes) {
    if (route.pattern === "/404") continue;
    const params = matchSegments(route, parts);
    if (params) return { path, locale, params, route, status: 200 };
  }
  return notFoundMatch(routes, { path, locale });
};
