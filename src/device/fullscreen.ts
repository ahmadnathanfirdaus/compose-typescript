import type { ElementRef } from "../host/types.ts";
import { mutableStateOf } from "../runtime/state.ts";
import { DeviceState, rememberDeviceState } from "./device-state.ts";
import { sharedSource } from "./shared-source.ts";

/** Older Safari has the same functions under other names, and iPhones only have them on <video>. */
type SafariDocument = Document & { webkitFullscreenElement?: Element | null; webkitFullscreenEnabled?: boolean; webkitExitFullscreen?(): void };
type SafariElement = HTMLElement & { webkitRequestFullscreen?(): void };
type SafariVideo = HTMLVideoElement & {
  webkitEnterFullscreen?(): void; webkitExitFullscreen?(): void; webkitSupportsFullscreen?: boolean; webkitDisplayingFullscreen?: boolean;
};

const page = () => document as SafariDocument;
const activeElement = () => page().fullscreenElement ?? page().webkitFullscreenElement ?? null;
const pageCan = () => Boolean(page().fullscreenEnabled ?? page().webkitFullscreenEnabled);

const CHANGE_EVENTS = ["fullscreenchange", "webkitfullscreenchange"];
const followFullscreen = sharedSource<Element | null>((emit) => {
  const update = () => emit(activeElement());
  for (const event of CHANGE_EVENTS) document.addEventListener(event, update);
  update();
  return () => {
    for (const event of CHANGE_EVENTS) document.removeEventListener(event, update);
  };
});

class FullscreenState extends DeviceState {
  protected readonly subject = "full screen";
  protected override readonly needsHttps = false;
  private readonly active = mutableStateOf(false);

  constructor(private readonly ref?: ElementRef) {
    super();
  }

  /** Also changes when the person leaves with Escape or the back gesture. */
  get isFullscreen(): boolean { return this.active.value; }

  private get target(): SafariElement { return this.ref?.current ?? document.documentElement; }
  /** The player of the iPhone itself: the only full screen there. */
  private get iphoneVideo(): SafariVideo | null {
    const video = this.target as SafariVideo;
    return !pageCan() && video.webkitEnterFullscreen ? video : null;
  }

  protected hasApi() { return pageCan() || this.iphoneVideo !== null; }
  protected override onEnter() {
    const video = this.iphoneVideo;
    const [opened, closed] = [() => (this.active.value = true), () => (this.active.value = false)];
    video?.addEventListener("webkitbeginfullscreen", opened);
    video?.addEventListener("webkitendfullscreen", closed);
    const leave = followFullscreen((element) => {
      if (!video) this.active.value = element !== null && element === this.target;
    });
    return () => {
      leave();
      video?.removeEventListener("webkitbeginfullscreen", opened);
      video?.removeEventListener("webkitendfullscreen", closed);
      if (this.active.value) void this.exit();
      this.active.value = false;
    };
  }

  /** Only from a click or key press. */
  readonly open = async (): Promise<boolean> =>
    (await this.attempt(async () => {
      const { target, iphoneVideo } = this;
      if (iphoneVideo) iphoneVideo.webkitEnterFullscreen!();
      else if (target.requestFullscreen) await target.requestFullscreen({ navigationUI: "hide" });
      else target.webkitRequestFullscreen!();
      return true;
    })) ?? false;

  readonly exit = async (): Promise<void> => {
    const { iphoneVideo } = this;
    if (iphoneVideo) iphoneVideo.webkitExitFullscreen?.();
    else if (!activeElement()) return;
    else if (document.exitFullscreen) await document.exitFullscreen().catch(() => {}); // already left
    else page().webkitExitFullscreen?.();
  };

  readonly toggle = async (): Promise<void> => {
    if (this.isFullscreen) await this.exit();
    else await this.open();
  };
}
export type { FullscreenState };

/**
 * Full screen for one element, or for the whole page without a ref.
 * On iPhone only a <video> can do this, so isSupported is false there for anything else.
 */
export const rememberFullscreen = (ref?: ElementRef<any>): FullscreenState => rememberDeviceState(() => new FullscreenState(ref));
