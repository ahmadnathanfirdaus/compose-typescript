import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  HttpError, bearerToken, createEventStream, createHttpClient, saveBlob,
  type HttpClientConfig, type Interceptor,
} from "../src/network/index.ts";

type Fetch = NonNullable<HttpClientConfig["fetch"]>;

const json = (body: unknown, init: ResponseInit = {}) => new Response(JSON.stringify(body), init);
const tick = () => new Promise((done) => setTimeout(done, 0));
const clientWith = (fetch: Fetch, more: Partial<HttpClientConfig> = {}) =>
  createHttpClient({ baseUrl: "http://api.test", retryDelayMillis: 1, retries: 0, fetch, ...more });

/** Answers each request when the test says so, and fails it when it is cancelled. */
const manualFetch = () => {
  const calls: { url: string; init: RequestInit; answer: (body: unknown, init?: ResponseInit) => void }[] = [];
  const fetch: Fetch = (url, init) => new Promise((resolve, reject) => {
    calls.push({ url, init, answer: (body, more) => resolve(json(body, more)) });
    init.signal!.addEventListener("abort", () => reject(init.signal!.reason));
  });
  return { calls, fetch };
};

/** A real server on a free port, reachable from the test page. */
let server: Server | null = null;
const serve = async (handler: (req: IncomingMessage, res: ServerResponse, body: Buffer) => void): Promise<string> => {
  server = createServer(async (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "*");
    res.setHeader("Access-Control-Allow-Methods", "*");
    res.setHeader("Access-Control-Expose-Headers", "*");
    if (req.method === "OPTIONS") return void res.end();
    const pieces: Buffer[] = [];
    try {
      for await (const piece of req) pieces.push(piece as Buffer);
    } catch {
      return;
    }
    handler(req, res, Buffer.concat(pieces));
  });
  await new Promise<void>((done) => server!.listen(0, done));
  return `http://localhost:${(server.address() as AddressInfo).port}`;
};
afterEach(() => {
  server?.closeAllConnections();
  server?.close();
  server = null;
  vi.unstubAllGlobals();
});

describe("request bodies and headers", () => {
  it("sends a body with DELETE only when there is one", async () => {
    const fetch = vi.fn<Fetch>(async () => json({}));
    const http = clientWith(fetch);
    await http.delete("/a");
    await http.delete("/a", { body: { id: 1 }, query: { b: 2 } });
    expect(fetch.mock.calls.map(([url, init]) => [url, init.method, init.body ?? null]))
      .toEqual([["http://api.test/a", "DELETE", null], ["http://api.test/a?b=2", "DELETE", '{"id":1}']]);
  });
  it("sends bytes as they are, with their own type", async () => {
    const fetch = vi.fn<Fetch>(async () => json({}));
    const http = clientWith(fetch);
    const blob = new Blob(["abc"], { type: "image/png" });
    const bytes = new Uint8Array([1, 2]);
    await http.put("/a", blob);
    await http.put("/a", bytes);
    expect(fetch.mock.calls.map(([, init]) => [init.body, (init.headers as Record<string, string>)["Content-Type"]]))
      .toEqual([[blob, "image/png"], [bytes, "application/octet-stream"]]);
  });

  it("lets a header replace the default whatever its case", async () => {
    const fetch = vi.fn<Fetch>(async () => json({}));
    await clientWith(fetch).post("/a", {}, { headers: { "content-type": "application/merge-patch+json" } });
    expect(fetch.mock.calls[0][1].headers).toEqual({ Accept: "application/json", "content-type": "application/merge-patch+json" });
  });

  it("accepts Infinity as no time limit", async () => {
    const { calls, fetch } = manualFetch();
    const answer = clientWith(fetch, { timeoutMillis: 5 }).get("/", { timeoutMillis: Infinity });
    await new Promise((done) => setTimeout(done, 20));
    calls[0].answer("arrived");
    expect(await answer).toBe("arrived");
  });
});

describe("upload progress", () => {
  class FakeXhr {
    static last: FakeXhr;
    upload: { onprogress?: (e: unknown) => void } = {};
    headers: Record<string, string> = {};
    status = 0; statusText = ""; response: Blob | null = null; responseType = "";
    onload?: () => void; onerror?: () => void; onloadend?: () => void; onprogress?: (e: unknown) => void;
    aborted = false; body: unknown;
    constructor() { FakeXhr.last = this; }
    open(method: string, url: string) { Object.assign(this, { method, url }); }
    setRequestHeader(name: string, value: string) { this.headers[name] = value; }
    getAllResponseHeaders() { return "x-one: 1\r\ncontent-type: application/json\r\n"; }
    send(body: unknown) { this.body = body; }
    abort() { this.aborted = true; this.onloadend?.(); }
    answer(status: number, body: string) {
      Object.assign(this, { status, response: new Blob([body]) });
      this.onload?.(); this.onloadend?.();
    }
    fail() { this.onerror?.(); this.onloadend?.(); }
  }
  const createXhr = () => new FakeXhr() as unknown as XMLHttpRequest;
  const http = createHttpClient({ baseUrl: "http://api.test", createXhr, headers: () => ({ "X-App": "1" }), timeoutMillis: 30 });

  it("reports what was sent and received, and answers like fetch", async () => {
    const sent = vi.fn(), received = vi.fn();
    const form = new FormData();
    const answer = http.post("/files", form, { onUploadProgress: sent, onDownloadProgress: received });
    const xhr = FakeXhr.last;
    expect([xhr.body, xhr.headers]).toEqual([form, { Accept: "application/json", "X-App": "1" }]);
    xhr.upload.onprogress!({ loaded: 5, total: 10, lengthComputable: true });
    xhr.upload.onprogress!({ loaded: 7, total: 0, lengthComputable: false });
    xhr.onprogress!({ loaded: 3, total: 3, lengthComputable: true });
    xhr.answer(201, '{"id":1}');
    expect(await answer).toEqual({ id: 1 });
    expect(sent.mock.calls).toEqual([[5, 10], [7, null]]);
    expect(received.mock.calls).toEqual([[3, 3]]);
  });

  it("fails in the same ways as fetch", async () => {
    const send = (signal?: AbortSignal) => http.post("/files", new Blob(["x"]), { onUploadProgress: () => {}, signal });
    const refused = send();
    FakeXhr.last.answer(422, '{"field":"file"}');
    await expect(refused).rejects.toMatchObject({ kind: "status", status: 422, body: { field: "file" } });
    const offline = send();
    FakeXhr.last.fail();
    await expect(offline).rejects.toMatchObject({ kind: "network" });
    const slow = send();
    await expect(slow).rejects.toMatchObject({ kind: "timeout" });
    expect(FakeXhr.last.aborted).toBe(true);
    const caller = new AbortController();
    const cancelled = send(caller.signal);
    caller.abort(new Error("cancelled"));
    await expect(cancelled).rejects.toThrow("cancelled");
    expect(FakeXhr.last.aborted).toBe(true);
  });

  it("reports only the end where XMLHttpRequest is missing", async () => {
    const sent = vi.fn();
    await clientWith(async () => json({})).put("/a", new Blob(["abcd"]), { onUploadProgress: sent });
    expect(sent.mock.calls).toEqual([[4, 4]]);
  });

  it("sends every byte through the XMLHttpRequest of the page", async () => {
    const seen: unknown[] = [];
    const baseUrl = await serve((req, res, body) => {
      seen.push(req.method, req.url, body.length, body[299_999], req.headers["content-type"], req.headers["x-token"]);
      if (req.url === "/empty") return void res.writeHead(204).end();
      res.writeHead(409, { "Content-Type": "application/json" }).end('{"receivedBytes":3}');
    });
    const file = new Uint8Array(300_000).fill(7);
    const real = createHttpClient({ baseUrl });
    const options = { onUploadProgress: () => {}, headers: { "X-Token": "t" } };
    await expect(real.put("/part", new Blob([file]), { ...options, query: { offset: 0 } }))
      .rejects.toMatchObject({ status: 409, body: { receivedBytes: 3 } });
    expect(seen).toEqual(["PUT", "/part?offset=0", 300_000, 7, "application/octet-stream", "t"]);
    expect(await real.post("/empty", {}, options)).toBeUndefined();
  });
});

describe("download", () => {
  it("returns the file with its name and reports progress", async () => {
    const baseUrl = await serve((_req, res) => {
      res.writeHead(200, {
        "Content-Type": "application/pdf", "Content-Length": 6,
        "Content-Disposition": "attachment; filename=\"report.pdf\"; filename*=UTF-8''report%20m%C3%A9i.pdf",
      });
      res.write("abc");
      setTimeout(() => res.end("def"), 20);
    });
    const progress = vi.fn();
    const { blob, fileName } = await createHttpClient({ baseUrl }).download("/files/7", { onDownloadProgress: progress });
    expect([await blob.text(), blob.type, fileName]).toEqual(["abcdef", "application/pdf", "report méi.pdf"]);
    expect(progress.mock.calls.at(-1)).toEqual([6, 6]);
  });

  it("falls back to the address for a name, and never keeps folders from the server", async () => {
    const nameFor = async (path: string, header?: string) =>
      (await clientWith(async () => new Response("x", { headers: header ? { "Content-Disposition": header } : {} })).download(path)).fileName;
    expect(await nameFor("/files/photo%201.jpg?size=2")).toBe("photo 1.jpg");
    expect(await nameFor("/")).toBe("download");
    expect(await nameFor("/a", 'attachment; filename="../../etc/passwd"')).toBe("passwd");
    expect(await nameFor("/a", "attachment; filename=data.csv; size=3")).toBe("data.csv");
  });

  it("only gives up when nothing arrives for a while", async () => {
    const pieces = (count: number, gap: number) => new Response(new ReadableStream({
      async start(controller) {
        for (let i = 0; i < count; i++) {
          await new Promise((done) => setTimeout(done, gap));
          controller.enqueue(new Uint8Array([i]));
        }
        controller.close();
      },
    }));
    const slowButSteady = clientWith(async () => pieces(6, 20), { timeoutMillis: 60 });
    expect((await slowButSteady.download("/a")).blob.size).toBe(6);
  });

  it("describes failures as usual", async () => {
    await expect(clientWith(async () => json({ why: "x" }, { status: 403 })).download("/a")).rejects.toMatchObject({ status: 403, body: { why: "x" } });
    const breaking = new Response(new ReadableStream({ start: (c) => c.error(new TypeError("cut off")) }));
    await expect(clientWith(async () => breaking).download("/a")).rejects.toMatchObject({ kind: "network" });
  });

  it("saves through a link that is gone afterwards", () => {
    const clicked: string[] = [];
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:1");
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push(this.download, this.href);
    });
    saveBlob(new Blob(["x"]), "a.txt");
    expect(clicked).toEqual(["a.txt", "blob:1"]);
    expect(document.querySelector("a[download]")).toBeNull();
    click.mockRestore();
  });
});

describe("interceptors", () => {
  it("wrap each other, change requests, and see responses", async () => {
    const log: string[] = [];
    const named = (name: string): Interceptor => async (request, next) => {
      log.push(`> ${name}`);
      const response = await next({ ...request, headers: { ...request.headers, [name]: "1" } });
      log.push(`< ${name} ${response.status}`);
      return response;
    };
    const fetch = vi.fn<Fetch>(async () => json("ya"));
    const http = clientWith(fetch, { interceptors: [named("outer"), named("inner")] });
    expect(await http.get("/")).toBe("ya");
    expect(log).toEqual(["> outer", "> inner", "< inner 200", "< outer 200"]);
    expect(fetch.mock.calls[0][1].headers).toMatchObject({ outer: "1", inner: "1" });
    await http.get("/", { skipInterceptors: true });
    expect(log).toHaveLength(4);
  });

  it("keep their own errors instead of blaming the network", async () => {
    const fetch = vi.fn<Fetch>(async () => json("ya"));
    const http = clientWith(fetch, { retries: 2, interceptors: [async () => { throw new Error("typing mistake"); }] });
    const failure = await http.get("/").catch((e: unknown) => e);
    expect(failure).not.toBeInstanceOf(HttpError);
    expect(failure).toMatchObject({ message: "typing mistake" });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("see an unreachable server as an HttpError", async () => {
    const seen = vi.fn();
    const http = clientWith(async () => { throw new TypeError("x"); }, {
      interceptors: [(request, next) => next(request).catch((e) => { seen(e.kind); throw e; })],
    });
    await expect(http.get("/")).rejects.toMatchObject({ kind: "network" });
    expect(seen).toHaveBeenCalledWith("network");
  });

  describe("bearerToken", () => {
    const authorization = (init: RequestInit) => (init.headers as Record<string, string>).Authorization;

    it("refreshes once for requests that fail together, then repeats them", async () => {
      let token = "old";
      const refresh = vi.fn(async () => { await tick(); return (token = "new"); });
      const fetch = vi.fn<Fetch>(async (_url, init) => (authorization(init) === "Bearer new" ? json("content") : json({}, { status: 401 })));
      const http = clientWith(fetch, { interceptors: [bearerToken({ token: () => token, refresh })] });
      expect(await Promise.all([http.get("/a"), http.post("/b", { n: 1 })])).toEqual(["content", "content"]);
      expect(refresh).toHaveBeenCalledTimes(1);
      expect(fetch).toHaveBeenCalledTimes(4);
      expect(fetch.mock.calls.at(-1)![1].body).toBe('{"n":1}');
    });

    it("does not loop when the new token is refused as well", async () => {
      const refresh = vi.fn(async () => "new");
      const fetch = vi.fn<Fetch>(async () => json({}, { status: 401 }));
      const http = clientWith(fetch, { retries: 2, interceptors: [bearerToken({ token: () => "old", refresh })] });
      await expect(http.get("/")).rejects.toMatchObject({ status: 401 });
      expect([fetch.mock.calls.length, refresh.mock.calls.length]).toEqual([2, 1]);
    });

    it("uses a token that another request renewed in the meantime", async () => {
      let token = "old";
      const refresh = vi.fn(async () => null);
      const fetch = vi.fn<Fetch>(async (_url, init) => {
        if (authorization(init) === "Bearer new") return json("content");
        token = "new";
        return json({}, { status: 401 });
      });
      expect(await clientWith(fetch, { interceptors: [bearerToken({ token: () => token, refresh })] }).get("/")).toBe("content");
      expect(refresh).not.toHaveBeenCalled();
    });

    it("leaves the 401 when there is no new token, and lets go of a stuck refresh", async () => {
      const fetch: Fetch = async () => json({ why: "session" }, { status: 401 });
      const withRefresh = (refresh: () => Promise<string | null>) =>
        clientWith(fetch, { timeoutMillis: 20, interceptors: [bearerToken({ token: () => null, refresh })] });
      await expect(withRefresh(async () => null).get("/")).rejects.toMatchObject({ status: 401, body: { why: "session" } });
      await expect(withRefresh(() => new Promise(() => {})).get("/")).rejects.toMatchObject({ kind: "timeout" });
    });
  });
});

describe("cache", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  const counting = (headers?: HeadersInit) => {
    let n = 0;
    return vi.fn<Fetch>(async () => json({ n: ++n }, { headers }));
  };
  const cache = { ttlMillis: 1000 };

  it("answers from memory until the time is up, with a copy for each caller", async () => {
    const fetch = counting();
    const http = clientWith(fetch);
    const first = await http.get<{ n: number }>("/a", { cache });
    first.n = 99;
    expect(await http.get("/a", { cache })).toEqual({ n: 1 });
    expect(await http.get("/a", { cache, query: { q: 1 } })).toEqual({ n: 2 });
    expect(await http.get("/a", { cache, headers: { "Accept-Language": "en" } })).toEqual({ n: 3 });
    expect(await http.get("/a")).toEqual({ n: 4 });
    vi.advanceTimersByTime(1000);
    expect(await http.get("/a", { cache })).toEqual({ n: 5 });
  });

  it("gives a stale answer at once and refreshes it in the background", async () => {
    const fetch = counting();
    const http = clientWith(fetch);
    const policy = { ttlMillis: 1000, staleMillis: 5000 };
    await http.get("/a", { cache: policy });
    vi.advanceTimersByTime(1500);
    const onRevalidated = vi.fn();
    const both = await Promise.all([http.get("/a", { cache: policy, onRevalidated }), http.get("/a", { cache: policy })]);
    expect(both).toEqual([{ n: 1 }, { n: 1 }]);
    await vi.advanceTimersByTimeAsync(0);
    expect(onRevalidated.mock.calls).toEqual([[{ n: 2 }]]);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(await http.get("/a", { cache: policy })).toEqual({ n: 2 });
    vi.advanceTimersByTime(6000);
    expect(await http.get("/a", { cache: policy })).toEqual({ n: 3 });
  });

  it("keeps the stale answer when refreshing fails", async () => {
    let works = true;
    const http = clientWith(async () => { if (!works) throw new TypeError("x"); return json("old"); });
    const policy = { ttlMillis: 10, staleMillis: 5000 };
    await http.get("/a", { cache: policy });
    works = false;
    vi.advanceTimersByTime(20);
    expect(await http.get("/a", { cache: policy })).toBe("old");
    await vi.advanceTimersByTimeAsync(0);
    expect(await http.get("/a", { cache: policy })).toBe("old");
  });

  it("forgets by prefix, by tag, and everything", async () => {
    const fetch = counting();
    const http = clientWith(fetch);
    const load = async () => {
      await http.get("/api/groups/1", { cache });
      await http.get("api/groups", { cache: { ...cache, tags: ["list"] } });
      await http.get("/api/people", { cache: { ...cache, tags: ["list"] } });
      const calls = fetch.mock.calls.length;
      fetch.mockClear();
      return calls;
    };
    expect(await load()).toBe(3);
    expect(await load()).toBe(0);
    http.cache.invalidate({ prefix: "/api/groups" });
    expect(await load()).toBe(2);
    http.cache.invalidate({ tag: "list" });
    expect(await load()).toBe(2);
    http.cache.clear();
    expect(await load()).toBe(3);
  });

  it("does not store an answer that was requested before the invalidation", async () => {
    const { calls, fetch } = manualFetch();
    const http = clientWith(fetch);
    const old = http.get("/a", { cache });
    http.cache.invalidate({ prefix: "/a" });
    const fresh = http.get("/a", { cache });
    expect(calls).toHaveLength(2);
    calls[1].answer("new");
    expect(await fresh).toBe("new");
    calls[0].answer("old");
    expect(await old).toBe("old");
    expect(await http.get("/a", { cache })).toBe("new");
  });

  it("drops what was unused for longest, and what is too large", async () => {
    const fetch = counting();
    const http = clientWith(fetch, { cache: { maxEntries: 2, maxChars: 20 } });
    for (const path of ["/a", "/b", "/a", "/c"]) await http.get(path, { cache });
    fetch.mockClear();
    await http.get("/a", { cache });
    expect(fetch).not.toHaveBeenCalled();
    await http.get("/b", { cache });
    expect(fetch).toHaveBeenCalledTimes(1);
    const large = vi.fn<Fetch>(async () => json("x".repeat(20)));
    const other = clientWith(large, { cache: { maxChars: 12 } });
    await other.get("/a", { cache });
    await other.get("/a", { cache });
    expect(large).toHaveBeenCalledTimes(2);
  });

  it("never stores errors, broken JSON, or no-store", async () => {
    for (const answer of [() => json({}, { status: 404 }), () => new Response("<html>"), () => json({}, { headers: { "Cache-Control": "private, no-store" } })]) {
      const fetch = vi.fn<Fetch>(async () => answer());
      const http = clientWith(fetch);
      await http.get("/a", { cache }).catch(() => {});
      await http.get("/a", { cache }).catch(() => {});
      expect(fetch).toHaveBeenCalledTimes(2);
    }
  });
});

describe("merging requests", () => {
  it("shares one trip, and one caller leaving does not disturb the others", async () => {
    const { calls, fetch } = manualFetch();
    const http = clientWith(fetch);
    const caller = new AbortController();
    const first = http.get("/a", { merge: true, signal: caller.signal });
    const second = http.get("/a", { merge: true });
    const separate = http.get("/a");
    expect(calls).toHaveLength(2);
    caller.abort(new Error("cancelled"));
    await expect(first).rejects.toThrow("cancelled");
    expect(calls[0].init.signal!.aborted).toBe(false);
    calls[0].answer("a");
    calls[1].answer("b");
    expect(await Promise.all([second, separate])).toEqual(["a", "b"]);
  });

  it("stops the request when everyone has left, and starts again for a new caller", async () => {
    const { calls, fetch } = manualFetch();
    const http = clientWith(fetch);
    const callers = [new AbortController(), new AbortController()];
    const waiting = callers.map(({ signal }) => http.get("/a", { merge: true, signal }).catch(() => "left"));
    for (const caller of callers) caller.abort();
    expect(await Promise.all(waiting)).toEqual(["left", "left"]);
    expect(calls[0].init.signal!.aborted).toBe(true);
    const next = http.get("/a", { merge: true });
    calls[1].answer("new");
    expect(await next).toBe("new");
  });

  it("shares failures too, and does not hold on to them", async () => {
    const { calls, fetch } = manualFetch();
    const http = clientWith(fetch);
    const both = [http.get("/a", { merge: true }), http.get("/a", { merge: true })].map((p) => p.catch((e: HttpError) => e.status));
    calls[0].answer({}, { status: 500 });
    expect(await Promise.all(both)).toEqual([500, 500]);
    void http.get("/a", { merge: true });
    expect(calls).toHaveLength(2);
  });

  it("does not join a request from before a change", async () => {
    const { calls, fetch } = manualFetch();
    const http = clientWith(fetch);
    const before = http.get("/a", { merge: true });
    const change = http.post("/a", {});
    calls[1].answer({});
    await change;
    const after = http.get("/a", { merge: true });
    expect(calls).toHaveLength(3);
    calls[0].answer("old");
    calls[2].answer("new");
    expect(await Promise.all([before, after])).toEqual(["old", "new"]);
  });
});

describe("event stream", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  class FakeSource extends EventTarget {
    readyState = 0;
    onopen?: () => void; onmessage?: (e: unknown) => void; onerror?: (e: unknown) => void;
    close = vi.fn(() => { this.readyState = 2; });
    constructor(readonly url: string) { super(); }
    open() { this.readyState = 1; this.onopen!(); }
    drop(readyState: number) { this.readyState = readyState; this.onerror!(new Event("error")); }
    named(name: string, data: string, lastEventId = "") { this.dispatchEvent(new MessageEvent(name, { data, lastEventId })); }
  }
  type Events = { type: "ping"; n: number } | { type: "error"; why: string };
  const setup = () => {
    const sources: FakeSource[] = [];
    const stream = createEventStream<Events>({
      url: (last) => `/events?after=${last}`, retryDelayMillis: 100,
      createSource: (url) => { const s = new FakeSource(url); sources.push(s); return s as unknown as EventSource; },
    });
    return { sources, stream };
  };

  it("delivers named and unnamed events by type", () => {
    const { sources, stream } = setup();
    const seen: unknown[] = [];
    const stop = stream.on("ping", (e) => seen.push(e));
    stream.connect(); stream.connect();
    expect(sources).toHaveLength(1);
    stream.on("error", (e) => seen.push(e.why));
    sources[0].open();
    expect(stream.isConnected.value).toBe(true);
    sources[0].onmessage!({ data: '{"type":"ping","n":1}' });
    sources[0].named("ping", '{"n":2}');
    sources[0].named("error", '{"why":"full"}');
    sources[0].dispatchEvent(new Event("error"));
    stop();
    sources[0].named("ping", '{"n":3}');
    expect(seen).toEqual([{ type: "ping", n: 1 }, { type: "ping", n: 2 }, "full"]);
  });

  it("leaves reconnecting to the browser, and takes over when the browser gives up", async () => {
    const { sources, stream } = setup();
    stream.on("ping", () => {});
    stream.connect();
    sources[0].open();
    sources[0].named("ping", '{"n":1}', "41");
    sources[0].drop(0);
    expect(stream.isConnected.value).toBe(false);
    await vi.advanceTimersByTimeAsync(1000);
    expect(sources).toHaveLength(1);
    sources[0].open();
    expect(stream.isConnected.value).toBe(true);
    sources[0].drop(2);
    await vi.advanceTimersByTimeAsync(100);
    expect(sources[1].url).toBe("/events?after=41");
    sources[1].drop(2);
    await vi.advanceTimersByTimeAsync(199);
    expect(sources).toHaveLength(2);
    stream.disconnect();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(sources).toHaveLength(2);
    stream.connect();
    sources[2].open();
    stream.disconnect();
    expect([sources[2].close.mock.calls.length, stream.isConnected.value]).toEqual([1, false]);
  });
});
