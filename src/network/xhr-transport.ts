import type { HttpRequest, ProgressListener } from "./http-request.ts";

const NO_BODY = [204, 205, 304];

const parseHeaders = (raw: string): Headers => {
  const headers = new Headers();
  for (const line of raw.split(/\r?\n/)) {
    const colon = line.indexOf(":");
    if (colon > 0) headers.append(line.slice(0, colon).trim(), line.slice(colon + 1).trim());
  }
  return headers;
};

/** Sends through XMLHttpRequest, because fetch cannot tell how much has been uploaded. Answers like fetch does. */
export const sendWithXhr = (
  xhr: XMLHttpRequest,
  request: HttpRequest,
  onUploadProgress?: ProgressListener,
  onDownloadProgress?: ProgressListener,
): Promise<Response> =>
  new Promise((resolve, reject) => {
    const { signal } = request;
    if (signal.aborted) return reject(signal.reason);
    const cancel = () => {
      reject(signal.reason);
      xhr.abort();
    };
    const report = (listener: ProgressListener) => (event: ProgressEvent) => {
      if (!signal.aborted) listener(event.loaded, event.lengthComputable ? event.total : null);
    };
    xhr.open(request.method, request.url);
    xhr.responseType = "blob";
    for (const [name, value] of Object.entries(request.headers)) xhr.setRequestHeader(name, value);
    if (onUploadProgress) xhr.upload.onprogress = report(onUploadProgress);
    if (onDownloadProgress) xhr.onprogress = report(onDownloadProgress);
    xhr.onload = () => {
      const body = NO_BODY.includes(xhr.status) ? null : (xhr.response as Blob | null);
      resolve(new Response(body, { status: xhr.status, statusText: xhr.statusText, headers: parseHeaders(xhr.getAllResponseHeaders()) }));
    };
    xhr.onerror = () => reject(new TypeError("XMLHttpRequest failed."));
    xhr.onloadend = () => signal.removeEventListener("abort", cancel);
    signal.addEventListener("abort", cancel, { once: true });
    xhr.send((request.body as XMLHttpRequestBodyInit | undefined) ?? null);
  });
