import { DeviceState, rememberDeviceState } from "./device-state.ts";

export type HapticFeedback = "light" | "medium" | "heavy" | "success" | "warning" | "error";

/** Milliseconds on, off, on, and so on. */
const PATTERNS: Record<HapticFeedback, number[]> = {
  light: [10], medium: [20], heavy: [40], success: [15, 60, 25], warning: [30, 60, 30], error: [40, 50, 40, 50, 40],
};

class HapticsState extends DeviceState {
  protected readonly subject = "vibration";
  protected override readonly needsHttps = false;

  protected hasApi() { return typeof navigator.vibrate === "function"; }
  protected override onEnter() { return this.cancel; }

  /**
   * A short pulse, or a pattern of milliseconds on and off. Never the only sign that something happened:
   * iPhones do not vibrate for websites, and computers accept the call without a motor.
   */
  readonly perform = (feedback: HapticFeedback | number[]): boolean =>
    typeof navigator.vibrate === "function" && navigator.vibrate(typeof feedback === "string" ? PATTERNS[feedback] : feedback);

  readonly cancel = (): void => void navigator.vibrate?.(0);
}
export type { HapticsState };

export const rememberHaptics = (): HapticsState => rememberDeviceState(() => new HapticsState());
