import { mutableStateOf, type State } from "../runtime/state.ts";
import type { RealtimeEvent } from "./realtime-client.ts";

export interface EventStreamConfig {
  /**
   * Address of the stream. As a function it receives the id of the last event ("" at first): the browser
   * only sends that id along when it reconnects by itself, not after the server answered with an error.
   */
  url: string | ((lastEventId: string) => string);
  /** Send cookies to another site. EventSource cannot send headers of its own. */
  withCredentials?: boolean;
  /** Delay before reconnecting after the browser gave up; doubles up to 30 seconds. */
  retryDelayMillis?: number;
  /** Replaced in tests. */
  createSource?: (url: string, init: EventSourceInit) => EventSource;
}
export interface EventStream<E extends RealtimeEvent> {
  readonly isConnected: State<boolean>;
  connect(): void;
  disconnect(): void;
  /** Returns a function that stops listening. */
  on<T extends E["type"]>(type: T, listener: (event: Extract<E, { type: T }>) => void): () => void;
}

const MAX_DELAY_MS = 30_000;
const CLOSED = 2;

/**
 * Events from the server over plain HTTP (EventSource), reconnecting until disconnect() is called.
 * Both forms work: `data: {"type":"typing","userId":7}`, and `event: typing` with `data: {"userId":7}`.
 */
export const createEventStream = <E extends RealtimeEvent>(config: EventStreamConfig): EventStream<E> => {
  const { url, withCredentials = false, retryDelayMillis = 500, createSource = (address, init) => new EventSource(address, init) } = config;
  const connected = mutableStateOf(false);
  const listeners = new Map<string, Set<(event: any) => void>>();
  let source: EventSource | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let failures = 0;
  let wanted = false;
  let lastEventId = "";

  const receive = (message: MessageEvent, name?: string): void => {
    // A connection failure is also an event called "error", but without data.
    if (typeof message.data !== "string") return;
    lastEventId = message.lastEventId || lastEventId;
    const event = { ...JSON.parse(message.data), ...(name && { type: name }) } as E;
    for (const listener of [...(listeners.get(event.type) ?? [])]) listener(event);
  };
  /** Named events only reach listeners registered under that name. Unnamed ones arrive as "message". */
  const listenTo = (target: EventSource, name: string): void => {
    if (name !== "message") {
      target.addEventListener(name, (message) => {
        if (source === target) receive(message as MessageEvent, name);
      });
    }
  };

  const open = (): void => {
    const current = (source = createSource(typeof url === "function" ? url(lastEventId) : url, { withCredentials }));
    current.onopen = () => {
      if (source !== current) return;
      failures = 0;
      connected.value = true;
    };
    current.onmessage = (message) => {
      if (source === current) receive(message);
    };
    current.onerror = (event) => {
      if (source !== current || typeof (event as MessageEvent).data === "string") return;
      connected.value = false;
      // The browser retries a dropped connection itself, but gives up when the server answers with an error.
      if (current.readyState !== CLOSED) return;
      source = null;
      timer = setTimeout(open, Math.min(retryDelayMillis * 2 ** failures++, MAX_DELAY_MS));
    };
    for (const name of listeners.keys()) listenTo(current, name);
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
      const current = source;
      source = null;
      connected.value = false;
      current?.close();
    },
    on(type, listener) {
      let group = listeners.get(type);
      if (!group) {
        listeners.set(type, (group = new Set()));
        if (source) listenTo(source, type);
      }
      group.add(listener);
      return () => void group.delete(listener);
    },
  };
};
