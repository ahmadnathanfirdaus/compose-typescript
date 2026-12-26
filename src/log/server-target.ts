import { LEVEL_NAMES, type LogThreshold } from "./level.ts";
import { plainText, toPlain } from "./plain.ts";
import type { LogTarget } from "./target.ts";

export interface ServerLogOptions {
  /** Gets a POST with JSON: `{ page, dropped, entries: [{ n, time, level, tag, message, details, path }] }`. */
  url: string;
  /** Defaults to "i", so that nothing for developers is sent from the dev server. */
  level?: LogThreshold;
  /** Asked for before every request, for example for a token. */
  headers?: () => Record<string, string>;
  /** How long lines are collected before they are sent. Defaults to 5 seconds. */
  intervalMillis?: number;
  /** While the server cannot be reached. The oldest make room and are counted in `dropped`. Defaults to 500. */
  maxWaiting?: number;
}

/** Browsers let 64 KiB leave together with the page, for all requests at once. */
const LEAVING_BYTES = 60_000;
const BATCH_BYTES = 28_000;
const MAX_DETAILS = 8_000;
/** So many lines are sent before the interval is over. */
const MANY = 50;
const PAUSE_MILLIS = 1_000;
const MAX_WAIT_MILLIS = 5 * 60_000;
const TIME_LIMIT_MILLIS = 30_000;

interface Waiting {
  json: string;
  bytes: number;
}

/** Another attempt may help. Any other refusal would be repeated for ever. */
const isPassing = (status: number): boolean => status >= 500 || status === 408 || status === 429;

const detailsOf = (details: readonly unknown[]): unknown => {
  const plain = details.map(toPlain);
  const json = JSON.stringify(plain);
  return json.length > MAX_DETAILS ? [`${json.slice(0, MAX_DETAILS)}…`] : plain;
};

/**
 * Collects lines and sends them in batches, also when the page is left. What fails is sent again later, with longer and
 * longer pauses. It never logs anything itself. On the server it does nothing: there the console is what services read.
 */
export const serverLogTarget = ({ url, level = "i", headers, intervalMillis = 5_000, maxWaiting = 500 }: ServerLogOptions): LogTarget => {
  if (import.meta.env.SSR) return { level: "none", write: () => {} };

  let waiting: Waiting[] = [];
  let dropped = 0;
  let count = 0;
  let failures = 0;
  let bytesOnTheWay = 0;
  let sending: Promise<boolean> | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let isListening = false;
  /** With `n`, lets the server notice a batch that arrived twice. New for every page load, so it follows nobody around. */
  const page = Math.random().toString(36).slice(2, 12);

  const keepNewest = () => {
    const extra = waiting.length - maxWaiting;
    if (extra <= 0) return;
    waiting = waiting.slice(extra);
    dropped += extra;
  };

  const takeBatch = (): Waiting[] => {
    let [size, bytes] = [0, 0];
    while (size < waiting.length && (size === 0 || bytes + waiting[size]!.bytes <= BATCH_BYTES)) bytes += waiting[size++]!.bytes;
    return waiting.splice(0, size);
  };

  const post = async (body: string, bytes: number, isLeaving: boolean): Promise<"done" | "again" | "refused"> => {
    try {
      // Firefox before 133 only has the beacon for this. It cannot carry headers.
      if (isLeaving && !("keepalive" in Request.prototype)) return navigator.sendBeacon(url, new Blob([body], { type: "application/json" })) ? "done" : "again";
      const { ok, status } = await fetch(url, {
        method: "POST", body, headers: { "Content-Type": "application/json", ...headers?.() },
        // Also for the others, which may still be on their way when the page is left. Larger ones would be refused.
        keepalive: bytes <= LEAVING_BYTES,
        signal: AbortSignal.timeout?.(TIME_LIMIT_MILLIS),
      });
      return ok ? "done" : isPassing(status) ? "again" : "refused";
    } catch {
      return "again";
    }
  };

  /** true when the batch is off the list. */
  const send = async (isLeaving = false): Promise<boolean> => {
    if (!waiting.length) return true; // gone in the meantime, because the page was hidden
    const batch = takeBatch();
    const lost = dropped;
    dropped = 0;
    const body = `{"page":"${page}","dropped":${lost},"entries":[${batch.map((entry) => entry.json).join(",")}]}`;
    const bytes = batch.reduce((sum, entry) => sum + entry.bytes, 0);
    bytesOnTheWay += bytes;
    const result = await post(body, bytes, isLeaving);
    bytesOnTheWay -= bytes;
    if (result === "done") {
      failures = 0;
      return true;
    }
    dropped += lost;
    if (result === "refused") {
      dropped += batch.length;
      return true;
    }
    failures++;
    waiting = [...batch, ...waiting];
    keepNewest();
    return false;
  };

  const sendNext = (): Promise<boolean> => (sending ??= send().finally(() => (sending = null)));

  const plan = (millis: number) => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      timer = undefined;
      // Without a network the attempt is skipped; the "online" event is quicker than any pause.
      if (navigator.onLine !== false) await sendNext();
      planNext();
    }, millis);
  };
  const planNext = () => {
    if (timer !== undefined || !waiting.length) return;
    // Not everybody at the same moment, when a server comes back.
    if (failures) plan(Math.min(intervalMillis * 2 ** failures, MAX_WAIT_MILLIS) * (0.5 + Math.random() / 2));
    else plan(waiting.length >= MANY ? PAUSE_MILLIS : intervalMillis);
  };

  const leave = () => {
    while (waiting.length && navigator.onLine !== false && bytesOnTheWay + BATCH_BYTES <= LEAVING_BYTES) void send(true).then(planNext);
  };
  const listen = () => {
    isListening = true;
    // Phones often end a page that is hidden without telling it. pagehide is for the lines written after that.
    globalThis.document?.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && leave());
    globalThis.addEventListener?.("pagehide", leave);
    globalThis.addEventListener?.("online", () => {
      failures = 0;
      if (waiting.length) plan(Math.random() * PAUSE_MILLIS);
    });
  };

  return {
    level,
    write: ({ level: own, tag, message, details, time }) => {
      if (!isListening) listen();
      const json = JSON.stringify({
        n: ++count, time, level: LEVEL_NAMES[own], tag, message: plainText(message),
        ...(details.length && { details: detailsOf(details) }), path: plainText(location.pathname),
      });
      waiting.push({ json, bytes: new TextEncoder().encode(json).length + 1 });
      keepNewest();
      if (waiting.length === MANY && !failures && !sending) plan(PAUSE_MILLIS);
      else planNext();
    },
    flush: async () => {
      if (sending) await sending;
      while (waiting.length && (await sendNext()));
    },
  };
};
