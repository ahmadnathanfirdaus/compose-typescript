import { latestPerFrame } from "./latest-per-frame.ts";
import { MotionState, rememberMotionState } from "./motion-state.ts";
import { sharedSource } from "./shared-source.ts";

export interface DeviceOrientation {
  /** Around the axis through the screen, 0..360. Where 0 points differs per device; use headingDegrees for a compass. */
  alpha: number;
  /** Front to back, -180..180. 0 = flat on a table. */
  beta: number;
  /** Left to right, -90..90. */
  gamma: number;
  /** Compass, 0 = north, clockwise. Right while the device lies flat. null without a compass. */
  headingDegrees: number | null;
}
/** Chrome on Android sends readings that know north as an event of their own; iPhones add a field. */
const ABSOLUTE_EVENT = "deviceorientationabsolute";
type SafariOrientationEvent = DeviceOrientationEvent & { webkitCompassHeading?: number };

const followOrientation = sharedSource<DeviceOrientation>((emit) => {
  const readings = latestPerFrame(emit);
  let heading: number | null = null;
  const onAbsolute = (event: Event) => {
    const { alpha } = event as DeviceOrientationEvent;
    if (alpha !== null) heading = (360 - alpha) % 360;
  };
  const onOrientation = (event: DeviceOrientationEvent) => {
    const { alpha, beta, gamma, absolute } = event;
    if (alpha === null && beta === null && gamma === null) return; // no sensor
    if (absolute && alpha !== null) heading = (360 - alpha) % 360;
    readings.push({
      alpha: alpha ?? 0, beta: beta ?? 0, gamma: gamma ?? 0, headingDegrees: (event as SafariOrientationEvent).webkitCompassHeading ?? heading,
    });
  };
  window.addEventListener(ABSOLUTE_EVENT, onAbsolute);
  window.addEventListener("deviceorientation", onOrientation);
  return () => {
    window.removeEventListener(ABSOLUTE_EVENT, onAbsolute);
    window.removeEventListener("deviceorientation", onOrientation);
    readings.cancel();
  };
});

class DeviceOrientationState extends MotionState<DeviceOrientation> {
  protected readonly subject = "the orientation sensor";
  protected readonly source = followOrientation;
  protected hasApi() { return "DeviceOrientationEvent" in window; }
}
export type { DeviceOrientationState };

/** How the device is held, and where it points. Pass enabled = false to pause the sensor. */
export const rememberDeviceOrientation = (enabled = true): DeviceOrientationState =>
  rememberMotionState(enabled, (permission) => new DeviceOrientationState(permission));
