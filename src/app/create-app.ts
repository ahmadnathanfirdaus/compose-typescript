import { DEFAULT_I18N, type I18nConfig } from "../i18n/locale.ts";
import type { RouterConfig } from "../router/load-page.ts";
import type { PagePayload, PageRendering } from "../router/page.ts";
import type { ErrorScreen, Layout } from "../router/router-host.ts";
import { buildRoutes } from "../router/routes.ts";
import { onErrorReport } from "../runtime/error-report.ts";
import { setErrorLog, type ErrorHandler } from "../runtime/failures.ts";
import { setBreakpoints, type Breakpoints } from "../style/breakpoints.ts";
import type { PageStyle } from "../style/page-css.ts";
import type { Palette } from "../style/theme.ts";
import type { HeadConfig, SiteConfig } from "./head.ts";
import { createServerApp } from "./server-app.ts";
import { startInBrowser } from "./start-in-browser.ts";
import type { BuiltFiles, RenderedPage } from "./template.ts";

export interface AppOptions<L = undefined> extends PageStyle {
  /**
   * import.meta.glob("./pages/**\/*.ts") downloads the code of a page when it is opened.
   * With { eager: true } everything is in the first download.
   */
  pages: Record<string, unknown>;
  layout?: Layout<L>;
  /**
   * Data for the layout, e.g. footer content. Runs in the dev server and at build time, and for every request on "server"
   * pages. It does not see the request: what depends on the visitor belongs in the load() of a page.
   */
  loadLayout?: (context: { locale: string; signal: AbortSignal }) => Promise<L> | L;
  i18n?: I18nConfig;
  site?: SiteConfig;
  /** Widths of the screen for Modifier.sm() to xl() and everything built on them. Default: 640, 768, 1024, and 1280 */
  breakpoints?: Breakpoints;
  /** Shown when a page or its data fails to load or the page cannot be composed, also by the server. */
  error?: ErrorScreen;
  /**
   * Hears about every error, in the browser and on the server, for services that collect them:
   * `onError: (error) => Sentry.captureException(error)`. Errors are still written to the console.
   */
  onError?: ErrorHandler;
  /**
   * How pages are made that do not export `rendering` themselves:
   * - "pages" (default) exports one HTML file per page.
   * - "server" makes them for every request, with the handler that the build writes.
   * - "app" exports a single empty shell that renders in the browser, for apps whose content depends on who is signed in.
   */
  rendering?: "pages" | "server" | "app";
}

export interface PageInfo {
  pattern: string;
  /** Name in `pages`. */
  file: string;
  rendering: PageRendering;
  /** Regular expression for its addresses, in every language. */
  addresses: string;
}

/** Used by the Vite plugin for HTML export and the dev server, and by the request handler of the build. */
export interface ComposeApp {
  /** With the defaults filled in, for the manifest of an installable app. */
  readonly colors: { light: Palette; dark: Palette };
  readonly locales: string[];
  listRoutes(): Promise<PageInfo[]>;
  /** HTML without a page in it, for addresses whose page is rendered in the browser. null when every page has HTML. */
  renderShell(files?: BuiltFiles): RenderedPage | null;
  /** Addresses that get an HTML file. */
  listPages(): Promise<{ urls: string[]; skipped: string[] }>;
  loadPayload(url: string): Promise<PagePayload>;
  renderPage(url: string, payload: PagePayload, files?: BuiltFiles): Promise<RenderedPage & { hasData: boolean }>;
  /** Companion files at the site root: sitemap.xml and robots.txt. */
  siteFiles(urls: string[]): Record<string, string>;
  /** Answers one request with a page or its data. */
  handle(request: Request, files: BuiltFiles, onError?: ErrorHandler): Promise<Response>;
  fillTemplate(template: string, page: RenderedPage): string;
}

/** What createApp() returns. */
export interface CreatedApp extends ComposeApp {
  /** Where errors are written that an ErrorBoundary took while a page was made. The default is the console. */
  setErrorLog(write: (error: unknown) => void): void;
}

/** Everything both sides need, with the defaults filled in. */
export interface AppParts extends HeadConfig {
  config: RouterConfig;
  layout: Layout<any>;
  loadLayout?: AppOptions<any>["loadLayout"];
  style: PageStyle;
  error?: ErrorScreen;
}

const DEFAULT_RENDERING = { pages: "export", server: "server", app: "browser" } as const;
/** false in the browser bundle of a build, so everything only the server needs is dropped from it. */
const HAS_SERVER_CODE = import.meta.env.SSR || !import.meta.env.PROD;

/** The dev server runs the file of the app again after every edit, so the listener of the previous run has to go. */
let stopListening: (() => void) | undefined;

export const createApp = <L = undefined>(options: AppOptions<L>): CreatedApp => {
  const { pages, layout = (page) => page(), loadLayout, i18n = DEFAULT_I18N, site, theme, themes, globalStyles, breakpoints, error, onError, rendering = "pages" } = options;
  const routes = buildRoutes(pages, DEFAULT_RENDERING[rendering]);
  const parts: AppParts = { config: { routes, i18n, hasLayoutData: Boolean(loadLayout) }, layout, loadLayout, i18n, site, error, style: { theme, themes, globalStyles } };
  setBreakpoints(breakpoints);

  stopListening?.();
  stopListening = onError && onErrorReport((report) => onError(report.error, report));

  if (typeof document !== "undefined") {
    const container = document.getElementById("app");
    if (!container) throw new Error('index.html needs a <div id="app"></div>.');
    void startInBrowser(container, parts);
  }
  return HAS_SERVER_CODE ? { ...createServerApp(parts), setErrorLog } : ({} as CreatedApp);
};
