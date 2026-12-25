import { afterEach, describe, expect, it, vi } from "vitest";
import { ImageError } from "../src/image";
import type { ImageInfo } from "../src/image";
import { createJobQueue } from "../src/image/worker/job-queue";
import { createJobRunner, type JobRunner } from "../src/image/worker/job-runner";
import type { FromWorker, ProcessJob, ToWorker } from "../src/image/worker/messages";
import { fromPlainError, toPlainError } from "../src/image/worker/plain-error";
import { createWorkerClient, WorkerUnavailable, type WorkerLike } from "../src/image/worker/worker-client";

const info: ImageInfo = { type: "jpeg", width: 100, height: 100, orientation: 1, animated: false, hasLocation: false, hasAlpha: false };
const job = (changes: Partial<ImageInfo> = {}): ProcessJob =>
  ({ kind: "process", file: new Blob(["x"]), info: { ...info, ...changes }, options: {}, limits: { maxPixels: 1, maxSide: 1, maxSourcePixels: 1 } });
const settle = () => new Promise((resolve) => setTimeout(resolve));

class FakeWorker implements WorkerLike {
  static all: FakeWorker[] = [];
  onmessage: WorkerLike["onmessage"] = null;
  onerror: WorkerLike["onerror"] = null;
  onmessageerror: WorkerLike["onmessageerror"] = null;
  sent: ToWorker[] = [];
  stopped = false;
  constructor() { FakeWorker.all.push(this); }
  postMessage(message: ToWorker) { this.sent.push(message); }
  terminate() { this.stopped = true; }
  say(message: FromWorker) { this.onmessage!({ data: message } as MessageEvent<FromWorker>); }
  crash() { this.onerror!({ error: new Error("oom") } as ErrorEvent); }
  get ids() { return this.sent.flatMap((message) => (message.type === "run" ? [message.id] : [])); }
}
const lastWorker = () => FakeWorker.all.at(-1)!;
const done = (id: number, name = "ok"): FromWorker => ({ type: "done", id, result: name as never });
afterEach(() => {
  FakeWorker.all = [];
  vi.useRealTimers();
});

describe("worker client", () => {
  it("waits until the worker is ready, then shares it", async () => {
    const client = createWorkerClient(() => new FakeWorker());
    const progress: number[] = [];
    const first = client.run(job(), { onProgress: (fraction) => progress.push(fraction) });
    const second = client.run(job(), {});
    await settle();
    expect(FakeWorker.all).toHaveLength(1);
    const worker = lastWorker();
    expect(worker.sent).toEqual([]);
    worker.say({ type: "ready", supported: true });
    await settle();
    const [a, b] = worker.ids;
    worker.say({ type: "progress", id: a, fraction: 0.5 });
    worker.say(done(b, "second"));
    worker.say(done(a, "first"));
    expect([await first, await second, progress]).toEqual(["first", "second", [0.5]]);
  });

  it("stops the worker after a quiet period and starts a new one later", async () => {
    vi.useFakeTimers();
    const client = createWorkerClient(() => new FakeWorker(), 1000);
    const run = async () => {
      const result = client.run(job(), {});
      if (!lastWorker().ids.length) lastWorker().say({ type: "ready", supported: true });
      await vi.advanceTimersByTimeAsync(0);
      lastWorker().say(done(lastWorker().ids.at(-1)!));
      await result;
    };
    await run();
    await vi.advanceTimersByTimeAsync(900);
    await run();
    await vi.advanceTimersByTimeAsync(900);
    expect(lastWorker().stopped).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    expect(lastWorker().stopped).toBe(true);
    await run();
    expect(FakeWorker.all).toHaveLength(2);
  });

  it("says when workers cannot be used", async () => {
    const forbidden = createWorkerClient(() => { throw new Error("SecurityError"); });
    await expect(forbidden.run(job(), {})).rejects.toBeInstanceOf(WorkerUnavailable);

    const notLoading = createWorkerClient(() => new FakeWorker());
    const waiting = expect(notLoading.run(job(), {})).rejects.toBeInstanceOf(WorkerUnavailable);
    lastWorker().crash();
    await waiting;

    const old = createWorkerClient(() => new FakeWorker());
    const refused = expect(old.run(job(), {})).rejects.toBeInstanceOf(WorkerUnavailable);
    lastWorker().say({ type: "ready", supported: false });
    await refused;
    const count = FakeWorker.all.length;
    await expect(old.run(job(), {})).rejects.toBeInstanceOf(WorkerUnavailable);
    expect(FakeWorker.all).toHaveLength(count);
  });

  it("fails running jobs when the worker crashes, and recovers", async () => {
    const client = createWorkerClient(() => new FakeWorker());
    const failing = expect(client.run(job(), {})).rejects.toMatchObject({ kind: "worker" });
    lastWorker().say({ type: "ready", supported: true });
    await settle();
    lastWorker().crash();
    await failing;
    expect(lastWorker().stopped).toBe(true);
    const next = client.run(job(), {});
    lastWorker().say({ type: "ready", supported: true });
    await settle();
    lastWorker().say(done(lastWorker().ids[0]));
    expect(await next).toBe("ok");
  });

  it("rejects options that cannot be sent instead of waiting forever", async () => {
    const client = createWorkerClient(() => Object.assign(new FakeWorker(), { postMessage: () => { throw new Error("DataCloneError"); } }));
    const failing = expect(client.run(job(), {})).rejects.toThrow("DataCloneError");
    lastWorker().say({ type: "ready", supported: true });
    await failing;
  });

  it("keeps the kind of an error on the way back", () => {
    expect(fromPlainError(toPlainError(new ImageError("decode")))).toMatchObject({ name: "ImageError", kind: "decode" });
    expect(fromPlainError(toPlainError(new RangeError("out of bounds")))).toEqual(new RangeError("out of bounds"));
    expect(fromPlainError(toPlainError("odd"))).toMatchObject({ kind: "worker", message: "odd" });
  });
});

describe("job queue", () => {
  const start = (queue: ReturnType<typeof createJobQueue>) => {
    const running: string[] = [];
    const finish = new Map<string, () => void>();
    const add = (name: string, weight: number, signal?: AbortSignal) => queue.run(weight, () => new Promise<string>((resolve) => {
      running.push(name);
      finish.set(name, () => {
        running.splice(running.indexOf(name), 1);
        resolve(name);
      });
    }), signal);
    return { running, finish: async (name: string) => (finish.get(name)!(), settle()), add };
  };

  it("limits the number of jobs and their total weight, in order", async () => {
    const { running, finish, add } = start(createJobQueue({ maxJobs: 2, maxWeight: 30 }));
    for (const [name, weight] of [["a", 12], ["b", 12], ["c", 1], ["huge", 50], ["d", 1]] as const) void add(name, weight);
    await settle();
    expect(running).toEqual(["a", "b"]);
    await finish("a");
    expect(running).toEqual(["b", "c"]);
    await finish("b");
    expect(running).toEqual(["c"]);
    await finish("c");
    expect(running).toEqual(["huge"]);
    await finish("huge");
    expect(running).toEqual(["d"]);
  });

  it("drops a waiting job when it is cancelled, and goes on after a failure", async () => {
    const queue = createJobQueue({ maxJobs: 1, maxWeight: 30 });
    const { running, finish, add } = start(queue);
    void add("a", 1);
    const controller = new AbortController();
    const cancelled = expect(add("b", 1, controller.signal)).rejects.toMatchObject({ name: "AbortError" });
    const failing = expect(queue.run(1, async () => { throw new Error("no"); })).rejects.toThrow("no");
    void add("c", 1);
    controller.abort();
    await cancelled;
    await finish("a");
    await failing;
    await settle();
    expect(running).toEqual(["c"]);
  });
});

describe("job runner", () => {
  const queue = () => createJobQueue({ maxJobs: 1, maxWeight: 1e9 });
  const onPage = vi.fn(async (_job: unknown, hooks: Parameters<JobRunner>[1]) => {
    hooks.onProgress?.(0.2);
    hooks.onProgress?.(1);
    return "page";
  }) as unknown as JobRunner;

  it("does the work on the page without a worker, with progress that never goes back", async () => {
    const seen: number[] = [];
    const run = createJobRunner({ run: async (_, { onProgress }) => {
      onProgress?.(0.4);
      throw new WorkerUnavailable();
    } }, onPage, queue());
    expect(await run(job(), { onProgress: (fraction) => seen.push(fraction) })).toBe("page");
    expect(seen).toEqual([0.4, 1]);
  });

  it("tries HEIC on the page when the worker cannot open it, but not a damaged JPEG", async () => {
    const run = createJobRunner({ run: async () => { throw new ImageError("decode"); } }, onPage, queue());
    expect(await run(job({ type: "heic" }), {})).toBe("page");
    await expect(run(job(), {})).rejects.toMatchObject({ kind: "decode" });
  });

  it("answers a cancel at once, and starts the next job only when the worker has stopped", async () => {
    const client = createWorkerClient(() => new FakeWorker());
    const run = createJobRunner(client, onPage, queue());
    const controller = new AbortController();
    const first = expect(run(job(), { signal: controller.signal })).rejects.toMatchObject({ name: "AbortError" });
    const second = run(job(), {});
    await settle();
    lastWorker().say({ type: "ready", supported: true });
    await settle();
    const [id] = lastWorker().ids;
    controller.abort();
    await first;
    expect(lastWorker().sent.at(-1)).toEqual({ type: "cancel", id });
    await settle();
    expect(lastWorker().ids).toHaveLength(1);
    lastWorker().say({ type: "failed", id, error: { kind: "other", message: "aborted" } });
    await settle();
    expect(lastWorker().ids).toHaveLength(2);
    lastWorker().say(done(lastWorker().ids[1]));
    expect(await second).toBe("ok");
  });
});
