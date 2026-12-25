/** Between the requests of node:http and the ones of the web platform. Part of the build output, so it imports nothing else. */

/** A request may name a whole address, or start with "//elsewhere". Only its path counts; the site is the one that was asked. */
const pathOf = (url) => {
  if (url.startsWith("/")) return url;
  if (!URL.canParse(url)) return "/";
  const { pathname, search } = new URL(url);
  return pathname + search;
};

/** `origin` is the public address, for servers behind a proxy. */
export const toRequest = (req, { origin, url = req.url } = {}) => {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (name.startsWith(":")) continue; // HTTP/2
    for (const one of [value].flat()) if (one !== undefined) headers.append(name, one);
  }
  const base = origin ?? `${req.socket?.encrypted ? "https" : "http"}://${req.headers.host ?? "localhost"}`;
  const closed = new AbortController();
  return {
    // Pages have no use for a body.
    request: new Request(new URL(new URL(base).origin + pathOf(url)), { method: req.method, headers, signal: closed.signal }),
    abort: () => closed.abort(),
  };
};

export const sendResponse = async (response, res, abort = () => {}) => {
  res.statusCode = response.status;
  for (const [name, value] of response.headers) if (name !== "set-cookie") res.setHeader(name, value);
  const cookies = response.headers.getSetCookie();
  if (cookies.length) res.setHeader("Set-Cookie", cookies);
  if (!response.body) return void res.end();

  const reader = response.body.getReader();
  let isClosed = false;
  const closed = new Promise((resolve) => res.once("close", () => {
    isClosed = true;
    if (!res.writableFinished) {
      abort();
      reader.cancel().catch(() => {});
    }
    resolve();
  }));
  for (;;) {
    const { done, value } = await reader.read();
    if (done || isClosed) break;
    if (!res.write(value)) await Promise.race([closed, new Promise((resolve) => res.once("drain", resolve))]);
  }
  res.end();
};
