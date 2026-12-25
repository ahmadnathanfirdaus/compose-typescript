import type { HttpRequest, SendRequest } from "./http-request.ts";

/**
 * Sits between the client and the network. Change the request before calling `next`, look at the answer
 * after it, or call `next` again to repeat the request. The first interceptor of the list is the outermost.
 *
 *   const logging: Interceptor = async (request, next) => {
 *     const response = await next(request);
 *     console.info(request.method, request.url, response.status);
 *     return response;
 *   };
 *
 * `next` only runs what comes after this interceptor, so repeating a request cannot loop through the whole
 * chain. A body can be read once: use `response.clone()` to look inside. Error codes arrive as a normal
 * response, an unreachable server as an HttpError.
 */
export type Interceptor = (request: HttpRequest, next: SendRequest) => Promise<Response>;

export const chainInterceptors = (interceptors: readonly Interceptor[], send: SendRequest): SendRequest =>
  interceptors.reduceRight<SendRequest>((next, intercept) => (request) => intercept(request, next), send);

export interface BearerTokenConfig {
  token: () => string | null | undefined;
  /**
   * Fetches a new token after a 401 and returns it, or null when the person has to sign in again.
   * Use another client here or `skipInterceptors: true`; otherwise its own 401 would wait for itself
   * until the time limit.
   */
  refresh?: () => Promise<string | null>;
}

const orAborted = <T>(work: Promise<T>, signal: AbortSignal): Promise<T> =>
  new Promise((resolve, reject) => {
    const stop = () => reject(signal.reason);
    if (signal.aborted) return stop();
    signal.addEventListener("abort", stop, { once: true });
    work.then(resolve, reject).finally(() => signal.removeEventListener("abort", stop));
  });

/**
 * Adds `Authorization: Bearer`. After a 401 it refreshes the token and repeats the request once; a second
 * 401 goes to the caller. Requests that fail together share one refresh.
 */
export const bearerToken = ({ token, refresh }: BearerTokenConfig): Interceptor => {
  let refreshing: Promise<string | null> | null = null;
  const withToken = (request: HttpRequest, value: string | null | undefined): HttpRequest =>
    value ? { ...request, headers: { ...request.headers, Authorization: `Bearer ${value}` } } : request;

  return async (request, next) => {
    const used = token();
    const response = await next(withToken(request, used));
    if (response.status !== 401 || !refresh) return response;
    const current = token();
    // Another request may have refreshed while this one was on its way.
    const renewed = !refreshing && current && current !== used
      ? current
      : await orAborted((refreshing ??= refresh().finally(() => (refreshing = null))), request.signal);
    if (!renewed) return response;
    // Nobody will read the first answer, so its connection can be released.
    void response.body?.cancel().catch(() => {});
    return next(withToken(request, renewed));
  };
};
