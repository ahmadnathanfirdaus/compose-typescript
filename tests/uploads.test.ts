import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushSync, renderComposable, snapshotFlow } from "../src/framework.ts";
import { Text } from "../src/ui/index.ts";
import {
  checkFile, createUploadManager, formatBytes, localUploadRecords, matchesAccept, uploadRecordKey,
  type PlainUpload, type ResumableSession, type ResumableTransport, type UploadHandle, type UploadManagerConfig, type UploadStatus,
} from "../src/files/index.ts";
import { HttpError, createHttpClient, type HttpClient } from "../src/network/index.ts";

const fileOf = (size: number, name = "a.bin", lastModified = 1) =>
  new File([Uint8Array.from({ length: size }, (_, i) => i % 251)], name, { lastModified });
const until = async (upload: UploadHandle<any>, ...wanted: UploadStatus[]) => {
  for await (const status of snapshotFlow(() => upload.status)) if (wanted.includes(status)) return;
};
const lost = () => new HttpError("network", "cut off");
const refused = (status: number) => new HttpError("status", `HTTP ${status}`, { status });
const quick = { retryDelayMillis: 1, progressIntervalMillis: 0 };

const setOnline = (online: boolean) => {
  Object.defineProperty(navigator, "onLine", { value: online, configurable: true });
  window.dispatchEvent(new Event(online ? "online" : "offline"));
};

beforeEach(() => localStorage.clear());
afterEach(() => {
  Reflect.deleteProperty(navigator, "onLine");
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Uploads that only move when the test says so. */
const manualUpload = () => {
  const calls: { file: File; signal: AbortSignal; onProgress: (n: number) => void; done: (r: string) => void; fail: (e: unknown) => void }[] = [];
  const upload: PlainUpload<string> = (file, { signal, onProgress }) => new Promise((done, fail) => {
    calls.push({ file, signal, onProgress, done, fail });
    signal.addEventListener("abort", () => fail(signal.reason));
  });
  return { calls, upload };
};
const settle = () => new Promise((done) => setTimeout(done, 0));

describe("queue", () => {
  it("sends a limited number at once, in order", async () => {
    const { calls, upload } = manualUpload();
    const manager = createUploadManager({ upload, maxConcurrent: 2, ...quick });
    const uploads = manager.addAll([fileOf(1, "a"), fileOf(1, "b"), fileOf(1, "c")]);
    await settle();
    expect(uploads.map((u) => u.status)).toEqual(["uploading", "uploading", "waiting"]);
    calls[0].done("result a");
    await until(uploads[2], "uploading");
    expect([uploads[0].status, uploads[0].result, uploads[0].progress]).toEqual(["done", "result a", 1]);
    expect(new Set(uploads.map((u) => u.id)).size).toBe(3);
    uploads[1].cancel();
    await settle();
    calls[2].done("result c");
    await until(uploads[2], "done");
    expect(manager.isActive).toBe(false);
    manager.removeFinished();
    expect(manager.uploads).toEqual([]);
  });

  it("shows progress per file and overall, without what was cancelled", async () => {
    const { calls, upload } = manualUpload();
    const manager = createUploadManager({ upload, ...quick });
    const [small, large, unwanted] = manager.addAll([fileOf(100), fileOf(300), fileOf(1000)]);
    await settle();
    unwanted.cancel();
    calls[0].onProgress(50);
    // A form is larger than the file inside it.
    calls[1].onProgress(320);
    expect([small.progress, small.sentBytes, large.progress]).toEqual([0.5, 50, 1]);
    expect(manager.progress).toBe(350 / 400);
    expect(createUploadManager({ upload }).progress).toBe(0);
  });

  it("does not recompose for every packet, but always shows the last one", async () => {
    vi.useFakeTimers();
    const { calls, upload } = manualUpload();
    const manager = createUploadManager({ upload, progressIntervalMillis: 100 });
    const upload1 = manager.add(fileOf(1000));
    await vi.advanceTimersByTimeAsync(200);
    const shown: string[] = [];
    const box = document.createElement("div");
    const app = renderComposable(box, () => { shown.push(String(upload1.sentBytes)); Text(`${upload1.sentBytes} ${upload1.status}`); });
    for (let n = 1; n <= 500; n++) calls[0].onProgress(n);
    flushSync();
    await vi.advanceTimersByTimeAsync(100);
    flushSync();
    expect(shown).toEqual(["0", "1", "500"]);
    calls[0].onProgress(900);
    calls[0].done("ok");
    await vi.advanceTimersByTimeAsync(0);
    flushSync();
    expect(box.textContent).toBe("1000 done");
    app.dispose();
  });

  it("pauses and starts a plain upload again, also while queued", async () => {
    const { calls, upload } = manualUpload();
    const manager = createUploadManager({ upload, maxConcurrent: 1, ...quick });
    const [first, second] = manager.addAll([fileOf(10), fileOf(10)]);
    await settle();
    calls[0].onProgress(4);
    second.pause();
    first.pause();
    expect([first.status, second.status, calls[0].signal.aborted]).toEqual(["paused", "paused", true]);
    calls[0].onProgress(9);
    expect(first.sentBytes).toBe(4);
    manager.resumeAll();
    await settle();
    expect([first.status, second.status]).toEqual(["uploading", "waiting"]);
    expect(calls).toHaveLength(2);
    manager.cancelAll();
    await settle();
    expect(calls).toHaveLength(2);
  });

  it("does not interrupt a server that is finishing a complete file", async () => {
    const { calls, upload } = manualUpload();
    const handle = createUploadManager({ upload, ...quick }).add(fileOf(10));
    await settle();
    calls[0].onProgress(10);
    handle.pause();
    expect(handle.status).toBe("uploading");
    calls[0].done("ok");
    await until(handle, "done");
  });

  it("removes one upload, and puts it back when it is retried", async () => {
    const { calls, upload } = manualUpload();
    const manager = createUploadManager({ upload, ...quick });
    const handle = manager.add(fileOf(10));
    await settle();
    manager.remove(handle);
    expect([handle.status, manager.uploads.length, calls[0].signal.aborted]).toEqual(["cancelled", 0, true]);
    handle.retry();
    await settle();
    expect([manager.uploads, calls.length]).toEqual([[handle], 2]);
    manager.dispose();
    expect([manager.uploads.length, calls[1].signal.aborted]).toEqual([0, true]);
  });

  it("needs a way to send", () => {
    expect(() => createUploadManager({}).add(fileOf(1))).toThrow("Pass upload or transport");
  });
});

describe("retries", () => {
  it("waits longer each time, keeps the last error, and gives up in the end", async () => {
    vi.useFakeTimers();
    const upload = vi.fn(async () => { throw lost(); });
    const handle = createUploadManager({ upload, retries: 2, retryDelayMillis: 100 }).add(fileOf(1));
    await vi.advanceTimersByTimeAsync(0);
    expect([handle.status, handle.error?.message]).toEqual(["waiting", "cut off"]);
    await vi.advanceTimersByTimeAsync(100);
    expect(upload).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(199);
    expect(upload).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect([upload.mock.calls.length, handle.status]).toEqual([3, "failed"]);
    handle.retry();
    await vi.advanceTimersByTimeAsync(0);
    expect([upload.mock.calls.length, handle.status]).toEqual([4, "waiting"]);
  });

  it("does not repeat what the server refused", async () => {
    const upload = vi.fn(async () => { throw refused(415); });
    const handle = createUploadManager({ upload, ...quick }).add(fileOf(1));
    await until(handle, "failed");
    expect([upload.mock.calls.length, (handle.error as HttpError).status]).toEqual([1, 415]);
  });

  it("lets others go first while it waits", async () => {
    vi.useFakeTimers();
    let failed = false;
    const seen: string[] = [];
    const upload: PlainUpload = async (file) => {
      seen.push(file.name);
      if (file.name === "a" && !failed) { failed = true; throw lost(); }
    };
    createUploadManager({ upload, maxConcurrent: 1, retryDelayMillis: 100 }).addAll([fileOf(1, "a"), fileOf(1, "b")]);
    await vi.advanceTimersByTimeAsync(100);
    expect(seen).toEqual(["a", "b", "a"]);
  });
});

describe("connection", () => {
  it("waits while offline and continues by itself", async () => {
    const { calls, upload } = manualUpload();
    const manager = createUploadManager({ upload, retries: 0, ...quick });
    const handle = manager.add(fileOf(10));
    await settle();
    setOnline(false);
    await settle();
    expect([handle.status, manager.isOffline, manager.isActive, calls[0].signal.aborted]).toEqual(["waiting", true, true, true]);
    const later = manager.add(fileOf(10));
    await settle();
    expect(calls).toHaveLength(1);
    setOnline(true);
    await settle();
    expect([handle.status, later.status, manager.isOffline]).toEqual(["uploading", "uploading", false]);
    manager.dispose();
  });

  it("does not sit out a long pause once the connection is back", async () => {
    let works = false;
    const manager = createUploadManager<string>({ upload: async () => { if (!works) throw lost(); return "ok"; }, retryDelayMillis: 60_000 });
    const handle = manager.add(fileOf(1));
    await settle();
    expect(handle.status).toBe("waiting");
    works = true;
    setOnline(true);
    await until(handle, "done");
  });

  it("only listens to the browser while there is work", async () => {
    const add = vi.spyOn(window, "addEventListener"), remove = vi.spyOn(window, "removeEventListener");
    const manager = createUploadManager({ upload: async () => "ok", ...quick });
    expect(add).not.toHaveBeenCalled();
    await until(manager.add(fileOf(1)), "done");
    await settle();
    expect([add.mock.calls.length, remove.mock.calls.length]).toEqual([2, 2]);
  });
});

/** Keeps sessions in memory the way a server does: parts in order, 404 for unknown, 409 for a wrong offset. */
const memoryBackend = (chunkBytes = 4) => {
  const sessions = new Map<string, number[]>();
  const calls: string[] = [];
  const faults: ((step: string) => void | Promise<void>)[] = [];
  let ids = 0;
  const step = async (name: string) => {
    calls.push(name);
    await faults[0]?.(name);
  };
  const view = (id: string): ResumableSession => ({ id, chunkBytes, receivedBytes: sessions.get(id)!.length });
  const transport: ResumableTransport<number[]> = {
    async create() {
      await step("create");
      const id = `s${++ids}`;
      sessions.set(id, []);
      return view(id);
    },
    async status(id) {
      await step(`status ${id}`);
      return sessions.has(id) ? view(id) : null;
    },
    async send(id, offset, part, { onProgress }) {
      const bytes = [...new Uint8Array(await part.arrayBuffer())];
      const stored = sessions.get(id);
      if (stored && stored.length === offset) stored.push(...bytes);
      onProgress(bytes.length);
      await step(`send ${id} ${offset}+${bytes.length}`);
      if (!stored) throw refused(404);
      if (stored.length !== offset + bytes.length) throw refused(409);
      return view(id);
    },
    async complete(id) {
      await step(`complete ${id}`);
      const stored = sessions.get(id);
      if (!stored) throw refused(404);
      sessions.delete(id);
      return stored;
    },
    async cancel(id) {
      calls.push(`cancel ${id}`);
      sessions.delete(id);
    },
  };
  /** Runs once, at the given step. */
  const failAt = (name: string, action: () => void | Promise<void>) => {
    let used = false;
    faults[0] = (current) => {
      if (used || current !== name) return;
      used = true;
      return action();
    };
  };
  return { transport, calls, sessions, failAt };
};
const bytesOf = async (file: File) => [...new Uint8Array(await file.arrayBuffer())];
const resumable = (transport: ResumableTransport<number[]>, more: Partial<UploadManagerConfig<number[]>> = {}) =>
  createUploadManager<number[]>({ transport, ...quick, ...more });

describe("resumable uploads", () => {
  it("sends parts in order and returns the result", async () => {
    const { transport, calls } = memoryBackend();
    const file = fileOf(10);
    const handle = resumable(transport).add(file);
    await until(handle, "done");
    expect(calls).toEqual(["create", "send s1 0+4", "send s1 4+4", "send s1 8+2", "complete s1"]);
    expect(handle.result).toEqual(await bytesOf(file));
    expect(localStorage.length).toBe(0);
  });

  it("handles an empty file", async () => {
    const { transport, calls } = memoryBackend();
    const handle = resumable(transport).add(fileOf(0));
    await until(handle, "done");
    expect([calls, handle.progress]).toEqual([["create", "complete s1"], 1]);
  });

  it("asks the server where to continue when an answer got lost", async () => {
    const { transport, calls, failAt } = memoryBackend();
    failAt("send s1 4+4", () => { throw lost(); });
    const file = fileOf(10);
    const handle = resumable(transport).add(file);
    await until(handle, "done");
    // The second part did arrive, so it is not sent again.
    expect(calls).toEqual(["create", "send s1 0+4", "send s1 4+4", "status s1", "send s1 8+2", "complete s1"]);
    expect(handle.result).toEqual(await bytesOf(file));
  });

  it("forgets earlier failures as long as it moves forward", async () => {
    const backend = memoryBackend(1);
    const send = backend.transport.send;
    let n = 0;
    const handle = resumable({ ...backend.transport, send: (...args) => (++n % 2 ? Promise.reject(lost()) : send(...args)) }, { retries: 1 }).add(fileOf(6));
    await until(handle, "done", "failed");
    expect(handle.status).toBe("done");
  });

  it("follows the server after a conflict", async () => {
    const { transport, calls, sessions, failAt } = memoryBackend();
    // Another tab sent the next bytes of the same file in the meantime.
    failAt("send s1 0+4", () => void sessions.get("s1")!.push(4, 5));
    const file = fileOf(10);
    const handle = resumable(transport).add(file);
    await until(handle, "done");
    expect(calls).toEqual(["create", "send s1 0+4", "status s1", "send s1 6+4", "complete s1"]);
    expect(handle.result).toEqual(await bytesOf(file));
  });

  it("gives up on a server that never moves", async () => {
    const { transport, calls } = memoryBackend();
    const handle = resumable({ ...transport, send: async (id) => { calls.push("send"); return { id, chunkBytes: 4, receivedBytes: 0 }; } }).add(fileOf(10));
    await until(handle, "failed");
    expect(calls).toHaveLength(6);
    expect(handle.error!.message).toContain("did not accept the next part");
  });

  it("starts over once when the session expired, not forever", async () => {
    const { transport, calls, sessions, failAt } = memoryBackend();
    const file = fileOf(6);
    failAt("send s1 4+2", () => { sessions.clear(); throw refused(404); });
    const handle = resumable(transport).add(file);
    await until(handle, "done");
    expect(calls).toEqual(["create", "send s1 0+4", "send s1 4+2", "create", "send s2 0+4", "send s2 4+2", "complete s2"]);
    expect(handle.result).toEqual(await bytesOf(file));

    const forgetful = memoryBackend();
    const doomed = resumable({ ...forgetful.transport, send: async () => { throw refused(410); } }).add(file);
    await until(doomed, "failed");
    expect(forgetful.calls).toEqual(["create", "create"]);
    expect(doomed.error!.message).toContain("keeps disappearing");
  });

  it("asks for the result again when that answer got lost", async () => {
    const { transport, calls, failAt } = memoryBackend(10);
    failAt("complete s1", () => { throw lost(); });
    const handle = resumable(transport).add(fileOf(10));
    await until(handle, "done");
    expect(calls).toEqual(["create", "send s1 0+10", "complete s1", "complete s1"]);
  });

  it("drops the session when the server refuses the finished file", async () => {
    const { transport, calls, failAt } = memoryBackend(10);
    failAt("complete s1", () => { throw refused(415); });
    const handle = resumable(transport).add(fileOf(10));
    await until(handle, "failed");
    expect([calls.at(-1), localStorage.length]).toEqual(["cancel s1", 0]);
    handle.retry();
    await until(handle, "done");
    expect(calls.slice(-3)).toEqual(["create", "send s2 0+10", "complete s2"]);
  });

  it("keeps the session after an expired login, for retry()", async () => {
    const { transport, calls, failAt } = memoryBackend(5);
    failAt("send s1 5+5", () => { throw refused(401); });
    const handle = resumable(transport).add(fileOf(10));
    await until(handle, "failed");
    handle.retry();
    await until(handle, "done");
    expect(calls.slice(3)).toEqual(["status s1", "complete s1"]);
  });

  it("continues after pause and resume, even right after each other", async () => {
    const { transport, calls, failAt } = memoryBackend();
    const manager = resumable(transport);
    failAt("send s1 4+4", () => { handle.pause(); handle.resume(); });
    const file = fileOf(10);
    const handle = manager.add(file);
    await until(handle, "done");
    expect(calls).toEqual(["create", "send s1 0+4", "send s1 4+4", "status s1", "send s1 8+2", "complete s1"]);
    expect(handle.result).toEqual(await bytesOf(file));
  });

  it("cancels on the server, also when the session was still being created", async () => {
    const { transport, calls, failAt } = memoryBackend();
    failAt("send s1 0+4", () => handle.cancel());
    const handle = resumable(transport).add(fileOf(10));
    await until(handle, "cancelled");
    await settle();
    expect([calls.at(-1), localStorage.length, handle.progress]).toEqual(["cancel s1", 0, 0]);

    const other = memoryBackend();
    other.failAt("create", () => early.cancel());
    const early = resumable(other.transport).add(fileOf(10));
    await until(early, "cancelled");
    await vi.waitFor(() => expect(other.calls).toEqual(["create", "cancel s1"]));
    expect(localStorage.length).toBe(0);
  });

  it("uses one request for small files, and options per file", async () => {
    const { transport, calls } = memoryBackend();
    const upload = vi.fn(async () => [1]);
    const manager = resumable(transport, { upload, resumableFromBytes: 100 });
    await until(manager.add(fileOf(99)), "done");
    expect([upload.mock.calls.length, calls.length]).toEqual([1, 0]);
    await until(manager.add(fileOf(100)), "done");
    expect(calls).toContain("complete s1");
    const own = manager.add(fileOf(500), { upload: async () => [2] });
    await until(own, "done");
    expect(own.result).toEqual([2]);
  });
});

describe("continuing after a reload", () => {
  const interrupted = async (backend: ReturnType<typeof memoryBackend>, file: File, scope?: string) => {
    const manager = resumable(backend.transport, { scope });
    backend.failAt("send s1 4+4", () => manager.dispose());
    manager.add(file);
    await vi.waitFor(() => expect(manager.uploads).toHaveLength(0));
    await settle();
    backend.calls.length = 0;
  };

  it("continues when the same file is picked again", async () => {
    const backend = memoryBackend();
    await interrupted(backend, fileOf(10));
    const handle = resumable(backend.transport).add(fileOf(10));
    await until(handle, "done");
    expect(backend.calls).toEqual(["status s1", "send s1 8+2", "complete s1"]);
    expect(handle.result).toEqual(await bytesOf(fileOf(10)));
    expect(localStorage.length).toBe(0);
  });

  it("starts fresh for another file or scope, and for a session that is gone", async () => {
    const backend = memoryBackend();
    await interrupted(backend, fileOf(10), "account-1");
    await until(resumable(backend.transport, { scope: "account-2" }).add(fileOf(10)), "done");
    await until(resumable(backend.transport, { scope: "account-1" }).add(fileOf(10, "a.bin", 2)), "done");
    expect(backend.calls.filter((c) => c.startsWith("status"))).toEqual([]);
    backend.sessions.clear();
    backend.calls.length = 0;
    await until(resumable(backend.transport, { scope: "account-1" }).add(fileOf(10)), "done");
    expect(backend.calls.slice(0, 2)).toEqual(["status s1", "create"]);
  });

  it("does not mix up the same file added twice", async () => {
    const backend = memoryBackend();
    const file = fileOf(10);
    const both = resumable(backend.transport).addAll([file, file]);
    for (const upload of both) await until(upload, "done");
    expect(both.map((u) => u.result)).toEqual([await bytesOf(file), await bytesOf(file)]);
    expect(backend.calls.filter((c) => c === "create")).toHaveLength(2);
  });

  it("cancelling a queued file also drops its earlier session", async () => {
    const backend = memoryBackend();
    await interrupted(backend, fileOf(10));
    const manager = resumable(backend.transport, { maxConcurrent: 0 });
    manager.add(fileOf(10)).cancel();
    expect([backend.calls, localStorage.length]).toEqual([["cancel s1"], 0]);
  });
});

describe("upload records", () => {
  it("drops old and surplus records, and survives broken contents", () => {
    vi.useFakeTimers();
    const records = localUploadRecords({ maxAgeMillis: 1000, maxRecords: 2 });
    records.save("a", "1");
    vi.advanceTimersByTime(600);
    records.save("b", "2");
    expect([records.find("a"), records.find("b")]).toEqual(["1", "2"]);
    records.save("c", "3");
    expect([records.find("a"), records.find("b"), records.find("c")]).toEqual([null, "2", "3"]);
    vi.advanceTimersByTime(1000);
    expect([records.find("b"), records.find("c")]).toEqual([null, null]);
    for (const broken of ["{", "[]", "null", '{"a":5}', '{"a":null}']) {
      localStorage.setItem("compose-typescript:uploads", broken);
      expect(records.find("a")).toBeNull();
    }
    records.save("a", "9");
    expect(records.find("a")).toBe("9");
    records.clear();
    expect(localStorage.length).toBe(0);
  });

  it("falls back to memory when storage is blocked", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); }, removeItem: () => { throw new Error("blocked"); },
    });
    const records = localUploadRecords();
    records.save("a", "1");
    expect(records.find("a")).toBe("1");
    records.remove("a");
    expect(records.find("a")).toBeNull();
    vi.unstubAllGlobals();
  });

  it("recognizes a file by name, size, date, and scope", () => {
    const key = uploadRecordKey(fileOf(3));
    expect(uploadRecordKey(fileOf(3))).toBe(key);
    for (const other of [uploadRecordKey(fileOf(4)), uploadRecordKey(fileOf(3, "b")), uploadRecordKey(fileOf(3, "a.bin", 9)), uploadRecordKey(fileOf(3), "x")]) {
      expect(other).not.toBe(key);
    }
  });
});

describe("against a real server", () => {
  let server: Server;
  let baseUrl = "";
  const sessions = new Map<string, { size: number; data: Buffer }>();
  let cutOffAfter = Infinity;

  beforeEach(async () => {
    sessions.clear();
    cutOffAfter = Infinity;
    server = createServer((req, res) => {
      for (const name of ["Origin", "Headers", "Methods"]) res.setHeader(`Access-Control-Allow-${name}`, "*");
      if (req.method === "OPTIONS") return void res.end();
      const url = new URL(req.url!, "http://x");
      const [, , , id, action] = url.pathname.split("/");
      const reply = (status: number, body: unknown) => res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));
      const session = sessions.get(id);
      const view = () => ({ id, chunkBytes: 64_000, receivedBytes: session!.data.length, expiresAt: "2030-01-01T00:00:00Z" });
      const pieces: Buffer[] = [];
      req.on("error", () => {});
      req.on("data", (piece: Buffer) => {
        pieces.push(piece);
        if (req.method === "PUT" && (cutOffAfter -= piece.length) < 0) {
          cutOffAfter = Infinity;
          // A part that did not arrive completely is thrown away.
          req.socket.destroy();
        }
      });
      req.on("end", () => {
        const body = Buffer.concat(pieces);
        if (req.method === "POST" && !id) {
          const created = `u${sessions.size + 1}`;
          sessions.set(created, { size: JSON.parse(body.toString()).sizeBytes, data: Buffer.alloc(0) });
          return reply(201, { id: created, chunkBytes: 64_000, receivedBytes: 0, expiresAt: "2030-01-01T00:00:00Z" });
        }
        if (!session) return reply(404, {});
        if (req.method === "GET") return reply(200, view());
        if (action === "complete") return reply(201, { id: 7, alt: JSON.parse(body.toString()).alt, bytes: session.data.length });
        if (Number(url.searchParams.get("offset")) !== session.data.length) return reply(409, view());
        session.data = Buffer.concat([session.data, body]);
        reply(200, view());
      });
    });
    await new Promise<void>((done) => server.listen(0, done));
    baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;
  });
  afterEach(() => {
    server.closeAllConnections();
    server.close();
  });

  interface MediaItem { id: number; alt: string; bytes: number }
  const serverTransport = (http: HttpClient, purpose: string, alt: () => string): ResumableTransport<MediaItem> => ({
    create: (file, signal) => http.post("/api/uploads", { fileName: file.name, mimeType: file.type, sizeBytes: file.size, purpose }, { signal }),
    status: (id, signal) => http.get(`/api/uploads/${id}`, { signal }),
    send: (id, offset, part, { signal, onProgress }) =>
      http.put(`/api/uploads/${id}`, part, { query: { offset }, signal, onUploadProgress: onProgress, timeoutMillis: 60_000 }),
    complete: (id, signal) => http.post(`/api/uploads/${id}/complete`, { alt: alt() }, { signal }),
    cancel: (id) => http.delete(`/api/uploads/${id}`),
  });

  it("continues after the connection was cut in the middle", async () => {
    const http = createHttpClient({ baseUrl, retries: 0 });
    const manager = createUploadManager<MediaItem>({ transport: serverTransport(http, "post", () => "Sea"), retryDelayMillis: 10 });
    cutOffAfter = 150_000;
    const file = fileOf(300_000, "video.mp4");
    const handle = manager.add(file);
    const errors: string[] = [];
    for await (const [status, error] of snapshotFlow(() => [handle.status, handle.error] as const)) {
      if (error) errors.push((error as HttpError).kind);
      if (status === "done" || status === "failed") break;
    }
    expect(handle.status).toBe("done");
    expect(errors).toContain("network");
    expect(handle.result).toEqual({ id: 7, alt: "Sea", bytes: 300_000 });
    expect(sessions.size).toBe(1);
    expect(sessions.get("u1")!.data.equals(Buffer.from(await file.arrayBuffer()))).toBe(true);
  });
});

describe("file checks", () => {
  const file = (name: string, type: string, size = 1) => ({ name, type, size });

  it("follows the rules of the accept attribute", () => {
    expect(matchesAccept(file("a.PNG", "image/png"), "image/*,.pdf")).toBe(true);
    expect(matchesAccept(file("a.PDF", ""), "image/*, .pdf")).toBe(true);
    expect(matchesAccept(file("a.txt", "text/plain"), ["image/*", ".pdf"])).toBe(false);
    expect(matchesAccept(file("a.txt", "text/plain"), "text/plain")).toBe(true);
    expect(matchesAccept(file("a", "video/webm;codecs=vp9"), "video/webm")).toBe(true);
    expect(matchesAccept(file("a.heic", ""), "image/*")).toBe(true);
    expect(matchesAccept(file("a.exe", ""), "image/*")).toBe(false);
    expect(matchesAccept(file("a.exe", ""), "")).toBe(true);
    expect(matchesAccept(file("a.exe", ""), "*/*")).toBe(true);
  });

  it("names the problem, the type first", () => {
    const limits = { maxBytes: 10, accept: "image/*" };
    expect(checkFile(file("a.png", "image/png", 10), limits)).toBeNull();
    expect(checkFile(file("a.png", "image/png", 11), limits)).toBe("size");
    expect(checkFile(file("a.txt", "text/plain", 11), limits)).toBe("type");
    expect(checkFile(file("a.txt", "text/plain", 11), {})).toBeNull();
  });

  it("formats sizes for a locale", () => {
    const at = (bytes: number, locale = "id") => formatBytes(bytes, locale).replace("\u00a0", " ");
    expect([at(0), at(512), at(1024), at(1536), at(1536, "en")]).toEqual(["0 B", "512 B", "1 KB", "1,5 KB", "1.5 KB"]);
    expect([at(25 * 1024 * 1024), at(1024 * 1024 - 1), at(123.4 * 1024 * 1024), at(-5)]).toEqual(["25 MB", "1 MB", "123 MB", "0 B"]);
    expect(at(5000 * 1024 ** 4, "en")).toBe("5,000 TB");
  });
});
