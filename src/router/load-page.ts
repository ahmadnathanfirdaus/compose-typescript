import type { I18nConfig } from "../i18n/locale.ts";
import { hasTranslations, loadTranslations } from "../i18n/translations.ts";
import { downloadPage, DownloadError, hasLoad, loadsPerRequest } from "./page-code.ts";
import type { PagePayload } from "./page.ts";
import { notFoundMatch, type Route, type RouteMatch } from "./routes.ts";

export interface RouterConfig {
  routes: Route[];
  i18n: I18nConfig;
  /** true when layout data has to be fetched per language. */
  hasLayoutData?: boolean;
  /** `search` is the query of the address. Only pages made per request look at it. */
  fetchPayload?: (match: RouteMatch & { search: string }, signal: AbortSignal) => Promise<PagePayload>;
  /** Called once a new page is visible: title, meta, language. */
  onPageShown?: (page: ActivePage) => void;
}
export interface ActivePage extends RouteMatch {
  data: unknown;
  layout: unknown;
  /** Set when the page or its data failed to load. */
  error?: unknown;
  /** Only on the server: the shell of a streaming page is sent while load() is still running. */
  isWaiting?: boolean;
}

/** The same text on the server and in the browser. The cause is only in the log of the server. */
const serverFailure = () => new Error("The server could not load this page.");

export const activePage = (routes: Route[], match: RouteMatch, payload: PagePayload): ActivePage => ({
  ...(payload.status === 404 ? notFoundMatch(routes, match) : match),
  data: payload.data,
  layout: payload.layout,
  ...(payload.status === 500 && { error: serverFailure() }),
});

/** Whether data has to be fetched for this page. undefined: only its code can tell. */
export const needsPayload = (config: RouterConfig, match: RouteMatch, currentLocale?: string): boolean | undefined => {
  if (!config.fetchPayload || match.status === 404) return false;
  return (Boolean(config.hasLayoutData) && match.locale !== currentLocale) || hasLoad(match.route);
};

const isDownloaded = ({ route, locale }: RouteMatch) => (!route || route.module !== null) && hasTranslations(locale);
/** The code of a page, and the texts it brings in this language. */
export const downloadPageAndTexts = async (route: Route | null, locale: string): Promise<void> => {
  // Those of the layout are known already.
  loadTranslations(locale).catch(() => {});
  if (route) await downloadPage(route);
  await loadTranslations(locale).catch((cause) => { throw new DownloadError("the texts of this page", cause); });
};

/** The page, when nothing has to be fetched for it. */
export const readyPage = (config: RouterConfig, match: RouteMatch, payload: PagePayload): ActivePage | null => {
  const page = activePage(config.routes, match, payload);
  return page.error || isDownloaded(page) ? page : null;
};

/** Where redirect() sends people. An exported page cannot see what comes after the "?", so it goes along. */
export const redirectTarget = (href: string, { route }: RouteMatch): URL => {
  const target = new URL(href, location.href);
  if (!loadsPerRequest(route) && !target.search && !target.hash) [target.search, target.hash] = [location.search, location.hash];
  return target;
};

export interface LoadedPage {
  payload: PagePayload;
  page: ActivePage;
}
/** Fetches the code and the data of a page at the same time, as far as that is possible. */
export const loadPage = async (
  config: RouterConfig, match: RouteMatch, needsData: boolean | undefined, fetchData: () => Promise<PagePayload>,
): Promise<LoadedPage> => {
  const code = downloadPageAndTexts(match.route, match.locale);
  // Both may fail; the first one is reported below and the other must not surface as unhandled.
  code.catch(() => {});
  if (needsData === undefined) {
    await code;
    needsData = needsPayload(config, match, match.locale);
  }
  const payload = needsData ? await Promise.all([fetchData(), code]).then(([data]) => data) : { status: match.status };
  const page = activePage(config.routes, match, payload);
  // The 404 page is only fetched when it is needed.
  if (page.route && !payload.redirect && !page.error) await downloadPageAndTexts(page.route, page.locale);
  return { payload, page };
};
