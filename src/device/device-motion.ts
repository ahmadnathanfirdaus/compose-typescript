import { latestPerFrame } from "./latest-per-frame.ts";
import { MotionState, rememberMotionState } from "./motion-state.ts";
import { sharedSource } from "./shared-source.ts";

export interface Axes {
  x: number;
  y: number;
  z: number;
}
export interface DeviceMotion {
  /** Meters per second squared. null when the device cannot leave gravity out. */
  acceleration: Axes | null;
  accelerationWithGravity: Axes | null;
  /** Degrees per second around each axis: x is beta, y is gamma, z is alpha. */
  rotationRate: Axes | null;
}

const axes = (x?: number | null, y?: number | null, z?: number | null): Axes | null =>
  (x == null && y == null && z == null ? null : { x: x ?? 0, y: y ?? 0, z: z ?? 0 });

const followMotion = sharedSource<DeviceMotion>((emit) => {
  const readings = latestPerFrame(emit);
  const listener = ({ acceleration: a, accelerationIncludingGravity: g, rotationRate: r }: DeviceMotionEvent) => {
    const reading = {
      acceleration: axes(a?.x, a?.y, a?.z), accelerationWithGravity: axes(g?.x, g?.y, g?.z), rotationRate: axes(r?.beta, r?.gamma, r?.alpha),
    };
    // A computer without sensors sends one empty event.
    if (reading.acceleration || reading.accelerationWithGravity || reading.rotationRate) readings.push(reading);
  };
  window.addEventListener("devicemotion", listener);
  return () => {
    window.removeEventListener("devicemotion", listener);
    readings.cancel();
  };
});

class DeviceMotionState extends MotionState<DeviceMotion> {
  protected readonly subject = "the motion sensor";
  protected readonly source = followMotion;
  protected hasApi() { return "DeviceMotionEvent" in window; }
}
export type { DeviceMotionState };

/** How the device is being moved. Pass enabled = false to pause the sensor. */
export const rememberDeviceMotion = (enabled = true): DeviceMotionState =>
  rememberMotionState(enabled, (permission) => new DeviceMotionState(permission));
