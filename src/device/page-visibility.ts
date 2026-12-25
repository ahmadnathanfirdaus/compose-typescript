import { mutableStateOf } from "../runtime/state.ts";
import { DeviceState, rememberDeviceState } from "./device-state.ts";
import { sharedSource } from "./shared-source.ts";

/** Whether the tab is in view. Also used by features the browser stops while the tab is hidden. */
export const followVisibility = sharedSource<boolean>((emit) => {
  const update = () => emit(document.visibilityState === "visible");
  document.addEventListener("visibilitychange", update);
  update();
  return () => document.removeEventListener("visibilitychange", update);
});

class PageVisibilityState extends DeviceState {
  protected readonly subject = "status tab";
  protected override readonly needsHttps = false;
  private readonly visible = mutableStateOf(true);

  /** true until mounted. */
  get isVisible(): boolean { return this.visible.value; }

  protected hasApi() { return "visibilityState" in document; }
  protected override onEnter() { return followVisibility((visible) => (this.visible.value = visible)); }
}
export type { PageVisibilityState };

export const rememberPageVisibility = (): PageVisibilityState => rememberDeviceState(() => new PageVisibilityState());
