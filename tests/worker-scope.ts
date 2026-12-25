/** Enough of a service worker's surroundings to run the worker that the build wrote. */
const ORIGIN = "https://app.test";
type Input = Request | string | URL;
const addressOf = (input: Input) => new URL(input instanceof Request ? input.url : String(input), ORIGIN).href;

class FakeCache {
  readonly entries = new Map<string, Response>();
  match = async (input: Input) => this.entries.get(addressOf(input))?.clone();
  put = async (input: Input, response: Response) => void this.entries.set(addressOf(input), new Response(await response.arrayBuffer(), response));
  delete = async (input: Input) => this.entries.delete(addressOf(input));
  keys = async () => [...this.entries.keys()].map((url) => new Request(url));
}
class FakeCaches {
  readonly all = new Map<string, FakeCache>();
  open = async (name: string) => {
    if (!this.all.has(name)) this.all.set(name, new FakeCache());
    return this.all.get(name)!;
  };
  keys = async () => [...this.all.keys()];
  delete = async (name: string) => this.all.delete(name);
  match = async (input: Input) => {
    for (const cache of this.all.values()) {
      const found = await cache.match(input);
      if (found) return found;
    }
  };
}

/** One object store with numbered records, which is all the request queue uses. */
const fakeIndexedDb = () => {
  const records = new Map<number, Record<string, unknown>>();
  let lastId = 0;
  const answer = <T>(work: () => T) => {
    const request: { result?: T; onsuccess?: () => void } = {};
    setTimeout(() => { request.result = work(); request.onsuccess?.(); });
    return request;
  };
  const objectStore = () => ({
    add: (value: object) => answer(() => { records.set(++lastId, { ...value, id: lastId }); return lastId; }),
    getAll: () => answer(() => [...records.values()]),
    delete: (id: number) => answer(() => records.delete(id)),
    clear: () => answer(() => records.clear()),
    count: () => answer(() => records.size),
  });
  return { records, open: () => answer(() => ({ transaction: () => ({ objectStore }) })), deleteDatabase: () => records.clear() };
};

export interface FakeClient {
  url: string;
  focused: boolean;
  visibilityState: "visible" | "hidden";
  messages: { type: string; href?: string; id?: string; count?: number }[];
  /** What the page answers on the port, if anything. */
  answers: (message: { type: string }) => unknown;
  focus(): Promise<FakeClient>;
  navigate(url: string): Promise<FakeClient>;
  postMessage(message: { type: string }, transfer?: MessagePort[]): void;
}

export const createWorkerScope = () => {
  const listeners = new Map<string, ((event: object) => void)[]>();
  const caches = new FakeCaches();
  const indexedDB = fakeIndexedDb();
  const clients: FakeClient[] = [];
  const shown: { title: string; options: NotificationOptions & { renotify?: boolean }; close(): void }[] = [];
  const log: string[] = [];
  let network: (request: Request) => Promise<Response> | Response = () => { throw new TypeError("offline"); };

  const scope = {
    location: { origin: ORIGIN, href: `${ORIGIN}/sw.js` }, caches, indexedDB,
    navigator: { setAppBadge: async (n?: number) => void log.push(`badge ${n}`), clearAppBadge: async () => void log.push("badge cleared") },
    clients: {
      claim: async () => void log.push("claim"), matchAll: async () => clients,
      openWindow: async (url: string) => { log.push(`open ${url}`); return null; },
    },
    registration: {
      sync: { register: async (tag: string) => void log.push(`sync ${tag}`) },
      unregister: async () => { log.push("unregister"); return true; },
      showNotification: async (title: string, options: NotificationOptions) => {
        const same = shown.findIndex((n) => options.tag && n.options.tag === options.tag);
        if (same >= 0) shown.splice(same, 1);
        const entry = { title, options, close: () => void shown.splice(shown.indexOf(entry), 1) };
        shown.push(entry);
      },
      getNotifications: async () => [...shown],
      pushManager: { getSubscription: async () => null, subscribe: async (options: object) => { log.push(`subscribe ${JSON.stringify(options)}`); return { toJSON: () => ({ endpoint: "new" }) }; } },
    },
    skipWaiting: async () => void log.push("skipWaiting"),
    fetch: async (input: Input, init?: RequestInit) => {
      const request = input instanceof Request ? input : new Request(addressOf(input), init);
      return network(request);
    },
    addEventListener: (type: string, listener: (event: object) => void) => void listeners.set(type, [...(listeners.get(type) ?? []), listener]),
  };

  /** Sends an event, and waits for everything the worker asked to finish. */
  const dispatch = async (type: string, fields: object = {}): Promise<Response | null> => {
    const work: Promise<unknown>[] = [];
    let response: Promise<Response> | null = null;
    const event = { ...fields, waitUntil: (p: Promise<unknown>) => void work.push(p), respondWith: (p: Promise<Response>) => { response = p; } };
    for (const listener of listeners.get(type) ?? []) listener(event);
    const result = response && (await response);
    // More may be added while waiting.
    for (let i = 0; i < work.length; i++) await work[i];
    return result;
  };

  return {
    scope, caches, clients, shown, log, records: indexedDB.records, dispatch,
    online: (answer: typeof network) => { network = answer; },
    offline: () => { network = () => { throw new TypeError("offline"); }; },
    /** Runs a worker script the way a browser does. */
    run: (code: string) => new Function("self", "fetch", "caches", code)(scope, scope.fetch, caches),
    addClient: (url: string, fields: Partial<FakeClient> = {}): FakeClient => {
      const client: FakeClient = {
        url: ORIGIN + url, focused: false, visibilityState: "hidden", messages: [], answers: () => undefined,
        focus: async () => { log.push(`focus ${url}`); return client; },
        navigate: async (to) => { log.push(`navigate ${to}`); return client; },
        postMessage: (message, transfer) => {
          client.messages.push(message);
          const answer = client.answers(message);
          if (answer !== undefined) transfer?.[0].postMessage(answer);
        },
        ...fields,
      };
      clients.push(client);
      return client;
    },
    /** null: the worker left the request to the browser. */
    ask: (path: string, init: Omit<RequestInit, "mode"> & { mode?: string } = {}) => {
      const { mode, ...rest } = init;
      const request = new Request(addressOf(path), rest);
      // Nobody can make a request for opening a page, except the browser.
      if (mode === "navigate") Object.defineProperty(request, "mode", { value: "navigate" });
      return dispatch("fetch", { request });
    },
    send: (message: { type: string }) => new Promise<unknown>((resolve) => {
      let hasAnswer = false;
      void dispatch("message", { data: message, ports: [{ postMessage: (value: unknown) => { hasAnswer = true; resolve(value); } }] })
        .then(() => { if (!hasAnswer) resolve(undefined); });
    }),
  };
};
export type WorkerSurroundings = ReturnType<typeof createWorkerScope>;
