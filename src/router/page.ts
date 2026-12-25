/** Contract between files in the pages folder and the framework. */
export type Params = Record<string, string>;

export interface LoadContext {
  params: Params;
  locale: string;
  signal: AbortSignal;
}

export interface CookieOptions {
  maxAgeSeconds?: number;
  /** Defaults to "/". */
  path?: string;
  domain?: string;
  /** Out of reach for scripts on the page. Defaults to true. */
  httpOnly?: boolean;
  /** Defaults to true on HTTPS. */
  secure?: boolean;
  /** Defaults to "lax". */
  sameSite?: "strict" | "lax" | "none";
}
export interface Cookies {
  get(name: string): string | null;
  /** Sent with the answer. A page that sets a cookie is never stored by shared caches. */
  set(name: string, value: string, options?: CookieOptions): void;
  delete(name: string, options?: Pick<CookieOptions, "path" | "domain">): void;
}

/** What load() gets on a page with `rendering = "server"`, where it runs for every visitor. */
export interface ServerLoadContext extends LoadContext {
  /** The address, including the query, and the headers. Has no body. */
  request: Request;
  cookies: Cookies;
  /** Status and headers of the answer. Fixed once a page with `streaming` has started to send. */
  response: { status: number; headers: Headers };
}
type Loader = (context: any) => unknown;
type LoadedData<L> = L extends (...args: any[]) => infer R ? Awaited<R> : undefined;

/** Page arguments. With load(): PageProps<typeof load>. */
export interface PageProps<L = undefined> {
  params: Params;
  locale: string;
  data: LoadedData<L>;
}

export interface PageMeta {
  title?: string;
  description?: string;
  /** Image for shared links. A path in the public folder, or a full URL. */
  image?: string;
  type?: "website" | "article";
  noindex?: boolean;
  /** schema.org structured data. */
  jsonLd?: object | object[];
}
export type PageMetaBuilder<L = undefined> = (props: PageProps<L>) => PageMeta;

/**
 * Where the HTML of a page comes from.
 * - "export": written once by the build, the same for everyone.
 * - "server": made for every request by the handler of the build (see "Pages per request" in the README).
 * - "browser": nothing but the start file; the page renders on the device. Has no load().
 */
export type PageRendering = "export" | "server" | "browser";

/** Contents of a file in the pages folder. */
export interface PageModule {
  default: (props: PageProps<any>) => void;
  meta?: PageMeta | PageMetaBuilder<any>;
  /** Defaults to what createApp() says. Has to be written as a plain string, because the plugin reads it too. */
  rendering?: PageRendering;
  /**
   * Fetches page data. Runs at build time, in the dev server, and for "server" pages in the request handler; never in
   * the browser. The plugin replaces it with `true` in the browser bundle.
   */
  load?: Loader | true;
  /** Cache-Control of a "server" page. Defaults to "private, no-cache", so nothing personal ends up in a shared cache. */
  cacheControl?: string;
  /**
   * For a "server" page with a slow load(): sends the layout with Placeholder() right away and the page when it is there.
   * By then the status is fixed at 200, and the content needs JavaScript to show.
   */
  streaming?: boolean;
  /** Shown in place of the page until load() of a streaming page is done. */
  Placeholder?: (props: PageProps<any>) => void;
  /** Required for dynamic routes so they can be exported to HTML. */
  staticPaths?: ((context: { locale: string; signal: AbortSignal }) => Params[] | Promise<Params[]>) | true;
}

/** Data for one page, embedded in its HTML or stored as data.json. */
export interface PagePayload {
  /** 500: load() failed on the server. What went wrong stays there. */
  status: 200 | 404 | 500;
  data?: unknown;
  layout?: unknown;
  /** load() called redirect(). */
  redirect?: string;
  /** Only for the browser that asked for the page itself. */
  redirectStatus?: number;
}

export class NotFoundError extends Error {}
/** Call inside load() when the data does not exist, to show the 404 page. */
export const notFound = (): never => {
  throw new NotFoundError("Page not found");
};

export class RedirectError extends Error {
  constructor(readonly href: string, readonly status: number) {
    super(`Redirect to ${href}`);
  }
}
/**
 * Call inside load() to send the visitor elsewhere: a path within the site ("/sign-in", in the language of the page)
 * or a full address. Check addresses that come from the visitor first, or others can use the site to send people away.
 */
export const redirect = (href: string, status: 301 | 302 | 303 | 307 | 308 = 302): never => {
  // Browsers drop tabs and line breaks, which makes "//elsewhere" out of "/<tab>/elsewhere".
  if (!/^(\/(?![/\\])|https?:\/\/)[^\t\r\n]*$/i.test(href)) throw new Error(`redirect() needs a path such as "/sign-in" or a full address, not "${href}"`);
  throw new RedirectError(href, status);
};
