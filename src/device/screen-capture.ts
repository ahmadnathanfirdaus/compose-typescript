import { CaptureState } from "./capture-state.ts";
import { rememberDeviceState } from "./device-state.ts";

export interface ScreenCaptureOptions {
  /** Also the sound of the tab or system, where the browser offers it. */
  audio?: boolean;
}

class ScreenCaptureState extends CaptureState {
  protected readonly subject = "screen recording";

  protected hasApi() { return Boolean(navigator.mediaDevices?.getDisplayMedia); }

  /** Only from a click; the browser asks what to show every time. Closing that question counts as "denied". */
  readonly start = ({ audio = false }: ScreenCaptureOptions = {}): Promise<boolean> =>
    this.open([], async () => {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio });
      return { stream, close: () => stream.getTracks().forEach((track) => track.stop()) };
    });
}
export type { ScreenCaptureState };

/** The stream also ends when the person presses "stop sharing" in the browser; `isActive` follows that. */
export const rememberScreenCapture = (): ScreenCaptureState => rememberDeviceState(() => new ScreenCaptureState());
