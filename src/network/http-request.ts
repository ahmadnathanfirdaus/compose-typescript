/** A request as it goes out. Interceptors pass a changed copy to `next`. */
export interface HttpRequest {
  readonly method: string;
  /** Full address, including the query. */
  readonly url: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly body?: BodyInit;
  /** Aborted when the caller cancels or time runs out. */
  readonly signal: AbortSignal;
}
export type SendRequest = (request: HttpRequest) => Promise<Response>;

/** `totalBytes` is null while the size is unknown, e.g. for compressed answers. */
export type ProgressListener = (transferredBytes: number, totalBytes: number | null) => void;

/** Later headers win. Names are compared without case, because fetch would join "Accept" and "accept" into one value. */
export const mergeHeaders = (...sets: (Readonly<Record<string, string>> | undefined)[]): Record<string, string> => {
  const merged = new Map<string, [name: string, value: string]>();
  for (const set of sets) {
    for (const [name, value] of Object.entries(set ?? {})) merged.set(name.toLowerCase(), [name, value]);
  }
  return Object.fromEntries(merged.values());
};

const isBinary = (body: unknown): body is Blob | ArrayBuffer | ArrayBufferView<ArrayBuffer> =>
  body instanceof Blob || body instanceof ArrayBuffer || ArrayBuffer.isView(body);

/** Turns what the caller passed into something that can be sent, with the content type that belongs to it. */
export const encodeBody = (body: unknown): { body?: BodyInit; contentType?: string } => {
  if (body === undefined) return {};
  // The browser sets the content type of a form itself, including the boundary between parts.
  if (body instanceof FormData || body instanceof URLSearchParams) return { body };
  if (isBinary(body)) return { body, contentType: (body instanceof Blob && body.type) || "application/octet-stream" };
  return { body: JSON.stringify(body), contentType: "application/json" };
};

/** Close enough for a progress bar: the boundaries of a form are not counted. */
export const bodyBytes = (body: BodyInit | undefined): number => {
  if (body instanceof Blob) return body.size;
  if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) return body.byteLength;
  if (body instanceof FormData) {
    let sum = 0;
    body.forEach((value) => (sum += typeof value === "string" ? value.length : value.size));
    return sum;
  }
  return body === undefined ? 0 : String(body).length;
};
