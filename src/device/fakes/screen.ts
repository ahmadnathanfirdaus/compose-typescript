import { replaceInBrowser } from "../../permissions/replace-browser.ts";

export interface FakePageVisibility {
  /** As if the person moved to another tab, or came back. */
  setVisible(visible: boolean): void;
}
export const createFakePageVisibility = (visible = true): FakePageVisibility => {
  const set = (next: boolean) => replaceInBrowser(document, "visibilityState", next ? "visible" : "hidden");
  set(visible);
  return {
    setVisible: (next) => {
      set(next);
      document.dispatchEvent(new Event("visibilitychange"));
    },
  };
};

export interface FakeWakeLock {
  /** Whether the page keeps the screen on now. */
  readonly isHeld: boolean;
  /** How many locks were taken so far. */
  readonly requestCount: number;
  /** What the browser does when the tab is hidden or the battery is low. */
  release(): void;
  /** Refuse from now on, as with a low battery. */
  refuse(): void;
}
export const createFakeWakeLock = (): FakeWakeLock => {
  let [held, requestCount, isRefusing] = [null as (EventTarget & { release(): Promise<void> }) | null, 0, false];
  const release = () => {
    const lock = held;
    held = null;
    lock?.dispatchEvent(new Event("release"));
  };
  replaceInBrowser(window, "isSecureContext", true);
  replaceInBrowser(navigator, "wakeLock", {
    request: async () => {
      if (isRefusing) throw new DOMException("Refused", "NotAllowedError");
      requestCount++;
      return (held = Object.assign(new EventTarget(), { release: async () => release() }));
    },
  });
  return {
    get isHeld() { return held !== null; },
    get requestCount() { return requestCount; },
    release,
    refuse: () => void (isRefusing = true),
  };
};

export interface FakeFullscreen {
  readonly element: Element | null;
  /** As if the person pressed Escape. */
  leave(): void;
}
/** Pass supported = false for an iPhone, where only <video> can be full screen. */
export const createFakeFullscreen = ({ supported = true }: { supported?: boolean } = {}): FakeFullscreen => {
  let element: Element | null = null;
  const set = (next: Element | null) => {
    element = next;
    replaceInBrowser(document, "fullscreenElement", next);
    document.dispatchEvent(new Event("fullscreenchange"));
  };
  replaceInBrowser(document, "fullscreenEnabled", supported);
  replaceInBrowser(document, "fullscreenElement", null);
  replaceInBrowser(document, "exitFullscreen", async () => set(null));
  replaceInBrowser(HTMLElement.prototype, "requestFullscreen", supported ? async function (this: Element) { set(this); } : undefined);
  if (!supported) {
    replaceInBrowser(HTMLVideoElement.prototype, "webkitEnterFullscreen", function (this: Element) {
      this.dispatchEvent(new Event("webkitbeginfullscreen"));
    });
    replaceInBrowser(HTMLVideoElement.prototype, "webkitExitFullscreen", function (this: Element) {
      this.dispatchEvent(new Event("webkitendfullscreen"));
    });
  }
  return { get element() { return element; }, leave: () => set(null) };
};
