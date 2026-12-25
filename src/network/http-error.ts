/**
 * Every HttpClient failure is an HttpError with a `kind`:
 * - network: the server is unreachable
 * - timeout: the time limit was exceeded
 * - status:  the server answered with a 4xx or 5xx code
 * - parse:   the response is not readable JSON
 */
export type HttpErrorKind = "network" | "timeout" | "status" | "parse";

export class HttpError extends Error {
  readonly kind: HttpErrorKind;
  readonly status: number | null;
  /** Body of the error response, when it is JSON. */
  readonly body: unknown;

  constructor(kind: HttpErrorKind, message: string, detail: { status?: number; body?: unknown; cause?: unknown } = {}) {
    super(message, { cause: detail.cause });
    this.name = "HttpError";
    this.kind = kind;
    this.status = detail.status ?? null;
    this.body = detail.body;
  }

  get isRetryable(): boolean {
    return this.kind === "network" || this.kind === "timeout" ||
      (this.kind === "status" && [408, 429, 502, 503, 504].includes(this.status!));
  }
}
