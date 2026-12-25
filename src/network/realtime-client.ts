import { mutableStateOf, type State } from "../runtime/state.ts";

/** Every message is a JSON object with a `type`, plus whatever belongs to that type. */
export interface RealtimeEvent {
  type: string;
}
export interface RealtimeClientConfig {
  /** Path on this site ("/ws") or a full ws:// address. */
  url: string;
  /** Delay before the first reconnect; doubles up to 30 seconds. */
  retryDelayMillis?: number;
  /** Replaced in tests. */
  createSocket?: (url: string) => WebSocket;
}
/** `E` are the events from the server, `Sent` those from this page. */
export interface RealtimeClient<E extends RealtimeEvent, Sent extends RealtimeEvent = RealtimeEvent> {
  readonly isConnected: State<boolean>;
  connect(): void;
  disconnect(): void;
  /** Returns a function that stops listening. */
  on<T extends E["type"]>(type: T, listener: (event: Extract<E, { type: T }>) => void): () => void;
  /** Dropped while offline, so only send things that do not matter later, such as "typing". */
  send(event: Sent): void;
}

const MAX_DELAY_MS = 30_000;

/** WebSocket that reconnects by itself until disconnect() is called. */
export const createRealtimeClient = <E extends RealtimeEvent, Sent extends RealtimeEvent = RealtimeEvent>(config: RealtimeClientConfig): RealtimeClient<E, Sent> => {
  const { retryDelayMillis = 500, createSocket = (url) => new WebSocket(url) } = config;
  const connected = mutableStateOf(false);
  const listeners = new Map<string, Set<(event: any) => void>>();
  let socket: WebSocket | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let failures = 0;
  let wanted = false;

  const open = (): void => {
    const url = new URL(config.url, location.href);
    url.protocol = url.protocol.replace("http", "ws");
    const current = (socket = createSocket(url.href));
    current.onopen = () => {
      failures = 0;
      connected.value = true;
    };
    current.onmessage = (message) => {
      const event = JSON.parse(String(message.data)) as E;
      for (const listener of [...(listeners.get(event.type) ?? [])]) listener(event);
    };
    current.onclose = () => {
      if (socket !== current) return; // replaced or closed on purpose
      socket = null;
      connected.value = false;
      if (wanted) timer = setTimeout(open, Math.min(retryDelayMillis * 2 ** failures++, MAX_DELAY_MS));
    };
  };

  return {
    isConnected: connected,
    connect() {
      if (wanted) return;
      wanted = true;
      open();
    },
    disconnect() {
      wanted = false;
      failures = 0;
      clearTimeout(timer);
      const current = socket;
      socket = null;
      connected.value = false;
      current?.close();
    },
    on(type, listener) {
      const group = listeners.get(type) ?? new Set();
      listeners.set(type, group.add(listener));
      return () => void group.delete(listener);
    },
    send(event) {
      if (socket && connected.value) socket.send(JSON.stringify(event));
    },
  };
};
