import { downloadPage } from "../router/page-code.ts";
import type { PagePayload } from "../router/page.ts";
import { renderingOf, type RouteMatch } from "../router/routes.ts";
import { stripBase, withBase } from "../router/urls.ts";
import type { ErrorMoment } from "../runtime/error-report.ts";
import { tell, type ErrorHandler } from "../runtime/failures.ts";
import { STYLE_ID } from "../style/css-registry.ts";
import { RequestCookies } from "./cookies.ts";
import { DATA_FILE } from "./payload.ts";
import type { RequestContext, ServerParts } from "./server-app.ts";
import { fillTemplate, type BuiltFiles } from "./template.ts";

const LOAD_TIMEOUT_MS = 30_000;
/** Nobody but the browser of this visitor may keep it, and only after asking again. Unlike no-store it allows the back/forward cache. */
const PERSONAL = "private, no-cache";
const HTML = "text/html; charset=utf-8";

const STREAM_MARK = "<!--compose-typescript-page-->";
/** Swaps the shell for the page. Runs before the start file of the app, which then takes over finished HTML. */
const SHOW_PAGE = `(function(d){var t=d.getElementById("compose-typescript-page"),a=d.getElementById("app"),o=d.getElementById("${STYLE_ID}"),` +
  `n=d.getElementById("compose-typescript-next-css");n.remove();o.textContent=n.textContent;a.replaceChildren(t.content);t.remove()})(document)`;

type Answer = { status: number; headers: Headers };
/** `isHandled`: the error screen of the app is the answer. */
type Report = (error: unknown, during: ErrorMoment, isHandled: boolean) => void;

/** Shared caches would hand a page with someone's cookie to everyone. */
const setCaching = ({ headers }: Answer, cacheControl: string | undefined, cookies: RequestCookies): void => {
  if (cookies.hasChanges || !(headers.has("Cache-Control") || cacheControl)) headers.set("Cache-Control", PERSONAL);
  else if (!headers.has("Cache-Control")) headers.set("Cache-Control", cacheControl!);
  cookies.writeTo(headers);
};

export const createRequestHandler = ({ resolve, loadLayout, loadData, render }: ServerParts) => {
  /** load() of the page next to that of the layout. A failure becomes a payload with status 500. */
  const loadAll = async (
    match: RouteMatch, shared: Promise<Pick<PagePayload, "layout">>, signal: AbortSignal, context: RequestContext | undefined, onError: Report,
  ): Promise<PagePayload> => {
    const page = loadData(match, signal, context).catch((error): PagePayload => {
      onError(error, "load", true);
      return { status: 500 };
    });
    // Without its data the layout cannot be shown, so that failure is not caught here.
    return { ...(await shared), ...(await page) };
  };

  const document = async (match: RouteMatch, payload: PagePayload, files: BuiltFiles, onError: Report) => {
    try {
      return { page: await render(match, payload, files), payload };
    } catch (error) {
      if (payload.status === 500) throw error;
      onError(error, "compose", true);
      const failed: PagePayload = { status: 500, layout: payload.layout };
      return { page: await render(match, failed, files), payload: failed };
    }
  };

  /** Sends the layout at once, and the page in the same answer when load() is done. */
  const stream = async (match: RouteMatch, files: BuiltFiles, context: RequestContext, controller: AbortController, onError: Report) => {
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(LOAD_TIMEOUT_MS)]);
    const shared = loadLayout(match.locale, signal);
    const loading = loadAll(match, shared, signal, context, onError);
    loading.catch(() => {}); // the same failure surfaces on the next line
    const { layout } = await shared;
    const shell = await render(match, { status: 200, layout }, files, { isWaiting: true });
    const [start, end] = fillTemplate(files.template, { ...shell, html: `${shell.html}</div>${STREAM_MARK}` }).split(`${STREAM_MARK}</div>`);
    const encoder = new TextEncoder();

    return new ReadableStream<Uint8Array>({
      async start(output) {
        const send = (html: string) => {
          if (!controller.signal.aborted) output.enqueue(encoder.encode(html));
        };
        let isLoaded = false;
        try {
          send(start);
          const loaded = await loading;
          isLoaded = true;
          if (loaded.redirect) {
            const target = JSON.stringify(loaded.redirect).replace(/</g, "\\u003c");
            send(`<script>location.replace(${target})</script>${end}`);
          } else {
            const { page } = await document(match, loaded, files, onError);
            send(`<template id="compose-typescript-page">${page.html}</template><style id="compose-typescript-next-css" media="not all">${page.css}</style>` +
              `<script>${SHOW_PAGE}</script>${page.data}${end}`);
          }
        } catch (error) {
          if (!controller.signal.aborted) {
            onError(error, isLoaded ? "compose" : "load", false);
            send(end);
          }
        }
        if (!controller.signal.aborted) output.close();
      },
      cancel: () => controller.abort(),
    });
  };

  /**
   * One request in, one answer out, without anything kept in between. Composing never waits, so what it keeps in
   * module variables, such as the style rules, cannot mix with another request.
   */
  return async (request: Request, files: BuiltFiles, report?: ErrorHandler): Promise<Response> => {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
    }
    const url = new URL(request.url);
    const path = stripBase(url.pathname);
    const isData = path.endsWith(DATA_FILE);
    const answer: Answer = { status: 200, headers: new Headers() };
    const onError: Report = (error, during, isHandled) => {
      if (request.signal.aborted) return; // the visitor left
      tell(null, error, during, isHandled, report);
      if (!report) console.error(`${request.method} ${url.pathname} failed:`, error);
    };
    let during: ErrorMoment = "load";
    const respond = (body: string | ReadableStream<Uint8Array>, type: string): Response => {
      answer.headers.set("Content-Type", type);
      return new Response(request.method === "HEAD" ? null : body, answer);
    };

    try {
      const match = resolve(isData ? path.slice(0, -DATA_FILE.length) || "/" : path);
      const module = match.route && (await downloadPage(match.route));
      const isPerRequest = match.route !== null && renderingOf(match.route) === "server";
      // load() sees the address of the page, also when only its data is asked for.
      const pageUrl = new URL((isData ? withBase(path.slice(0, -DATA_FILE.length)) || "/" : url.pathname) + url.search, url);
      const cookies = new RequestCookies(request);
      const context: RequestContext = {
        request: isData ? new Request(pageUrl, { headers: request.headers, signal: request.signal }) : request, cookies, response: answer,
      };
      const cacheControl = isPerRequest ? module?.cacheControl : undefined;

      if (isPerRequest && module?.streaming && !isData && request.method === "GET") {
        const controller = new AbortController();
        request.signal.addEventListener("abort", () => controller.abort(), { once: true });
        const body = await stream(match, files, context, controller, onError);
        setCaching(answer, cacheControl, cookies);
        return respond(body, HTML);
      }

      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(LOAD_TIMEOUT_MS)]);
      const loaded = await loadAll(match, loadLayout(match.locale, signal), signal, isPerRequest ? context : undefined, onError);
      if (isData) {
        answer.status = loaded.status;
        setCaching(answer, loaded.status === 200 ? cacheControl : undefined, cookies);
        return respond(JSON.stringify(loaded), "application/json");
      }
      if (loaded.redirect) {
        answer.status = loaded.redirectStatus ?? 302;
        answer.headers.set("Location", loaded.redirect);
        setCaching(answer, undefined, cookies);
        return new Response(null, answer);
      }
      during = "compose";
      const { page, payload } = await document(match, loaded, files, onError);
      // What load() chose, e.g. 410 or 403, unless the page did not come about.
      if (payload.status !== 200) answer.status = payload.status;
      setCaching(answer, payload.status === 200 ? cacheControl : undefined, cookies);
      return respond(fillTemplate(files.template, page), HTML);
    } catch (error) {
      onError(error, during, false);
      // Not even the error screen could be made, so this has to do without the app.
      return new Response(isData ? '{"status":500}' : "Internal server error", {
        status: 500, headers: { "Content-Type": isData ? "application/json" : "text/plain; charset=utf-8", "Cache-Control": "no-store" },
      });
    }
  };
};
