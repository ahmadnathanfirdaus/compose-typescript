import { fileNameOf, readBlob, type DownloadedFile } from "./download.ts";
import { HttpError } from "./http-error.ts";
import { bodyBytes, encodeBody, mergeHeaders, type HttpRequest, type ProgressListener, type SendRequest } from "./http-request.ts";
import { chainInterceptors, type Interceptor } from "./interceptors.ts";
import { MergedRequests } from "./merged-requests.ts";
import { normalizePath, ResponseCache, type CacheLimits, type CachePolicy, type HttpCache } from "./response-cache.ts";
import { timeLimit, type TimeLimit } from "./time-limit.ts";
import { sendWithXhr } from "./xhr-transport.ts";

type Query = Record<string, string | number | boolean | null | undefined>;

export interface HttpClientConfig {
  baseUrl: string;
  /** Time limit per attempt. Defaults to 10 seconds; Infinity for none. */
  timeoutMillis?: number;
  /** Retries for GET. Defaults to 2. */
  retries?: number;
  /** Delay before the first retry; doubles each time. */
  retryDelayMillis?: number;
  /** Headers for every request, e.g. a token that can change. */
  headers?: () => Record<string, string>;
  /** Run around every attempt, the first one outermost. */
  interceptors?: readonly Interceptor[];
  /** Size of the cache. What goes in is decided per request, with `cache` in its options. */
  cache?: CacheLimits;
  /** Replaced in tests. Upload progress then only reports the end, unless `createXhr` is given too. */
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
  /** Used for requests with `onUploadProgress` only. Replaced in tests. */
  createXhr?: () => XMLHttpRequest;
}
export interface RequestOptions {
  query?: Query;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /** Overrides the time limit of the client, e.g. for uploads. */
  timeoutMillis?: number;
  /** For requests that interceptors make themselves, such as refreshing a token. */
  skipInterceptors?: boolean;
  /** Bytes sent so far. Makes the browser ask permission (CORS preflight) when the server is another site. */
  onUploadProgress?: ProgressListener;
  /** Bytes received so far. Starts over when the request is retried. */
  onDownloadProgress?: ProgressListener;
}
export interface GetOptions<T = unknown> extends RequestOptions {
  /**
   * Keeps the answer in memory for a while. Off unless given. Never cached:
   * - anything but GET, `download()`, and requests with `onDownloadProgress`
   * - errors, and answers that are not JSON
   * - answers with `Cache-Control: no-store`
   * - answers requested before the last `cache.invalidate()` or `cache.clear()`
   *
   * Sending a change does not invalidate anything by itself. Answers are kept per address and per headers
   * from the options and the client, but not per cookie or interceptor: call `cache.clear()` when someone
   * signs in or out, and do not cache personal answers in a client that a server shares between visitors.
   */
  cache?: CachePolicy;
  /** With `cache.staleMillis`: runs when the background request brought a different answer than the one returned. */
  onRevalidated?: (value: T) => void;
  /**
   * Joins an identical GET that is still on its way; always on with `cache`. Requests that started before a
   * POST, PUT, PATCH, or DELETE of this client finished are not joined. Leave it off when another signal,
   * such as a realtime event, says that the data just changed.
   */
  merge?: boolean;
}

export interface HttpClient {
  readonly cache: HttpCache;
  get<T>(path: string, options?: GetOptions<T>): Promise<T>;
  /** Pass FormData to upload files, or a Blob or bytes to send them as they are; anything else is sent as JSON. */
  post<T>(path: string, body: unknown, options?: RequestOptions): Promise<T>;
  put<T>(path: string, body: unknown, options?: RequestOptions): Promise<T>;
  patch<T>(path: string, body: unknown, options?: RequestOptions): Promise<T>;
  /** Most servers take the address alone; `body` is for the ones that need more, and is sent like the one of post(). */
  delete<T>(path: string, options?: RequestOptions & { body?: unknown }): Promise<T>;
  /**
   * Fetches a file into memory; give it to the person with `saveBlob()`. The time limit counts the silence
   * between two pieces, so a large file on a slow connection is fine.
   */
  download(path: string, options?: RequestOptions): Promise<DownloadedFile>;
}

const buildUrl = (baseUrl: string, path: string, query: Query = {}): string => {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (v != null && v !== "") params.set(k, String(v));
  const search = params.toString();
  return `${baseUrl.replace(/\/+$/, "")}${normalizePath(path)}${search ? `?${search}` : ""}`;
};

const wait = (millis: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer);
      reject(signal!.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", stop);
      resolve();
    }, millis);
    signal?.addEventListener("abort", stop, { once: true });
  });

const parseJson = (text: string, status: number): unknown => {
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch (cause) {
    throw new HttpError("parse", "The server's answer is not valid JSON.", { status, cause });
  }
};

/** What an attempt gives to the function that reads its answer. */
interface Answer {
  response: Response;
  url: string;
  limit: TimeLimit;
  /** Undefined when nobody asked, or when it was reported while the answer came in. */
  onProgress?: ProgressListener;
}

const readText = async ({ response, onProgress }: Answer): Promise<string> =>
  onProgress ? (await readBlob(response, onProgress)).text() : response.text();

const readJson = async (answer: Answer): Promise<unknown> => parseJson(await readText(answer), answer.response.status);

const readFile = async ({ response, url, limit, onProgress }: Answer): Promise<DownloadedFile> => {
  limit.restart();
  const blob = await readBlob(response, (received, total) => {
    limit.restart();
    onProgress?.(received, total);
  });
  return { blob, fileName: fileNameOf(response, url) };
};

/** A fetch wrapper: JSON, files, progress, timeouts, cancellation, retries and an optional cache for GET. */
export const createHttpClient = (config: HttpClientConfig): HttpClient => {
  const { baseUrl, timeoutMillis = 10_000, retries = 2, retryDelayMillis = 300, interceptors = [] } = config;
  const sendWithFetch = config.fetch ?? ((url, init) => fetch(url, init));

  const createXhr = (): XMLHttpRequest | null => {
    if (config.createXhr) return config.createXhr();
    return config.fetch || typeof XMLHttpRequest === "undefined" ? null : new XMLHttpRequest();
  };

  const attempt = async <R>(
    method: string, path: string, body: unknown, options: RequestOptions, read: (answer: Answer) => Promise<R>,
  ): Promise<R> => {
    const limit = timeLimit(options.timeoutMillis ?? timeoutMillis);
    const signal = options.signal ? AbortSignal.any([options.signal, limit.signal]) : limit.signal;
    let onProgress = options.onDownloadProgress;

    /** Interceptors throw errors of their own, so only the network itself is described as unreachable. */
    const describe = (cause: unknown, fromNetwork: boolean): unknown => {
      if (cause instanceof HttpError) return cause;
      // Cancellation by the caller is not a network error, so it is passed through as is.
      if (options.signal?.aborted) return options.signal.reason;
      if (limit.signal.aborted) return new HttpError("timeout", "The server took too long to answer.", { cause });
      return fromNetwork ? new HttpError("network", "The server could not be reached.", { cause }) : cause;
    };
    const send: SendRequest = async ({ url, ...init }) => {
      try {
        const xhr = options.onUploadProgress && init.body !== undefined ? createXhr() : null;
        if (xhr) {
          onProgress = undefined;
          return await sendWithXhr(xhr, { url, ...init }, options.onUploadProgress, options.onDownloadProgress);
        }
        const response = await sendWithFetch(url, init as RequestInit);
        const total = bodyBytes(init.body);
        options.onUploadProgress?.(total, total);
        return response;
      } catch (cause) {
        throw describe(cause, true);
      }
    };

    try {
      const encoded = encodeBody(body);
      const request: HttpRequest = {
        method,
        url: buildUrl(baseUrl, path, options.query),
        signal,
        headers: mergeHeaders(
          { Accept: "application/json" },
          encoded.contentType ? { "Content-Type": encoded.contentType } : undefined,
          config.headers?.(),
          options.headers,
        ),
        ...(encoded.body !== undefined && { body: encoded.body }),
      };
      const response = await (options.skipInterceptors ? send : chainInterceptors(interceptors, send))(request);
      const answer = { response, url: request.url, limit, onProgress };
      try {
        if (response.ok) return await read(answer);
        const detail = await readJson({ ...answer, onProgress: undefined }).catch(() => undefined);
        throw new HttpError("status", `The server answered with HTTP ${response.status}.`, { status: response.status, body: detail });
      } catch (cause) {
        throw describe(cause, true);
      }
    } catch (cause) {
      throw describe(cause, false);
    } finally {
      limit.stop();
    }
  };

  const request = async <R>(
    method: string, path: string, body: unknown, options: RequestOptions, read: (answer: Answer) => Promise<R>,
  ): Promise<R> => {
    // Only GET is retried automatically: repeating a POST could submit data twice.
    const maxAttempts = method === "GET" ? retries + 1 : 1;
    for (let n = 1; ; n++) {
      try {
        return await attempt(method, path, body, options, read);
      } catch (e) {
        if (n >= maxAttempts || !(e instanceof HttpError) || !e.isRetryable) throw e;
        await wait(retryDelayMillis * 2 ** (n - 1), options.signal);
      }
    }
  };

  const merged = new MergedRequests<string>();
  const cache = new ResponseCache(config.cache ?? {}, () => merged.closeToNewCallers());

  const getShared = async <T>(path: string, options: GetOptions<T>): Promise<T> => {
    const { cache: policy, signal, onRevalidated, ...rest } = options;
    const key = JSON.stringify([
      buildUrl(baseUrl, path, options.query), config.headers?.(), options.headers, options.skipInterceptors ?? false,
    ]);
    const ask = (caller?: AbortSignal): Promise<string> =>
      // The time limit and storing belong to the first caller, so callers that differ in those do not share.
      merged.join(`${policy ? "stored" : "passing"} ${options.timeoutMillis} ${key}`, (shared) => {
        const version = cache.version;
        return request("GET", path, undefined, { ...rest, signal: shared }, async (answer) => {
          const text = await readText(answer);
          parseJson(text, answer.response.status);
          const isStorable = !/\bno-store\b/i.test(answer.response.headers.get("Cache-Control") ?? "");
          if (policy && isStorable && version === cache.version) cache.write(key, path, text, policy.tags);
          return text;
        });
      }, caller);

    signal?.throwIfAborted();
    const known = policy ? cache.read(key, policy) : null;
    if (!known) return parseJson(await ask(signal), 200) as T;
    if (!known.isFresh) {
      ask().then((text) => {
        if (text !== known.text && !signal?.aborted) onRevalidated?.(parseJson(text, 200) as T);
      }, () => {}); // the old answer stays in use until it is too old
    }
    return parseJson(known.text, 200) as T;
  };

  const change = async <T>(method: string, path: string, body: unknown, options: RequestOptions = {}): Promise<T> => {
    try {
      return (await request(method, path, body, options, readJson)) as T;
    } finally {
      // Also after a failure: the server may have made the change before the connection broke.
      merged.closeToNewCallers();
    }
  };

  return {
    cache,
    get: async <T>(path: string, options: GetOptions<T> = {}) =>
      // Progress belongs to one caller, so such a request is never shared.
      (options.cache || options.merge) && !options.onDownloadProgress
        ? getShared<T>(path, options)
        : ((await request("GET", path, undefined, options, readJson)) as T),
    post: (path, body, options) => change("POST", path, body, options),
    put: (path, body, options) => change("PUT", path, body, options),
    patch: (path, body, options) => change("PATCH", path, body, options),
    delete: (path, { body, ...options } = {}) => change("DELETE", path, body, options),
    download: (path, options = {}) =>
      request("GET", path, undefined, { ...options, headers: mergeHeaders({ Accept: "*/*" }, options.headers) }, readFile),
  };
};
