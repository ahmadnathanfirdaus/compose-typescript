import { forgetPageRestored, isPageRestored } from "../saveable/page-position.ts";
import { joinLocale } from "../i18n/locale.ts";
import { compositionLocalOf } from "../runtime/composition-local.ts";
import { flushSync } from "../runtime/composer.ts";
import { derivedStateOf, mutableStateOf, type MutableState, type State } from "../runtime/state.ts";
import { HistoryEntries } from "../saveable/history-entries.ts";
import { activePage, downloadPageAndTexts, loadPage, needsPayload, readyPage, type ActivePage, type RouterConfig } from "./load-page.ts";
import { DownloadError, downloadPage, loadsPerRequest, reloadForNewCode } from "./page-code.ts";
import type { PagePayload } from "./page.ts";
import { matchRoute, type RouteMatch } from "./routes.ts";
import { isScriptAddress, stripBase, withBase } from "./urls.ts";

export type { ActivePage, RouterConfig } from "./load-page.ts";

/** Data fetched ahead for a link is only used when the click follows soon, because it may be personal or change. */
const PREFETCH_LIFETIME_MS = 30_000;
/** Pages that send each other back and forth would never end. */
const MAX_REDIRECTS = 10;

/** Asked before the page is left. Calls `proceed` when that is fine after all. */
export type NavigationGuard = (href: string, proceed: () => void) => void;

/** Where the page on screen came from: opened, returned to, or put in the place of another. */
export type NavigationDirection = "forward" | "back" | "replace";
/** Puts the next page on screen by calling `swap` once, now or a moment later. See Router.setPageTransition(). */
export type PageSwap = (swap: () => void, navigation: { direction: NavigationDirection }) => void;
/** A transition that forgets to swap must not keep the person on the old page. */
const SWAP_LIMIT_MS = 1000;

const positionOf = (state: any): number | null => (typeof state?.entry?.position === "number" ? state.entry.position : null);
const overlaysIn = (state: any): number => state?.overlays?.length ?? 0;

/** A question in a dialog may have its own step in the history. That has to be gone before going further back. */
const whenOverlaysClosed = (allowed: number, action: () => void): void => {
  const check = () => {
    if (overlaysIn(history.state) > allowed) return;
    removeEventListener("popstate", check);
    action();
  };
  addEventListener("popstate", check);
  check();
};

export class Router {
  private readonly page: MutableState<ActivePage>;
  private readonly prefetched = new Map<string, Promise<PagePayload>>();
  private request: AbortController | null = null;
  private redirects = 0;
  private readonly guards = new Set<NavigationGuard>();
  /** Place in the history of the page on screen. */
  private position = 0;
  /** The next popstate comes from this router and not from the person. */
  private expected: "returning" | "leaving" | null = null;
  private pageTransition: PageSwap | null = null;
  /** The swap that may still happen. Another navigation takes its place. */
  private pendingSwap: (() => void) | null = null;
  private readonly lastDirection = mutableStateOf<NavigationDirection>("forward");
  /** Changes together with the page, so both can be read in the same composition. */
  readonly direction: State<NavigationDirection> = this.lastDirection;
  /** true while data for the next page is loading. */
  readonly isNavigating = mutableStateOf(false);
  /** Query string of the address. Empty until the page runs in the browser, to match exported HTML. */
  private readonly search = mutableStateOf("");
  readonly locale: State<string>;
  readonly layoutData: State<unknown>;
  /** Values of rememberSaveable and retain, per entry of the browser history. */
  readonly entries = new HistoryEntries();

  constructor(private readonly config: RouterConfig, initial: RouteMatch, payload: PagePayload, state: Pick<ActivePage, "error" | "isWaiting"> = {}) {
    this.page = mutableStateOf({ ...activePage(config.routes, initial, payload), ...state });
    this.locale = derivedStateOf(() => this.page.value.locale);
    this.layoutData = derivedStateOf(() => this.page.value.layout);
  }

  get match(): ActivePage {
    return this.page.value;
  }
  get locales(): string[] {
    return this.config.i18n.locales;
  }

  /** Value of one query parameter, e.g. query("q") on /search?q=rain. */
  query(name: string): string | null {
    return new URLSearchParams(this.search.value).get(name);
  }
  /** Takes over what the address bar says besides the page. */
  readQuery(): void {
    this.search.value = location.search;
    this.readPosition();
  }
  /** Place in the history of the page on screen, counted from the first one of this visit. */
  get historyPosition(): number {
    return this.position;
  }
  readPosition(): void {
    this.position = positionOf(history.state) ?? this.position;
  }
  /** true when some pages are downloaded on first use, so it helps to start early. */
  get hasLazyPages(): boolean {
    return this.config.routes.some((route) => route.loader);
  }

  /** Full URL for a path within the site, including base and language prefix. */
  href(path: string, locale = this.match.locale): string {
    if (!path.startsWith("/") || path.startsWith("//")) return path;
    const [, pathname, rest] = /^([^?#]*)(.*)$/.exec(path)!;
    return withBase(joinLocale(pathname, locale, this.config.i18n)) + rest;
  }

  navigate(url: string, options: { replace?: boolean } = {}): void {
    // "/projects" means a page of this app, also when the app is in a folder.
    const target = new URL(/^\/(?!\/)/.test(url) ? withBase(stripBase(url)) : url, location.href);
    if (target.origin !== location.origin) {
      if (isScriptAddress(target.href)) throw new Error("navigate() does not accept a javascript: address");
      location.assign(target);
      return;
    }
    // Choosing the page one is already on brings back its start instead of adding to the history.
    if (target.href === location.href && !target.hash) {
      scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const go = () => {
      if (!options.replace) this.saveScroll();
      history[options.replace ? "replaceState" : "pushState"](this.entries.next(Boolean(options.replace)), "", target);
      void this.sync();
    };
    if (this.isSamePage(this.resolve(target.pathname))) go();
    else this.askGuards(target.href, go);
  }

  /** Holds back leaving the page, by link and by the back button. See rememberNavigationBlocker(). */
  addGuard(guard: NavigationGuard): () => void {
    this.guards.add(guard);
    return () => void this.guards.delete(guard);
  }
  /**
   * Lets a composable in the layout decide how pages change, e.g. inside document.startViewTransition(). It is called
   * when the code and data of the next page are there. When `swap` returns, the page is on screen with its focus and
   * scroll position. A swap that comes too late, because the person went elsewhere, does nothing.
   * Returns a function that takes it away again.
   */
  setPageTransition(transition: PageSwap): () => void {
    this.pageTransition = transition;
    return () => {
      if (this.pageTransition === transition) this.pageTransition = null;
    };
  }

  private askGuards(href: string, action: () => void): void {
    // A form that was just saved no longer needs to ask, even when that has not been composed yet.
    if (this.guards.size) flushSync();
    const waiting = [...this.guards].reverse();
    const next = (): void => {
      const guard = waiting.shift();
      if (!guard) action();
      else if (this.guards.has(guard)) guard(href, next);
      else next();
    };
    next();
  }

  /** The back and forward buttons. The address has changed already, so asking first means going back to where it was. */
  handlePopState(): void {
    const { expected } = this;
    this.expected = null;
    if (expected === "returning") return;
    const steps = (positionOf(history.state) ?? this.position) - this.position;
    if (expected === "leaving" || !steps || !this.guards.size || this.isSamePage(this.resolve(location.pathname))) {
      void this.sync();
      return;
    }
    const { href } = location;
    this.expected = "returning";
    history.go(-steps);
    addEventListener("popstate", () => {
      const overlays = overlaysIn(history.state);
      this.askGuards(href, () => whenOverlaysClosed(overlays, () => {
        this.expected = "leaving";
        // Overlays that are still open have entries of their own on top of the page.
        history.go(steps - overlaysIn(history.state));
      }));
    }, { once: true });
  }

  /**
   * Fetch a page early, e.g. while the pointer is over a link. `codeOnly` leaves out its data, which may be a lot of
   * work for the server when many links are in view.
   */
  prefetch(url: string, { codeOnly = false }: { codeOnly?: boolean } = {}): void {
    const { pathname, search } = new URL(url, location.href);
    const match = this.resolve(pathname);
    // Every page may have links to all of its languages. Their texts wait until somebody is about to follow one.
    const isOtherLanguage = codeOnly && match.locale !== this.match.locale;
    const code = isOtherLanguage ? Promise.resolve(match.route && downloadPage(match.route)) : downloadPageAndTexts(match.route, match.locale);
    code.catch(() => {}); // reported when the person really goes there
    if (codeOnly) return;
    const fetchData = () => {
      const key = this.cacheKey(match, search);
      if (this.prefetched.has(key)) return;
      const loading = this.config.fetchPayload!({ ...match, search }, new AbortController().signal);
      this.prefetched.set(key, loading);
      const forget = () => {
        if (this.prefetched.get(key) === loading) this.prefetched.delete(key);
      };
      loading.then(() => setTimeout(forget, PREFETCH_LIFETIME_MS), forget);
    };
    const needsData = this.needsPayload(match);
    if (needsData) fetchData();
    else if (needsData === undefined) code.then(() => { if (this.needsPayload(match)) fetchData(); }, () => {});
  }

  retry(): void {
    void this.sync(true);
  }

  /** Match the page to the browser URL. */
  async sync(force = false): Promise<void> {
    this.request?.abort();
    this.request = null;
    this.pendingSwap = null;
    this.isNavigating.value = false;
    const next = this.resolve(location.pathname);
    const now = this.match;
    const isSamePage = !force && this.isSamePage(next);
    // Another query is still the same page, but on the server load() may have used it.
    const isRefresh = isSamePage && location.search !== this.search.value && loadsPerRequest(next.route);
    if (isSamePage) {
      this.entries.stay();
      this.readQuery();
      if (!isRefresh) {
        this.restoreScrollOfQuery();
        return;
      }
    }
    const ready = this.needsPayload(next) === false ? readyPage(this.config, next, { status: next.status, layout: now.layout }) : null;
    if (ready) return this.show(ready);

    const request = (this.request = new AbortController());
    this.isNavigating.value = true;
    let page: ActivePage;
    try {
      const { payload, page: loaded } = await loadPage(this.config, next, this.needsPayload(next), () => this.takePayload(next, request.signal));
      if (payload.redirect && !request.signal.aborted) return this.follow(payload.redirect);
      page = loaded;
      page.layout ??= now.layout;
    } catch (error) {
      if (request.signal.aborted) return;
      if (error instanceof DownloadError && (await reloadForNewCode())) return;
      page = { ...next, data: undefined, layout: now.layout, error };
    }
    if (request.signal.aborted) return; // the user has already moved on
    this.request = null;
    this.redirects = 0;
    this.isNavigating.value = false;
    if (isRefresh && !page.error && page.status === 200) {
      this.page.value = page;
      flushSync();
      this.config.onPageShown?.(page);
      this.restoreScrollOfQuery();
    } else this.show(page);
  }

  private follow(href: string): void {
    this.isNavigating.value = false;
    this.request = null;
    if (++this.redirects > MAX_REDIRECTS) {
      this.show({ ...this.resolve(location.pathname), data: undefined, layout: this.match.layout, error: new Error(`Too many redirects, the last one to ${href}`) });
      return;
    }
    const target = new URL(href, location.href);
    if (target.origin !== location.origin) return location.replace(target);
    history.replaceState(this.entries.next(true), "", target);
    void this.sync(true);
  }

  saveScroll(): void {
    history.replaceState({ ...history.state, scroll: scrollY }, "");
  }

  /** Smooth scrolling only suits jumps within a page, so a newly shown page moves instantly. */
  restoreScroll(behavior: ScrollBehavior = "instant"): void {
    const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (history.state?.scroll != null) {
      if (!isPageRestored()) scrollTo({ top: history.state.scroll, behavior: "instant" });
    }
    else if (target) target.scrollIntoView({ behavior });
    else scrollTo({ top: 0, behavior: "instant" });
  }

  /** A new query, such as another tab, leaves the page where it is. */
  private restoreScrollOfQuery(): void {
    if (!location.hash && history.state?.scroll == null) return;
    forgetPageRestored();
    // What belongs to the query has to be there first: the page may be too short for that position otherwise.
    flushSync();
    this.restoreScroll("auto");
  }

  private resolve(pathname: string): RouteMatch {
    return matchRoute(this.config.routes, stripBase(pathname), this.config.i18n);
  }
  private isSamePage(next: RouteMatch): boolean {
    return next.path === this.match.path && next.locale === this.match.locale;
  }
  private cacheKey(match: RouteMatch, search: string): string {
    return `${match.locale}:${match.path}${loadsPerRequest(match.route) ? search : ""}`;
  }
  private needsPayload(next: RouteMatch): boolean | undefined {
    return needsPayload(this.config, next, this.match.locale);
  }
  private takePayload(next: RouteMatch, signal: AbortSignal): Promise<PagePayload> {
    const key = this.cacheKey(next, location.search);
    const early = this.prefetched.get(key);
    this.prefetched.delete(key);
    return early ?? this.config.fetchPayload!({ ...next, search: location.search }, signal);
  }

  private show(page: ActivePage): void {
    const steps = (positionOf(history.state) ?? this.position + 1) - this.position;
    const direction = steps > 0 ? "forward" : steps < 0 ? "back" : "replace";
    const swap = () => {
      if (this.pendingSwap !== swap) return;
      this.pendingSwap = null;
      this.lastDirection.value = direction;
      try {
        this.swapPage(page);
      } catch (error) {
        console.error(error);
        this.swapPage({ ...page, error });
      }
    };
    this.pendingSwap = swap;
    if (!this.pageTransition) return swap();
    try {
      this.pageTransition(swap, { direction });
    } catch (error) {
      console.error(error);
      swap();
    }
    if (this.pendingSwap === swap) setTimeout(swap, SWAP_LIMIT_MS);
  }

  private swapPage(page: ActivePage): void {
    forgetPageRestored();
    this.entries.switchPage(() => {
      this.page.value = page;
      this.readQuery();
      flushSync();
    });
    this.config.onPageShown?.(page);
    // Screen readers and the Tab key start from the new page content, not from the link just clicked.
    const main = document.querySelector<HTMLElement>("main");
    if (main) {
      if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
      main.focus({ preventScroll: true });
    }
    this.restoreScroll();
  }
}

export const LocalRouter = compositionLocalOf<Router>(() => {
  throw new Error("LocalRouter is not available. Start the app through createApp().");
});

/** One query parameter of the address; follows navigation. */
export const rememberQuery = (name: string): string | null => LocalRouter.current.query(name);

/** The active route, including params from [name]. */
export const rememberRoute = (): RouteMatch => LocalRouter.current.match;
